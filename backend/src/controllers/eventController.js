import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Booking from '../models/Booking.js';
import AppError from '../utils/AppError.js';

const VALID_STATUSES = ['upcoming', 'completed', 'cancelled'];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) || parsed < 1 ? fallback : parsed;
};

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

/**
 * POST /api/events
 * Creates a new event (Admin only). Initializes availableTickets = totalTickets.
 */
export const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      venue,
      city,
      eventDate,
      startTime,
      ticketPrice,
      totalTickets,
      image,
      status,
    } = req.body ?? {};

    if (
      !isNonEmptyString(title) ||
      !isNonEmptyString(description) ||
      !isNonEmptyString(category) ||
      !isNonEmptyString(venue) ||
      !isNonEmptyString(city) ||
      !isNonEmptyString(startTime) ||
      !eventDate
    ) {
      return next(
        new AppError(
          'Title, description, category, venue, city, eventDate, and startTime are required.',
          400
        )
      );
    }

    const parsedDate = new Date(eventDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return next(new AppError('Please provide a valid eventDate.', 400));
    }

    if (ticketPrice === undefined || ticketPrice === null || ticketPrice === '') {
      return next(new AppError('Ticket price is required.', 400));
    }
    const numericPrice = Number(ticketPrice);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      return next(new AppError('Ticket price must be a non-negative number.', 400));
    }

    if (totalTickets === undefined || totalTickets === null || totalTickets === '') {
      return next(new AppError('Total tickets is required.', 400));
    }
    const numericTotalTickets = Number(totalTickets);
    if (!Number.isInteger(numericTotalTickets) || numericTotalTickets < 1) {
      return next(new AppError('Total tickets must be a positive whole number.', 400));
    }

    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      return next(
        new AppError('Status must be upcoming, completed, or cancelled.', 400)
      );
    }

    const event = await Event.create({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      venue: venue.trim(),
      city: city.trim(),
      eventDate: parsedDate,
      startTime: startTime.trim(),
      ticketPrice: numericPrice,
      totalTickets: numericTotalTickets,
      availableTickets: numericTotalTickets,
      image: typeof image === 'string' && image.trim() ? image.trim() : undefined,
      status: status || 'upcoming',
    });

    res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      event,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/events
 * Returns paginated events with optional search, category, city, date, and status filters.
 */
export const getAllEvents = async (req, res, next) => {
  try {
    const { search, category, city, date, status } = req.query;
    const page = parsePositiveInt(req.query.page, 1);
    const limit = Math.min(50, parsePositiveInt(req.query.limit, 10));
    const skip = (page - 1) * limit;

    const filter = {};

    if (isNonEmptyString(search)) {
      filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    if (isNonEmptyString(category)) {
      filter.category = { $regex: `^${escapeRegex(category.trim())}$`, $options: 'i' };
    }

    if (isNonEmptyString(city)) {
      filter.city = { $regex: `^${escapeRegex(city.trim())}$`, $options: 'i' };
    }

    if (isNonEmptyString(status)) {
      const normalizedStatus = status.trim().toLowerCase();
      if (!VALID_STATUSES.includes(normalizedStatus)) {
        return next(new AppError('Invalid event status filter.', 400));
      }
      filter.status = normalizedStatus;
    }

    if (isNonEmptyString(date)) {
      const parsedDate = new Date(date.trim());
      if (Number.isNaN(parsedDate.getTime())) {
        return next(new AppError('Invalid date filter format.', 400));
      }
      const startOfDay = new Date(
        Date.UTC(
          parsedDate.getUTCFullYear(),
          parsedDate.getUTCMonth(),
          parsedDate.getUTCDate(),
          0,
          0,
          0,
          0
        )
      );
      const endOfDay = new Date(
        Date.UTC(
          parsedDate.getUTCFullYear(),
          parsedDate.getUTCMonth(),
          parsedDate.getUTCDate(),
          23,
          59,
          59,
          999
        )
      );
      filter.eventDate = { $gte: startOfDay, $lte: endOfDay };
    }

    const [events, totalEvents] = await Promise.all([
      Event.find(filter).sort({ eventDate: 1, createdAt: -1 }).skip(skip).limit(limit),
      Event.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalEvents / limit);

    res.status(200).json({
      success: true,
      events,
      currentPage: page,
      totalPages,
      totalEvents,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/events/:id
 * Returns a single event by MongoDB ObjectId.
 */
export const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Event not found.', 404));
    }

    const event = await Event.findById(id);
    if (!event) {
      return next(new AppError('Event not found.', 404));
    }

    res.status(200).json({
      success: true,
      event,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/events/:id
 * Updates an event (Admin only). Preserves reserved ticket counts and blocks
 * direct modification of availableTickets.
 */
export const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Event not found.', 404));
    }

    const event = await Event.findById(id);
    if (!event) {
      return next(new AppError('Event not found.', 404));
    }

    const {
      title,
      description,
      category,
      venue,
      city,
      eventDate,
      startTime,
      ticketPrice,
      totalTickets,
      image,
      status,
    } = req.body ?? {};

    const stringFields = { title, description, category, venue, city, startTime };
    for (const [field, value] of Object.entries(stringFields)) {
      if (value !== undefined) {
        if (!isNonEmptyString(value)) {
          return next(new AppError(`${field} cannot be empty.`, 400));
        }
        event[field] = value.trim();
      }
    }

    if (eventDate !== undefined) {
      const parsedDate = new Date(eventDate);
      if (Number.isNaN(parsedDate.getTime())) {
        return next(new AppError('Please provide a valid eventDate.', 400));
      }
      event.eventDate = parsedDate;
    }

    if (ticketPrice !== undefined) {
      const numericPrice = Number(ticketPrice);
      if (ticketPrice === '' || !Number.isFinite(numericPrice) || numericPrice < 0) {
        return next(new AppError('Ticket price must be a non-negative number.', 400));
      }
      event.ticketPrice = numericPrice;
    }

    if (totalTickets !== undefined) {
      const numericTotalTickets = Number(totalTickets);
      if (!Number.isInteger(numericTotalTickets) || numericTotalTickets < 1) {
        return next(new AppError('Total tickets must be a positive whole number.', 400));
      }

      const reservedTickets = event.totalTickets - event.availableTickets;
      if (numericTotalTickets < reservedTickets) {
        return next(
          new AppError(
            `Total tickets cannot be less than already reserved tickets (${reservedTickets}).`,
            400
          )
        );
      }

      event.totalTickets = numericTotalTickets;
      event.availableTickets = numericTotalTickets - reservedTickets;
    }

    if (image !== undefined) {
      event.image = typeof image === 'string' && image.trim() ? image.trim() : undefined;
    }

    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return next(
          new AppError('Status must be upcoming, completed, or cancelled.', 400)
        );
      }
      event.status = status;
    }

    const updatedEvent = await event.save();

    res.status(200).json({
      success: true,
      message: 'Event updated successfully.',
      event: updatedEvent,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/events/:id
 * Deletes an event (Admin only) if no confirmed bookings reference it.
 */
export const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Event not found.', 404));
    }

    const event = await Event.findById(id);
    if (!event) {
      return next(new AppError('Event not found.', 404));
    }

    const hasConfirmedBookings = await Booking.exists({
      event: event._id,
      status: 'confirmed',
    });

    if (hasConfirmedBookings) {
      return next(
        new AppError(
          'Cannot delete event because confirmed bookings exist for this event.',
          400
        )
      );
    }

    await event.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Event deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
