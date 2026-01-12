# Movie Ticket Booking System

A full-stack movie ticket booking system demonstrating concurrent seat booking handling using Redis for race condition prevention.

## 🎯 Project Overview

This system allows users to:
- Register and login with JWT authentication
- Browse available movies and show times
- Select and book seats with real-time availability
- Handle concurrent bookings safely using Redis locks

The core feature is **concurrent seat booking** - multiple users can try to book the same seat simultaneously, and the system prevents race conditions using Redis with TTL-based locking.

## 🧱 Tech Stack

### Frontend
- **React.js** (Functional components + Hooks)
- **React Router** for navigation
- **Axios** for API calls
- **Tailwind CSS** for styling
- **Vite** as build tool

### Backend
- **Node.js** + **Express.js**
- **PostgreSQL** with **Prisma ORM**
- **Redis** for seat locking and caching
- **JWT** for authentication
- **bcryptjs** for password hashing

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- Redis (v6 or higher)
- npm or yarn

## 🚀 Setup Instructions

### 1. Clone and Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Database Setup

#### PostgreSQL Setup

1. Create a PostgreSQL database:
```sql
CREATE DATABASE movie_booking;
```

2. Update the `DATABASE_URL` in `backend/.env`:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/movie_booking?schema=public"
```

3. Run Prisma migrations:
```bash
cd backend
npm run prisma:generate
npm run prisma:migrate
```

4. Seed the database:
```bash
npm run prisma:seed
```

This will create:
- 5 movies
- 3 shows per movie (15 shows total)
- 25 seats per show (5x5 grid) = 375 seats total

### 3. Redis Setup

1. Start Redis server:
```bash
# On macOS (using Homebrew)
brew services start redis

# On Linux
sudo systemctl start redis

# Or using Docker
docker run -d -p 6379:6379 redis:latest
```

2. Update `REDIS_URL` in `backend/.env` if needed:
```env
REDIS_URL="redis://localhost:6379"
```

### 4. Environment Variables

#### Backend (`backend/.env`)

Create a `.env` file in the `backend` directory:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/movie_booking?schema=public"

# Redis
REDIS_URL="redis://localhost:6379"

# JWT
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
JWT_EXPIRES_IN="24h"

# Server
PORT=3000
```

#### Frontend (`frontend/.env`)

Create a `.env` file in the `frontend` directory (optional - defaults to `http://localhost:3000/api`):

```env
VITE_API_URL=http://localhost:3000/api
```

**Note**: Vite requires the `VITE_` prefix for environment variables to be exposed to the client.

### 5. Run the Application

#### Start Backend

```bash
cd backend
npm run dev
```

The backend will run on `http://localhost:3000`

#### Start Frontend

```bash
cd frontend
npm run dev
```

The frontend will run on `http://localhost:3001`

## 🔐 Authentication

The system uses JWT-based authentication:

1. **Register**: Create a new account with email, password, and name
2. **Login**: Authenticate and receive a JWT token
3. **Protected Routes**: Booking pages require authentication

JWT tokens are stored in `localStorage` and automatically included in API requests.

## 🎬 API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
  ```json
  {
    "email": "user@example.com",
    "password": "password123",
    "name": "John Doe"
  }
  ```

- `POST /api/auth/login` - Login user
  ```json
  {
    "email": "user@example.com",
    "password": "password123"
  }
  ```

- `GET /api/auth/profile` - Get user profile (protected)

### Movies

- `GET /api/movies` - Get all movies (cached in Redis)
- `GET /api/movies/:id` - Get movie by ID
- `GET /api/movies/:id/shows` - Get shows for a movie

### Shows

- `GET /api/shows/:showId/seats` - Get seat layout for a show (protected)

### Seats

- `POST /api/seats/block` - Block seats temporarily (protected)
  ```json
  {
    "showId": "show_id",
    "seatNumbers": ["A1", "A2"]
  }
  ```

