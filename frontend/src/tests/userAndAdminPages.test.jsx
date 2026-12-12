import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import UserDashboard from '../pages/UserDashboard';
import MyBookings from '../pages/MyBookings';
import BookingDetails from '../pages/BookingDetails';
import AdminDashboard from '../pages/AdminDashboard';
import ManageEvents from '../pages/ManageEvents';
import ManageBookings from '../pages/ManageBookings';

const mockUseAuth = vi.fn();
const mockFetchUserDashboard = vi.fn();
const mockFetchMyBookings = vi.fn();
const mockFetchBookingById = vi.fn();
const mockCancelBooking = vi.fn();
const mockFetchEvents = vi.fn();
const mockCreateEvent = vi.fn();
const mockUpdateEvent = vi.fn();
const mockDeleteEvent = vi.fn();
const mockFetchAdminBookings = vi.fn();
const mockFetchAdminBookingStats = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../services/api', () => ({
  fetchUserDashboard: (...args) => mockFetchUserDashboard(...args),
  fetchMyBookings: (...args) => mockFetchMyBookings(...args),
  fetchBookingById: (...args) => mockFetchBookingById(...args),
  cancelBooking: (...args) => mockCancelBooking(...args),
  fetchEvents: (...args) => mockFetchEvents(...args),
  createEvent: (...args) => mockCreateEvent(...args),
  updateEvent: (...args) => mockUpdateEvent(...args),
  deleteEvent: (...args) => mockDeleteEvent(...args),
  fetchAdminBookings: (...args) => mockFetchAdminBookings(...args),
  fetchAdminBookingStats: (...args) => mockFetchAdminBookingStats(...args),
}));

const sampleBooking = {
  _id: 'bk-101',
  bookingId: 'BK-9988AABB',
  eventTitle: 'Cloud Summit',
  eventDate: '2026-12-28T00:00:00.000Z',
  eventVenue: 'Convention Center',
  quantity: 2,
  unitPrice: 75,
  totalAmount: 150,
  status: 'confirmed',
  createdAt: '2026-12-10T10:00:00.000Z',
  event: {
    _id: 'evt-1',
    startTime: '09:00 AM',
    city: 'Bengaluru',
    status: 'upcoming',
  },
};

