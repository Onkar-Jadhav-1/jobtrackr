import { connectDB, disconnectDB } from '../src/config/db.js';
import JobApplication from '../src/models/JobApplication.js';
import User from '../src/models/User.js';

const DEMO_USER = { name: 'Demo User', email: 'demo@jobtrackr.dev', password: 'demo1234' };

const daysFromNow = (days) => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
};

const applications = [
  { company: 'Frigga Cloud Labs', role: 'Software Developer Intern', status: 'interview', location: 'Bengaluru', workMode: 'hybrid', appliedOn: daysFromNow(-10), followUpOn: daysFromNow(2), notes: 'Technical assessment submitted. Prepare for the walkthrough.' },
  { company: 'Atlassian', role: 'Graduate Software Engineer', status: 'applied', location: 'Remote', workMode: 'remote', appliedOn: daysFromNow(-6), followUpOn: daysFromNow(5) },
  { company: 'Razorpay', role: 'Backend Intern', status: 'applied', location: 'Bengaluru', workMode: 'onsite', appliedOn: daysFromNow(-20), followUpOn: daysFromNow(-3), notes: 'No response yet - follow up with recruiter.' },
  { company: 'Postman', role: 'Frontend Engineer Intern', status: 'offer', location: 'Bengaluru', workMode: 'hybrid', appliedOn: daysFromNow(-30) },
  { company: 'Zoho', role: 'Member Technical Staff', status: 'rejected', location: 'Chennai', workMode: 'onsite', appliedOn: daysFromNow(-40) },
  { company: 'Freshworks', role: 'SDE Intern', status: 'wishlist', location: 'Chennai', workMode: 'hybrid', jobUrl: 'https://www.freshworks.com/company/careers/' },
  { company: 'BrowserStack', role: 'Full Stack Intern', status: 'interview', location: 'Mumbai', workMode: 'onsite', appliedOn: daysFromNow(-12), followUpOn: daysFromNow(1) },
  { company: 'Swiggy', role: 'Software Engineer Intern', status: 'applied', location: 'Bengaluru', workMode: 'onsite', appliedOn: daysFromNow(-2), followUpOn: daysFromNow(10) },
];

async function seed() {
  await connectDB();

  const existing = await User.findOne({ email: DEMO_USER.email });
  if (existing) {
    await JobApplication.deleteMany({ user: existing._id });
    await existing.deleteOne();
  }

  const user = await User.create(DEMO_USER);
  await JobApplication.insertMany(
    applications.map((app) => ({ ...app, user: user._id, statusHistory: [{ status: app.status }] })),
  );

  console.log(`Seeded ${applications.length} applications.`);
  console.log(`Log in with ${DEMO_USER.email} / ${DEMO_USER.password}`);
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