- `POST /api/seats/confirm` - Confirm booking (protected)
  ```json
  {
    "showId": "show_id",
    "seatNumbers": ["A1", "A2"]
  }
  ```

- `POST /api/seats/release` - Release blocked seats (protected)
  ```json
  {
    "showId": "show_id",
    "seatNumbers": ["A1", "A2"]
  }
  ```

## 🔒 Redis Seat Locking - Detailed Explanation

### The Problem: Race Conditions

When multiple users try to book the same seat simultaneously, without proper locking:
- User A checks seat availability → Available
- User B checks seat availability → Available (at the same time)
- User A books the seat
- User B books the same seat → **Double booking!**

### The Solution: Redis Atomic Locks

We use Redis with atomic operations to prevent race conditions.

#### 1. Atomic Locking with `SET NX EX`

```javascript
SET seat_lock:{showId}:{seatNumber} {userId} NX EX 180
```

- **`NX`**: Only set the key if it doesn't exist (atomic check-and-set)
- **`EX 180`**: Set expiration to 180 seconds (3 minutes)
- **Value**: User ID who locked the seat

This operation is **atomic** - Redis guarantees only one client can successfully set the key.

#### 2. Seat Blocking Flow

```
User selects seats → Backend tries to lock each seat atomically
  ↓
If ALL seats lock successfully → Return success
  ↓
If ANY seat fails → Rollback ALL locks → Return error
```

**Key Points:**
- All-or-nothing: Either all seats are locked or none
- Atomic operations prevent race conditions
- TTL ensures locks expire automatically

#### 3. Multi-Seat Locking Strategy

When blocking multiple seats:

1. Try to lock each seat sequentially
2. If any seat fails:
   - Immediately unlock all previously locked seats
   - Return error to user
3. If all succeed:
   - Return success with locked seats
   - Start 3-minute countdown

**Example:**
```
User wants seats: [A1, A2, A3]
  → Lock A1: ✓ Success
  → Lock A2: ✓ Success
  → Lock A3: ✗ Failed (already locked)
  → Unlock A1: ✓
  → Unlock A2: ✓
  → Return error: "A3 is unavailable"
```

#### 4. Booking Confirmation

Before confirming a booking:

1. Verify all seats are locked in Redis
2. Verify all locks belong to the requesting user
3. Use database transaction to:
   - Create booking record
   - Update seat statuses to BOOKED
4. Delete Redis locks after successful DB write

**Why verify locks?**
- Prevents users from confirming seats they didn't block
- Prevents confirmation after TTL expiration
- Ensures data consistency

#### 5. TTL Expiration

Locks automatically expire after 180 seconds (3 minutes):

- **Purpose**: Prevent permanent locks from abandoned sessions
- **Behavior**: Redis automatically deletes expired keys
- **User Experience**: Seat becomes available again after expiration

**Flow:**
```
User blocks seat → Lock created with 180s TTL
  ↓
User doesn't confirm within 3 minutes
  ↓
Redis auto-deletes lock
  ↓
Seat status → AVAILABLE (can be booked by others)
```

### Redis Key Format

```
seat_lock:{showId}:{seatNumber}
```

**Example:**
```
seat_lock:show123:A1
seat_lock:show123:B5
```

### Cache for Movies

Movies list is cached in Redis for 1 hour:

```
Key: movies:list
TTL: 3600 seconds
```

This reduces database load for frequently accessed data.

## 🎨 Frontend Features

### Seat Grid

- **Visual States**:
  - 🟢 Green: Available
  - 🟡 Yellow: Blocked (by another user or expired)
  - 🔴 Red: Booked
  - 🔵 Blue: Selected by you

- **Real-time Updates**: Seat grid polls every 5 seconds to show current availability

### Booking Flow

