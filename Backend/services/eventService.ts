import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import Event, { eventCategories, EventCategory } from '../models/Event';
import ServiceError from './serviceError';

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ServiceError(400, 'Invalid event details');
  }
  return value as Record<string, unknown>;
}

function validateId(id: string): void {
  if (!mongoose.isValidObjectId(id)) {
    throw new ServiceError(400, 'Invalid event id');
  }
}

function isEventCategory(value: unknown): value is EventCategory {
  return typeof value === 'string' && eventCategories.includes(value as EventCategory);
}

function eventCodeFromInput(value: unknown): string {
  if (value === undefined) {
    return `EVT-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
  }
  if (!isNonEmptyString(value)) {
    throw new ServiceError(400, 'Event code must be a non-empty string');
  }
  return value.trim().toUpperCase();
}

function isDuplicateEventCode(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

function throwDuplicateCode(): never {
  throw new ServiceError(409, 'Event code already exists');
}

async function findEvent(id: string) {
  const event = await Event.findById(id);
  if (!event) throw new ServiceError(404, 'Event not found');
  return event;
}

function parseSearchDate(value: unknown, label: string, endOfDay = false): Date | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !value.trim()) {
    throw new ServiceError(400, `Invalid ${label}`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new ServiceError(400, `Invalid ${label}`);
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    date.setUTCHours(23, 59, 59, 999);
  }
  return date;
}

function parsePrice(value: unknown, label: string): number | undefined {
  if (value === undefined) return undefined;
  const price = typeof value === 'string' && value.trim() ? Number(value) : value;
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    throw new ServiceError(400, `Invalid ${label}`);
  }
  return price;
}

export async function createEvent(value: unknown) {
  const input = getObject(value);
  const name = input.name ?? input.title;
  const price = input.price ?? input.ticketPrice;
  const totalSeats = input.totalSeats ?? input.seats;
  const category = input.category ?? 'other';
  const eventCode = eventCodeFromInput(input.eventCode);

  if (
    !isNonEmptyString(name) ||
    !isNonEmptyString(input.venue) ||
    (input.description !== undefined && typeof input.description !== 'string') ||
    typeof input.date !== 'string' ||
    Number.isNaN(Date.parse(input.date)) ||
    typeof price !== 'number' ||
    !Number.isFinite(price) ||
    price < 0 ||
    typeof totalSeats !== 'number' ||
    !Number.isInteger(totalSeats) ||
    totalSeats < 1 ||
    !isEventCategory(category)
  ) {
    throw new ServiceError(400, 'Invalid event details');
  }

  if (await Event.exists({ eventCode })) throwDuplicateCode();

  try {
    return await Event.create({
      eventCode,
      title: name.trim(),
      description: typeof input.description === 'string' ? input.description.trim() : '',
      venue: input.venue.trim(),
      category,
      date: new Date(input.date),
      price,
      totalSeats,
      availableSeats: totalSeats,
    });
  } catch (error) {
    if (isDuplicateEventCode(error)) throwDuplicateCode();
    throw error;
  }
}

export async function listEvents(value: unknown = {}) {
  const input = getObject(value);
  const filters: Record<string, unknown>[] = [{ date: { $gte: new Date() } }];
  const broadSearch = typeof input.search === 'string' ? input.search.trim() : '';
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const venue = typeof input.venue === 'string' ? input.venue.trim() : '';
  const category = typeof input.category === 'string' ? input.category.trim() : '';

  if (broadSearch) {
    const pattern = escapeRegex(broadSearch);
    filters.push({
      $or: [
        { title: { $regex: pattern, $options: 'i' } },
        { venue: { $regex: pattern, $options: 'i' } },
      ],
    });
  }
  if (name) filters.push({ title: { $regex: escapeRegex(name), $options: 'i' } });
  if (venue) filters.push({ venue: { $regex: escapeRegex(venue), $options: 'i' } });
  if (category) {
    if (!isEventCategory(category)) throw new ServiceError(400, 'Invalid event category');
    filters.push({ category });
  }

  const startDate = parseSearchDate(input.startDate ?? input.dateFrom, 'start date');
  const endDate = parseSearchDate(input.endDate ?? input.dateTo, 'end date', true);
  if (startDate && endDate && startDate > endDate) {
    throw new ServiceError(400, 'Start date must be before end date');
  }
  if (startDate) filters.push({ date: { $gte: startDate } });
  if (endDate) filters.push({ date: { $lte: endDate } });

  const minPrice = parsePrice(input.minPrice, 'minimum price');
  const maxPrice = parsePrice(input.maxPrice, 'maximum price');
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new ServiceError(400, 'Minimum price must not exceed maximum price');
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceFilter: Record<string, number> = {};
    if (minPrice !== undefined) priceFilter.$gte = minPrice;
    if (maxPrice !== undefined) priceFilter.$lte = maxPrice;
    filters.push({ price: priceFilter });
  }

  return Event.find({ $and: filters }).sort({ date: 1 });
}

export async function getEvent(id: string) {
  validateId(id);
  return findEvent(id);
}

export async function updateEvent(id: string, value: unknown) {
  validateId(id);
  const input = getObject(value);
  const event = await findEvent(id);
  const updates: Record<string, unknown> = {};

  if ('name' in input || 'title' in input) {
    const name = input.name ?? input.title;
    if (!isNonEmptyString(name)) throw new ServiceError(400, 'Invalid event name');
    updates.title = name.trim();
  }
  if ('eventCode' in input) {
    const eventCode = eventCodeFromInput(input.eventCode);
    if (await Event.exists({ eventCode, _id: { $ne: id } })) throwDuplicateCode();
    updates.eventCode = eventCode;
  }
  if ('description' in input) {
    if (typeof input.description !== 'string') {
      throw new ServiceError(400, 'Invalid description');
    }
    updates.description = input.description.trim();
  }
  if ('venue' in input) {
    if (!isNonEmptyString(input.venue)) throw new ServiceError(400, 'Invalid venue');
    updates.venue = input.venue.trim();
  }
  if ('category' in input) {
    if (!isEventCategory(input.category)) throw new ServiceError(400, 'Invalid event category');
    updates.category = input.category;
  }
  if ('date' in input) {
    if (typeof input.date !== 'string' || Number.isNaN(Date.parse(input.date))) {
      throw new ServiceError(400, 'Invalid event date');
    }
    updates.date = new Date(input.date);
  }
  if ('price' in input || 'ticketPrice' in input) {
    const price = input.price ?? input.ticketPrice;
    if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
      throw new ServiceError(400, 'Invalid ticket price');
    }
    updates.price = price;
  }
  if ('totalSeats' in input || 'seats' in input) {
    const totalSeats = input.totalSeats ?? input.seats;
    const bookedSeats = event.totalSeats - event.availableSeats;
    if (
      typeof totalSeats !== 'number' ||
      !Number.isInteger(totalSeats) ||
      totalSeats < Math.max(1, bookedSeats)
    ) {
      throw new ServiceError(400, 'Invalid total seats');
    }
    event.availableSeats = totalSeats - bookedSeats;
    updates.totalSeats = totalSeats;
  }
  if (Object.keys(updates).length === 0) {
    throw new ServiceError(400, 'No event fields provided to update');
  }

  Object.assign(event, updates);
  try {
    return await event.save();
  } catch (error) {
    if (isDuplicateEventCode(error)) throwDuplicateCode();
    throw error;
  }
}

export async function addEventSeats(id: string, input: unknown) {
  validateId(id);
  const value = getObject(input);
  const seats = value.seats;
  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
    throw new ServiceError(400, 'Seats must be a positive whole number');
  }

  const event = await Event.findByIdAndUpdate(
    id,
    { $inc: { totalSeats: seats, availableSeats: seats } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!event) throw new ServiceError(404, 'Event not found');
  return event;
}

export async function deleteEvent(id: string) {
  validateId(id);
  const event = await Event.findByIdAndDelete(id);
  if (!event) throw new ServiceError(404, 'Event not found');
  return event;
}
