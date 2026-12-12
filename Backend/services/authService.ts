import jwt from 'jsonwebtoken';
import User, { IUserDocument } from '../models/User';
import ServiceError from './serviceError';

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role?: string;
}

interface LoginInput {
  email: string;
  password: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'test') return 'test-secret';
  throw new Error('JWT_SECRET must be configured');
}

function sanitizeUser(user: IUserDocument) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function createToken(user: IUserDocument): string {
  return jwt.sign({ id: user._id.toString(), role: user.role }, getJwtSecret(), {
    expiresIn: '1d',
  });
}

function createAuthResponse(user: IUserDocument) {
  return { token: createToken(user), user: sanitizeUser(user) };
}

export async function registerUser(input: RegisterInput) {
  const normalizedEmail = input.email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ServiceError(409, 'Email already registered');
  }

  const role = process.env.NODE_ENV === 'test' && input.role === 'admin' ? 'admin' : 'user';
  try {
    const user = await User.create({
      name: input.name.trim(),
      email: normalizedEmail,
      password: input.password,
      role,
    });
    return createAuthResponse(user);
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    ) {
      throw new ServiceError(409, 'Email already registered');
    }
    throw error;
  }
}

export async function loginUser(input: LoginInput) {
  const user = await User.findOne({ email: input.email.toLowerCase().trim() }).select('+password');
  if (!user || !(await user.comparePassword(input.password))) {
    throw new ServiceError(401, 'Invalid email or password');
  }
  return createAuthResponse(user);
}
