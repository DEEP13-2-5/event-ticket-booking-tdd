import request from 'supertest';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll, describe, expect, it } from '@jest/globals';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app';
import Event from '../models/Event';
import Booking from '../models/Booking';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  for (const collection of Object.values(mongoose.connection.collections)) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

async function register(role: 'user' | 'admin', email: string): Promise<string> {
  const response = await request(app).post('/api/auth/register').send({
    name: role === 'admin' ? 'Admin' : 'Ticket Buyer',
    email,
    password: 'Password123!',
    role,
  });
  return response.body.token as string;
}

async function createEvent(
  token: string,
  options: {
    eventCode: string;
    name?: string;
    venue?: string;
    category?: string;
    date?: string;
    price?: number;
    seats?: number;
  },
) {
  return request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send({
      eventCode: options.eventCode,
      name: options.name ?? 'Jazz Evening',
      venue: options.venue ?? 'Surat Arena',
      category: options.category ?? 'concert',
      date: options.date ?? '2027-05-15T19:00:00.000Z',
      price: options.price ?? 1000,
      totalSeats: options.seats ?? 10,
    });
}

describe('Event Ticket Booking kata requirements', () => {
  it('creates events with unique codes, names and categories', async () => {
    const adminToken = await register('admin', 'codes-admin@example.com');
    const created = await createEvent(adminToken, { eventCode: 'JAZZ-001' });

    expect(created.status).toBe(201);
    expect(created.body.eventCode).toBe('JAZZ-001');
    expect(created.body.name).toBe('Jazz Evening');
    expect(created.body.category).toBe('concert');

    const duplicate = await createEvent(adminToken, {
      eventCode: 'JAZZ-001',
      name: 'Another Jazz Evening',
    });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.message).toMatch(/event code/i);
  });

  it('lists only upcoming events and searches by category, date and price', async () => {
    const adminToken = await register('admin', 'search-admin@example.com');
    await createEvent(adminToken, {
      eventCode: 'JAZZ-002',
      name: 'Jazz Evening',
      category: 'concert',
      price: 1200,
      date: '2027-05-15T19:00:00.000Z',
    });
    await createEvent(adminToken, {
      eventCode: 'TECH-002',
      name: 'Tech Summit',
      venue: 'Mumbai BKC',
      category: 'conference',
      price: 500,
      date: '2027-05-16T19:00:00.000Z',
    });
    await createEvent(adminToken, {
      eventCode: 'PAST-002',
      name: 'Past Show',
      date: '2020-05-15T19:00:00.000Z',
    });

    const upcoming = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(upcoming.status).toBe(200);
    expect(upcoming.body.map((event: { name: string }) => event.name)).not.toContain('Past Show');

    const search = await request(app).get(
      '/api/events/search?name=Jazz&category=concert&startDate=2027-05-01&endDate=2027-05-31&minPrice=1000&maxPrice=1500',
    ).set('Authorization', `Bearer ${adminToken}`);
    expect(search.status).toBe(200);
    expect(search.body).toHaveLength(1);
    expect(search.body[0].eventCode).toBe('JAZZ-002');

    const venueSearch = await request(app)
      .get('/api/events/search?venue=Mumbai%20BKC')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(venueSearch.status).toBe(200);
    expect(venueSearch.body).toHaveLength(1);
    expect(venueSearch.body[0].eventCode).toBe('TECH-002');
  });

  it('updates events with PUT and rejects a duplicate event code', async () => {
    const adminToken = await register('admin', 'update-admin@example.com');
    const first = await createEvent(adminToken, { eventCode: 'UPDATE-001' });
    const second = await createEvent(adminToken, { eventCode: 'UPDATE-002' });

    const duplicateCode = await request(app)
      .put(`/api/events/${second.body._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'UPDATE-001' });
    expect(duplicateCode.status).toBe(409);
    expect(duplicateCode.body.message).toMatch(/event code/i);

    const updated = await request(app)
      .put(`/api/events/${first.body._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Jazz Evening', category: 'theatre' });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe('Updated Jazz Evening');
    expect(updated.body.category).toBe('theatre');
  });

  it('allows admins to add seats and denies regular users', async () => {
    const adminToken = await register('admin', 'seats-admin@example.com');
    const userToken = await register('user', 'seats-user@example.com');
    const event = await createEvent(adminToken, { eventCode: 'SEATS-001', seats: 10 });

    const forbidden = await request(app)
      .post(`/api/events/${event.body._id}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 5 });
    expect(forbidden.status).toBe(403);

    const added = await request(app)
      .post(`/api/events/${event.body._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });
    expect(added.status).toBe(200);
    expect(added.body.totalSeats).toBe(15);
    expect(added.body.availableSeats).toBe(15);
  });

  it('books and cancels tickets through the required routes', async () => {
    const adminToken = await register('admin', 'book-admin@example.com');
    const userToken = await register('user', 'book-user@example.com');
    const anotherUserToken = await register('user', 'book-other@example.com');
    const event = await createEvent(adminToken, { eventCode: 'BOOK-001', seats: 10 });

    const booking = await request(app)
      .post(`/api/events/${event.body._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });
    expect(booking.status).toBe(201);
    expect(booking.body.tickets).toBe(3);
    expect(booking.body.totalAmount).toBe(3000);
    expect(booking.body.createdAt).toBeDefined();
    expect(booking.body.bookedAt).toBeDefined();

    const mine = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(mine.status).toBe(200);
    expect(mine.body).toHaveLength(1);

    const otherUserCancellation = await request(app)
      .post(`/api/bookings/${booking.body._id}/cancel`)
      .set('Authorization', `Bearer ${anotherUserToken}`);
    expect(otherUserCancellation.status).toBe(404);

    const cancelled = await request(app)
      .post(`/api/bookings/${booking.body._id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.status).toBe('cancelled');

    const duplicateCancel = await request(app)
      .post(`/api/bookings/${booking.body._id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(duplicateCancel.status).toBe(409);

    const updatedEvent = await Event.findById(event.body._id);
    expect(updatedEvent?.availableSeats).toBe(10);
  });

  it('rejects invalid ticket counts without changing available seats', async () => {
    const adminToken = await register('admin', 'invalid-admin@example.com');
    const userToken = await register('user', 'invalid-user@example.com');
    const event = await createEvent(adminToken, { eventCode: 'INVALID-001', seats: 4 });

    for (const tickets of [0, -1, 1.5, 5, '2']) {
      const response = await request(app)
        .post(`/api/events/${event.body._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets });
      expect(response.status).toBe(400);
    }

    expect((await Event.findById(event.body._id))?.availableSeats).toBe(4);
  });

  it('rejects bookings for past events and cancellation after the event starts', async () => {
    const adminToken = await register('admin', 'past-admin@example.com');
    const userToken = await register('user', 'past-user@example.com');
    const pastEvent = await createEvent(adminToken, {
      eventCode: 'PAST-BOOK-001',
      date: '2020-05-15T19:00:00.000Z',
      seats: 4,
    });

    const pastBooking = await request(app)
      .post(`/api/events/${pastEvent.body._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(pastBooking.status).toBe(400);
    expect((await Event.findById(pastEvent.body._id))?.availableSeats).toBe(4);

    const upcomingEvent = await createEvent(adminToken, { eventCode: 'CANCEL-001', seats: 4 });
    const booking = await request(app)
      .post(`/api/events/${upcomingEvent.body._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(booking.status).toBe(201);

    await Event.updateOne({ _id: upcomingEvent.body._id }, { $set: { date: new Date('2020-05-15') } });
    const cancellation = await request(app)
      .post(`/api/bookings/${booking.body._id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancellation.status).toBe(400);
    expect((await Booking.findById(booking.body._id))?.status).toBe('confirmed');
    expect((await Event.findById(upcomingEvent.body._id))?.availableSeats).toBe(3);
  });
});
