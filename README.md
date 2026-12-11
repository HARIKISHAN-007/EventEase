# EventEase — Event Ticket Reservation System

EventEase is a full-stack Event Ticket Reservation System built with React, Vite, Tailwind CSS, Express.js, and MongoDB Atlas. It supports public event discovery, JWT authentication, concurrency-safe ticket reservations using MongoDB transactions, user and admin dashboards, Docker containerization, and automated CI workflows.

## Key Features

- **Authentication & Role-Based Access:** Registration, login, and session persistence with `bcryptjs` password hashing, JWT tokens, and protected user/admin routes.
- **Event Management:** Public event browsing with title search, category/city/date/status filters, and pagination; admin event creation, updates (preserving reserved ticket counts), and safe deletion checks.
- **Concurrency-Safe Ticket Booking:** Multi-document MongoDB transactions (`session.withTransaction`) with atomic inventory updates (`availableTickets >= quantity`) to prevent overselling, price snapshots (`unitPrice`), booking confirmations, and atomic cancellations.
- **User & Admin Dashboards:** Live booking statistics, upcoming bookings, recent activity, admin reservation search/filtering, and confirmed revenue insights.

## Technology Stack

**Frontend**
- React (JSX) with Vite
- Tailwind CSS (`@tailwindcss/vite`)
- React Router DOM
- Axios
- Lucide React Icons

**Backend**
- Node.js
- Express.js
- MongoDB Atlas with Mongoose
- CORS & dotenv

**Containerization**
- Docker & Docker Compose
- Multi-stage Nginx Alpine container for the production frontend
- Node.js Alpine container for the backend

## Folder Structure

```text
EventEase/
├── .github/
│   └── workflows/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── bookingController.js
│   │   │   ├── eventController.js
│   │   │   └── healthController.js
│   │   ├── middlewares/
│   │   │   ├── authMiddleware.js
│   │   │   ├── errorMiddleware.js
│   │   │   └── notFoundMiddleware.js
│   │   ├── models/
│   │   │   ├── Booking.js
│   │   │   ├── Event.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── bookingRoutes.js
│   │   │   ├── eventRoutes.js
│   │   │   └── healthRoutes.js
│   │   ├── tests/
│   │   │   ├── auth.test.js
│   │   │   ├── bookings.test.js
│   │   │   ├── events.test.js
│   │   │   ├── health.test.js
│   │   │   ├── models.test.js
│   │   │   └── testDb.js
│   │   ├── utils/
│   │   │   ├── AppError.js
│   │   │   ├── jwt.js
│   │   │   └── promoteAdmin.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── jest.config.js
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── EventForm.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── Navbar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── layout/
│   │   │   └── MainLayout.jsx
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── BookingDetails.jsx
│   │   │   ├── EventDetails.jsx
│   │   │   ├── Events.jsx
│   │   │   ├── HomePage.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── ManageBookings.jsx
│   │   │   ├── ManageEvents.jsx
│   │   │   ├── MyBookings.jsx
│   │   │   ├── Register.jsx
│   │   │   └── UserDashboard.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── index.html
│   ├── nginx.conf
│   ├── package.json
│   └── vite.config.js
├── .gitignore
├── compose.yaml
└── README.md
```

## Prerequisites

