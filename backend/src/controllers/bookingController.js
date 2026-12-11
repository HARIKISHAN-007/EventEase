import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Event from '../models/Event.js';
import AppError from '../utils/AppError.js';

const EVENT_POPULATE_FIELDS =
  'title eventDate startTime venue city ticketPrice totalTickets availableTickets status';
const VALID_BOOKING_STATUSES = ['confirmed', 'cancelled'];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) || parsed < 1 ? fallback : parsed;
};

const formatBookingResponse = (booking) => {
  const populatedEvent =
    booking.event && typeof booking.event === 'object' && 'title' in booking.event
      ? booking.event
      : null;

  const resolvedUnitPrice =
    typeof booking.unitPrice === 'number'
      ? booking.unitPrice
      : Number((booking.totalAmount / booking.quantity).toFixed(2));

  return {
    _id: booking._id,
    bookingId: booking.bookingId,
    event: populatedEvent
      ? {
          _id: populatedEvent._id,
          title: populatedEvent.title,
          eventDate: populatedEvent.eventDate,
          startTime: populatedEvent.startTime,
          venue: populatedEvent.venue,
          city: populatedEvent.city,
          status: populatedEvent.status,
          availableTickets: populatedEvent.availableTickets,
          totalTickets: populatedEvent.totalTickets,
        }
      : booking.event,
    eventTitle: populatedEvent?.title ?? null,
    eventDate: populatedEvent?.eventDate ?? null,
    eventVenue: populatedEvent?.venue ?? null,
    quantity: booking.quantity,
    unitPrice: resolvedUnitPrice,
    totalAmount: booking.totalAmount,
    status: booking.status,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  };
};

/**
 * POST /api/bookings
 * Creates a confirmed ticket booking inside a MongoDB transaction with atomic
 * inventory decrement to prevent overbooking.
 */
export const createBooking = async (req, res, next) => {
  const { eventId, quantity } = req.body ?? {};

  if (!eventId || !mongoose.isValidObjectId(eventId)) {
    return next(new AppError('Please provide a valid eventId.', 400));
  }

  const parsedQuantity = Number(quantity);
  if (
    quantity === undefined ||
    quantity === null ||
    quantity === '' ||
    typeof quantity === 'boolean' ||
    !Number.isInteger(parsedQuantity) ||
    parsedQuantity < 1
  ) {
    return next(new AppError('Ticket quantity must be a positive whole number.', 400));
  }

  const session = await mongoose.startSession();

  try {
    let createdBookingId;

    await session.withTransaction(async () => {
      const event = await Event.findById(eventId).session(session);
      if (!event) {
        throw new AppError('Event not found.', 404);
      }

      if (event.status === 'cancelled') {
        throw new AppError('Cannot book tickets for a cancelled event.', 400);
      }

      if (event.status === 'completed') {
        throw new AppError('Cannot book tickets for a completed event.', 400);
      }

      if (new Date(event.eventDate).getTime() < Date.now()) {
        throw new AppError('Cannot book tickets for a past event.', 400);
      }

      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: event._id,
          status: 'upcoming',
          availableTickets: { $gte: parsedQuantity },
        },
        {
          $inc: { availableTickets: -parsedQuantity },
        },
        {
          new: true,
          runValidators: true,
          session,
        }
      );

      if (!updatedEvent) {
        throw new AppError(
          `Insufficient tickets available. Only ${event.availableTickets} ticket(s) remaining.`,
          400
        );
      }

      const unitPrice = updatedEvent.ticketPrice;
      const totalAmount = Number((unitPrice * parsedQuantity).toFixed(2));

      const [created] = await Booking.create(
        [
          {
            user: req.user._id,
            event: updatedEvent._id,
            quantity: parsedQuantity,
            unitPrice,
            totalAmount,
            status: 'confirmed',
          },
        ],
        { session }
      );

      createdBookingId = created._id;
    });

    const populatedBooking = await Booking.findById(createdBookingId).populate(
      'event',
      EVENT_POPULATE_FIELDS
    );

    res.status(201).json({
      success: true,
      message: 'Booking confirmed successfully.',
      booking: formatBookingResponse(populatedBooking),
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};

/**
 * GET /api/bookings/my
 * Returns all bookings belonging to the authenticated user, newest first.
 */
export const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('event', EVENT_POPULATE_FIELDS)
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      bookings: bookings.map(formatBookingResponse),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/bookings/:id
 * Returns detailed information for a single booking owned by the authenticated user.
 */
export const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Booking not found.', 404));
    }

    const booking = await Booking.findById(id).populate('event', EVENT_POPULATE_FIELDS);
    if (!booking) {
      return next(new AppError('Booking not found.', 404));
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return next(new AppError('You are not authorized to access this booking.', 403));
    }

    res.status(200).json({
      success: true,
      booking: formatBookingResponse(booking),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/bookings/:id/cancel
 * Cancels the user's confirmed booking and restores reserved tickets atomically
 * inside a MongoDB transaction.
 */
export const cancelBooking = async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return next(new AppError('Booking not found.', 404));
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findById(id).session(session);
      if (!booking) {
        throw new AppError('Booking not found.', 404);
      }

      if (booking.user.toString() !== req.user._id.toString()) {
        throw new AppError('You are not authorized to cancel this booking.', 403);
      }

      if (booking.status === 'cancelled') {
        throw new AppError('Booking is already cancelled.', 400);
      }

      const event = await Event.findById(booking.event).session(session);
      if (!event) {
        throw new AppError('Associated event not found.', 404);
      }

      if (event.status === 'completed') {
        throw new AppError('Cannot cancel a booking for a completed event.', 400);
      }

      const cancelledBooking = await Booking.findOneAndUpdate(
        {
          _id: booking._id,
          user: req.user._id,
          status: 'confirmed',
        },
        {
          $set: { status: 'cancelled' },
        },
        {
          new: true,
          session,
        }
      );

      if (!cancelledBooking) {
        throw new AppError('Booking is already cancelled.', 400);
      }

      await Event.findByIdAndUpdate(
        event._id,
        {
          $inc: { availableTickets: cancelledBooking.quantity },
        },
        {
          new: true,
          session,
        }
      );
    });

    const updatedBooking = await Booking.findById(id).populate(
      'event',
      EVENT_POPULATE_FIELDS
    );

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully.',
      booking: formatBookingResponse(updatedBooking),
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};

