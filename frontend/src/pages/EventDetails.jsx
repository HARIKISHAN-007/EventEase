import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Tag,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createBooking, fetchEventById } from '../services/api';

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
};

const formatPrice = (price) => {
  if (Number(price) === 0) return 'Free';
  return `$${Number(price).toFixed(2)}`;
};

function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [quantity, setQuantity] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    let active = true;

    const loadEvent = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchEventById(id);
        if (active) {
          setEvent(data.event);
          setQuantity(1);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load event details.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadEvent();
    return () => {
      active = false;
    };
  }, [id]);

  const handleDecrease = () => {
    setQuantity((q) => Math.max(1, q - 1));
    setBookingError('');
  };

  const handleIncrease = () => {
    if (!event) return;
    setQuantity((q) => Math.min(event.availableTickets, q + 1));
    setBookingError('');
  };

  const handleBookTickets = async () => {
    if (!event || bookingLoading) return;

    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }

    setBookingLoading(true);
    setBookingError('');
    try {
      const data = await createBooking({
        eventId: event._id,
        quantity,
      });

      setConfirmedBooking(data.booking);
      const updatedAvailable = data.booking?.event?.availableTickets;
      setEvent((prev) =>
        prev
          ? {
              ...prev,
              availableTickets:
                typeof updatedAvailable === 'number'
                  ? updatedAvailable
                  : Math.max(0, prev.availableTickets - quantity),
            }
          : prev
      );
      setQuantity(1);
    } catch (err) {
      setBookingError(
        err.response?.data?.message || 'Unable to complete booking. Please try again.'
      );
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Loading event details...</span>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/events"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Events</span>
        </Link>

        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error || 'Event not found.'}</span>
        </div>
      </section>
    );
  }

  const isPastEvent = new Date(event.eventDate).getTime() < Date.now();
  const isSoldOut = event.availableTickets <= 0;
  const isUnavailable = event.status !== 'upcoming' || isPastEvent || isSoldOut;
  const calculatedTotal = Number(event.ticketPrice) * quantity;

  const getUnavailableReason = () => {
    if (event.status === 'cancelled') return 'This event has been cancelled.';
    if (event.status === 'completed') return 'This event has already completed.';
    if (isPastEvent) return 'This event date has already passed.';
    if (isSoldOut) return 'All tickets for this event are currently sold out.';
    return '';
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Events</span>
      </Link>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {event.image && (
          <img
            src={event.image}
            alt={event.title}
            className="h-64 w-full border-b border-slate-200 object-cover"
          />
        )}

        <div className="p-6 sm:p-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600">
              <Tag className="h-3.5 w-3.5" />
              <span>{event.category}</span>
            </span>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-0.5 text-xs font-medium capitalize text-slate-700">
              {event.status}
            </span>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            {event.title}
          </h1>

          <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-slate-600">
            {event.description}
          </p>

          <dl className="mt-8 grid gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Date
                </dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900">
                  {formatDate(event.eventDate)}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Start Time
                </dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900">
                  {event.startTime}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Venue &amp; City
                </dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900">
                  {event.venue}, {event.city}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Price &amp; Availability
                </dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900">
                  {formatPrice(event.ticketPrice)} &middot; {event.availableTickets} of{' '}
                  {event.totalTickets} tickets available
                </dd>
              </div>
            </div>
          </dl>

          {confirmedBooking && (
            <div
              role="status"
              className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50 p-6"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                <div className="flex-1">
                  <h2 className="text-lg font-semibold text-emerald-950">
                    Booking Confirmed
                  </h2>
                  <p className="mt-1 text-sm text-emerald-800">
                    Your tickets have been reserved. Keep your booking reference for entry.
                  </p>

                  <dl className="mt-4 grid gap-3 border-t border-emerald-200 pt-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-medium uppercase text-emerald-700">
                        Booking ID
                      </dt>
                      <dd className="mt-0.5 font-mono font-semibold text-emerald-950">
                        {confirmedBooking.bookingId}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase text-emerald-700">
                        Status
                      </dt>
                      <dd className="mt-0.5 font-medium capitalize text-emerald-950">
                        {confirmedBooking.status}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase text-emerald-700">
                        Event
                      </dt>
                      <dd className="mt-0.5 font-medium text-emerald-950">
                        {confirmedBooking.eventTitle}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase text-emerald-700">
                        Tickets &amp; Total
                      </dt>
                      <dd className="mt-0.5 font-medium text-emerald-950">
                        {confirmedBooking.quantity}{' '}
                        {confirmedBooking.quantity === 1 ? 'ticket' : 'tickets'} &middot;{' '}
                        {formatPrice(confirmedBooking.totalAmount)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <Link
                      to={`/bookings/${confirmedBooking._id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
                    >
                      <span>View Booking Details</span>
                    </Link>
                    <Link
                      to="/my-bookings"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-4 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-100"
                    >
                      <span>My Bookings</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 border-t border-slate-200 pt-6">
            <h2 className="text-base font-semibold text-slate-900">Reserve Tickets</h2>

            {bookingError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{bookingError}</span>
              </div>
            )}

            {isUnavailable ? (
              <p className="mt-3 text-sm text-slate-600">{getUnavailableReason()}</p>
            ) : (
              <div className="mt-4 flex flex-col justify-between gap-5 rounded-xl border border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <span className="block text-xs font-medium uppercase tracking-wider text-slate-500">
                      Quantity
                    </span>
                    <div className="mt-1.5 inline-flex items-center rounded-lg border border-slate-300 bg-white">
                      <button
                        type="button"
                        onClick={handleDecrease}
                        disabled={quantity <= 1 || bookingLoading}
                        aria-label="Decrease ticket quantity"
                        className="p-2 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span
                        data-testid="ticket-quantity"
                        className="min-w-10 px-3 text-center text-sm font-semibold text-slate-900"
                      >
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={handleIncrease}
                        disabled={quantity >= event.availableTickets || bookingLoading}
                        aria-label="Increase ticket quantity"
                        className="p-2 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-medium uppercase tracking-wider text-slate-500">
                      Total Amount
                    </span>
                    <p className="mt-1.5 text-xl font-semibold text-slate-900">
                      {formatPrice(calculatedTotal)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-stretch sm:items-end">
                  <button
                    type="button"
                    onClick={handleBookTickets}
                    disabled={bookingLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {bookingLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Booking...</span>
                      </>
                    ) : (
                      <>
                        <Ticket className="h-4 w-4" />
                        <span>
                          {isAuthenticated ? 'Book Tickets' : 'Sign in to Book Tickets'}
                        </span>
                      </>
                    )}
                  </button>
                  {!isAuthenticated && (
                    <span className="mt-1.5 text-xs text-slate-500">
                      You will return to this event after signing in.
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default EventDetails;
