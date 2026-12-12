import 'dotenv/config';
import mongoose from 'mongoose';
import { connectToDatabase } from '../config/database';
import User from '../models/User';

function readArg(name: string): string | undefined {
  const flag = `--${name}`;
  const inline = process.argv.find((argument) => argument.startsWith(`${flag}=`));
  if (inline) return inline.slice(flag.length + 1);

  const index = process.argv.indexOf(flag);
  if (index !== -1 && process.argv[index + 1]) return process.argv[index + 1];
  return undefined;
}

async function main(): Promise<void> {
  const name = readArg('name') ?? process.env.ADMIN_NAME ?? 'Rang Admin';
  const email = readArg('email') ?? process.env.ADMIN_EMAIL;
  const password = readArg('password') ?? process.env.ADMIN_PASSWORD;

  if (!email?.trim() || !password) {
    console.error(
      'Usage: npm run create-admin -- --name "Rang Admin" --email admin@example.com --password "a-strong-password"',
    );
    process.exitCode = 1;
    return;
  }

  await connectToDatabase();
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    if (existing.role === 'admin') {
      console.log(`Admin already exists: ${existing.email}`);
    } else {
      await User.updateOne({ _id: existing._id }, { $set: { role: 'admin' } });
      console.log(`Promoted existing user to admin: ${existing.email}`);
    }
  } else {
    const admin = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'admin',
    });
    console.log(`Admin created: ${admin.email}`);
  }

  await mongoose.disconnect();
}

main().catch(async (error: unknown) => {
  console.error('Could not create the admin account:', error);
  await mongoose.disconnect().catch(() => undefined);
  process.exitCode = 1;
});
