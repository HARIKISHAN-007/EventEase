import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Calendar,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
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

function Sidebar({ collapsed, onToggleCollapse }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = () => setMobileOpen(false);

  const handleLogout = () => {
    closeMobile();
    logout();
    navigate('/login');
  };

  const linkClass = ({ isActive }) =>
    `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-gradient-to-r from-indigo-500 via-violet-600 to-blue-600 text-white shadow-lg shadow-indigo-600/30'
        : 'text-slate-300 hover:bg-white/10 hover:text-white'
    } ${collapsed ? 'lg:justify-center lg:px-2.5' : ''}`;

  const getInitials = (name) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const renderSidebarContent = (isMobileDrawer = false) => {
    const isCompact = collapsed && !isMobileDrawer;

    return (
      <div className="flex h-full flex-col justify-between bg-gradient-to-b from-slate-950 via-[#0f172a] to-[#1e1b4b] text-slate-100">
        {/* Top Brand + Nav */}
        <div className="flex flex-col overflow-y-auto px-3 py-5">
          {/* Brand Header */}
          <div
            className={`mb-7 flex items-center ${
              isCompact ? 'justify-center' : 'justify-between px-1.5'
            }`}
          >
            <Link
              to="/"
              onClick={closeMobile}
              className="flex items-center gap-3 text-white"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-blue-500 text-white shadow-md shadow-indigo-500/30">
                <Ticket className="h-5 w-5" />
              </span>
              {!isCompact && (
                <div className="leading-tight">
                  <span className="block text-base font-bold tracking-tight text-white">
                    EventEase
                  </span>
                  <span className="block text-[11px] font-medium text-indigo-300/80">
                    Live Event Hub
                  </span>
                </div>
              )}
            </Link>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={closeMobile}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
              >
                <X className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white lg:inline-flex"
              >
                {collapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {/* Main Navigation */}
          <div className="space-y-6">
            <div>
              {!isCompact && (
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-indigo-300/60">
                  Discover
                </p>
              )}
              <nav aria-label="Main navigation" className="space-y-1.5">
                <NavLink to="/" end onClick={closeMobile} className={linkClass} title="Home">
                  <Compass className="h-4.5 w-4.5 shrink-0" />
                  {!isCompact && <span>Home</span>}
                </NavLink>

                <NavLink
                  to="/events"
                  onClick={closeMobile}
                  className={linkClass}
                  title="Explore Events"
                >
                  <Calendar className="h-4.5 w-4.5 shrink-0" />
                  {!isCompact && <span>Explore Events</span>}
                </NavLink>

                {isAuthenticated && (
                  <>
                    <NavLink
                      to="/dashboard"
                      onClick={closeMobile}
                      className={linkClass}
                      title="Dashboard"
                    >
                      <LayoutDashboard className="h-4.5 w-4.5 shrink-0" />
                      {!isCompact && <span>Dashboard</span>}
                    </NavLink>

                    <NavLink
                      to="/my-bookings"
                      onClick={closeMobile}
                      className={linkClass}
                      title="My Bookings"
                    >
                      <Ticket className="h-4.5 w-4.5 shrink-0" />
                      {!isCompact && <span>My Bookings</span>}
                    </NavLink>

                    <NavLink
                      to="/profile"
                      onClick={closeMobile}
                      className={linkClass}
                      title="Profile"
                    >
                      <User className="h-4.5 w-4.5 shrink-0" />
                      {!isCompact && <span>Profile</span>}
                    </NavLink>
                  </>
                )}
              </nav>
            </div>

            {/* Admin Navigation */}
            {isAuthenticated && user?.role === 'admin' && (
              <div>
                {!isCompact && (
                  <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-indigo-300/60">
                    Administration
                  </p>
                )}
                <nav aria-label="Admin navigation" className="space-y-1.5">
                  <NavLink
                    to="/admin"
                    end
                    onClick={closeMobile}
                    className={linkClass}
                    title="Admin Overview"
                  >
                    <ShieldCheck className="h-4.5 w-4.5 shrink-0" />
                    {!isCompact && <span>Admin Overview</span>}
                  </NavLink>

                  <NavLink
                    to="/admin/events"
                    onClick={closeMobile}
                    className={linkClass}
                    title="Manage Events"
                  >
                    <CalendarPlus className="h-4.5 w-4.5 shrink-0" />
                    {!isCompact && <span>Manage Events</span>}
                  </NavLink>

                  <NavLink
                    to="/admin/bookings"
                    onClick={closeMobile}
                    className={linkClass}
                    title="Manage Bookings"
                  >
                    <ClipboardList className="h-4.5 w-4.5 shrink-0" />
                    {!isCompact && <span>Manage Bookings</span>}
                  </NavLink>
                </nav>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Profile / Auth Section */}
        <div className="border-t border-white/10 p-3">
          {isAuthenticated ? (
            <div className="space-y-2.5">
              <Link
                to="/profile"
                onClick={closeMobile}
                className={`flex items-center gap-3 rounded-xl bg-white/5 p-2.5 transition-colors hover:bg-white/10 ${
                  isCompact ? 'justify-center' : ''
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white">
                  {getInitials(user?.name)}
                </span>
                {!isCompact && (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">
                      {user?.name}
                    </p>
                    <p className="truncate text-xs capitalize text-indigo-300/80">
                      {user?.role} account
                    </p>
                  </div>
                )}
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className={`flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-rose-400/40 hover:bg-rose-500/20 hover:text-white ${
                  isCompact ? 'px-2' : ''
                }`}
              >
                <LogOut className="h-4 w-4 shrink-0" />
                {!isCompact && <span>Logout</span>}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <Link
                to="/login"
                onClick={closeMobile}
                title="Sign In"
                className={`flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10 ${
                  isCompact ? 'px-2' : ''
                }`}
              >
                <LogIn className="h-4 w-4 shrink-0" />
                {!isCompact && <span>Sign In</span>}
              </Link>
              <Link
                to="/register"
                onClick={closeMobile}
                title="Create Account"
                className={`flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-3 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-600/30 transition-all hover:from-indigo-400 hover:to-violet-500 ${
                  isCompact ? 'px-2' : ''
                }`}
              >
                <UserPlus className="h-4 w-4 shrink-0" />
                {!isCompact && <span>Create Account</span>}
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Mobile / Tablet Top Trigger Bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-800 bg-slate-950 px-4 text-white lg:hidden">
        <Link to="/" className="flex items-center gap-2.5 text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
            <Ticket className="h-4 w-4" />
          </span>
          <span className="text-base font-bold tracking-tight">EventEase</span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile / Tablet Slide-over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            onClick={closeMobile}
            aria-hidden="true"
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <aside
            aria-label="Mobile sidebar navigation"
            className="relative z-50 w-72 max-w-[85vw] shadow-2xl"
          >
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Desktop Fixed Left Sidebar */}
      <aside
        aria-label="Sidebar navigation"
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-slate-800/80 transition-all duration-200 lg:block ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>
    </>
  );
}

export default Sidebar;
