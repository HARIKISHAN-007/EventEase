import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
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

function ManageEvents() {
  const [events, setEvents] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [formOpen, setFormOpen] = useState(false);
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
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/admin"
            className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Admin Dashboard</span>
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Manage Events
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          <span>New Event</span>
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
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-600">
          No events found. Click &ldquo;New Event&rdquo; to create one.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Tickets</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((event) => (
                  <tr key={event._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">{event.title}</p>
                      <p className="text-xs text-slate-500">{event.category}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {formatEventDate(event.eventDate)}
                      <span className="block text-xs text-slate-400">{event.startTime}</span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {event.venue}, {event.city}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-900">
                      {formatPrice(event.ticketPrice)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {event.availableTickets} / {event.totalTickets}
                    </td>
                    <td className="px-4 py-3.5 capitalize text-slate-700">{event.status}</td>
                    <td className="px-4 py-3.5 text-right">
                      {confirmDeleteId === event._id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={deletingId === event._id}
                            onClick={() => handleDelete(event._id)}
                            className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
                          >
                            {deletingId === event._id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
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
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(event._id)}
                            aria-label={`Delete ${event.title}`}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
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
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-indigo-600">{event.category}</p>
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
                        className="rounded-md bg-red-600 px-2.5 py-1 font-medium text-white hover:bg-red-700 disabled:opacity-60"
                      >
                        {deletingId === event._id ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(event)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(event._id)}
                        className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 font-medium text-red-600"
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

export default ManageEvents;