- [Node.js](https://nodejs.org/) (v20 or v22+ recommended)
- npm
- [Docker](https://www.docker.com/) & Docker Compose
- A MongoDB Atlas connection string (`MONGO_URI`)

## Environment Variable Configuration

Create `backend/.env` from the provided template before running the backend or Docker Compose with MongoDB Atlas:

```bash
cp backend/.env.example backend/.env
```

Update `backend/.env` with your values:

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
```

For the frontend, `VITE_API_URL` defaults to `/api` (proxied to the backend in both Vite dev mode and the production Nginx container). You can override it in `frontend/.env` for local development if needed (e.g., `VITE_API_URL=http://localhost:5000/api`).

## Local Development Instructions

### 1. Start the Backend

```bash
cd backend
npm install
npm run dev
```

Verify the backend health endpoint at `http://localhost:5000/api/health`.

### 2. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Docker Setup Instructions

Ensure Docker Desktop / Docker Engine is running and `backend/.env` is configured.

### Build and Start Services

```bash
docker compose up --build -d
```

- Frontend (Nginx): `http://localhost:3000`
- Backend API Health: `http://localhost:5000/api/health`
- Proxied Health via Frontend: `http://localhost:3000/api/health`

### Check Container Status and Logs

```bash
docker compose ps
docker compose logs -f
```

### Stop Services

```bash
docker compose down
```

## Backend Architecture & Database Models

### Backend Structure
- `src/app.js` — Configures Express middleware (`cors`, `express.json()`), mounts API routes, and attaches `notFoundHandler` and `errorHandler`.
- `src/server.js` — Loads environment variables, initiates the MongoDB connection, starts the HTTP server on `PORT`, and handles graceful shutdown.
- `src/config/db.js` — Manages Mongoose connection lifecycle, disconnection/reconnection logging, and connection state reporting.
- `src/middlewares/notFoundMiddleware.js` — Forwards unmatched routes as `404` `AppError` instances.
- `src/middlewares/errorMiddleware.js` — Normalizes Mongoose validation, cast, duplicate-key (`11000`), JSON syntax, and operational errors into consistent JSON responses.

### Database Models

**1. `User` (`backend/src/models/User.js`)**
- `name` (`String`, required, trimmed)
- `email` (`String`, required, unique index, lowercase, validated)
- `password` (`String`, required, min length 6)
- `role` (`String`, enum `['user', 'admin']`, default `'user'`)
- `createdAt`, `updatedAt` (Mongoose timestamps)

**2. `Event` (`backend/src/models/Event.js`)**
- `title`, `description`, `category`, `venue`, `city`, `startTime` (`String`, required)
- `eventDate` (`Date`, required)
- `ticketPrice` (`Number`, required, `>= 0`)
- `totalTickets` (`Number`, required, integer `>= 1`)
- `availableTickets` (`Number`, required, integer `>= 0` and `<= totalTickets`)
- `image` (`String`, optional)
- `status` (`String`, enum `['upcoming', 'completed', 'cancelled']`, default `'upcoming'`)
- `createdAt`, `updatedAt` (Mongoose timestamps)
- Indexes: `{ eventDate: 1 }`, `{ category: 1, eventDate: 1 }`

**3. `Booking` (`backend/src/models/Booking.js`)**
- `user` (`ObjectId`, ref `'User'`, required, indexed)
- `event` (`ObjectId`, ref `'Event'`, required, indexed)
- `bookingId` (`String`, required, unique index, auto-generated fallback)
- `quantity` (`Number`, required, integer `>= 1`)
- `unitPrice` (`Number`, `>= 0`, snapshot of `event.ticketPrice` at booking time)
- `totalAmount` (`Number`, required, `>= 0`)
- `status` (`String`, enum `['confirmed', 'cancelled']`, default `'confirmed'`)
- `createdAt`, `updatedAt` (Mongoose timestamps)

### Model Relationships
- **User → Booking (One-to-Many):** A `User` can hold many `Booking` records via `Booking.user`.
- **Event → Booking (One-to-Many):** An `Event` can have many `Booking` records via `Booking.event`.

## Authentication APIs

All authentication endpoints are mounted under `/api/auth`:

- `POST /api/auth/register`
  - Body: `{ name, email, password }`
  - Always assigns `role: "user"` (ignores any client-supplied role), hashes passwords with `bcryptjs`, and returns `201 Created` with `{ success, token, user }`.
- `POST /api/auth/login`
  - Body: `{ email, password }`
  - Verifies credentials using `bcryptjs` and returns `200 OK` with `{ success, token, user }` (token payload includes `id` and `role`, configured via `JWT_SECRET` and `JWT_EXPIRES_IN`).
- `GET /api/auth/me`
  - Header: `Authorization: Bearer <token>`
  - Protected route returning `200 OK` with the authenticated user's safe profile (`{ success, user }`).

## Event Management APIs

All event endpoints are mounted under `/api/events`:

- `GET /api/events` (Public)
  - Query parameters: `search` (title), `category`, `city`, `date` (`YYYY-MM-DD`), `status` (`upcoming` | `completed` | `cancelled`), `page`, `limit`.
  - Returns `200 OK` with `{ success, events, currentPage, totalPages, totalEvents }`.
- `GET /api/events/:id` (Public)
  - Returns `200 OK` with `{ success, event }`, or `404` if not found / invalid ID.
- `POST /api/events` (Admin only)
  - Creates an event and initializes `availableTickets = totalTickets`. Returns `201 Created`.
- `PUT /api/events/:id` (Admin only)
  - Updates an event while preserving reserved ticket counts (`totalTickets` cannot drop below already reserved tickets; `availableTickets` cannot be modified directly).
- `DELETE /api/events/:id` (Admin only)
  - Deletes an event only if no `confirmed` bookings exist for it.

## Promoting an Admin User (Development)

Public registration always creates standard `user` accounts. To promote an existing registered user to `admin` (requires `MONGO_URI` configured in `backend/.env`):

```bash
cd backend
npm run promote-admin -- user@example.com
```

## Ticket Booking & Cancellation APIs

All booking endpoints are mounted under `/api/bookings` and require a valid Bearer JWT:

- `POST /api/bookings`
  - Body: `{ eventId, quantity }`
  - Validates event status (`upcoming`), future `eventDate`, positive integer `quantity`, and calculates `unitPrice` + `totalAmount` on the backend.
  - Uses a MongoDB multi-document transaction (`session.withTransaction`) with an atomic conditional update (`availableTickets: { $gte: quantity }`, `$inc: { availableTickets: -quantity }`) to prevent overbooking under concurrent requests.
- `GET /api/bookings/my`
  - Returns the authenticated user's bookings populated with event details.
- `GET /api/bookings/dashboard`
  - Returns booking statistics (`totalBookings`, `confirmedBookings`, `cancelledBookings`, `upcomingEvents`), upcoming confirmed bookings, and recent booking activity strictly for the authenticated user.
- `GET /api/bookings/admin` *(Admin only)*
  - Paginated reservation list across all users with `search` (booking ID, customer name/email, event name), `status`, `eventId`, and `date` / `startDate` / `endDate` filters.
- `GET /api/bookings/admin/stats` *(Admin only)*
  - Returns platform reservation statistics (`totalBookings`, `confirmedBookings`, `cancelledBookings`, `totalTicketsReserved`, `confirmedRevenue` from confirmed bookings only, `upcomingEventsWithBookings`), `topEvents`, and `recentBookings`.
- `GET /api/bookings/:id`
  - Returns full details for a single booking owned by the authenticated user (`403` for other users).
- `PATCH /api/bookings/:id/cancel`
  - Cancels a `confirmed` booking owned by the user (rejects completed events and already cancelled bookings).
  - Atomically transitions booking `status` from `confirmed` to `cancelled` and restores `quantity` to `Event.availableTickets` inside a single MongoDB transaction so concurrent cancel calls cannot restore inventory twice.

### Booking Workflow & Concurrency Safety
1. Client selects ticket quantity on an upcoming event and submits `POST /api/bookings`.
2. Backend opens a Mongoose session transaction, validates event eligibility, atomically decrements `availableTickets` only when `availableTickets >= quantity`, snapshots `unitPrice`, computes `totalAmount`, and inserts the `Booking` document.
3. Any failure or insufficient inventory aborts the transaction and rolls back inventory changes automatically.
4. On cancellation, `Booking.findOneAndUpdate` matches `{ _id, user, status: 'confirmed' }` inside a transaction before incrementing `Event.availableTickets`, preserving booking history and preventing double-restoration.

## Backend Testing

Tests use **Jest**, **Supertest**, and an isolated in-memory MongoDB replica set via **mongodb-memory-server** (`MongoMemoryReplSet`, supporting multi-document transactions without a production database).

```bash
cd backend
npm test
npm run test:coverage
```

## Frontend Testing

Tests use **Vitest**, **React Testing Library**, **@testing-library/jest-dom**, **@testing-library/user-event**, and **jsdom** with mocked API requests.

```bash
cd frontend
npm test
npm run test:coverage
```

## Continuous Integration

GitHub Actions workflows are configured in `.github/workflows/` with read-only repository permissions (`contents: read`):
- `backend-ci.yml`: Triggers on `main` when `backend/**` changes; installs with `npm ci` and runs `npm run test:coverage` using `MongoMemoryReplSet` (no MongoDB Atlas credentials required).
- `frontend-ci.yml`: Triggers on `main` when `frontend/**` changes; installs with `npm ci`, runs `npm run test:coverage`, and builds the production bundle via `npm run build`.

## Deployment Guide (MongoDB Atlas + Render + Vercel)

### 1. MongoDB Atlas Setup (Database: `eventease`)
1. Create a MongoDB Atlas cluster (M0 Free or higher — Atlas clusters run as replica sets, supporting multi-document transactions).
2. Create a database user with read/write permissions on the `eventease` database.
3. Configure **Network Access** (allow Render's outbound IPs or `0.0.0.0/0` only if dynamic Render IPs are used, paired with strong database credentials).
4. Copy the SRV connection string and specify the `eventease` database name:
   `mongodb+srv://<username>:<password>@<cluster-host>/eventease?retryWrites=true&w=majority`

### 2. Backend Deployment on Render
1. Push your repository to GitHub (`main` branch).
2. In Render, create a **Web Service** connected to your GitHub repository (or import [render.yaml](render.yaml)):
   - **Root Directory:** `backend`
   - **Build Command:** `npm ci --omit=dev`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Configure **Render Environment Variables** (never commit values):
   - `NODE_ENV=production`
   - `PORT=5000` (Render also injects `PORT` automatically)
   - `MONGO_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<strong-random-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`
4. Verify `<your-render-url>/api/health` returns `"status": "ok"` and `"database": "connected"`.

### 3. Frontend Deployment on Vercel
1. In Vercel, import the same GitHub repository:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - SPA routing fallback is configured in `frontend/vercel.json`.
2. Configure **Vercel Environment Variables**:
   - `VITE_API_URL=https://<your-render-backend>.onrender.com/api`
3. Deploy and verify `CORS_ORIGIN` on Render matches your live Vercel URL (no trailing slash).

### 4. Redeploying After Future Changes
- Both Render and Vercel auto-deploy when commits are pushed to `main` on GitHub (and GitHub Actions CI runs automatically on `backend/**` and `frontend/**` changes).

