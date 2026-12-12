import request from 'supertest';
import mongoose from 'mongoose';
import { describe, it, expect, beforeAll, afterEach, afterAll } from '@jest/globals';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

const registerAndToken = async (role: 'user' | 'admin', email: string) => {
  const res = await request(app).post('/api/auth/register').send({
    name: role === 'admin' ? 'Admin' : 'User',
    email,
    password: 'Password123!',
    role,
  });
  return res.body.token as string;
};

const seedEvent = async (adminToken: string, totalSeats: number) => {
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      title: 'Concurrency Concert',
      description: 'Limited capacity show',
      venue: 'Surat Arena',
      date: '2027-05-15T19:00:00.000Z',
      price: 1000,
      totalSeats,
    });
  return res.body._id as string;
};

describe('Booking Endpoints & Concurrency', () => {
  it('books seats for an authenticated user and decrements availableSeats', async () => {
    const adminToken = await registerAndToken('admin', 'admin@test.com');
    const userToken = await registerAndToken('user', 'user@test.com');
    const eventId = await seedEvent(adminToken, 10);

    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, seats: 3 });

    expect(res.status).toBe(201);
    expect(res.body.seats).toBe(3);
    expect(res.body.totalAmount).toBe(3000);
    expect(res.body.status).toBe('confirmed');

    const eventsRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsRes.body[0].availableSeats).toBe(7);
  });

  it('rejects booking when requested seats exceed availableSeats with 400', async () => {
    const adminToken = await registerAndToken('admin', 'admin2@test.com');
    const userToken = await registerAndToken('user', 'user2@test.com');
    const eventId = await seedEvent(adminToken, 2);

    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, seats: 3 });

    expect(res.status).toBe(400);
  });

  it('prevents overbooking under concurrent requests for the last remaining seat', async () => {
    const adminToken = await registerAndToken('admin', 'admin3@test.com');
    const user1Token = await registerAndToken('user', 'race1@test.com');
    const user2Token = await registerAndToken('user', 'race2@test.com');
    const eventId = await seedEvent(adminToken, 1);

    const [res1, res2] = await Promise.all([
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ eventId, seats: 1 }),
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ eventId, seats: 1 }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 400]);

    const eventsRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(eventsRes.body[0].availableSeats).toBe(0);
  });

  it('lists current user bookings via GET /api/bookings/my', async () => {
    const adminToken = await registerAndToken('admin', 'admin4@test.com');
    const userToken = await registerAndToken('user', 'user4@test.com');
    const eventId = await seedEvent(adminToken, 10);

    await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, seats: 2 });

    const res = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].seats).toBe(2);
  });

  it('cancels a booking and atomically restores availableSeats', async () => {
    const adminToken = await registerAndToken('admin', 'admin5@test.com');
    const userToken = await registerAndToken('user', 'user5@test.com');
    const eventId = await seedEvent(adminToken, 5);

    const bookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, seats: 2 });

    const bookingId = bookingRes.body._id;

    const cancelRes = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('cancelled');

    const eventsRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsRes.body[0].availableSeats).toBe(5);
  });
});