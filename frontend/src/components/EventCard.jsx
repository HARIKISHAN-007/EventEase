import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Tag, Ticket } from 'lucide-react';
import { formatEventDate, formatPrice } from '../services/formatters';

const STATUS_BADGE_STYLES = {
  upcoming: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  completed: 'border-slate-200 bg-slate-100 text-slate-700',
  cancelled: 'border-red-200 bg-red-50 text-red-700',
};

function EventCard({ event }) {
  return (
    <Link
      to={`/events/${event._id}`}
      className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-indigo-300"
    >
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600">
            <Tag className="h-3.5 w-3.5" />
            <span>{event.category}</span>
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
              STATUS_BADGE_STYLES[event.status] || STATUS_BADGE_STYLES.upcoming
            }`}
          >
            {event.status}
          </span>
        </div>

        <h2 className="text-lg font-semibold text-slate-900 transition-colors group-hover:text-indigo-600">
          {event.title}
        </h2>

        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{formatEventDate(event.eventDate)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{event.startTime}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">
              {event.venue}, {event.city}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
        <span className="font-semibold text-slate-900">
          {formatPrice(event.ticketPrice)}
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
          <Ticket className="h-3.5 w-3.5 text-indigo-600" />
          {event.availableTickets > 0 ? (
            <span>
              {event.availableTickets} / {event.totalTickets} left
            </span>
          ) : (
            <span className="text-red-600">Sold out</span>
          )}
        </span>
      </div>
    </Link>
  );
}

export default EventCard;
