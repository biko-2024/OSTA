const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const os = require('os');
const path = require('path');

const app = require('../src/index');
const User = require('../src/models/user');
const University = require('../src/models/university');
const Application = require('../src/models/application');

const TEST_DB = process.env.MONGO_URI_TEST || 'mongodb://localhost:27017/osto_internships_test';

jest.setTimeout(20000);

describe('End-to-end flow', () => {
  let server;

  beforeAll(async () => {
    await mongoose.connect(TEST_DB, { useNewUrlParser: true, useUnifiedTopology: true });
    // ensure empty
    await mongoose.connection.db.dropDatabase();
  });

  afterAll(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  });

  test('create -> upload -> submit -> approve -> generate -> verify -> persisted', async () => {
    // seed minimal data
    const uni = new University({ name: 'Test Uni', contactEmail: 'test@uni', contactPhone: '+251900', verified: true });
    await uni.save();

    const salt = await bcrypt.hash('studentpass', 10);
    const student = new User({ name: 'Student', email: 'student@test', passwordHash: salt, role: 'student', universityId: uni._id });
    await student.save();

    const salt2 = await bcrypt.hash('ostopass', 10);
    const osto = new User({ name: 'OSTO', email: 'osto@test', passwordHash: salt2, role: 'osto' });
    await osto.save();

    // login student
    const loginStudent = await request(app).post('/auth/login').send({ email: 'student@test', password: 'studentpass' });
    expect(loginStudent.status).toBe(200);
    const studentToken = loginStudent.body.token;

    // create application
    const createRes = await request(app).post('/applications').set('Authorization', `Bearer ${studentToken}`).send({ universityId: uni._id.toString(), department: 'CS', title: 'Test App', startDateRequested: '2025-09-01', endDateRequested: '2025-10-01' });
    expect(createRes.status).toBe(200);
    const appId = createRes.body.application._id;

    // create a sample file
    const tmpFile = path.join(os.tmpdir(), `sample-${Date.now()}.txt`);
    fs.writeFileSync(tmpFile, 'hello world');

    // upload document
    const uploadRes = await request(app).post(`/applications/${appId}/documents`).set('Authorization', `Bearer ${studentToken}`).attach('file', tmpFile);
    expect(uploadRes.status).toBe(200);

    // submit
    const submitRes = await request(app).post(`/applications/${appId}/submit`).set('Authorization', `Bearer ${studentToken}`);
    expect(submitRes.status).toBe(200);

    // login osto
    const loginOsto = await request(app).post('/auth/login').send({ email: 'osto@test', password: 'ostopass' });
    expect(loginOsto.status).toBe(200);
    const ostoToken = loginOsto.body.token;

    // approve
    const decisionRes = await request(app).post(`/applications/${appId}/decision`).set('Authorization', `Bearer ${ostoToken}`).send({ action: 'approve', comment: 'ok' });
    expect(decisionRes.status).toBe(200);

    // get letter (student)
    const letterRes = await request(app).get(`/applications/${appId}/letter`).set('Authorization', `Bearer ${studentToken}`);
    expect(letterRes.status).toBe(200);
    expect(letterRes.headers['x-pdf-hash']).toBeDefined();
    expect(letterRes.headers['x-pdf-signature']).toBeDefined();

    // write pdf to tmp file
    const pdfTmp = path.join(os.tmpdir(), `letter-${Date.now()}.pdf`);
    fs.writeFileSync(pdfTmp, letterRes.body);

    // verify (osto) - attach file and applicationId
    const verifyReq = request(app).post('/verify/pdf').set('Authorization', `Bearer ${ostoToken}`);
    verifyReq.attach('file', pdfTmp);
    verifyReq.field('hash', letterRes.headers['x-pdf-hash']);
    verifyReq.field('signature', letterRes.headers['x-pdf-signature']);
    verifyReq.field('applicationId', appId);
    const verifyRes = await verifyReq;
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.validHash).toBe(true);
    expect(verifyRes.body.validSignature).toBe(true);
    expect(verifyRes.body.savedToApplication).toBe(appId);

    // fetch application and assert persistence
    const appRec = await Application.findById(appId);
    expect(appRec.pdfRecords && appRec.pdfRecords.length).toBeGreaterThanOrEqual(1);
    expect(appRec.pdfVerifications && appRec.pdfVerifications.length).toBeGreaterThanOrEqual(1);

    // cleanup temp files
    try { fs.unlinkSync(tmpFile); } catch(e) {}
    try { fs.unlinkSync(pdfTmp); } catch(e) {}
  });
});
