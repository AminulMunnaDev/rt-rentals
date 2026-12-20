# RT Rentals — Bilingual Car Rental Platform (Bangladesh)

Full-stack **Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 + PostgreSQL 18 (Drizzle ORM)** car rental platform supporting English & Bangla (`next-intl`), fixed-price per-route trips, With-Driver & Self-Drive modes, atomic 30-minute slot locking, self-drive NID/licence verification, GSAP + Lenis motion, and an Admin Operations & Business Analytics console.

## Quick Start (Local Development)

1. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and set your PostgreSQL 18 connection string:
   ```env
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/rt_rentals
   SESSION_SECRET=replace-with-a-32-plus-character-random-secret
   APP_URL=http://localhost:3000
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Initialize PostgreSQL tables & seed starter fleet/routes/prices:**
   ```bash
   npm run db:init
   npm run db:seed
   ```
4. **Run the dev server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000/en` or `http://localhost:3000/bn`.

## Default Local Dev Logins (Phone OTP)
When `SMS_API_KEY` is blank, the 6-digit OTP appears right on the `/login` screen:
- **Admin:** `01700000000` → full access to `/admin` (Business Charts, Bookings/Refunds, Documents, Cars, Routes/Pricing, Drivers, Team/Staff)
- **Staff:** `01700000001` → operational access to bookings, documents, and drivers

## Useful Commands
- `npm run dev` — Start development server
- `npm run build` — Production standalone build
- `npm test` — Run unit tests (`format`, `auth/session`, `slots`, `analytics`)
- `npm run typecheck` — TypeScript strict check
- `npm run lint` — ESLint check

## Documentation
See `files/` for the full product & engineering documentation:
- [PRD.md](files/PRD.md)
- [TECH_STACK.md](files/TECH_STACK.md)
- [APP_FLOW.md](files/APP_FLOW.md)
- [BACKEND_STRUCTURE.md](files/BACKEND_STRUCTURE.md)
- [FRONTEND_STRUCTURE.md](files/FRONTEND_STRUCTURE.md)
- [IMPLEMENTATION_PLAN.md](files/IMPLEMENTATION_PLAN.md)
- [PROGRESS.md](files/PROGRESS.md)
