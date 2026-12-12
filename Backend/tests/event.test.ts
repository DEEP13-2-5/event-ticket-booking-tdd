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

const createUserAndToken = async (role: 'user' | 'admin', email: string) => {
  const res = await request(app).post('/api/auth/register').send({
    name: role === 'admin' ? 'Admin User' : 'Normal User',
    email,
    password: 'Password123!',
    role,
  });
  return res.body.token as string;
};

describe('Event Endpoints', () => {
  it('allows admin to create an event and initializes availableSeats to totalSeats', async () => {
    const adminToken = await createUserAndToken('admin', 'admin@example.com');

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Coldplay Live in Ahmedabad',
        description: 'Music of the Spheres World Tour',
        venue: 'Narendra Modi Stadium',
        date: '2027-01-25T19:00:00.000Z',
        price: 2500,
        totalSeats: 100,
      });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Coldplay Live in Ahmedabad');
    expect(res.body.availableSeats).toBe(100);
  });

  it('blocks non-admin users from creating events with 403', async () => {
    const userToken = await createUserAndToken('user', 'user@example.com');

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: 'Unauthorized Event',
        description: 'Should fail',
        venue: 'Surat',
        date: '2027-02-10T18:00:00.000Z',
        price: 500,
        totalSeats: 50,
      });

    expect(res.status).toBe(403);
  });

  it('lists and searches events by title or venue', async () => {
    const adminToken = await createUserAndToken('admin', 'admin2@example.com');

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Arijit Singh Live',
        description: 'Acoustic Night',
        venue: 'Surat Indoor Stadium',
        date: '2027-03-05T19:30:00.000Z',
        price: 1500,
        totalSeats: 80,
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Tech Summit',
        description: 'Developer Conference',
        venue: 'Mumbai BKC',
        date: '2027-03-12T10:00:00.000Z',
        price: 999,
        totalSeats: 200,
      });

    const res = await request(app)
      .get('/api/events?search=Surat')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].title).toBe('Arijit Singh Live');
  });

  it('allows admin to update and delete an event', async () => {
    const adminToken = await createUserAndToken('admin', 'admin3@example.com');

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Standup Comedy Night',
        description: 'Live show',
        venue: 'Ahmedabad',
        date: '2027-04-01T20:00:00.000Z',
        price: 799,
        totalSeats: 60,
      });

    const eventId = created.body._id;

    const updated = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: 999 });

    expect(updated.status).toBe(200);
    expect(updated.body.price).toBe(999);

    const deleted = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(deleted.status).toBe(200);
  });
});