/**
 * GET /api/bookings/dashboard
 * Returns booking statistics, upcoming confirmed bookings, and recent activity
 * strictly for the authenticated user.
 */
export const getBookingDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const nowMs = Date.now();

    const [statusCounts, confirmedBookings, recentBookings] = await Promise.all([
      Booking.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Booking.find({ user: userId, status: 'confirmed' }).populate(
        'event',
        EVENT_POPULATE_FIELDS
      ),
      Booking.find({ user: userId })
        .populate('event', EVENT_POPULATE_FIELDS)
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    let confirmedCount = 0;
    let cancelledCount = 0;
    for (const entry of statusCounts) {
      if (entry._id === 'confirmed') confirmedCount = entry.count;
      if (entry._id === 'cancelled') cancelledCount = entry.count;
    }

    const upcomingBookings = confirmedBookings
      .filter(
        (b) =>
          b.event &&
          b.event.status === 'upcoming' &&
          new Date(b.event.eventDate).getTime() >= nowMs
      )
      .sort((a, b) => new Date(a.event.eventDate) - new Date(b.event.eventDate));

    const upcomingEventIds = new Set(
      upcomingBookings.map((b) => b.event._id.toString())
    );

    res.status(200).json({
      success: true,
      stats: {
        totalBookings: confirmedCount + cancelledCount,
        confirmedBookings: confirmedCount,
        cancelledBookings: cancelledCount,
        upcomingEvents: upcomingEventIds.size,
      },
      upcomingBookings: upcomingBookings.map(formatBookingResponse),
      recentBookings: recentBookings.map(formatBookingResponse),
    });
  } catch (error) {
    next(error);
  }
};

