import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import EventCard from '../components/EventCard';
import AlertBanner from '../components/AlertBanner';
import LoadingState from '../components/LoadingState';
import ProtectedRoute from '../components/ProtectedRoute';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('Shared Frontend Components', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  describe('Sidebar', () => {
    it('renders Sign In and Create Account when logged out', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isAuthenticated: false,
        logout: vi.fn(),
      });

      render(
        <MemoryRouter>
          <Sidebar collapsed={false} onToggleCollapse={vi.fn()} />
        </MemoryRouter>
      );

      expect(screen.getAllByText('EventEase').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByRole('link', { name: /explore events/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /create account/i })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /my bookings/i })).not.toBeInTheDocument();
    });

    it('renders user navigation, profile, and logout while hiding admin links for standard users', async () => {
      const logoutFn = vi.fn();
      mockUseAuth.mockReturnValue({
        user: { name: 'Asha Rao', role: 'user' },
        isAuthenticated: true,
        logout: logoutFn,
      });

      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <Sidebar collapsed={false} onToggleCollapse={vi.fn()} />
        </MemoryRouter>
      );

      expect(screen.getByText('Asha Rao')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /dashboard/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /my bookings/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /^profile$/i })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /admin overview/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /manage events/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /manage bookings/i })).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /logout/i }));
      expect(logoutFn).toHaveBeenCalledTimes(1);
    });

    it('renders admin links for admin users and opens mobile sidebar drawer', async () => {
      mockUseAuth.mockReturnValue({
        user: { name: 'Admin User', role: 'admin' },
        isAuthenticated: true,
        logout: vi.fn(),
      });

      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <Sidebar collapsed={false} onToggleCollapse={vi.fn()} />
        </MemoryRouter>
      );

      expect(screen.getByRole('link', { name: /admin overview/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /manage events/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /manage bookings/i })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /open navigation menu/i }));
      expect(screen.getByLabelText('Mobile sidebar navigation')).toBeInTheDocument();
    });
  });

  describe('EventCard', () => {
    it('displays event details, price, availability, and sold out state', () => {
      const sampleEvent = {
        _id: 'evt-1',
        title: 'Cloud Conf',
        category: 'Technology',
        status: 'upcoming',
        eventDate: '2026-12-20T00:00:00.000Z',
        startTime: '09:30 AM',
        venue: 'Expo Center',
        city: 'Bengaluru',
        ticketPrice: 45,
        totalTickets: 100,
        availableTickets: 25,
      };

      const { rerender } = render(
        <MemoryRouter>
          <EventCard event={sampleEvent} />
        </MemoryRouter>
      );

      expect(screen.getByText('Cloud Conf')).toBeInTheDocument();
      expect(screen.getByText('$45.00')).toBeInTheDocument();
      expect(screen.getByText('25 / 100 left')).toBeInTheDocument();

      rerender(
        <MemoryRouter>
          <EventCard event={{ ...sampleEvent, ticketPrice: 0, availableTickets: 0 }} />
        </MemoryRouter>
      );

      expect(screen.getByText('Free')).toBeInTheDocument();
      expect(screen.getByText('Sold out')).toBeInTheDocument();
    });
  });

  describe('AlertBanner & LoadingState', () => {
    it('renders error and success alerts and invokes retry handler', async () => {
      const retryFn = vi.fn();
      const user = userEvent.setup();

      const { rerender } = render(
        <AlertBanner type="error" message="Request failed" onRetry={retryFn} />
      );
      expect(screen.getByRole('alert')).toHaveTextContent('Request failed');
      await user.click(screen.getByRole('button', { name: /retry/i }));
      expect(retryFn).toHaveBeenCalledTimes(1);

      rerender(<AlertBanner type="success" message="Saved successfully" />);
      expect(screen.getByRole('status')).toHaveTextContent('Saved successfully');
    });

    it('renders loading indicator with message', () => {
      render(<LoadingState message="Fetching records..." />);
      expect(screen.getByText('Fetching records...')).toBeInTheDocument();
    });
  });

  describe('ProtectedRoute', () => {
    it('shows loading state while restoring authentication', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isAuthenticated: false,
        isLoading: true,
      });

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Secret Dashboard</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Verifying session...')).toBeInTheDocument();
    });

    it('redirects unauthenticated users to /login', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Secret Dashboard</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Login Page')).toBeInTheDocument();
    });

    it('enforces admin role restrictions and permits authorized admins', () => {
      mockUseAuth.mockReturnValue({
        user: { name: 'Normal User', role: 'user' },
        isAuthenticated: true,
        isLoading: false,
      });

      const { unmount } = render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/dashboard" element={<div>User Dashboard</div>} />
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<div>Admin Panel</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('User Dashboard')).toBeInTheDocument();
      unmount();

      mockUseAuth.mockReturnValue({
        user: { name: 'Admin User', role: 'admin' },
        isAuthenticated: true,
        isLoading: false,
      });

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/dashboard" element={<div>User Dashboard</div>} />
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<div>Admin Panel</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Admin Panel')).toBeInTheDocument();
    });
  });
});
