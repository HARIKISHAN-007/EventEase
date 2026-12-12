import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, MapPin, Tag, Ticket } from 'lucide-react';
import { formatEventDate, formatPrice } from '../services/formatters';
import { FALLBACK_EVENT_IMAGE, getEventImage } from '../services/eventImages';

const STATUS_BADGE_STYLES = {
  upcoming: 'border-emerald-400/40 bg-emerald-500/90 text-white',
  completed: 'border-slate-300/40 bg-slate-700/90 text-white',
  cancelled: 'border-rose-400/40 bg-rose-600/90 text-white',
};

function EventCard({ event }) {
  const [imgSrc, setImgSrc] = useState(() => getEventImage(event));

  const availabilityRatio =
    event.totalTickets > 0
      ? Math.min(100, Math.max(0, Math.round((event.availableTickets / event.totalTickets) * 100)))
      : 0;

  return (
    <Link
      to={`/events/${event._id}`}
      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-950/10"
    >
      {/* Image Banner with Gradient Overlay */}
      <div className="relative h-44 w-full overflow-hidden bg-slate-900">
        <img
          src={imgSrc}
          alt={event.title}
          onError={() => {
            if (imgSrc !== FALLBACK_EVENT_IMAGE) {
              setImgSrc(FALLBACK_EVENT_IMAGE);
            }
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />

        <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600/90 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
            <Tag className="h-3 w-3" />
            <span>{event.category}</span>
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize backdrop-blur-xs ${
              STATUS_BADGE_STYLES[event.status] || STATUS_BADGE_STYLES.upcoming
            }`}
          >
            {event.status}
          </span>
        </div>

        <div className="absolute right-3 bottom-3 left-3 flex items-end justify-between gap-2">
          <span className="rounded-lg bg-white/95 px-2.5 py-1 text-sm font-bold tabular-nums text-slate-900 shadow-xs">
            {formatPrice(event.ticketPrice)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-950/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
            <Calendar className="h-3.5 w-3.5 text-indigo-300" />
            <span>{formatEventDate(event.eventDate)}</span>
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 transition-colors group-hover:text-indigo-600">
            {event.title}
          </h2>

          <div className="mt-3 space-y-1.5 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-indigo-500" />
              <span>{event.startTime}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-indigo-500" />
              <span className="truncate">
                {event.venue}, {event.city}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
              <Ticket className="h-3.5 w-3.5 text-indigo-600" />
              {event.availableTickets > 0 ? (
                <span>
                  {event.availableTickets} / {event.totalTickets} left
                </span>
              ) : (
                <span className="font-semibold text-rose-600">Sold out</span>
              )}
            </span>
            <span className="tabular-nums text-slate-400">{availabilityRatio}% open</span>
          </div>

          <div className="mb-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                event.availableTickets === 0
                  ? 'bg-rose-500'
                  : 'bg-gradient-to-r from-indigo-500 to-violet-600'
              }`}
              style={{ width: `${availabilityRatio}%` }}
            />
          </div>

          <div className="flex items-center justify-end">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 transition-transform group-hover:translate-x-0.5">
              <span>{event.availableTickets > 0 && event.status === 'upcoming' ? 'Book Tickets' : 'View Details'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default EventCard;