const formatAdminBookingRecord = (booking) => {
  const populatedUser =
    booking.user && typeof booking.user === 'object' && 'email' in booking.user
      ? booking.user
      : null;
  const populatedEvent =
    booking.event && typeof booking.event === 'object' && 'title' in booking.event
      ? booking.event
      : null;

  const resolvedUnitPrice =
    typeof booking.unitPrice === 'number'
      ? booking.unitPrice
      : Number((booking.totalAmount / booking.quantity).toFixed(2));

  return {
    _id: booking._id,
    bookingId: booking.bookingId,
    customer: populatedUser
      ? {
          _id: populatedUser._id,
          name: populatedUser.name,
          email: populatedUser.email,
        }
      : null,
    event: populatedEvent
      ? {
          _id: populatedEvent._id,
          title: populatedEvent.title,
          eventDate: populatedEvent.eventDate,
          startTime: populatedEvent.startTime,
          venue: populatedEvent.venue,
          city: populatedEvent.city,
          status: populatedEvent.status,
        }
      : null,
    eventTitle: populatedEvent?.title ?? null,
    eventDate: populatedEvent?.eventDate ?? null,
    eventVenue: populatedEvent?.venue ?? null,
    quantity: booking.quantity,
    unitPrice: resolvedUnitPrice,
    totalAmount: booking.totalAmount,
    status: booking.status,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  };
};

/**
 * GET /api/bookings/admin
 * Admin-only paginated reservation list with search, status, event, and date filters.
 */
