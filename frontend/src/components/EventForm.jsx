import { useState } from 'react';
import { AlertCircle, Image as ImageIcon, Loader2, Save, X } from 'lucide-react';
import { FALLBACK_EVENT_IMAGE } from '../services/eventImages';

const formatInputDate = (dateValue) => {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

function EventForm({ initialData, onSubmit, onCancel, isSubmitting, serverError }) {
  const isEditMode = Boolean(initialData?._id);

  const [formData, setFormData] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    category: initialData?.category || '',
    venue: initialData?.venue || '',
    city: initialData?.city || '',
    eventDate: formatInputDate(initialData?.eventDate),
    startTime: initialData?.startTime || '',
    ticketPrice: initialData?.ticketPrice ?? '',
    totalTickets: initialData?.totalTickets ?? '',
    image: initialData?.image || '',
    status: initialData?.status || 'upcoming',
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [imagePreviewError, setImagePreviewError] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === 'image') {
      setImagePreviewError(false);
    }
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const errors = {};
    if (!formData.title.trim()) errors.title = 'Title is required.';
    if (!formData.description.trim()) errors.description = 'Description is required.';
    if (!formData.category.trim()) errors.category = 'Category is required.';
    if (!formData.venue.trim()) errors.venue = 'Venue is required.';
    if (!formData.city.trim()) errors.city = 'City is required.';
    if (!formData.eventDate) errors.eventDate = 'Event date is required.';
    if (!formData.startTime.trim()) errors.startTime = 'Start time is required.';

    const price = Number(formData.ticketPrice);
    if (formData.ticketPrice === '' || !Number.isFinite(price) || price < 0) {
      errors.ticketPrice = 'Ticket price must be 0 or greater.';
    }

    const total = Number(formData.totalTickets);
    if (formData.totalTickets === '' || !Number.isInteger(total) || total < 1) {
      errors.totalTickets = 'Total tickets must be a positive whole number.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      title: formData.title.trim(),
      description: formData.description.trim(),
      category: formData.category.trim(),
      venue: formData.venue.trim(),
      city: formData.city.trim(),
      eventDate: formData.eventDate,
      startTime: formData.startTime.trim(),
      ticketPrice: Number(formData.ticketPrice),
      totalTickets: Number(formData.totalTickets),
      image: formData.image.trim(),
      status: formData.status,
    });
  };

  const previewUrl = formData.image.trim();

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-slate-900 via-indigo-950 to-violet-950 px-6 py-4 text-white">
        <div>
          <h2 className="text-lg font-bold tracking-tight">
            {isEditMode ? 'Edit Event' : 'Create New Event'}
          </h2>
          <p className="text-xs text-indigo-200/80">
            {isEditMode
              ? 'Update schedule, pricing, or capacity details.'
              : 'Publish a new event to the EventEase catalog.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close form"
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-6">
        {serverError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="title" className="block text-sm font-medium text-slate-700">
              Event Title
            </label>
            <input
              id="title"
              name="title"
              type="text"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Global Cloud & AI Summit 2026"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.title}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="description" className="block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the agenda, speakers, or highlights..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.description}</p>
            )}
          </div>

          <div>
            <label htmlFor="category" className="block text-sm font-medium text-slate-700">
              Category
            </label>
            <input
              id="category"
              name="category"
              type="text"
              value={formData.category}
              onChange={handleChange}
              placeholder="Technology, Music, Design, Sports..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
            />
            {fieldErrors.category && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.category}</p>
            )}
          </div>

          <div>
            <label htmlFor="status" className="block text-sm font-medium text-slate-700">
              Status
            </label>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
            >
              <option value="upcoming">Upcoming</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label htmlFor="venue" className="block text-sm font-medium text-slate-700">
              Venue
            </label>
            <input
              id="venue"
              name="venue"
              type="text"
              value={formData.venue}
              onChange={handleChange}
              placeholder="Convention Center"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
            />
            {fieldErrors.venue && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.venue}</p>
            )}
          </div>

          <div>
            <label htmlFor="city" className="block text-sm font-medium text-slate-700">
              City
            </label>
            <input
              id="city"
              name="city"
              type="text"
              value={formData.city}
              onChange={handleChange}
              placeholder="Bengaluru"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
            />
            {fieldErrors.city && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.city}</p>
            )}
          </div>

          <div>
            <label htmlFor="eventDate" className="block text-sm font-medium text-slate-700">
              Event Date
            </label>
            <input
              id="eventDate"
              name="eventDate"
              type="date"
              value={formData.eventDate}
              onChange={handleChange}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
            />
            {fieldErrors.eventDate && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.eventDate}</p>
            )}
          </div>

          <div>
            <label htmlFor="startTime" className="block text-sm font-medium text-slate-700">
              Start Time
            </label>
            <input
              id="startTime"
              name="startTime"
              type="text"
              value={formData.startTime}
              onChange={handleChange}
              placeholder="06:30 PM"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
            />
            {fieldErrors.startTime && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.startTime}</p>
            )}
          </div>

          <div>
            <label htmlFor="ticketPrice" className="block text-sm font-medium text-slate-700">
              Ticket Price ($)
            </label>
            <input
              id="ticketPrice"
              name="ticketPrice"
              type="number"
              min="0"
              step="0.01"
              value={formData.ticketPrice}
              onChange={handleChange}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
            />
            {fieldErrors.ticketPrice && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.ticketPrice}</p>
            )}
          </div>

          <div>
            <label htmlFor="totalTickets" className="block text-sm font-medium text-slate-700">
              Total Ticket Quantity
            </label>
            <input
              id="totalTickets"
              name="totalTickets"
              type="number"
              min="1"
              step="1"
              value={formData.totalTickets}
              onChange={handleChange}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
            />
            {isEditMode && (
              <p className="mt-1 text-xs text-slate-500">
                Currently available: {initialData.availableTickets} of {initialData.totalTickets}
              </p>
            )}
            {fieldErrors.totalTickets && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.totalTickets}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="image" className="block text-sm font-medium text-slate-700">
              Event Image URL (optional)
            </label>
            <input
              id="image"
              name="image"
              type="url"
              value={formData.image}
              onChange={handleChange}
              placeholder="https://images.unsplash.com/..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
            />

            {previewUrl && (
              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600">
                  <ImageIcon className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Image Preview</span>
                </div>
                <img
                  src={imagePreviewError ? FALLBACK_EVENT_IMAGE : previewUrl}
                  alt="Event preview"
                  onError={() => setImagePreviewError(true)}
                  className="h-44 w-full object-cover"
                />
                {imagePreviewError && (
                  <p className="px-3 py-1.5 text-xs text-amber-700">
                    Could not load custom image URL; showing fallback preview.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition-all hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>{isEditMode ? 'Update Event' : 'Save Event'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}

export default EventForm;
