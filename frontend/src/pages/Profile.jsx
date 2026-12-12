import { Link } from 'react-router-dom';
import {
  Calendar,
  LayoutDashboard,
  Mail,
  Shield,
  Ticket,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatTimestamp } from '../services/formatters';

function Profile() {
  const { user } = useAuth();

  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Profile &amp; Account
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          View your EventEase account details and role permissions.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col items-start gap-4 border-b border-slate-100 bg-slate-50/70 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white shadow-sm shadow-indigo-600/20">
              {initials}
            </span>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{user?.name}</h2>
              <p className="text-sm text-slate-600">{user?.email}</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
            <Shield className="h-3.5 w-3.5" />
            <span>{user?.role} account</span>
          </span>
        </div>

        <dl className="grid gap-6 p-6 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <User className="h-4 w-4" />
            </span>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Full Name
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">{user?.name}</dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Mail className="h-4 w-4" />
            </span>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Email Address
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">{user?.email}</dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Shield className="h-4 w-4" />
            </span>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Role
              </dt>
              <dd className="mt-1 text-sm font-medium capitalize text-slate-900">
                {user?.role}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Calendar className="h-4 w-4" />
            </span>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Member Since
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">
                {user?.createdAt ? formatTimestamp(user.createdAt) : 'Active session'}
              </dd>
            </div>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 bg-slate-50/50 px-6 py-4">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Go to Dashboard</span>
          </Link>
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Ticket className="h-4 w-4" />
            <span>My Bookings</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default Profile;
