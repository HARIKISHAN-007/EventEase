import mongoose from 'mongoose';
import User from '../models/User.js';
import Event from '../models/Event.js';
import Booking from '../models/Booking.js';
import {
  connectTestDatabase,
  clearTestDatabase,
  closeTestDatabase,
} from './testDb.js';

const buildValidEventData = (overrides = {}) => ({
  title: 'Tech Summit 2026',
  description: 'Annual software engineering conference.',
  category: 'Technology',
  venue: 'Grand Convention Center',
  city: 'Bengaluru',
  eventDate: new Date('2026-12-20T09:00:00.000Z'),
  startTime: '09:00 AM',
  ticketPrice: 499,
  totalTickets: 100,
  availableTickets: 100,
  ...overrides,
});

describe('MongoDB Models Validation & Persistence', () => {
  beforeAll(async () => {
    await connectTestDatabase();
    await Promise.all([User.init(), Event.init(), Booking.init()]);
  });

  afterEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  describe('User Model', () => {
    it('creates a valid user with default role and timestamps', async () => {
      const user = await User.create({
        name: 'Asha Rao',
        email: 'ASHA@Example.COM',
        password: 'hashedpassword123',
      });

      expect(user._id).toBeDefined();
      expect(user.email).toBe('asha@example.com');
      expect(user.role).toBe('user');
      expect(user.createdAt).toBeInstanceOf(Date);
      expect(user.updatedAt).toBeInstanceOf(Date);
    });

    it('rejects a user missing required fields', async () => {
      const user = new User({});
      await expect(user.validate()).rejects.toThrow(mongoose.Error.ValidationError);

      try {
        await user.validate();
      } catch (err) {
        expect(err.errors.name).toBeDefined();
        expect(err.errors.email).toBeDefined();
        expect(err.errors.password).toBeDefined();
      }
    });

    it('rejects duplicate user emails via unique index', async () => {
      await User.create({
        name: 'User One',
        email: 'duplicate@example.com',
        password: 'secretpassword',
      });

      await expect(
        User.create({
          name: 'User Two',
          email: 'DUPLICATE@example.com',
          password: 'secretpassword',
        })
      ).rejects.toMatchObject({ code: 11000 });
    });

    it('rejects invalid user role values', async () => {
      const user = new User({
        name: 'Test User',
        email: 'rolecheck@example.com',
        password: 'secretpassword',
        role: 'superadmin',
      });

      await expect(user.validate()).rejects.toThrow(mongoose.Error.ValidationError);
    });
  });

  describe('Event Model', () => {
    it('creates a valid event with default status and timestamps', async () => {
      const event = await Event.create(buildValidEventData());

      expect(event._id).toBeDefined();
      expect(event.status).toBe('upcoming');
      expect(event.availableTickets).toBe(100);
      expect(event.createdAt).toBeInstanceOf(Date);
      expect(event.updatedAt).toBeInstanceOf(Date);
    });

    it('rejects an event missing required fields', async () => {
      const event = new Event({});

      try {
        await event.validate();
        throw new Error('Expected validation error');
      } catch (err) {
        expect(err).toBeInstanceOf(mongoose.Error.ValidationError);
        const requiredFields = [
          'title',
          'description',
          'category',
          'venue',
          'city',
          'eventDate',
          'startTime',
          'ticketPrice',
          'totalTickets',
          'availableTickets',
        ];
        for (const field of requiredFields) {
          expect(err.errors[field]).toBeDefined();
        }
      }
    });

    it('rejects negative availableTickets and availableTickets exceeding totalTickets', async () => {
      const negativeAvailable = new Event(
        buildValidEventData({ totalTickets: 50, availableTickets: -1 })
      );
      await expect(negativeAvailable.validate()).rejects.toThrow(
        mongoose.Error.ValidationError
      );

      const exceedingAvailable = new Event(
        buildValidEventData({ totalTickets: 50, availableTickets: 51 })
      );
      await expect(exceedingAvailable.validate()).rejects.toThrow(
        mongoose.Error.ValidationError
      );
    });

    it('rejects non-positive totalTickets and negative ticketPrice', async () => {
      const zeroCapacity = new Event(
        buildValidEventData({ totalTickets: 0, availableTickets: 0 })
      );
      await expect(zeroCapacity.validate()).rejects.toThrow(
        mongoose.Error.ValidationError
      );

      const negativePrice = new Event(buildValidEventData({ ticketPrice: -10 }));
      await expect(negativePrice.validate()).rejects.toThrow(
        mongoose.Error.ValidationError
      );
    });
  });

  describe('Booking Model', () => {
    it('creates a valid booking and populates user and event references', async () => {
      const user = await User.create({
        name: 'Booking User',
        email: 'booker@example.com',
        password: 'password123',
      });
      const event = await Event.create(buildValidEventData());

      const booking = await Booking.create({
        user: user._id,
        event: event._id,
        bookingId: 'BK-TEST-001',
        quantity: 2,
        totalAmount: 998,
      });

      expect(booking.status).toBe('confirmed');
      expect(booking.bookingId).toBe('BK-TEST-001');

      const populated = await Booking.findById(booking._id)
        .populate('user', 'name email')
        .populate('event', 'title venue');

      expect(populated.user.email).toBe('booker@example.com');
      expect(populated.event.title).toBe('Tech Summit 2026');
    });

    it('requires valid user and event references', async () => {
      const booking = new Booking({
        bookingId: 'BK-NO-REFS',
        quantity: 1,
        totalAmount: 499,
      });

      try {
        await booking.validate();
        throw new Error('Expected validation error');
      } catch (err) {
        expect(err).toBeInstanceOf(mongoose.Error.ValidationError);
        expect(err.errors.user).toBeDefined();
        expect(err.errors.event).toBeDefined();
      }
    });

    it('rejects zero, negative, or fractional booking quantity and negative totalAmount', async () => {
      const userId = new mongoose.Types.ObjectId();
      const eventId = new mongoose.Types.ObjectId();

      const zeroQty = new Booking({
        user: userId,
        event: eventId,
        quantity: 0,
        totalAmount: 0,
      });
      await expect(zeroQty.validate()).rejects.toThrow(mongoose.Error.ValidationError);

      const negativeQty = new Booking({
        user: userId,
        event: eventId,
        quantity: -2,
        totalAmount: 100,
      });
      await expect(negativeQty.validate()).rejects.toThrow(mongoose.Error.ValidationError);

      const decimalQty = new Booking({
        user: userId,
        event: eventId,
        quantity: 1.5,
        totalAmount: 100,
      });
      await expect(decimalQty.validate()).rejects.toThrow(mongoose.Error.ValidationError);

      const negativeAmount = new Booking({
        user: userId,
        event: eventId,
        quantity: 1,
        totalAmount: -5,
      });
      await expect(negativeAmount.validate()).rejects.toThrow(mongoose.Error.ValidationError);
    });

    it('enforces unique bookingId', async () => {
      const userId = new mongoose.Types.ObjectId();
      const eventId = new mongoose.Types.ObjectId();

      await Booking.create({
        user: userId,
        event: eventId,
        bookingId: 'BK-DUPLICATE',
        quantity: 1,
        totalAmount: 499,
      });

      await expect(
        Booking.create({
          user: userId,
          event: eventId,
          bookingId: 'BK-DUPLICATE',
          quantity: 2,
          totalAmount: 998,
        })
      ).rejects.toMatchObject({ code: 11000 });
    });
  });
});
