import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Event category is required'],
      trim: true,
    },
    venue: {
      type: String,
      required: [true, 'Event venue is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'Event city is required'],
      trim: true,
    },
    eventDate: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      trim: true,
    },
    ticketPrice: {
      type: Number,
      required: [true, 'Ticket price is required'],
      min: [0, 'Ticket price cannot be negative'],
    },
    totalTickets: {
      type: Number,
      required: [true, 'Total tickets is required'],
      min: [1, 'Total tickets must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'Total tickets must be a whole number',
      },
    },
    availableTickets: {
      type: Number,
      required: [true, 'Available tickets is required'],
      min: [0, 'Available tickets cannot be negative'],
      validate: [
        {
          validator: Number.isInteger,
          message: 'Available tickets must be a whole number',
        },
        {
          validator(value) {
            if (value < 0) return false;
            const total =
              typeof this.totalTickets === 'number'
                ? this.totalTickets
                : this.getUpdate?.()?.$set?.totalTickets ?? this.getUpdate?.()?.totalTickets;
            if (typeof total === 'number') {
              return value <= total;
            }
            return true;
          },
          message: 'Available tickets cannot exceed total tickets',
        },
      ],
    },
    image: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ['upcoming', 'completed', 'cancelled'],
        message: 'Status must be upcoming, completed, or cancelled',
      },
      default: 'upcoming',
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ eventDate: 1 });
eventSchema.index({ category: 1, eventDate: 1 });

const Event = mongoose.model('Event', eventSchema);

export default Event;
