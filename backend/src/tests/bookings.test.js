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

const TEST_JWT_SECRET = 'eventease-isolated-booking-test-secret';

const futureDate = (daysAhead = 15) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);

const buildEventData = (overrides = {}) => ({
  title: 'Node.js Conf 2026',
  description: 'Deep dive into scalable Node.js architectures.',
  category: 'Technology',
  venue: 'Tech Arena',
  city: 'Bengaluru',
  eventDate: futureDate(20),
  startTime: '10:00 AM',
  ticketPrice: 50,
  totalTickets: 10,
  availableTickets: 10,
  status: 'upcoming',
  ...overrides,
});

describe('Booking & Ticket Reservation API (/api/bookings)', () => {
  const originalJwtSecret = process.env.JWT_SECRET;
  let userA;
  let userB;
  let adminUser;
  let tokenA;
  let tokenB;
  let adminToken;

  beforeAll(async () => {
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    await connectTestDatabase();
    await Promise.all([User.init(), Event.init(), Booking.init()]);
  });

  beforeEach(async () => {
    userA = await User.create({
      name: 'User Alpha',
      email: 'alpha@example.com',
      password: 'Password123',
      role: 'user',
    });
    userB = await User.create({
      name: 'User Beta',
      email: 'beta@example.com',
      password: 'Password123',
      role: 'user',
    });
    adminUser = await User.create({
      name: 'Event Admin',
      email: 'admin.booking@example.com',
      password: 'Password123',
      role: 'admin',
    });

    tokenA = jwt.sign(
      { id: userA._id.toString(), role: userA.role },
      TEST_JWT_SECRET,
      { expiresIn: '1h' }
    );
    tokenB = jwt.sign(
      { id: userB._id.toString(), role: userB.role },
      TEST_JWT_SECRET,
      { expiresIn: '1h' }
    );
    adminToken = jwt.sign(
      { id: adminUser._id.toString(), role: adminUser.role },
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

  describe('POST /api/bookings (Booking Creation)', () => {
    it('creates a confirmed booking, calculates totalAmount on backend, and decrements availability', async () => {
      const event = await Event.create(buildEventData({ ticketPrice: 45.5, totalTickets: 10, availableTickets: 10 }));

      const response = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          eventId: event._id.toString(),
          quantity: 3,
          totalAmount: 1, // tampered frontend value must be ignored
        });

      expect(response.statusCode).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.booking.bookingId).toMatch(/^BK-/);
      expect(response.body.booking.status).toBe('confirmed');
      expect(response.body.booking.quantity).toBe(3);
      expect(response.body.booking.unitPrice).toBe(45.5);
      expect(response.body.booking.totalAmount).toBe(136.5);
      expect(response.body.booking.eventTitle).toBe('Node.js Conf 2026');

      const refreshedEvent = await Event.findById(event._id);
      expect(refreshedEvent.availableTickets).toBe(7);
    });

    it('rejects unauthenticated booking requests with 401', async () => {
      const event = await Event.create(buildEventData());

      const response = await request(app).post('/api/bookings').send({
        eventId: event._id.toString(),
        quantity: 1,
      });

      expect(response.statusCode).toBe(401);
    });

    it('rejects invalid, zero, negative, and fractional quantities', async () => {
      const event = await Event.create(buildEventData());

      const cases = ['invalid', 0, -2, 1.5, null];
      for (const quantity of cases) {
        const res = await request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${tokenA}`)
          .send({ eventId: event._id.toString(), quantity });

        expect(res.statusCode).toBe(400);
      }

      const refreshed = await Event.findById(event._id);
      expect(refreshed.availableTickets).toBe(10);
    });

    it('rejects booking when requested quantity exceeds availableTickets', async () => {
      const event = await Event.create(buildEventData({ totalTickets: 5, availableTickets: 2 }));

      const response = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: event._id.toString(), quantity: 3 });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('Insufficient tickets');

      const refreshed = await Event.findById(event._id);
      expect(refreshed.availableTickets).toBe(2);
    });

    it('rejects booking for cancelled, completed, and past events', async () => {
      const cancelledEvent = await Event.create(buildEventData({ status: 'cancelled' }));
      const completedEvent = await Event.create(buildEventData({ status: 'completed' }));
      const pastEvent = await Event.create(
        buildEventData({ eventDate: new Date(Date.now() - 24 * 60 * 60 * 1000) })
      );

      const cancelledRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: cancelledEvent._id.toString(), quantity: 1 });
      expect(cancelledRes.statusCode).toBe(400);

      const completedRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: completedEvent._id.toString(), quantity: 1 });
      expect(completedRes.statusCode).toBe(400);

      const pastRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: pastEvent._id.toString(), quantity: 1 });
      expect(pastRes.statusCode).toBe(400);
    });
  });

  describe('Authorization & Booking Retrieval', () => {
    it('allows users to view their own bookings and blocks access to other users bookings', async () => {
      const event = await Event.create(buildEventData());

      const createRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: event._id.toString(), quantity: 2 });

      const bookingDbId = createRes.body.booking._id;

      const myBookingsRes = await request(app)
        .get('/api/bookings/my')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(myBookingsRes.statusCode).toBe(200);
      expect(myBookingsRes.body.bookings).toHaveLength(1);
      expect(myBookingsRes.body.bookings[0].bookingId).toBe(createRes.body.booking.bookingId);

      const otherListRes = await request(app)
        .get('/api/bookings/my')
        .set('Authorization', `Bearer ${tokenB}`);
      expect(otherListRes.statusCode).toBe(200);
      expect(otherListRes.body.bookings).toHaveLength(0);

      const ownDetailRes = await request(app)
        .get(`/api/bookings/${bookingDbId}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(ownDetailRes.statusCode).toBe(200);
      expect(ownDetailRes.body.booking.eventVenue).toBe('Tech Arena');

      const unauthorizedDetailRes = await request(app)
        .get(`/api/bookings/${bookingDbId}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(unauthorizedDetailRes.statusCode).toBe(403);
      expect(unauthorizedDetailRes.body.booking).toBeUndefined();

      const unauthorizedCancelRes = await request(app)
        .patch(`/api/bookings/${bookingDbId}/cancel`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(unauthorizedCancelRes.statusCode).toBe(403);

      const stillConfirmed = await Booking.findById(bookingDbId);
      expect(stillConfirmed.status).toBe('confirmed');
    });
  });

  describe('PATCH /api/bookings/:id/cancel (Cancellation)', () => {
    it('cancels a confirmed booking, restores availability, preserves history, and blocks repeated cancellations', async () => {
      const event = await Event.create(buildEventData({ totalTickets: 10, availableTickets: 10 }));

      const createRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: event._id.toString(), quantity: 4 });

      const bookingDbId = createRes.body.booking._id;
      expect((await Event.findById(event._id)).availableTickets).toBe(6);

      const cancelRes = await request(app)
        .patch(`/api/bookings/${bookingDbId}/cancel`)
        .set('Authorization', `Bearer ${tokenA}`);

      expect(cancelRes.statusCode).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');
      expect((await Event.findById(event._id)).availableTickets).toBe(10);

      // Booking document is preserved in DB
      const savedBooking = await Booking.findById(bookingDbId);
      expect(savedBooking).not.toBeNull();
      expect(savedBooking.status).toBe('cancelled');

      // Repeated cancellation rejected and inventory not restored twice
      const repeatRes = await request(app)
        .patch(`/api/bookings/${bookingDbId}/cancel`)
        .set('Authorization', `Bearer ${tokenA}`);

      expect(repeatRes.statusCode).toBe(400);
      expect((await Event.findById(event._id)).availableTickets).toBe(10);
    });

    it('prevents duplicate inventory restoration under concurrent cancellation requests', async () => {
      const event = await Event.create(buildEventData({ totalTickets: 10, availableTickets: 10 }));

      const createRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: event._id.toString(), quantity: 3 });

      const bookingDbId = createRes.body.booking._id;

      const results = await Promise.all([
        request(app)
          .patch(`/api/bookings/${bookingDbId}/cancel`)
          .set('Authorization', `Bearer ${tokenA}`),
        request(app)
          .patch(`/api/bookings/${bookingDbId}/cancel`)
          .set('Authorization', `Bearer ${tokenA}`),
        request(app)
          .patch(`/api/bookings/${bookingDbId}/cancel`)
          .set('Authorization', `Bearer ${tokenA}`),
      ]);

      const successes = results.filter((r) => r.statusCode === 200);
      const failures = results.filter((r) => r.statusCode === 400);

      expect(successes).toHaveLength(1);
      expect(failures).toHaveLength(2);
      expect((await Event.findById(event._id)).availableTickets).toBe(10);
    });

    it('rejects cancellation for a completed event', async () => {
      const event = await Event.create(buildEventData({ totalTickets: 10, availableTickets: 10 }));

      const createRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: event._id.toString(), quantity: 2 });

      await Event.findByIdAndUpdate(event._id, { status: 'completed' });

      const cancelRes = await request(app)
        .patch(`/api/bookings/${createRes.body.booking._id}/cancel`)
        .set('Authorization', `Bearer ${tokenA}`);

      expect(cancelRes.statusCode).toBe(400);
      expect(cancelRes.body.message).toContain('completed event');
      expect((await Event.findById(event._id)).availableTickets).toBe(8);
    });
  });

  describe('Concurrency & Overbooking Prevention', () => {
    it('prevents overselling under simultaneous booking requests', async () => {
      const event = await Event.create(buildEventData({ totalTickets: 5, availableTickets: 5 }));

      // 5 simultaneous requests each attempting to book 2 tickets (10 total requested for 5 available)
      const requests = Array.from({ length: 5 }, (_, idx) =>
        request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${idx % 2 === 0 ? tokenA : tokenB}`)
          .send({ eventId: event._id.toString(), quantity: 2 })
      );

      const responses = await Promise.all(requests);
      const succeeded = responses.filter((r) => r.statusCode === 201);
      const rejected = responses.filter((r) => r.statusCode === 400);

      expect(succeeded).toHaveLength(2);
      expect(rejected).toHaveLength(3);

      const refreshedEvent = await Event.findById(event._id);
      expect(refreshedEvent.availableTickets).toBe(1);
      expect(refreshedEvent.availableTickets).toBeGreaterThanOrEqual(0);

      const confirmedBookings = await Booking.find({ event: event._id, status: 'confirmed' });
      const totalBookedTickets = confirmedBookings.reduce((sum, b) => sum + b.quantity, 0);
      expect(totalBookedTickets).toBe(4);
      expect(totalBookedTickets).toBeLessThanOrEqual(event.totalTickets);
    });
  });

  describe('Price Integrity', () => {
    it('preserves historical booking unitPrice and totalAmount when admin updates event ticketPrice', async () => {
      const event = await Event.create(buildEventData({ ticketPrice: 100, totalTickets: 20, availableTickets: 20 }));

      const bookingRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: event._id.toString(), quantity: 2 });

      expect(bookingRes.statusCode).toBe(201);
      expect(bookingRes.body.booking.unitPrice).toBe(100);
      expect(bookingRes.body.booking.totalAmount).toBe(200);

      // Admin later doubles event ticket price
      const updateEventRes = await request(app)
        .put(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 200 });
      expect(updateEventRes.statusCode).toBe(200);

      // Existing booking retains original unitPrice and totalAmount
      const fetchedBooking = await request(app)
        .get(`/api/bookings/${bookingRes.body.booking._id}`)
        .set('Authorization', `Bearer ${tokenA}`);

      expect(fetchedBooking.statusCode).toBe(200);
      expect(fetchedBooking.body.booking.unitPrice).toBe(100);
      expect(fetchedBooking.body.booking.totalAmount).toBe(200);
    });
  });

  describe('GET /api/bookings/dashboard (User Dashboard)', () => {
    it('rejects unauthenticated dashboard access with 401', async () => {
      const response = await request(app).get('/api/bookings/dashboard');
      expect(response.statusCode).toBe(401);
    });

    it('returns empty stats and lists when a user has no bookings', async () => {
      const response = await request(app)
        .get('/api/bookings/dashboard')
        .set('Authorization', `Bearer ${tokenA}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.stats).toEqual({
        totalBookings: 0,
        confirmedBookings: 0,
        cancelledBookings: 0,
        upcomingEvents: 0,
      });
      expect(response.body.upcomingBookings).toEqual([]);
      expect(response.body.recentBookings).toEqual([]);
    });

    it('returns accurate stats, upcoming confirmed bookings, recent activity including cancelled, and user isolation', async () => {
      const soonerEvent = await Event.create(
        buildEventData({ title: 'Sooner Summit', eventDate: futureDate(5) })
      );
      const laterEvent = await Event.create(
        buildEventData({ title: 'Later Workshop', eventDate: futureDate(15) })
      );
      const cancelledBookingEvent = await Event.create(
        buildEventData({ title: 'Cancelled Booking Event', eventDate: futureDate(25) })
      );
      const otherUserEvent = await Event.create(
        buildEventData({ title: 'Other User Event', eventDate: futureDate(10) })
      );

      // User A creates 3 bookings and cancels 1
      const b1 = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: laterEvent._id.toString(), quantity: 1 });

      const b2 = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: soonerEvent._id.toString(), quantity: 2 });

      const b3 = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: cancelledBookingEvent._id.toString(), quantity: 1 });

      await request(app)
        .patch(`/api/bookings/${b3.body.booking._id}/cancel`)
        .set('Authorization', `Bearer ${tokenA}`);

      // User B creates a separate booking that must not appear in User A's dashboard
      await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ eventId: otherUserEvent._id.toString(), quantity: 3 });

      const dashA = await request(app)
        .get('/api/bookings/dashboard')
        .set('Authorization', `Bearer ${tokenA}`);

      expect(dashA.statusCode).toBe(200);
      expect(dashA.body.stats).toEqual({
        totalBookings: 3,
        confirmedBookings: 2,
        cancelledBookings: 1,
        upcomingEvents: 2,
      });

      // Upcoming confirmed bookings sorted soonest first
      expect(dashA.body.upcomingBookings).toHaveLength(2);
      expect(dashA.body.upcomingBookings[0].eventTitle).toBe('Sooner Summit');
      expect(dashA.body.upcomingBookings[1].eventTitle).toBe('Later Workshop');

      // Recent activity includes cancelled bookings and excludes User B's booking
      expect(dashA.body.recentBookings).toHaveLength(3);
      const recentTitles = dashA.body.recentBookings.map((b) => b.eventTitle);
      expect(recentTitles).toContain('Cancelled Booking Event');
      expect(recentTitles).not.toContain('Other User Event');
      expect(
        dashA.body.recentBookings.find((b) => b._id === b3.body.booking._id)?.status
      ).toBe('cancelled');

      // User B dashboard is isolated to User B's single booking
      const dashB = await request(app)
        .get('/api/bookings/dashboard')
        .set('Authorization', `Bearer ${tokenB}`);

      expect(dashB.statusCode).toBe(200);
      expect(dashB.body.stats).toEqual({
        totalBookings: 1,
        confirmedBookings: 1,
        cancelledBookings: 0,
        upcomingEvents: 1,
      });
      expect(dashB.body.upcomingBookings).toHaveLength(1);
      expect(dashB.body.upcomingBookings[0].eventTitle).toBe('Other User Event');

      // Cancel one more booking for User A and verify stats update accurately
      await request(app)
        .patch(`/api/bookings/${b1.body.booking._id}/cancel`)
        .set('Authorization', `Bearer ${tokenA}`);

      const dashAAfterCancel = await request(app)
        .get('/api/bookings/dashboard')
        .set('Authorization', `Bearer ${tokenA}`);

      expect(dashAAfterCancel.body.stats).toEqual({
        totalBookings: 3,
        confirmedBookings: 1,
        cancelledBookings: 2,
        upcomingEvents: 1,
      });
      expect(dashAAfterCancel.body.upcomingBookings).toHaveLength(1);
      expect(dashAAfterCancel.body.upcomingBookings[0]._id).toBe(b2.body.booking._id);
    });
  });

  describe('Admin Reservation Management (/api/bookings/admin & /api/bookings/admin/stats)', () => {
    it('returns 401 for unauthenticated access and 403 for non-admin users', async () => {
      const unauthList = await request(app).get('/api/bookings/admin');
      expect(unauthList.statusCode).toBe(401);

      const unauthStats = await request(app).get('/api/bookings/admin/stats');
      expect(unauthStats.statusCode).toBe(401);

      const userList = await request(app)
        .get('/api/bookings/admin')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(userList.statusCode).toBe(403);

      const userStats = await request(app)
        .get('/api/bookings/admin/stats')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(userStats.statusCode).toBe(403);
    });

    it('allows admin to retrieve all users bookings with search, status, event filters, and pagination without exposing passwords', async () => {
      const eventOne = await Event.create(
        buildEventData({ title: 'AI Builders Conf', ticketPrice: 100, eventDate: futureDate(8) })
      );
      const eventTwo = await Event.create(
        buildEventData({ title: 'Acoustic Evening', ticketPrice: 40, eventDate: futureDate(12) })
      );

      const bA1 = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: eventOne._id.toString(), quantity: 2 });

      const bA2 = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: eventTwo._id.toString(), quantity: 1 });

      const bB1 = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ eventId: eventOne._id.toString(), quantity: 3 });

      // Cancel bA2
      await request(app)
        .patch(`/api/bookings/${bA2.body.booking._id}/cancel`)
        .set('Authorization', `Bearer ${tokenA}`);

      // Admin retrieves all 3 bookings
      const allRes = await request(app)
        .get('/api/bookings/admin')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(allRes.statusCode).toBe(200);
      expect(allRes.body.success).toBe(true);
      expect(allRes.body.totalBookings).toBe(3);
      expect(allRes.body.bookings).toHaveLength(3);
      for (const item of allRes.body.bookings) {
        expect(item.customer.password).toBeUndefined();
        expect(item.customer.email).toBeDefined();
      }

      // Ordinary user endpoint still only shows User A's 2 bookings
      const userAMyBookings = await request(app)
        .get('/api/bookings/my')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(userAMyBookings.body.bookings).toHaveLength(2);

      // Search by bookingId
      const byBookingId = await request(app)
        .get(`/api/bookings/admin?search=${bB1.body.booking.bookingId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(byBookingId.statusCode).toBe(200);
      expect(byBookingId.body.bookings).toHaveLength(1);
      expect(byBookingId.body.bookings[0].customer.email).toBe('beta@example.com');

      // Search by customer email and event title
      const byEmail = await request(app)
        .get('/api/bookings/admin?search=alpha@example.com')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(byEmail.body.totalBookings).toBe(2);

      const byEventTitle = await request(app)
        .get('/api/bookings/admin?search=Acoustic')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(byEventTitle.body.totalBookings).toBe(1);

      // Filter by status and eventId
      const confirmedOnly = await request(app)
        .get('/api/bookings/admin?status=confirmed')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(confirmedOnly.body.totalBookings).toBe(2);

      const cancelledOnly = await request(app)
        .get('/api/bookings/admin?status=cancelled')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(cancelledOnly.body.totalBookings).toBe(1);
      expect(cancelledOnly.body.bookings[0]._id).toBe(bA2.body.booking._id);

      const byEventFilter = await request(app)
        .get(`/api/bookings/admin?eventId=${eventOne._id.toString()}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(byEventFilter.body.totalBookings).toBe(2);

      // Pagination
      const page1 = await request(app)
        .get('/api/bookings/admin?page=1&limit=2')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(page1.body.bookings).toHaveLength(2);
      expect(page1.body.currentPage).toBe(1);
      expect(page1.body.totalPages).toBe(2);
      expect(page1.body.totalBookings).toBe(3);

      const page2 = await request(app)
        .get('/api/bookings/admin?page=2&limit=2')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(page2.body.bookings).toHaveLength(1);
      expect(page2.body.currentPage).toBe(2);

      // Verify bA1 booking is still accessible
      expect(bA1.body.booking.status).toBe('confirmed');
    });

    it('calculates accurate admin statistics and excludes cancelled bookings from confirmed revenue', async () => {
      const eventOne = await Event.create(
        buildEventData({ title: 'Top Event', ticketPrice: 100, eventDate: futureDate(10) })
      );
      const eventTwo = await Event.create(
        buildEventData({ title: 'Second Event', ticketPrice: 60, eventDate: futureDate(14) })
      );

      // Confirmed: 2 * $100 = $200
      await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: eventOne._id.toString(), quantity: 2 });

      // Confirmed: 3 * $100 = $300
      await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ eventId: eventOne._id.toString(), quantity: 3 });

      // Booked then cancelled: 4 * $60 = $240 (must NOT count in confirmed revenue or tickets)
      const cancelledBooking = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ eventId: eventTwo._id.toString(), quantity: 4 });

      await request(app)
        .patch(`/api/bookings/${cancelledBooking.body.booking._id}/cancel`)
        .set('Authorization', `Bearer ${tokenA}`);

      const statsRes = await request(app)
        .get('/api/bookings/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(statsRes.statusCode).toBe(200);
      expect(statsRes.body.success).toBe(true);
      expect(statsRes.body.stats).toEqual({
        totalBookings: 3,
        confirmedBookings: 2,
        cancelledBookings: 1,
        totalTicketsReserved: 5,
        confirmedRevenue: 500,
        upcomingEventsWithBookings: 1,
      });

      expect(statsRes.body.topEvents).toHaveLength(1);
      expect(statsRes.body.topEvents[0].title).toBe('Top Event');
      expect(statsRes.body.topEvents[0].ticketsReserved).toBe(5);
      expect(statsRes.body.topEvents[0].revenue).toBe(500);

      expect(statsRes.body.recentBookings).toHaveLength(3);
    });
  });
});
