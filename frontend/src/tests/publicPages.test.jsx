import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import HomePage from '../pages/HomePage';
import Events from '../pages/Events';
import EventDetails from '../pages/EventDetails';

const mockUseAuth = vi.fn();
const mockFetchEvents = vi.fn();
const mockFetchEventById = vi.fn();
const mockCreateBooking = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../services/api', () => ({
  fetchEvents: (...args) => mockFetchEvents(...args),
  fetchEventById: (...args) => mockFetchEventById(...args),
  createBooking: (...args) => mockCreateBooking(...args),
}));

const sampleEvent = {
  _id: 'evt-100',
  title: 'React Summit',
  description: 'Deep dive into React.',
  category: 'Technology',
  status: 'upcoming',
  eventDate: new Date(Date.now() + 10 * 86400000).toISOString(),
  startTime: '10:00 AM',
  venue: 'Convention Center',
  city: 'Bengaluru',
  ticketPrice: 50,
  totalTickets: 20,
  availableTickets: 3,
};

describe('Public Pages', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
    mockFetchEvents.mockReset();
    mockFetchEventById.mockReset();
    mockCreateBooking.mockReset();
    mockUseAuth.mockReturnValue({ isAuthenticated: false, user: null });
  });

  describe('HomePage', () => {
    it('fetches and displays live upcoming events and category links', async () => {
      mockFetchEvents.mockResolvedValue({ events: [sampleEvent] });

      render(
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      );

      expect(
        screen.getByText(/Simple, reliable event ticketing with EventEase/i)
      ).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText('React Summit')).toBeInTheDocument();
      });

      expect(mockFetchEvents).toHaveBeenCalledWith({
        status: 'upcoming',
        page: 1,
        limit: 3,
      });
      expect(screen.getByRole('link', { name: /^Technology$/i })).toHaveAttribute(
        'href',
        '/events?category=Technology'
      );
    });
  });

  describe('Events', () => {
    it('loads events, supports search/filtering, and paginates', async () => {
      mockFetchEvents
        .mockResolvedValueOnce({
          events: [sampleEvent],
          totalPages: 2,
          totalEvents: 2,
        })
        .mockResolvedValueOnce({
          events: [{ ...sampleEvent, _id: 'evt-200', title: 'Jazz Night', category: 'Music' }],
          totalPages: 1,
          totalEvents: 1,
        });

      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={['/events']}>
          <Routes>
            <Route path="/events" element={<Events />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('React Summit')).toBeInTheDocument();
      });

      await user.type(screen.getByLabelText('Search by event title'), 'Jazz');
      await user.selectOptions(screen.getByLabelText('Filter by status'), 'upcoming');
      await user.click(screen.getByRole('button', { name: /apply filters/i }));

      await waitFor(() => {
        expect(screen.getByText('Jazz Night')).toBeInTheDocument();
      });

      expect(mockFetchEvents).toHaveBeenLastCalledWith({
        search: 'Jazz',
        category: '',
        city: '',
        date: '',
        status: 'upcoming',
        page: 1,
        limit: 9,
      });
    });

    it('renders empty state when no events match', async () => {
      mockFetchEvents.mockResolvedValue({
        events: [],
        totalPages: 0,
        totalEvents: 0,
      });

      render(
        <MemoryRouter initialEntries={['/events']}>
          <Events />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('No events found')).toBeInTheDocument();
      });
    });
  });

  describe('EventDetails', () => {
    it('redirects unauthenticated users to login when attempting to book', async () => {
      mockFetchEventById.mockResolvedValue({ event: sampleEvent });
      const user = userEvent.setup();

      render(
        <MemoryRouter initialEntries={['/events/evt-100']}>
          <Routes>
            <Route path="/events/:id" element={<EventDetails />} />
            <Route path="/login" element={<div>Login Redirect Target</div>} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('React Summit')).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /sign in to book tickets/i }));
      expect(screen.getByText('Login Redirect Target')).toBeInTheDocument();
    });

    it('adjusts ticket quantity, calculates total, submits booking, and displays confirmation', async () => {
      mockUseAuth.mockReturnValue({
        isAuthenticated: true,
        user: { name: 'Asha', role: 'user' },
      });
      mockFetchEventById.mockResolvedValue({ event: sampleEvent });
      mockCreateBooking.mockResolvedValue({
        booking: {
          _id: 'bk-1',
          bookingId: 'BK-CONF1234',
          eventTitle: 'React Summit',
          quantity: 2,
          totalAmount: 100,
          status: 'confirmed',
          event: { availableTickets: 1 },
        },
      });

      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={['/events/evt-100']}>
          <Routes>
            <Route path="/events/:id" element={<EventDetails />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('React Summit')).toBeInTheDocument();
      });

      expect(screen.getByTestId('ticket-quantity')).toHaveTextContent('1');
      expect(screen.getByText('$50.00')).toBeInTheDocument();

      await user.click(screen.getByLabelText('Increase ticket quantity'));
      expect(screen.getByTestId('ticket-quantity')).toHaveTextContent('2');
      expect(screen.getByText('$100.00')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /book tickets/i }));

      await waitFor(() => {
        expect(screen.getByText('Booking Confirmed')).toBeInTheDocument();
      });

      expect(mockCreateBooking).toHaveBeenCalledWith({
        eventId: 'evt-100',
        quantity: 2,
      });
      expect(screen.getByText('BK-CONF1234')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /view booking details/i })).toHaveAttribute(
        'href',
        '/bookings/bk-1'
      );
    });
  });
});