describe('User & Admin Pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: { name: 'Asha Rao', role: 'user' },
      isAuthenticated: true,
    });
  });

  describe('UserDashboard', () => {
    it('renders user statistics, upcoming bookings, and recent activity', async () => {
      mockFetchUserDashboard.mockResolvedValue({
        stats: {
          totalBookings: 3,
          confirmedBookings: 2,
          cancelledBookings: 1,
          upcomingEvents: 2,
        },
        upcomingBookings: [sampleBooking],
        recentBookings: [sampleBooking],
      });

      render(
        <MemoryRouter>
          <UserDashboard />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Welcome back, Asha Rao/i)).toBeInTheDocument();
      });

      expect(screen.getByText('Total Bookings')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();
      expect(screen.getAllByText('Cloud Summit').length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('MyBookings', () => {
    it('lists bookings and handles booking cancellation with confirmation', async () => {
      mockFetchMyBookings
        .mockResolvedValueOnce({ bookings: [sampleBooking] })
        .mockResolvedValueOnce({
          bookings: [{ ...sampleBooking, status: 'cancelled' }],
        });
      mockCancelBooking.mockResolvedValue({
        booking: { ...sampleBooking, status: 'cancelled' },
      });

      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <MyBookings />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('BK-9988AABB')).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /cancel booking/i }));
      await user.click(screen.getByRole('button', { name: /confirm cancel/i }));

      await waitFor(() => {
        expect(mockCancelBooking).toHaveBeenCalledWith('bk-101');
      });
      expect(screen.getByText('cancelled')).toBeInTheDocument();
    });
  });

  describe('BookingDetails', () => {
    it('renders complete booking details and unitPrice snapshot', async () => {
      mockFetchBookingById.mockResolvedValue({ booking: sampleBooking });

      render(
        <MemoryRouter initialEntries={['/bookings/bk-101']}>
          <Routes>
            <Route path="/bookings/:id" element={<BookingDetails />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('BK-9988AABB')).toBeInTheDocument();
      });

      expect(screen.getByText('Cloud Summit')).toBeInTheDocument();
      expect(screen.getByText('$150.00')).toBeInTheDocument();
    });
  });

  describe('AdminDashboard', () => {
    it('displays event KPIs, confirmed revenue, top events, and recent reservations', async () => {
      mockUseAuth.mockReturnValue({
        user: { name: 'Admin User', role: 'admin' },
        isAuthenticated: true,
      });
      mockFetchEvents
        .mockResolvedValueOnce({ totalEvents: 5, events: [] })
        .mockResolvedValueOnce({
          totalEvents: 4,
          events: [
            {
              _id: 'evt-1',
              title: 'Cloud Summit',
              venue: 'Hall A',
              city: 'Bengaluru',
              eventDate: '2026-12-28T00:00:00.000Z',
              availableTickets: 15,
              totalTickets: 20,
            },
          ],
        });
      mockFetchAdminBookingStats.mockResolvedValue({
        stats: {
          totalBookings: 8,
          confirmedBookings: 6,
          cancelledBookings: 2,
          totalTicketsReserved: 12,
          confirmedRevenue: 900,
          upcomingEventsWithBookings: 2,
        },
        topEvents: [
          {
            _id: 'evt-1',
            title: 'Cloud Summit',
            venue: 'Hall A',
            city: 'Bengaluru',
            bookingCount: 4,
            ticketsReserved: 10,
            revenue: 750,
          },
        ],
        recentBookings: [
          {
            ...sampleBooking,
            customer: { name: 'Asha Rao', email: 'asha@example.com' },
          },
        ],
      });

      render(
        <MemoryRouter>
          <AdminDashboard />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('$900.00')).toBeInTheDocument();
      });

      expect(screen.getByText('Top Events by Reservations')).toBeInTheDocument();
      expect(screen.getByText('10 tickets')).toBeInTheDocument();
    });
  });

  describe('ManageEvents', () => {
    it('creates a new event via EventForm and handles event deletion', async () => {
      mockUseAuth.mockReturnValue({
        user: { name: 'Admin User', role: 'admin' },
        isAuthenticated: true,
      });
      mockFetchEvents.mockResolvedValue({
        events: [
          {
            _id: 'evt-1',
            title: 'Existing Event',
            category: 'Technology',
            venue: 'Hall A',
            city: 'Bengaluru',
            eventDate: '2026-12-28T00:00:00.000Z',
            startTime: '10:00 AM',
            ticketPrice: 50,
            totalTickets: 50,
            availableTickets: 50,
            status: 'upcoming',
          },
        ],
        totalPages: 1,
      });
      mockCreateEvent.mockResolvedValue({
        event: { _id: 'evt-new', title: 'New Tech Summit' },
      });
      mockDeleteEvent.mockResolvedValue({ success: true });

      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <ManageEvents />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getAllByText('Existing Event').length).toBeGreaterThanOrEqual(1);
      });

      await user.click(screen.getByRole('button', { name: /add event/i }));
      expect(screen.getByText('Create New Event')).toBeInTheDocument();

      await user.type(screen.getByLabelText(/event title/i), 'New Tech Summit');
      await user.type(screen.getByLabelText(/description/i), 'Annual tech conference.');
      await user.type(screen.getByLabelText(/category/i), 'Technology');
      await user.type(screen.getByLabelText(/venue/i), 'Expo Center');
      await user.type(screen.getByLabelText(/city/i), 'Bengaluru');
      await user.type(screen.getByLabelText(/event date/i), '2026-12-30');
      await user.type(screen.getByLabelText(/start time/i), '10:00 AM');
      await user.type(screen.getByLabelText(/ticket price/i), '40');
      await user.type(screen.getByLabelText(/total ticket quantity/i), '100');

      await user.click(screen.getByRole('button', { name: /save event/i }));

      await waitFor(() => {
        expect(mockCreateEvent).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'New Tech Summit',
            category: 'Technology',
            ticketPrice: 40,
            totalTickets: 100,
          })
        );
      });

      await user.click(screen.getByLabelText('Delete Existing Event'));
      await user.click(screen.getAllByRole('button', { name: /^confirm$/i })[0]);

      await waitFor(() => {
        expect(mockDeleteEvent).toHaveBeenCalledWith('evt-1');
      });
    });
  });

  describe('ManageBookings', () => {
    it('loads admin bookings, applies status filter, and inspects booking details', async () => {
      mockUseAuth.mockReturnValue({
        user: { name: 'Admin User', role: 'admin' },
        isAuthenticated: true,
      });
      mockFetchEvents.mockResolvedValue({ events: [] });
      mockFetchAdminBookings.mockResolvedValue({
        bookings: [
          {
            ...sampleBooking,
            customer: { name: 'Asha Rao', email: 'asha@example.com' },
          },
        ],
        totalPages: 1,
        totalBookings: 1,
      });

      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <ManageBookings />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getAllByText('BK-9988AABB').length).toBeGreaterThanOrEqual(1);
      });

      await user.selectOptions(
        screen.getByLabelText('Filter by booking status'),
        'confirmed'
      );
      await user.click(screen.getByRole('button', { name: /apply filters/i }));

      await waitFor(() => {
        expect(mockFetchAdminBookings).toHaveBeenLastCalledWith({
          search: '',
          status: 'confirmed',
          eventId: '',
          date: '',
          page: 1,
          limit: 10,
        });
      });

      await user.click(screen.getAllByRole('button', { name: /inspect/i })[0]);
      expect(screen.getByText('Reservation Details')).toBeInTheDocument();
    });
  });
});
