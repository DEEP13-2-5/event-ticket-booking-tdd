import { NextFunction, Request, Response } from 'express';
import {
  addEventSeats as addEventSeatsService,
  createEvent as createEventService,
  deleteEvent as deleteEventService,
  getEvent as getEventService,
  listEvents as listEventsService,
  updateEvent as updateEventService,
} from '../services/eventService';
import ServiceError from '../services/serviceError';

function handleError(error: unknown, res: Response, next: NextFunction): void {
  if (error instanceof ServiceError) {
    res.status(error.statusCode).json({ message: error.message });
    return;
  }
  next(error);
}

function getEventId(req: Request, res: Response): string | undefined {
  const { id } = req.params;
  if (typeof id !== 'string') {
    res.status(400).json({ message: 'Invalid event id' });
    return undefined;
  }
  return id;
}

export async function createEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const event = await createEventService(req.body);
    res.status(201).json(event);
  } catch (error) {
    handleError(error, res, next);
  }
}

export async function listEvents(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const events = await listEventsService(req.query);
    res.status(200).json(events);
  } catch (error) {
    handleError(error, res, next);
  }
}

export async function addEventSeats(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const id = getEventId(req, res);
  if (!id) return;
  try {
    const event = await addEventSeatsService(id, req.body);
    res.status(200).json(event);
  } catch (error) {
    handleError(error, res, next);
  }
}

export async function getEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
  const id = getEventId(req, res);
  if (!id) return;
  try {
    const event = await getEventService(id);
    res.status(200).json(event);
  } catch (error) {
    handleError(error, res, next);
  }
}

export async function updateEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
  const id = getEventId(req, res);
  if (!id) return;
  try {
    const event = await updateEventService(id, req.body);
    res.status(200).json(event);
  } catch (error) {
    handleError(error, res, next);
  }
}

export async function deleteEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
  const id = getEventId(req, res);
  if (!id) return;
  try {
    await deleteEventService(id);
    res.status(200).json({ message: 'Event deleted successfully' });
  } catch (error) {
    handleError(error, res, next);
  }
}