1. **Select Seats**: Click on available seats
2. **Block Seats**: Click "Block Seats" to temporarily reserve them
3. **Confirm Booking**: Within 3 minutes, confirm your booking
4. **Auto-release**: If not confirmed, seats are automatically released

## 🧪 Testing Concurrent Bookings

To test concurrent seat booking:

1. Open the application in two different browsers (or incognito windows)
2. Login with different accounts
3. Navigate to the same show
4. Try to select the same seat simultaneously
5. Only one user should succeed in blocking the seat

## 📁 Project Structure

```
movie-booking-system/
├── backend/
│   ├── src/
│   │   ├── routes/          # API route definitions
│   │   ├── controllers/     # Request handlers
│   │   ├── services/        # Business logic
│   │   │   ├── redis.service.js    # Redis operations
│   │   │   ├── seats.service.js    # Seat booking logic
│   │   │   ├── auth.service.js     # Authentication
│   │   │   └── movies.service.js   # Movies with caching
│   │   ├── middlewares/     # Auth & error handling
│   │   ├── utils/           # JWT, bcrypt utilities
│   │   ├── prisma/
│   │   │   └── schema.prisma # Database schema
│   │   └── index.js         # Express server
│   ├── prisma/
│   │   └── seed.js          # Database seed script
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   │   ├── SeatGrid.jsx
│   │   │   ├── MovieCard.jsx
│   │   │   └── BookingModal.jsx
│   │   ├── pages/           # Page components
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Movies.jsx
│   │   │   └── Booking.jsx
│   │   ├── services/        # API service layer
│   │   ├── utils/           # Auth utilities
│   │   └── App.jsx          # Router setup
│   └── package.json
└── README.md
```

## 🔧 Development

### Backend Commands

```bash
# Start development server
npm run dev

# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database
npm run prisma:seed

# Open Prisma Studio (database GUI)
npm run prisma:studio
```

### Frontend Commands

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## 🐛 Troubleshooting

### Redis Connection Issues

- Ensure Redis is running: `redis-cli ping` (should return `PONG`)
- Check `REDIS_URL` in `.env`
- Verify Redis port (default: 6379)

### Database Connection Issues

- Verify PostgreSQL is running
- Check `DATABASE_URL` format in `.env`
- Ensure database exists: `psql -l` to list databases

### Port Already in Use

- Backend: Change `PORT` in `backend/.env`
- Frontend: Change port in `frontend/vite.config.js`

## 📝 Assumptions and Design Decisions

1. **Seat Grid**: Fixed 5x5 grid (25 seats per show) - can be easily modified in seed script
2. **TTL Duration**: 3 minutes (180 seconds) - balance between user experience and seat availability
3. **Cache Duration**: Movies cached for 1 hour - reasonable for relatively static data
4. **JWT Storage**: localStorage (acceptable for demo, consider httpOnly cookies for production)
5. **Error Handling**: Centralized error middleware with user-friendly messages
6. **Seat Status**: Three states (AVAILABLE, BLOCKED, BOOKED) - BLOCKED is transient (Redis-only)
7. **Polling**: Frontend polls every 5 seconds for seat updates - could use WebSockets for real-time

## 🚀 Production Considerations

For production deployment, consider:

1. **Security**:
   - Use httpOnly cookies for JWT storage
   - Implement rate limiting
   - Add input sanitization
   - Use HTTPS

2. **Performance**:
   - Implement WebSockets for real-time seat updates
   - Add Redis connection pooling
   - Implement database connection pooling
   - Add caching strategies

3. **Monitoring**:
   - Add logging (Winston, Pino)
   - Implement health checks
   - Add error tracking (Sentry)

4. **Scalability**:
   - Use Redis Cluster for high availability
   - Implement database read replicas
   - Add load balancing

## 📄 License

ISC

## 👤 Author

Built as a demonstration of concurrent seat booking with Redis.

---

**Note**: This is a demonstration project. For production use, implement additional security measures, error handling, and monitoring.

