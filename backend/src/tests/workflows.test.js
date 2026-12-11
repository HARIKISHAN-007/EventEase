import request from 'supertest';
import app from '../app.js';
import User from '../models/User.js';
import Event from '../models/Event.js';
import Booking from '../models/Booking.js';
import {
  connectTestDatabase,
  clearTestDatabase,
  closeTestDatabase,
} from './testDb.js';

const TEST_JWT_SECRET = 'eventease-isolated-workflow-test-secret';

const futureDate = (daysAhead = 14) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

describe('End-to-End API Workflows', () => {
  const originalJwtSecret = process.env.JWT_SECRET;

  beforeAll(async () => {
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    await connectTestDatabase();
    await Promise.all([User.init(), Event.init(), Booking.init()]);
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

  it('executes complete user workflow from registration through booking cancellation and inventory restoration', async () => {
    // Seed an upcoming event via model
    const seededEvent = await Event.create({
      title: 'Fullstack Summit',
      description: 'End-to-end engineering conference.',
      category: 'Technology',
      venue: 'Main Auditorium',
      city: 'Bengaluru',
      eventDate: futureDate(10),
      startTime: '10:00 AM',
      ticketPrice: 80,
      totalTickets: 25,
      availableTickets: 25,
      status: 'upcoming',
    });

    // 1. Register
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Workflow User',
      email: 'workflow.user@example.com',
      password: 'Password123',
    });
    expect(regRes.statusCode).toBe(201);

    // 2. Login
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'workflow.user@example.com',
      password: 'Password123',
    });
    expect(loginRes.statusCode).toBe(200);
    const userToken = loginRes.body.token;

    // 3. Fetch available events
    const listRes = await request(app).get('/api/events?status=upcoming');
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.events).toHaveLength(1);

    // 4. View event details
    const detailRes = await request(app).get(`/api/events/${seededEvent._id}`);
    expect(detailRes.statusCode).toBe(200);
    expect(detailRes.body.event.availableTickets).toBe(25);

    // 5. Create booking
    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId: seededEvent._id.toString(), quantity: 3 });
    expect(bookRes.statusCode).toBe(201);
    expect(bookRes.body.booking.totalAmount).toBe(240);
    const bookingId = bookRes.body.booking._id;

    // 6. View personal bookings
    const myRes = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${userToken}`);
    expect(myRes.statusCode).toBe(200);
    expect(myRes.body.bookings).toHaveLength(1);

    // 7. View booking details
    const bookingDetailRes = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(bookingDetailRes.statusCode).toBe(200);
    expect(bookingDetailRes.body.booking.status).toBe('confirmed');

    // 8. Cancel booking
    const cancelRes = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.statusCode).toBe(200);
    expect(cancelRes.body.booking.status).toBe('cancelled');

    // 9. Verify inventory restoration
    const afterEventRes = await request(app).get(`/api/events/${seededEvent._id}`);
    expect(afterEventRes.statusCode).toBe(200);
    expect(afterEventRes.body.event.availableTickets).toBe(25);
  });

  it('executes complete admin workflow from login through event management, booking inspection, stats, and deletion', async () => {
    await User.create({
      name: 'Workflow Admin',
      email: 'workflow.admin@example.com',
      password: 'Password123',
      role: 'admin',
    });
    const customer = await User.create({
      name: 'Customer One',
      email: 'customer.one@example.com',
      password: 'Password123',
      role: 'user',
    });

    // 1. Authenticate as admin
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'workflow.admin@example.com',
      password: 'Password123',
    });
    expect(adminLogin.statusCode).toBe(200);
    const adminToken = adminLogin.body.token;

    const custLogin = await request(app).post('/api/auth/login').send({
      email: 'customer.one@example.com',
      password: 'Password123',
    });
    const custToken = custLogin.body.token;

    // 2. Create an event
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Admin Managed Gala',
        description: 'Annual community showcase.',
        category: 'Business',
        venue: 'Grand Hall',
        city: 'Mumbai',
        eventDate: futureDate(12),
        startTime: '06:00 PM',
        ticketPrice: 120,
        totalTickets: 40,
      });
    expect(createRes.statusCode).toBe(201);
    const eventId = createRes.body.event._id;

    // 3. Update the event
    const updateRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Admin Managed Gala 2026', totalTickets: 50 });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.event.availableTickets).toBe(50);

    // Customer books & cancels so event can later be deleted cleanly
    const bookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${custToken}`)
      .send({ eventId, quantity: 2 });
    expect(bookingRes.statusCode).toBe(201);

    // 4. View all bookings
    const allBookingsRes = await request(app)
      .get('/api/bookings/admin')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allBookingsRes.statusCode).toBe(200);
    expect(allBookingsRes.body.totalBookings).toBe(1);

    // 5. Filter and search bookings
    const searchRes = await request(app)
      .get('/api/bookings/admin?search=customer.one@example.com&status=confirmed')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.body.bookings).toHaveLength(1);

    // 6. View admin statistics
    const statsRes = await request(app)
      .get('/api/bookings/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.stats.confirmedRevenue).toBe(240);

    // Cancel booking, then 7. Delete event when permitted
    await request(app)
      .patch(`/api/bookings/${bookingRes.body.booking._id}/cancel`)
      .set('Authorization', `Bearer ${custToken}`);

    const deleteRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.statusCode).toBe(200);
  });
});
