import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from '../pages/Login';
import Register from '../pages/Register';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('Authentication Pages', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  describe('Login', () => {
    it('validates email/password fields and displays backend errors', async () => {
      const loginFn = vi.fn().mockRejectedValue({
        response: { data: { message: 'Invalid email or password.' } },
      });
      mockUseAuth.mockReturnValue({
        isAuthenticated: false,
        isLoading: false,
        login: loginFn,
      });

      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<Login />} />
          </Routes>
        </MemoryRouter>
      );

      await user.click(screen.getByRole('button', { name: /sign in/i }));
      expect(screen.getByText('Email is required.')).toBeInTheDocument();
      expect(screen.getByText('Password is required.')).toBeInTheDocument();

      await user.type(screen.getByLabelText(/email address/i), 'asha@example.com');
      await user.type(screen.getByLabelText(/^password$/i), 'wrongpass');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');
      });
    });

    it('submits valid login credentials and navigates to dashboard', async () => {
      const loginFn = vi.fn().mockResolvedValue({ name: 'Asha', role: 'user' });
      mockUseAuth.mockReturnValue({
        isAuthenticated: false,
        isLoading: false,
        login: loginFn,
      });

      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/dashboard" element={<div>User Dashboard Target</div>} />
          </Routes>
        </MemoryRouter>
      );

      await user.type(screen.getByLabelText(/email address/i), 'asha@example.com');
      await user.type(screen.getByLabelText(/^password$/i), 'Password123');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText('User Dashboard Target')).toBeInTheDocument();
      });
      expect(loginFn).toHaveBeenCalledWith({
        email: 'asha@example.com',
        password: 'Password123',
      });
    });
  });

  describe('Register', () => {
    it('validates fields including password confirmation and submits registration', async () => {
      const registerFn = vi.fn().mockResolvedValue({ name: 'Asha', role: 'user' });
      mockUseAuth.mockReturnValue({
        isAuthenticated: false,
        isLoading: false,
        register: registerFn,
      });

      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={['/register']}>
          <Routes>
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<div>Registered Dashboard</div>} />
          </Routes>
        </MemoryRouter>
      );

      await user.type(screen.getByLabelText(/full name/i), 'Asha Rao');
      await user.type(screen.getByLabelText(/email address/i), 'asha@example.com');
      await user.type(screen.getByLabelText(/^password$/i), 'Password123');
      await user.type(screen.getByLabelText(/confirm password/i), 'Mismatch123');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
      expect(registerFn).not.toHaveBeenCalled();

      await user.clear(screen.getByLabelText(/confirm password/i));
      await user.type(screen.getByLabelText(/confirm password/i), 'Password123');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      await waitFor(() => {
        expect(screen.getByText('Registered Dashboard')).toBeInTheDocument();
      });
      expect(registerFn).toHaveBeenCalledWith({
        name: 'Asha Rao',
        email: 'asha@example.com',
        password: 'Password123',
      });
    });
  });
});
