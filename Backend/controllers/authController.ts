import { NextFunction, Request, Response } from 'express';
import { loginUser, registerUser } from '../services/authService';
import ServiceError from '../services/serviceError';

function handleError(error: unknown, res: Response, next: NextFunction): void {
  if (error instanceof ServiceError) {
    res.status(error.statusCode).json({ message: error.message });
    return;
  }
  next(error);
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { name, email, password, role } = (req.body ?? {}) as {
    name?: string;
    email?: string;
    password?: string;
    role?: string;
  };

  if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !name.trim() ||
    !email.trim() ||
    !password
  ) {
    res.status(400).json({ message: 'Name, email and password are required' });
    return;
  }

  try {
    const result = await registerUser({ name, email, password, role });
    res.status(201).json(result);
  } catch (error) {
    handleError(error, res, next);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { email, password } = (req.body ?? {}) as { email?: string; password?: string };

  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    res.status(400).json({ message: 'Email and password are required' });
    return;
  }

  try {
    const result = await loginUser({ email, password });
    res.status(200).json(result);
  } catch (error) {
    handleError(error, res, next);
  }
}
