import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Compass,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Ticket,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navLinkClass = ({ isActive }) =>
  `flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-indigo-50 text-indigo-600'
      : 'text-slate-700 hover:bg-slate-50 hover:text-indigo-600'
  }`;

const adminLinkClass = ({ isActive }) =>
  `flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-indigo-50 text-indigo-700'
      : 'text-indigo-600 hover:bg-indigo-50/70 hover:text-indigo-700'
  }`;

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = () => setMobileOpen(false);

  const handleLogout = () => {
    closeMobile();
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={closeMobile}
          className="flex items-center gap-2.5 text-slate-900 transition-colors hover:text-indigo-600"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Ticket className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">EventEase</span>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1.5 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            <Compass className="h-4 w-4" />
            <span>Home</span>
          </NavLink>

          <NavLink to="/events" className={navLinkClass}>
            <Calendar className="h-4 w-4" />
            <span>Events</span>
          </NavLink>

          {isAuthenticated ? (
            <>
              <NavLink to="/my-bookings" className={navLinkClass}>
                <Ticket className="h-4 w-4" />
                <span>My Bookings</span>
              </NavLink>

              <NavLink to="/dashboard" className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </NavLink>

              {user?.role === 'admin' && (
                <>
                  <NavLink to="/admin" end className={adminLinkClass}>
                    <ShieldCheck className="h-4 w-4" />
                    <span>Admin</span>
                  </NavLink>
                  <NavLink to="/admin/bookings" className={adminLinkClass}>
                    <Ticket className="h-4 w-4" />
                    <span>Manage Bookings</span>
                  </NavLink>
                </>
              )}

              <div className="ml-2 flex items-center gap-3 border-l border-slate-200 pl-4">
                <span className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                  <User className="h-4 w-4 text-indigo-600" />
                  <span className="max-w-[120px] truncate">{user?.name}</span>
                </span>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            </>
          ) : (
            <div className="ml-2 flex items-center gap-2 border-l border-slate-200 pl-4">
              <NavLink to="/login" className={navLinkClass}>
                <LogIn className="h-4 w-4" />
                <span>Login</span>
              </NavLink>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
              >
                <UserPlus className="h-4 w-4" />
                <span>Register</span>
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 py-4 md:hidden"
        >
          <div className="flex flex-col space-y-1.5">
            <NavLink to="/" end onClick={closeMobile} className={navLinkClass}>
              <Compass className="h-4 w-4" />
              <span>Home</span>
            </NavLink>

            <NavLink to="/events" onClick={closeMobile} className={navLinkClass}>
              <Calendar className="h-4 w-4" />
              <span>Events</span>
            </NavLink>

            {isAuthenticated ? (
              <>
                <NavLink to="/my-bookings" onClick={closeMobile} className={navLinkClass}>
                  <Ticket className="h-4 w-4" />
                  <span>My Bookings</span>
                </NavLink>

                <NavLink to="/dashboard" onClick={closeMobile} className={navLinkClass}>
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Dashboard</span>
                </NavLink>

                {user?.role === 'admin' && (
                  <>
                    <NavLink to="/admin" end onClick={closeMobile} className={adminLinkClass}>
                      <ShieldCheck className="h-4 w-4" />
                      <span>Admin</span>
                    </NavLink>
                    <NavLink
                      to="/admin/bookings"
                      onClick={closeMobile}
                      className={adminLinkClass}
                    >
                      <Ticket className="h-4 w-4" />
                      <span>Manage Bookings</span>
                    </NavLink>
                  </>
                )}

                <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-3">
                  <span className="flex items-center gap-2 text-sm font-medium text-slate-900">
                    <User className="h-4 w-4 text-indigo-600" />
                    <span>{user?.name}</span>
                  </span>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-2 flex flex-col gap-2 border-t border-slate-200 pt-3">
                <Link
                  to="/login"
                  onClick={closeMobile}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Login</span>
                </Link>
                <Link
                  to="/register"
                  onClick={closeMobile}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Register</span>
                </Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

export default Navbar;
