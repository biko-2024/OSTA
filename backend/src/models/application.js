const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  universityId: { type: mongoose.Schema.Types.ObjectId, ref: 'University', required: true },
  department: { type: String },
  title: { type: String },
  startDateRequested: { type: Date },
  endDateRequested: { type: Date },
  status: { type: String, enum: ['draft','submitted','under_review','approved','rejected','requested_more_docs','in_progress','completed'], default: 'draft' },
  comments: [{ by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, text: String, at: Date }],
  submittedAt: { type: Date },
  reviewedAt: { type: Date },
  decisionBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  selectedField: { type: mongoose.Schema.Types.ObjectId, ref: 'Field' },
  selectedAt: { type: Date }
}, { timestamps: true });

// PDF metadata: records of generated PDFs and verification attempts
applicationSchema.add({
  pdfRecords: [{
    hash: String,
    signature: String,
    issuedAt: Date,
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now }
  }],
  pdfVerifications: [{
    pdfHash: String,
    signature: String,
    verifier: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date, default: Date.now },
    validHash: Boolean,
    validSignature: Boolean,
    note: String
  }]
});

module.exports = mongoose.model('Application', applicationSchema);
