import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import EventForm from '../components/EventForm';
import LoadingState from '../components/LoadingState';
import AlertBanner from '../components/AlertBanner';
import {
  createEvent,
  deleteEvent,
  fetchEvents,
  updateEvent,
} from '../services/api';
import { formatEventDate, formatPrice } from '../services/formatters';
import { FALLBACK_EVENT_IMAGE, getEventImage } from '../services/eventImages';

function ManageEvents() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [formOpen, setFormOpen] = useState(() => searchParams.get('new') === '1');
  const [editingEvent, setEditingEvent] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadEvents = useCallback(async (pageToLoad) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchEvents({ page: pageToLoad, limit: 10 });
      setEvents(data.events || []);
      setTotalPages(data.totalPages ?? 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents(currentPage);
  }, [currentPage, loadEvents]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingEvent(null);
      setFormOpen(true);
    }
  }, [searchParams]);

  const openCreateForm = () => {
    setEditingEvent(null);
    setFormError('');
    setSuccessMessage('');
    setFormOpen(true);
  };

  const openEditForm = (event) => {
    setEditingEvent(event);
    setFormError('');
    setSuccessMessage('');
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingEvent(null);
    setFormError('');
    if (searchParams.get('new') === '1') {
      setSearchParams({});
    }
  };

  const handleFormSubmit = async (payload) => {
    setSubmitting(true);
    setFormError('');
    setSuccessMessage('');
    try {
      if (editingEvent?._id) {
        await updateEvent(editingEvent._id, payload);
        setSuccessMessage('Event updated successfully.');
      } else {
        await createEvent(payload);
        setSuccessMessage('Event created successfully.');
      }
      closeForm();
      await loadEvents(currentPage);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save event.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    setError('');
    setSuccessMessage('');
    try {
      await deleteEvent(id);
      setConfirmDeleteId(null);
      setSuccessMessage('Event deleted successfully.');
      const nextPage = events.length === 1 && currentPage > 1 ? currentPage - 1 : currentPage;
      if (nextPage !== currentPage) {
        setCurrentPage(nextPage);
      } else {
        await loadEvents(currentPage);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete event.');
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/admin"
            className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Admin Dashboard</span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Manage Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, and manage event schedules and ticket capacities.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition-all hover:from-indigo-500 hover:to-violet-500"
        >
          <Plus className="h-4 w-4" />
          <span>Add Event</span>
        </button>
      </div>

      <AlertBanner type="success" message={successMessage} className="mb-6" />
      <AlertBanner type="error" message={error} className="mb-6" />

      {formOpen && (
        <div className="mb-8">
          <EventForm
            key={editingEvent?._id || 'new'}
            initialData={editingEvent}
            onSubmit={handleFormSubmit}
            onCancel={closeForm}
            isSubmitting={submitting}
            serverError={formError}
          />
        </div>
      )}

      {loading ? (
        <LoadingState message="Loading events..." minHeightClass="min-h-[220px]" />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-xs">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Calendar className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-base font-bold text-slate-900">No events yet</h2>
          <p className="mt-1 text-sm text-slate-600">
            Get started by publishing your first event to the EventEase catalog.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 hover:from-indigo-500 hover:to-violet-500"
          >
            <Plus className="h-4 w-4" />
            <span>Add Event</span>
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Location</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Tickets</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((event) => (
                  <tr key={event._id} className="transition-colors hover:bg-indigo-50/30">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={getEventImage(event)}
                          alt={event.title}
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_EVENT_IMAGE;
                          }}
                          className="h-10 w-14 shrink-0 rounded-lg object-cover"
                        />
                        <div>
                          <p className="font-semibold text-slate-900">{event.title}</p>
                          <p className="text-xs text-indigo-600">{event.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {formatEventDate(event.eventDate)}
                      <span className="block text-xs text-slate-400">{event.startTime}</span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {event.venue}, {event.city}
                    </td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums text-slate-900">
                      {formatPrice(event.ticketPrice)}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-slate-600">
                      {event.availableTickets} / {event.totalTickets}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                        {event.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {confirmDeleteId === event._id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={deletingId === event._id}
                            onClick={() => handleDelete(event._id)}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                          >
                            {deletingId === event._id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditForm(event)}
                            aria-label={`Edit ${event.title}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-200 hover:text-indigo-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(event._id)}
                            aria-label={`Delete ${event.title}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {events.map((event) => (
              <div
                key={event._id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-indigo-600">{event.category}</p>
                    <p className="font-semibold text-slate-900">{event.title}</p>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                    {event.status}
                  </span>
                </div>

                <p className="mt-2 text-xs text-slate-600">
                  {formatEventDate(event.eventDate)} &middot; {event.startTime}
                </p>
                <p className="text-xs text-slate-600">
                  {event.venue}, {event.city}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                  <span className="font-semibold text-slate-900">
                    {formatPrice(event.ticketPrice)} &middot; {event.availableTickets}/
                    {event.totalTickets} left
                  </span>

                  {confirmDeleteId === event._id ? (
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={deletingId === event._id}
                        onClick={() => handleDelete(event._id)}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 font-medium text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        {deletingId === event._id ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(event)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(event._id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 font-medium text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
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

export default ManageEvents;
