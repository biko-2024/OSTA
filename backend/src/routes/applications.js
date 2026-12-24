const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const Application = require('../models/application');
const Document = require('../models/document');
const auth = require('../middleware/auth');

const router = express.Router();

// storage
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, unique + '-' + file.originalname.replace(/[^a-zA-Z0-9.\-]/g, '_'));
  }
});

const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// Get application statistics (public endpoint) - MUST be before any routes with /:id
router.get('/stats', async (req, res) => {
  try {
    const totalApplications = await Application.countDocuments();
    const pendingApplications = await Application.countDocuments({ status: 'submitted' });
    const approvedApplications = await Application.countDocuments({ status: 'approved' });
    const rejectedApplications = await Application.countDocuments({ status: 'rejected' });

    res.json({
      total: totalApplications,
      pending: pendingApplications,
      approved: approvedApplications,
      rejected: rejectedApplications
    });
  } catch (e) {
    res.status(500).json({ error: 'failed_to_get_stats' });
  }
});

// Create application (draft)
router.post('/', auth, async (req, res) => {
  const { universityId, department, title, startDateRequested, endDateRequested } = req.body;
  if (!universityId) return res.status(400).json({ error: 'universityId required' });
  const app = new Application({ studentId: req.user._id, universityId, department, title, startDateRequested, endDateRequested });
  await app.save();
  // No notifications for draft creation - only notify when actually submitted
  res.json({ ok: true, application: app });
});

// Submit application
router.post('/:id/submit', auth, async (req, res) => {
  const app = await Application.findById(req.params.id);
  if (!app) return res.status(404).json({ error: 'Not found' });
  if (!app.studentId.equals(req.user._id)) return res.status(403).json({ error: 'Forbidden' });
  app.status = 'submitted';
  app.submittedAt = new Date();
  await app.save();
  
  try {
    const { createNotification } = require('../utils/notify');
    // student confirmation
    await createNotification(req.user._id, {
      type: 'application_submitted',
      title: 'Application submitted',
      message: 'Your application has been submitted successfully.',
      related: { applicationId: app._id }
    });
    // notify admins
    const User = require('../models/user');
    const admins = await User.find({ role: { $in: ['admin','osto'] } }).select('_id');
    for (const a of admins) {
      await createNotification(a._id, {
        type: 'admin_new_application',
        title: 'New application submitted',
        message: `Application submitted by ${req.user.name || req.user.email}`,
        related: { applicationId: app._id },
        action: { label: 'Review', url: `/admin/applications/${app._id}` },
        priority: 'normal'
      });
    }
  } catch (e) { console.error('Notify error', e); }
  
  res.json({ ok: true, application: app });
});

// Upload document for application
router.post('/:id/documents', auth, upload.single('file'), async (req, res) => {
  const app = await Application.findById(req.params.id);
  if (!app) return res.status(404).json({ error: 'Application not found' });
  if (!app.studentId.equals(req.user._id)) return res.status(403).json({ error: 'Forbidden' });
  const file = req.file;
  if (!file) return res.status(400).json({ error: 'No file uploaded' });
  const doc = new Document({ applicationId: app._id, uploaderId: req.user._id, filename: file.originalname, mimeType: file.mimetype, size: file.size, storagePath: path.relative(process.cwd(), file.path) });
  await doc.save();

  // notify admin if missing docs uploaded (basic heuristic: always notify for now)
  try {
    const { createNotification } = require('../utils/notify');
    const User = require('../models/user');
    const admins = await User.find({ role: { $in: ['admin','osto'] } }).select('_id');
    for (const a of admins) {
      await createNotification(a._id, {
        type: 'admin_document_uploaded',
        title: 'Document uploaded',
        message: `${req.user.name || req.user.email} uploaded ${file.originalname}`,
        related: { applicationId: app._id },
        action: { label: 'View', url: `/admin/applications/${app._id}` }
      });
    }
  } catch (e) { console.error('Notify error', e); }

  res.json({ ok: true, document: doc });
});

// List documents for an application
router.get('/:id/documents', auth, async (req, res) => {
  const app = await Application.findById(req.params.id);
  if (!app) return res.status(404).json({ error: 'Application not found' });
  // students can see their own, university/osto/admin can see all
  if (req.user.role === 'student' && !app.studentId.equals(req.user._id)) return res.status(403).json({ error: 'Forbidden' });
  if (req.user.role === 'university' && req.user.universityId && !app.universityId.equals(req.user.universityId)) return res.status(403).json({ error: 'Forbidden' });
  // admin and osto can access all applications
  if (!['admin', 'osto', 'student', 'university'].includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });
  const docs = await Document.find({ applicationId: app._id }).select('-__v');
  res.json({ ok: true, documents: docs });
});

