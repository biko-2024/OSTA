const PDFDocument = require('pdfkit');
const crypto = require('crypto');
const streamBuffers = require('stream-buffers');

async function generateApprovalLetter(application, student, university) {
  // Render a simple approval letter into a PDF and return buffer + metadata
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const writable = new streamBuffers.WritableStreamBuffer({ initialSize: (100 * 1024), incrementAmount: (10 * 1024) });
  doc.pipe(writable);

  doc.fontSize(14).text('Oromia Science & Technology Office', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text(`Approval Letter`, { align: 'center' });
  doc.moveDown(2);

  doc.fontSize(11).text(`To: ${student.name} <${student.email}>`);
  doc.moveDown();
  doc.text(`University: ${university.name}`);
  doc.moveDown();
  doc.text(`Application Title: ${application.title || 'Internship Application'}`);
  doc.moveDown();
  doc.text(`Status: APPROVED`);
  doc.moveDown();
  const issuedAt = new Date();
  doc.text(`Issued At: ${issuedAt.toISOString()}`);
  doc.moveDown(2);

  doc.text('This is an electronically generated approval letter from the Oromia Science & Technology Office.');
  doc.moveDown(2);

  // Add a seal image placeholder (could be replaced with actual image in production)
  doc.rect(doc.x, doc.y, 120, 60).stroke();
  doc.text('OSTO Seal', doc.x + 10, doc.y + 20);

  doc.end();

  await new Promise((resolve) => writable.on('finish', resolve));
  const buffer = writable.getContents();

  // compute hash and signature (HMAC with server secret)
  const hash = crypto.createHash('sha256').update(buffer).digest('hex');
  const secret = process.env.PDF_HMAC_SECRET || (process.env.JWT_SECRET || 'replace_this_with_a_strong_secret');
  const signature = crypto.createHmac('sha256', secret).update(hash).digest('hex');

  return { buffer, hash, signature, issuedAt };
}

module.exports = { generateApprovalLetter };
