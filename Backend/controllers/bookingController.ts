import { NextFunction, Request, Response } from 'express';
import {
  cancelBooking as cancelBookingService,
  createBooking as createBookingService,
  listUserBookings,
} from '../services/bookingService';
import ServiceError from '../services/serviceError';

function handleError(error: unknown, res: Response, next: NextFunction): void {
  if (error instanceof ServiceError) {
    res.status(error.statusCode).json({ message: error.message });
    return;
  }
  next(error);
}

function getUserId(req: Request, res: Response): string | undefined {
  const userId = req.authUser?.id;
  if (!userId) {
    res.status(401).json({ message: 'Authentication required' });
    return undefined;
  }
  return userId;
}

export async function createBooking(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = getUserId(req, res);
  if (!userId) return;

  const body =
    req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
  try {
    const booking = await createBookingService(
      userId,
      body.eventId,
      body.tickets ?? body.seats,
    );
    res.status(201).json(booking);
  } catch (error) {
    handleError(error, res, next);
  }
}

export async function bookEvent(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = getUserId(req, res);
  if (!userId) return;
  const eventId = req.params.id;
  if (typeof eventId !== 'string') {
    res.status(400).json({ message: 'Invalid event id' });
    return;
  }

  const body =
    req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
  try {
    const booking = await createBookingService(userId, eventId, body.tickets);
    res.status(201).json(booking);
  } catch (error) {
    handleError(error, res, next);
  }
}

export async function getMyBookings(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = getUserId(req, res);
  if (!userId) return;

  try {
    const bookings = await listUserBookings(userId);
    res.status(200).json(bookings);
  } catch (error) {
    handleError(error, res, next);
  }
}

export async function cancelBooking(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = getUserId(req, res);
  if (!userId) return;

  const bookingId = req.params.id;
  if (typeof bookingId !== 'string') {
    res.status(400).json({ message: 'Invalid booking id' });
    return;
  }

  try {
    const booking = await cancelBookingService(userId, bookingId);
    res.status(200).json(booking);
  } catch (error) {
    handleError(error, res, next);
  }
}