// Download a document by id
router.get('/documents/:docId/download', auth, async (req, res) => {
  const doc = await Document.findById(req.params.docId).populate('applicationId');
  if (!doc) return res.status(404).json({ error: 'Document not found' });
  const app = doc.applicationId;
  // permission checks - admin and osto can access all
  if (req.user.role === 'student' && !app.studentId.equals(req.user._id)) return res.status(403).json({ error: 'Forbidden' });
  if (req.user.role === 'university' && req.user.universityId && !app.universityId.equals(req.user.universityId)) return res.status(403).json({ error: 'Forbidden' });
  if (!['admin', 'osto', 'student', 'university'].includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });
  // stream file
  const filePath = path.join(process.cwd(), doc.storagePath);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found on disk' });
  res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${doc.filename.replace(/\"/g, '')}"`);
  const stream = fs.createReadStream(filePath);
  stream.pipe(res);
});

// Get application (role-based)
router.get('/:id', auth, async (req, res) => {
  const app = await Application.findById(req.params.id).populate('studentId', 'name email').populate('universityId', 'name');
  if (!app) return res.status(404).json({ error: 'Not found' });
  // students can see their own, admin/osto can see all
  if (req.user.role === 'student' && !app.studentId._id.equals(req.user._id)) return res.status(403).json({ error: 'Forbidden' });
  if (req.user.role === 'university' && req.user.universityId && !app.universityId._id.equals(req.user.universityId)) return res.status(403).json({ error: 'Forbidden' });
  if (!['admin', 'osto', 'student', 'university'].includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });
  res.json({ ok: true, application: app });
});

// Get verification history for an application
router.get('/:id/verifications', auth, async (req, res) => {
  const app = await Application.findById(req.params.id).populate('studentId', 'name email').populate('universityId', 'name');
  if (!app) return res.status(404).json({ error: 'Not found' });

  // permission: student owner, university staff for same university, osto/admin
  if (req.user.role === 'student' && !app.studentId._id.equals(req.user._id)) return res.status(403).json({ error: 'Forbidden' });
  if (req.user.role === 'university' && req.user.universityId && !app.universityId._id.equals(req.user.universityId)) return res.status(403).json({ error: 'Forbidden' });
  if (!['student','university','osto','admin'].includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });

  // optional pagination
  const limit = Math.min(100, parseInt(req.query.limit || '50', 10) || 50);
  const verifications = (app.pdfVerifications || []).slice(-limit).reverse();
  res.json({ ok: true, verifications, count: verifications.length });
});


// List applications with search and filter
router.get('/', auth, async (req, res) => {
  const { status, search } = req.query;
  const q = {};

  if (status) {
    q.status = status;
  }

  if (req.user.role === 'student') {
    q.studentId = req.user._id;
  }

  // If a search term is provided, build a complex query
  if (search && ['admin', 'osto'].includes(req.user.role)) {
    const searchRegex = new RegExp(search, 'i');
    const User = require('../models/user');
    const University = require('../models/university');

    const matchingStudents = await User.find({ name: searchRegex, role: 'student' }).select('_id');
    const studentIds = matchingStudents.map(s => s._id);

    const matchingUniversities = await University.find({ name: searchRegex }).select('_id');
    const universityIds = matchingUniversities.map(u => u._id);

    const orConditions = [
      { studentId: { $in: studentIds } },
      { universityId: { $in: universityIds } },
    ];

    if (mongoose.Types.ObjectId.isValid(search)) {
      orConditions.push({ _id: search });
    }

    q.$or = orConditions;
  }

  try {
    const applications = await Application.find(q)
      .populate({
        path: 'studentId',
        select: 'name email universityCode studentId',
      })
      .populate('universityId', 'name code')
      .sort({ createdAt: -1 })
      .limit(200);

    res.json({ ok: true, applications });
  } catch (error) {
    console.error('Failed to fetch applications:', error);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// Decision (approve/reject/request_more_docs)
router.post('/:id/decision', auth, async (req, res) => {
  console.log('Decision request - User role:', req.user.role, 'User ID:', req.user._id, 'Role comparison:', req.user.role === 'admin', req.user.role === 'osto');
  if (req.user.role !== 'osto' && req.user.role !== 'admin') {
    console.log('Access denied for role:', req.user.role, 'Expected: admin or osto');
    return res.status(403).json({ error: `Forbidden - Role '${req.user.role}' not authorized` });
  }
  const { action, comment } = req.body;
  const app = await Application.findById(req.params.id);
  if (!app) return res.status(404).json({ error: 'Not found' });
  if (!['approve','reject','request_more_docs'].includes(action)) return res.status(400).json({ error: 'Invalid action' });
  if (comment) app.comments.push({ by: req.user._id, text: comment, at: new Date() });
  if (action === 'approve') app.status = 'approved';
  if (action === 'reject') app.status = 'rejected';
  if (action === 'request_more_docs') app.status = 'requested_more_docs';
  app.reviewedAt = new Date();
  app.decisionBy = req.user._id;
  await app.save();

  try {
    const { createNotification } = require('../utils/notify');
    if (app.status === 'approved') {
      await createNotification(app.studentId, {
        type: 'application_approved',
        title: 'Application approved',
        message: 'Your application is approved. Download your approval letter now.',
        related: { applicationId: app._id },
        action: { label: 'Download Letter', url: `/applications/${app._id}/letter` }
      });
    } else if (app.status === 'rejected') {
      await createNotification(app.studentId, {
        type: 'application_rejected',
        title: 'Application rejected',
        message: 'Sorry, your application did not meet requirements.' ,
        related: { applicationId: app._id }
      });
    }
  } catch (e) { console.error('Notify error', e); }

  res.json({ ok: true, application: app });
});

// Generate / download approval letter (only for approved apps)
router.get('/:id/letter', auth, async (req, res) => {
  const appRec = await Application.findById(req.params.id).populate('studentId').populate('universityId');
  if (!appRec) return res.status(404).json({ error: 'Not found' });
  // Only allow student, university staff (same university), osto, admin
  if (req.user.role === 'student' && !appRec.studentId._id.equals(req.user._id)) return res.status(403).json({ error: 'Forbidden' });
  if (req.user.role === 'university' && (!req.user.universityId || !appRec.universityId._id.equals(req.user.universityId))) return res.status(403).json({ error: 'Forbidden' });
  if (!['student','university','osto','admin'].includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });
  if (appRec.status !== 'approved') return res.status(400).json({ error: 'Application not approved' });

  // generate PDF
  try {
    const { generateApprovalLetter } = require('../utils/pdf');
  const { buffer, hash, signature, issuedAt } = await generateApprovalLetter(appRec, appRec.studentId, appRec.universityId);
  // persist pdf record on the application
  appRec.pdfRecords = appRec.pdfRecords || [];
  appRec.pdfRecords.push({ hash, signature, issuedAt, generatedBy: req.user._id });
  await appRec.save();

  // notify: letter ready
  try {
    const { createNotification } = require('../utils/notify');
    await createNotification(appRec.studentId._id || appRec.studentId, {
      type: 'letter_ready',
      title: 'Approval letter ready',
      message: 'Your approval letter is ready for download.',
      related: { applicationId: appRec._id },
      action: { label: 'Download Letter', url: `/applications/${appRec._id}/letter` }
    });
  } catch (e) { console.error('Notify error', e); }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=approval-${appRec._id}.pdf`);
  res.setHeader('X-PDF-Hash', hash);
  res.setHeader('X-PDF-Signature', signature);
  res.setHeader('X-PDF-IssuedAt', issuedAt.toISOString());
  res.send(buffer);
  } catch (err) {
    console.error('PDF generation error', err);
    res.status(500).json({ error: 'PDF generation failed' });
  }
});

