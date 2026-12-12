import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, ChevronLeft, ChevronRight, Filter, Search, X } from 'lucide-react';
import { fetchEvents } from '../services/api';
import EventCard from '../components/EventCard';
import LoadingState from '../components/LoadingState';
import AlertBanner from '../components/AlertBanner';

const readFiltersFromParams = (params) => ({
  search: params.get('search') || '',
  category: params.get('category') || '',
  city: params.get('city') || '',
  date: params.get('date') || '',
  status: params.get('status') || '',
});

function Events() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalEvents, setTotalEvents] = useState(0);

  const appliedFilters = useMemo(
    () => readFiltersFromParams(searchParams),
    [searchParams]
  );
  const [filters, setFilters] = useState(appliedFilters);
  const [sortBy, setSortBy] = useState('date_asc');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setFilters(appliedFilters);
    setCurrentPage(1);
  }, [appliedFilters]);

  useEffect(() => {
    let active = true;

    const loadEvents = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchEvents({
          ...appliedFilters,
          page: currentPage,
          limit: 9,
        });
        if (active) {
          setEvents(data.events || []);
          setTotalPages(data.totalPages ?? 0);
          setTotalEvents(data.totalEvents ?? 0);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load events.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadEvents();
    return () => {
      active = false;
    };
  }, [appliedFilters, currentPage]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    const nextParams = {};
    for (const [key, value] of Object.entries(filters)) {
      if (value.trim()) nextParams[key] = value.trim();
    }
    setCurrentPage(1);
    setSearchParams(nextParams);
  };

  const handleResetFilters = () => {
    const empty = { search: '', category: '', city: '', date: '', status: '' };
    setFilters(empty);
    setCurrentPage(1);
    setSearchParams({});
  };

  const hasActiveFilters = Object.values(appliedFilters).some((v) => v !== '');

  const sortedEvents = useMemo(() => {
    const list = [...events];
    if (sortBy === 'price_asc') {
      return list.sort((a, b) => a.ticketPrice - b.ticketPrice);
    }
    if (sortBy === 'price_desc') {
      return list.sort((a, b) => b.ticketPrice - a.ticketPrice);
    }
    if (sortBy === 'availability_desc') {
      return list.sort((a, b) => b.availableTickets - a.availableTickets);
    }
    return list.sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
  }, [events, sortBy]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Explore Events
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Discover upcoming and scheduled events by title, category, city, or date.
          </p>
        </div>
        {!loading && (
          <p className="rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-semibold text-slate-600 shadow-2xs">
            {totalEvents} {totalEvents === 1 ? 'event' : 'events'} found
          </p>
        )}
      </div>

      <form
        onSubmit={handleApplyFilters}
        className="mb-8 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="Search by event title..."
              aria-label="Search by event title"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
            />
          </div>

          <input
            type="text"
            name="category"
            value={filters.category}
            onChange={handleFilterChange}
            placeholder="Category (e.g. Music)"
            aria-label="Filter by category"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
          />

          <input
            type="text"
            name="city"
            value={filters.city}
            onChange={handleFilterChange}
            placeholder="City (e.g. Bengaluru)"
            aria-label="Filter by city"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
          />

          <input
            type="date"
            name="date"
            value={filters.date}
            onChange={handleFilterChange}
            aria-label="Filter by date"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
          />

          <select
            name="status"
            value={filters.status}
            onChange={handleFilterChange}
            aria-label="Filter by status"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
          >
            <option value="">All statuses</option>
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="sortEvents" className="text-xs font-medium text-slate-500">
              Sort by:
            </label>
            <select
              id="sortEvents"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-600 focus:outline-none"
            >
              <option value="date_asc">Soonest Date</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="availability_desc">Most Available</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:from-indigo-500 hover:to-violet-500"
            >
              <Filter className="h-4 w-4" />
              <span>Apply Filters</span>
            </button>
          </div>
        </div>
      </form>

      <AlertBanner message={error} className="mb-6" />

      {loading ? (
        <LoadingState message="Loading events..." minHeightClass="min-h-[280px]" />
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Calendar className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No events found</h2>
          <p className="mt-1 text-sm text-slate-600">
            {hasActiveFilters
              ? 'Try adjusting or clearing your search and filter criteria.'
              : 'No events have been published yet.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sortedEvents.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-6">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>

              <span className="text-sm text-slate-600">
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default Events;
