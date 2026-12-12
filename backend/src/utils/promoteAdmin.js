import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import User from '../models/User.js';
import dns from 'node:dns';

dns.setServers(['8.8.8.8', '8.8.4.4']);
const promoteUserToAdmin = async () => {
  const emailArg = process.argv[2]?.trim().toLowerCase();

  if (!emailArg) {
    console.error('Usage: npm run promote-admin -- <user-email>');
    process.exit(1);
  }

  if (!process.env.MONGO_URI?.trim()) {
    console.error('MONGO_URI is required in backend/.env to connect to the database.');
    process.exit(1);
  }

  try {
    await connectDatabase();

    const user = await User.findOne({ email: emailArg });
    if (!user) {
      console.error(`No user found with email: ${emailArg}`);
      process.exitCode = 1;
      return;
    }

    if (user.role === 'admin') {
      console.log(`User ${user.email} already has the admin role.`);
      return;
    }

    user.role = 'admin';
    await user.save();
    console.log(`Promoted user ${user.email} to admin.`);
  } catch (error) {
    console.error('Failed to promote user:', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
};

promoteUserToAdmin();
