# Quick Setup Guide

## Prerequisites Check

Before running the project, ensure you have:

1. **PostgreSQL** installed and running
   - Default connection: `postgresql://postgres:postgres@localhost:5432`
   - Create database: `CREATE DATABASE movie_booking;`
   - Or update `backend/.env` with your PostgreSQL credentials

2. **Redis** installed and running
   - Install: `brew install redis` (macOS)
   - Start: `brew services start redis`
   - Or: `redis-server` (manual start)
   - Default: `redis://localhost:6379`

## Quick Start

### Step 1: Update Database URL (if needed)

Edit `backend/.env` and update the `DATABASE_URL` if your PostgreSQL credentials differ:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/movie_booking?schema=public"
```

### Step 2: Setup Database

```bash
cd backend
npm run prisma:migrate
npm run prisma:seed
```

### Step 3: Start Backend

```bash
cd backend
npm run dev
```

Backend will run on: http://localhost:3000

### Step 4: Start Frontend (in a new terminal)

```bash
cd frontend
npm run dev
```

Frontend will run on: http://localhost:3001

## Troubleshooting

### Database Connection Error
- Ensure PostgreSQL is running: `pg_isready` or check with `psql -l`
- Verify DATABASE_URL in `backend/.env`
- Create the database: `createdb movie_booking` or via psql

### Redis Connection Error
- Start Redis: `brew services start redis` (macOS)
- Or: `redis-server` (manual)
- Test: `redis-cli ping` (should return PONG)

### Port Already in Use
- Backend: Change `PORT` in `backend/.env`
- Frontend: Change port in `frontend/vite.config.js`

