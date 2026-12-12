import request from 'supertest';
import mongoose from 'mongoose';
import '@jest/globals';
import { describe, it, expect, beforeAll, afterEach, afterAll } from '@jest/globals';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create({
    binary: { version: '8.0.4' },
});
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
  await mongoServer.stop();
});

describe('Auth Endpoints', () => {
  it('registers a new user and returns 201 with JWT and sanitized user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Deep Bodani',
      email: 'deep@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('deep@example.com');
    expect(res.body.user.role).toBe('user');
    expect(res.body.user.password).toBeUndefined();
  });

  it('rejects duplicate email on register with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Deep Bodani',
      email: 'deep@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      email: 'deep@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(409);
  });

  it('logs in a registered user and returns 200 with JWT', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Deep Bodani',
      email: 'deep@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'deep@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('deep@example.com');
  });

  it('rejects invalid login password with 401', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Deep Bodani',
      email: 'deep@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'deep@example.com',
      password: 'WrongPassword!',
    });

    expect(res.status).toBe(401);
  });
});

