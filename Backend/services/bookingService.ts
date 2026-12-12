import mongoose from 'mongoose';
import Booking from '../models/Booking';
import Event from '../models/Event';
import ServiceError from './serviceError';

function validateId(id: string, label: string): void {
  if (!mongoose.isValidObjectId(id)) {
    throw new ServiceError(400, `Invalid ${label} id`);
  }
}

function validateTickets(tickets: unknown): tickets is number {
  return typeof tickets === 'number' && Number.isSafeInteger(tickets) && tickets >= 1;
}

export async function createBooking(userId: string, eventId: unknown, tickets: unknown) {
  if (typeof eventId !== 'string' || !validateTickets(tickets)) {
    throw new ServiceError(400, 'A valid event id and positive whole ticket count are required');
  }
  validateId(eventId, 'event');

  const event = await Event.findOneAndUpdate(
    {
      _id: eventId,
      date: { $gt: new Date() },
      availableSeats: { $gte: tickets },
    },
    { $inc: { availableSeats: -tickets } },
    { returnDocument: 'after' },
  );
  if (!event) {
    const existingEvent = await Event.findById(eventId);
    if (!existingEvent) throw new ServiceError(404, 'Event not found');
    if (existingEvent.date <= new Date()) {
      throw new ServiceError(400, 'Past events cannot be booked');
    }
    throw new ServiceError(400, 'Requested tickets exceed available seats');
  }

  const totalAmount = event.price * tickets;
  if (!Number.isFinite(totalAmount)) {
    await Event.updateOne({ _id: event._id }, { $inc: { availableSeats: tickets } });
    throw new ServiceError(400, 'Booking total is outside the supported range');
  }

  try {
    return await Booking.create({
      user: userId,
      event: event._id,
      tickets,
      totalAmount,
      status: 'confirmed',
    });
  } catch (error) {
    try {
      await Event.updateOne({ _id: event._id }, { $inc: { availableSeats: tickets } });
    } catch (restoreError) {
      throw new AggregateError(
        [error, restoreError],
        'Booking creation failed and reserved seats could not be restored',
      );
    }
    throw error;
  }
}

export async function listUserBookings(userId: string) {
  return Booking.find({ user: userId }).sort({ createdAt: -1 });
}

export async function cancelBooking(userId: string, bookingId: string) {
  validateId(bookingId, 'booking');

  const existingBooking = await Booking.findOne({ _id: bookingId, user: userId });
  if (!existingBooking) throw new ServiceError(404, 'Booking not found');
  if (existingBooking.status !== 'confirmed') {
    throw new ServiceError(409, 'Booking is already cancelled');
  }

  const event = await Event.findById(existingBooking.event);
  if (!event) throw new ServiceError(404, 'Event not found');
  if (event.date <= new Date()) {
    throw new ServiceError(400, 'Bookings cannot be cancelled after the event starts');
  }

  const booking = await Booking.findOneAndUpdate(
    { _id: bookingId, user: userId, status: 'confirmed' },
    { $set: { status: 'cancelled' } },
    { returnDocument: 'after' },
  );
  if (!booking) throw new ServiceError(409, 'Booking is already cancelled');

  try {
    const restoration = await Event.updateOne(
      { _id: booking.event, date: { $gt: new Date() } },
      { $inc: { availableSeats: booking.tickets } },
    );
    if (restoration.matchedCount !== 1) {
      throw new ServiceError(400, 'Bookings cannot be cancelled after the event starts');
    }
  } catch (error) {
    try {
      await Booking.updateOne(
        { _id: booking._id, status: 'cancelled' },
        { $set: { status: 'confirmed' } },
      );
    } catch (restoreError) {
      throw new AggregateError(
        [error, restoreError],
        'Seat restoration failed and booking status could not be reverted',
      );
    }
    throw error;
  }

  return booking;
}