// Download all approved students CSV (admin only)
router.get('/approved/download', auth, async (req, res) => {
  if (!['admin','osto'].includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });
  try {
    const applications = await Application.find({ 
      status: 'approved'
    })
    .populate('studentId', 'name email studentId')
    .populate('universityId', 'name code')
    .populate('selectedField', 'name')
    .sort({ reviewedAt: -1 })
    .lean();

    // Generate CSV content
    const csvHeaders = 'Student Name,Student ID,Email,University,Department,Selected Field,Approved Date,Application ID\n';
    const csvRows = applications.map(app => {
      const studentName = (app.studentId?.name || 'Unknown').replace(/"/g, '""');
      const studentId = app.studentId?.studentId || 'Unknown';
      const email = app.studentId?.email || 'Unknown';
      const university = (app.universityId?.name || 'Unknown').replace(/"/g, '""');
      const department = (app.department || 'Unknown').replace(/"/g, '""');
      const selectedField = app.selectedField?.name || 'Not Selected';
      const approvedDate = app.reviewedAt ? new Date(app.reviewedAt).toLocaleDateString() : 'Unknown';
      const applicationId = app._id;
      
      return `"${studentName}","${studentId}","${email}","${university}","${department}","${selectedField}","${approvedDate}","${applicationId}"`;
    }).join('\n');

    const csvContent = csvHeaders + csvRows;
    const filename = `approved_students_${new Date().toISOString().split('T')[0]}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  } catch (e) {
    res.status(500).json({ error: 'failed_to_download_approved_students' });
  }
});

module.exports = router;
