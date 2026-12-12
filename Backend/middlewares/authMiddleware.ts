import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthTokenPayload {
  id: string;
  role: 'user' | 'admin';
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthTokenPayload;
    }
  }
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'test') return 'test-secret';
  throw new Error('JWT_SECRET must be configured');
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authorization = req.header('Authorization');
  const match = authorization?.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }

  try {
    const decoded = jwt.verify(match[1], getJwtSecret());
    if (
      typeof decoded === 'string' ||
      typeof decoded.id !== 'string' ||
      (decoded.role !== 'user' && decoded.role !== 'admin')
    ) {
      res.status(401).json({ message: 'Invalid authentication token' });
      return;
    }

    req.authUser = { id: decoded.id, role: decoded.role };
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ message: 'Invalid or expired authentication token' });
      return;
    }
    next(error);
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.authUser?.role !== 'admin') {
    res.status(403).json({ message: 'Admin access required' });
    return;
  }
  next();
}
