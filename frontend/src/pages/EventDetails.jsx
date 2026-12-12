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
import { formatLongDate, formatPrice } from '../services/formatters';
import { FALLBACK_EVENT_IMAGE, getEventImage } from '../services/eventImages';
import LoadingState from '../components/LoadingState';
import AlertBanner from '../components/AlertBanner';

function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const [event, setEvent] = useState(null);
  const [bannerImg, setBannerImg] = useState(FALLBACK_EVENT_IMAGE);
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
          setBannerImg(getEventImage(data.event));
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
    return <LoadingState message="Loading event details..." minHeightClass="min-h-[60vh]" />;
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

        <AlertBanner message={error || 'Event not found.'} />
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
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Link
        to="/events"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Events</span>
      </Link>

      <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
        {/* Hero Banner Image with Gradient Overlay */}
        <div className="relative h-64 w-full overflow-hidden bg-slate-950 sm:h-80">
          <img
            src={bannerImg}
            alt={event.title}
            onError={() => {
              if (bannerImg !== FALLBACK_EVENT_IMAGE) {
                setBannerImg(FALLBACK_EVENT_IMAGE);
              }
            }}
            className="h-full w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-transparent" />

          <div className="absolute right-6 bottom-6 left-6 text-white sm:right-8 sm:left-8">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600/90 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                <Tag className="h-3.5 w-3.5" />
                <span>{event.category}</span>
              </span>
              <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold capitalize text-white backdrop-blur-xs">
                {event.status}
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
              {event.title}
            </h1>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <p className="whitespace-pre-line text-base leading-relaxed text-slate-600">
            {event.description}
          </p>

          <dl className="mt-8 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl bg-slate-50/80 p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Calendar className="h-4.5 w-4.5" />
              </span>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Date
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                  {formatLongDate(event.eventDate)}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl bg-slate-50/80 p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <Clock className="h-4.5 w-4.5" />
              </span>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Start Time
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                  {event.startTime}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl bg-slate-50/80 p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <MapPin className="h-4.5 w-4.5" />
              </span>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Venue &amp; City
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                  {event.venue}, {event.city}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl bg-slate-50/80 p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Ticket className="h-4.5 w-4.5" />
              </span>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Price &amp; Availability
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                  {formatPrice(event.ticketPrice)} &middot; {event.availableTickets} of{' '}
                  {event.totalTickets} tickets available
                </dd>
              </div>
            </div>
          </dl>

          {confirmedBooking && (
            <div
              role="status"
              className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-6"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                <div className="flex-1">
                  <h2 className="text-lg font-bold text-emerald-950">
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
                      <dd className="mt-0.5 font-mono font-bold text-emerald-950">
                        {confirmedBooking.bookingId}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase text-emerald-700">
                        Status
                      </dt>
                      <dd className="mt-0.5 font-semibold capitalize text-emerald-950">
                        {confirmedBooking.status}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase text-emerald-700">
                        Event
                      </dt>
                      <dd className="mt-0.5 font-semibold text-emerald-950">
                        {confirmedBooking.eventTitle}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase text-emerald-700">
                        Tickets &amp; Total
                      </dt>
                      <dd className="mt-0.5 font-semibold text-emerald-950">
                        {confirmedBooking.quantity}{' '}
                        {confirmedBooking.quantity === 1 ? 'ticket' : 'tickets'} &middot;{' '}
                        {formatPrice(confirmedBooking.totalAmount)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <Link
                      to={`/bookings/${confirmedBooking._id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                    >
                      <span>View Booking Details</span>
                    </Link>
                    <Link
                      to="/my-bookings"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-100"
                    >
                      <span>My Bookings</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 border-t border-slate-100 pt-6">
            <h2 className="text-base font-bold text-slate-900">Reserve Tickets</h2>

            {bookingError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{bookingError}</span>
              </div>
            )}

            {isUnavailable ? (
              <p className="mt-3 text-sm text-slate-600">{getUnavailableReason()}</p>
            ) : (
              <div className="mt-4 flex flex-col justify-between gap-5 rounded-2xl border border-indigo-100 bg-gradient-to-r from-slate-50 via-indigo-50/40 to-violet-50/40 p-5 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Quantity
                    </span>
                    <div className="mt-1.5 inline-flex items-center rounded-xl border border-slate-300 bg-white shadow-2xs">
                      <button
                        type="button"
                        onClick={handleDecrease}
                        disabled={quantity <= 1 || bookingLoading}
                        aria-label="Decrease ticket quantity"
                        className="p-2.5 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span
                        data-testid="ticket-quantity"
                        className="min-w-10 px-3 text-center text-sm font-bold tabular-nums text-slate-900"
                      >
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={handleIncrease}
                        disabled={quantity >= event.availableTickets || bookingLoading}
                        aria-label="Increase ticket quantity"
                        className="p-2.5 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Total Amount
                    </span>
                    <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
                      {formatPrice(calculatedTotal)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-stretch sm:items-end">
                  <button
                    type="button"
                    onClick={handleBookTickets}
                    disabled={bookingLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 transition-all hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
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
