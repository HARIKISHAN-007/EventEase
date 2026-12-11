import mongoose from 'mongoose';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import User from '../models/User.js';
import Event from '../models/Event.js';
import Booking from '../models/Booking.js';
import {
  connectTestDatabase,
  clearTestDatabase,
  closeTestDatabase,
} from './testDb.js';

const TEST_JWT_SECRET = 'eventease-isolated-event-test-secret';

const validEventPayload = (overrides = {}) => ({
  title: 'Cloud Native Summit',
  description: 'Full-day conference on distributed systems and containers.',
  category: 'Technology',
  venue: 'Convention Hall A',
  city: 'Bengaluru',
  eventDate: '2026-12-25T09:00:00.000Z',
  startTime: '09:00 AM',
  ticketPrice: 75,
  totalTickets: 120,
  ...overrides,
});

describe('Event Management API (/api/events)', () => {
  const originalJwtSecret = process.env.JWT_SECRET;
  let adminUser;
  let normalUser;
  let adminToken;
  let userToken;

  beforeAll(async () => {
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    await connectTestDatabase();
    await Promise.all([User.init(), Event.init(), Booking.init()]);
  });

  beforeEach(async () => {
    adminUser = await User.create({
      name: 'Admin Manager',
      email: 'admin.events@example.com',
      password: 'Password123',
      role: 'admin',
    });

    normalUser = await User.create({
      name: 'Standard Member',
      email: 'user.events@example.com',
      password: 'Password123',
      role: 'user',
    });

    adminToken = jwt.sign(
      { id: adminUser._id.toString(), role: adminUser.role },
      TEST_JWT_SECRET,
      { expiresIn: '1h' }
    );

    userToken = jwt.sign(
      { id: normalUser._id.toString(), role: normalUser.role },
      TEST_JWT_SECRET,
      { expiresIn: '1h' }
    );
  });

  afterEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event and initializes availableTickets to totalTickets', async () => {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload({ availableTickets: 10 }));

      expect(response.statusCode).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.event.title).toBe('Cloud Native Summit');
      expect(response.body.event.totalTickets).toBe(120);
      expect(response.body.event.availableTickets).toBe(120);
      expect(response.body.event.status).toBe('upcoming');
    });

    it('rejects event creation by a normal user with 403', async () => {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(validEventPayload());

      expect(response.statusCode).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it('rejects event creation by an unauthenticated user with 401', async () => {
      const response = await request(app)
        .post('/api/events')
        .send(validEventPayload());

      expect(response.statusCode).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('rejects invalid event data', async () => {
      const missingFields = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ title: 'Incomplete Event' });

      expect(missingFields.statusCode).toBe(400);

      const invalidDate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload({ eventDate: 'not-a-valid-date' }));

      expect(invalidDate.statusCode).toBe(400);
    });

    it('rejects negative ticket price', async () => {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload({ ticketPrice: -25 }));

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('non-negative');
    });

    it('rejects invalid ticket capacity', async () => {
      const zeroTickets = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload({ totalTickets: 0 }));
      expect(zeroTickets.statusCode).toBe(400);

      const decimalTickets = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload({ totalTickets: 10.5 }));
      expect(decimalTickets.statusCode).toBe(400);
    });
  });

  describe('GET /api/events & GET /api/events/:id', () => {
    beforeEach(async () => {
      await Event.create([
        validEventPayload({
          title: 'React Architecture Workshop',
          category: 'Technology',
          city: 'Bengaluru',
          eventDate: new Date('2026-12-20T10:00:00.000Z'),
          status: 'upcoming',
          availableTickets: 120,
        }),
        validEventPayload({
          title: 'Jazz Night Live',
          category: 'Music',
          city: 'Mumbai',
          eventDate: new Date('2026-12-22T19:00:00.000Z'),
          status: 'upcoming',
          availableTickets: 120,
        }),
        validEventPayload({
          title: 'Autumn Design Meetup',
          category: 'Design',
          city: 'Bengaluru',
          eventDate: new Date('2026-11-15T14:00:00.000Z'),
          status: 'completed',
          availableTickets: 120,
        }),
      ]);
    });

    it('allows public users to retrieve events', async () => {
      const response = await request(app).get('/api/events');

      expect(response.statusCode).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.events).toHaveLength(3);
      expect(response.body.totalEvents).toBe(3);
      expect(response.body.currentPage).toBe(1);
    });

    it('supports search and filtering by title, category, city, date, and status', async () => {
      const byTitle = await request(app).get('/api/events?search=Jazz');
      expect(byTitle.statusCode).toBe(200);
      expect(byTitle.body.events).toHaveLength(1);
      expect(byTitle.body.events[0].title).toBe('Jazz Night Live');

      const byCategoryAndCity = await request(app).get(
        '/api/events?category=Technology&city=Bengaluru'
      );
      expect(byCategoryAndCity.statusCode).toBe(200);
      expect(byCategoryAndCity.body.events).toHaveLength(1);
      expect(byCategoryAndCity.body.events[0].title).toBe('React Architecture Workshop');

      const byDate = await request(app).get('/api/events?date=2026-12-22');
      expect(byDate.statusCode).toBe(200);
      expect(byDate.body.events).toHaveLength(1);
      expect(byDate.body.events[0].title).toBe('Jazz Night Live');

      const byStatus = await request(app).get('/api/events?status=completed');
      expect(byStatus.statusCode).toBe(200);
      expect(byStatus.body.events).toHaveLength(1);
      expect(byStatus.body.events[0].title).toBe('Autumn Design Meetup');
    });

    it('supports pagination metadata and slicing', async () => {
      const page1 = await request(app).get('/api/events?page=1&limit=2');
      expect(page1.statusCode).toBe(200);
      expect(page1.body.events).toHaveLength(2);
      expect(page1.body.currentPage).toBe(1);
      expect(page1.body.totalPages).toBe(2);
      expect(page1.body.totalEvents).toBe(3);

      const page2 = await request(app).get('/api/events?page=2&limit=2');
      expect(page2.statusCode).toBe(200);
      expect(page2.body.events).toHaveLength(1);
      expect(page2.body.currentPage).toBe(2);
    });

    it('allows public users to retrieve individual event details', async () => {
      const created = await Event.create(
        validEventPayload({ title: 'Single Lookup Event', availableTickets: 120 })
      );

      const response = await request(app).get(`/api/events/${created._id}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.event.title).toBe('Single Lookup Event');
    });

    it('returns 404 for invalid or non-existent event ID', async () => {
      const invalidIdRes = await request(app).get('/api/events/not-a-valid-object-id');
      expect(invalidIdRes.statusCode).toBe(404);

      const missingId = new mongoose.Types.ObjectId();
      const missingIdRes = await request(app).get(`/api/events/${missingId}`);
      expect(missingIdRes.statusCode).toBe(404);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('allows admin to update an event and protects reserved ticket counts', async () => {
      const event = await Event.create({
        ...validEventPayload(),
        totalTickets: 100,
        availableTickets: 70, // 30 reserved
      });

      const validUpdate = await request(app)
        .put(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Updated Cloud Summit',
          totalTickets: 120,
          availableTickets: 120, // should be ignored; recalculated as 120 - 30 = 90
        });

      expect(validUpdate.statusCode).toBe(200);
      expect(validUpdate.body.event.title).toBe('Updated Cloud Summit');
      expect(validUpdate.body.event.totalTickets).toBe(120);
      expect(validUpdate.body.event.availableTickets).toBe(90);

      const invalidCapacityUpdate = await request(app)
        .put(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalTickets: 20 });

      expect(invalidCapacityUpdate.statusCode).toBe(400);
      expect(invalidCapacityUpdate.body.message).toContain('reserved tickets');

      const userUpdate = await request(app)
        .put(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ title: 'Unauthorized Update' });
      expect(userUpdate.statusCode).toBe(403);
    });
  });

  describe('GET /api/events Filter Validation', () => {
    it('rejects invalid status and date query filters with 400', async () => {
      const invalidStatus = await request(app).get('/api/events?status=archived');
      expect(invalidStatus.statusCode).toBe(400);

      const invalidDate = await request(app).get('/api/events?date=not-a-date');
      expect(invalidDate.statusCode).toBe(400);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('rejects deletion by normal users with 403', async () => {
      const event = await Event.create({
        ...validEventPayload(),
        availableTickets: 120,
      });

      const response = await request(app)
        .delete(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.statusCode).toBe(403);
    });
    it('allows admin to delete an event without confirmed bookings', async () => {
      const event = await Event.create({
        ...validEventPayload(),
        availableTickets: 120,
      });

      // Cancelled booking should not block deletion and should remain in history
      await Booking.create({
        user: normalUser._id,
        event: event._id,
        bookingId: 'BK-CANCELLED-1',
        quantity: 2,
        totalAmount: 150,
        status: 'cancelled',
      });

      const response = await request(app)
        .delete(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.success).toBe(true);

      const deleted = await Event.findById(event._id);
      expect(deleted).toBeNull();
    });

    it('prevents event deletion when confirmed bookings exist', async () => {
      const event = await Event.create({
        ...validEventPayload(),
        availableTickets: 118,
      });

      await Booking.create({
        user: normalUser._id,
        event: event._id,
        bookingId: 'BK-CONFIRMED-1',
        quantity: 2,
        totalAmount: 150,
        status: 'confirmed',
      });

      const response = await request(app)
        .delete(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('confirmed bookings');

      const stillExists = await Event.findById(event._id);
      expect(stillExists).not.toBeNull();
    });
  });
});