export const getAdminBookings = async (req, res, next) => {
  try {
    const { search, status, eventId, date, startDate, endDate } = req.query;
    const page = parsePositiveInt(req.query.page, 1);
    const limit = Math.min(50, parsePositiveInt(req.query.limit, 10));
    const skip = (page - 1) * limit;

    const matchStage = {};

    if (typeof status === 'string' && status.trim()) {
      const normalizedStatus = status.trim().toLowerCase();
      if (!VALID_BOOKING_STATUSES.includes(normalizedStatus)) {
        return next(new AppError('Invalid booking status filter.', 400));
      }
      matchStage.status = normalizedStatus;
    }

    if (typeof eventId === 'string' && eventId.trim()) {
      if (!mongoose.isValidObjectId(eventId.trim())) {
        return next(new AppError('Invalid eventId filter.', 400));
      }
      matchStage.event = new mongoose.Types.ObjectId(eventId.trim());
    }

    if (typeof date === 'string' && date.trim()) {
      const parsed = new Date(date.trim());
      if (Number.isNaN(parsed.getTime())) {
        return next(new AppError('Invalid date filter format.', 400));
      }
      matchStage.createdAt = {
        $gte: new Date(
          Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate(), 0, 0, 0, 0)
        ),
        $lte: new Date(
          Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate(), 23, 59, 59, 999)
        ),
      };
    } else if (
      (typeof startDate === 'string' && startDate.trim()) ||
      (typeof endDate === 'string' && endDate.trim())
    ) {
      const createdAtRange = {};
      if (typeof startDate === 'string' && startDate.trim()) {
        const parsedStart = new Date(startDate.trim());
        if (Number.isNaN(parsedStart.getTime())) {
          return next(new AppError('Invalid startDate filter format.', 400));
        }
        createdAtRange.$gte = new Date(
          Date.UTC(
            parsedStart.getUTCFullYear(),
            parsedStart.getUTCMonth(),
            parsedStart.getUTCDate(),
            0,
            0,
            0,
            0
          )
        );
      }
      if (typeof endDate === 'string' && endDate.trim()) {
        const parsedEnd = new Date(endDate.trim());
        if (Number.isNaN(parsedEnd.getTime())) {
          return next(new AppError('Invalid endDate filter format.', 400));
        }
        createdAtRange.$lte = new Date(
          Date.UTC(
            parsedEnd.getUTCFullYear(),
            parsedEnd.getUTCMonth(),
            parsedEnd.getUTCDate(),
            23,
            59,
            59,
            999
          )
        );
      }
      matchStage.createdAt = createdAtRange;
    }

    const pipeline = [
      { $match: matchStage },
      {
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          pipeline: [{ $project: { _id: 1, name: 1, email: 1 } }],
          as: 'user',
        },
      },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'events',
          localField: 'event',
          foreignField: '_id',
          pipeline: [
            {
              $project: {
                _id: 1,
                title: 1,
                eventDate: 1,
                startTime: 1,
                venue: 1,
                city: 1,
                status: 1,
              },
            },
          ],
          as: 'event',
        },
      },
      { $unwind: { path: '$event', preserveNullAndEmptyArrays: true } },
    ];

    if (typeof search === 'string' && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      pipeline.push({
        $match: {
          $or: [
            { bookingId: searchRegex },
            { 'user.name': searchRegex },
            { 'user.email': searchRegex },
            { 'event.title': searchRegex },
          ],
        },
      });
    }

    pipeline.push(
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          bookings: [{ $skip: skip }, { $limit: limit }],
          totalCount: [{ $count: 'count' }],
        },
      }
    );

    const [result] = await Booking.aggregate(pipeline);
    const bookings = (result?.bookings || []).map(formatAdminBookingRecord);
    const totalBookings = result?.totalCount?.[0]?.count || 0;
    const totalPages = Math.ceil(totalBookings / limit);

    res.status(200).json({
      success: true,
      bookings,
      currentPage: page,
      totalPages,
      totalBookings,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/bookings/admin/stats
 * Admin-only reservation statistics, confirmed revenue, top events, and recent activity.
 */
export const getAdminBookingStats = async (req, res, next) => {
  try {
    const now = new Date();

    const [summaryAgg, upcomingEventsAgg, topEventsAgg, recentBookings] = await Promise.all([
      Booking.aggregate([
        {
          $group: {
            _id: null,
            totalBookings: { $sum: 1 },
            confirmedBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] },
            },
            cancelledBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
            },
            totalTicketsReserved: {
              $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$quantity', 0] },
            },
            confirmedRevenue: {
              $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$totalAmount', 0] },
            },
          },
        },
      ]),
      Booking.aggregate([
        { $match: { status: 'confirmed' } },
        {
          $lookup: {
            from: 'events',
            localField: 'event',
            foreignField: '_id',
            as: 'eventDoc',
          },
        },
        { $unwind: '$eventDoc' },
        {
          $match: {
            'eventDoc.status': 'upcoming',
            'eventDoc.eventDate': { $gte: now },
          },
        },
        { $group: { _id: '$eventDoc._id' } },
        { $count: 'count' },
      ]),
      Booking.aggregate([
        { $match: { status: 'confirmed' } },
        {
          $group: {
            _id: '$event',
            ticketsReserved: { $sum: '$quantity' },
            revenue: { $sum: '$totalAmount' },
            bookingCount: { $sum: 1 },
          },
        },
        { $sort: { ticketsReserved: -1, revenue: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'events',
            localField: '_id',
            foreignField: '_id',
            pipeline: [
              {
                $project: {
                  _id: 1,
                  title: 1,
                  eventDate: 1,
                  venue: 1,
                  city: 1,
                  totalTickets: 1,
                  availableTickets: 1,
                },
              },
            ],
            as: 'event',
          },
        },
        { $unwind: '$event' },
        {
          $project: {
            _id: '$event._id',
            title: '$event.title',
            eventDate: '$event.eventDate',
            venue: '$event.venue',
            city: '$event.city',
            totalTickets: '$event.totalTickets',
            availableTickets: '$event.availableTickets',
            ticketsReserved: 1,
            revenue: { $round: ['$revenue', 2] },
            bookingCount: 1,
          },
        },
      ]),
      Booking.find({})
        .populate('user', 'name email')
        .populate('event', EVENT_POPULATE_FIELDS)
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const summary = summaryAgg[0] || {
      totalBookings: 0,
      confirmedBookings: 0,
      cancelledBookings: 0,
      totalTicketsReserved: 0,
      confirmedRevenue: 0,
    };

    res.status(200).json({
      success: true,
      stats: {
        totalBookings: summary.totalBookings,
        confirmedBookings: summary.confirmedBookings,
        cancelledBookings: summary.cancelledBookings,
        totalTicketsReserved: summary.totalTicketsReserved,
        confirmedRevenue: Number(summary.confirmedRevenue.toFixed(2)),
        upcomingEventsWithBookings: upcomingEventsAgg[0]?.count || 0,
      },
      topEvents: topEventsAgg,
      recentBookings: recentBookings.map(formatAdminBookingRecord),
    });
  } catch (error) {
    next(error);
  }
};
