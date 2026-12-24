require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/user');
const University = require('../src/models/university');

async function seed() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/osto_internships';
  await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to', mongoUri);

  // Clean up
  await User.deleteMany({});
  await University.deleteMany({});

  const uni = new University({ name: 'Oromia Technical University', contactEmail: 'info@oru.edu', contactPhone: '+251900000000', verified: true });
  await uni.save();

  const saltRounds = 12;
  const p1 = await bcrypt.hash('studentpass', saltRounds);
  const student = new User({ name: 'Test Student', email: 'student@example.com', passwordHash: p1, role: 'student', universityId: uni._id, phone: '+251911000111' });
  await student.save();

  const p2 = await bcrypt.hash('uniadminpass', saltRounds);
  const ustaff = new User({ name: 'University Staff', email: 'uni@example.com', passwordHash: p2, role: 'university', universityId: uni._id, phone: '+251911000222' });
  await ustaff.save();

  const p3 = await bcrypt.hash('ostopass', saltRounds);
  const osto = new User({ name: 'OST Officer', email: 'osto@example.com', passwordHash: p3, role: 'osto', phone: '+251911000333' });
  await osto.save();

  const p4 = await bcrypt.hash('adminpass', saltRounds);
  const admin = new User({ name: 'Admin User', email: 'admin@example.com', passwordHash: p4, role: 'admin', phone: '+251911000444' });
  await admin.save();

  console.log('Seeded:');
  console.log(' University:', uni);
  console.log(' Users:');
  console.log('  student: student@example.com / studentpass');
  console.log('  university staff: uni@example.com / uniadminpass');
  console.log('  osto officer: osto@example.com / ostopass');
  console.log('  admin: admin@example.com / adminpass');

  await mongoose.disconnect();
  console.log('Disconnected.');
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
