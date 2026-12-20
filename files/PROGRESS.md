# RT Rentals — Build Progress Log

Last updated: December 20, 2026

## Summary of Everything Built So Far

### 1. Core Platform & Database (PostgreSQL 18 + Drizzle ORM)
- Single full-stack **Next.js 16 (App Router) + TypeScript + Tailwind CSS v4** app with standalone output (`next.config.ts`).
- **PostgreSQL 18 + Drizzle ORM (`pg`)** with 12 normalized tables (`users`, `otps`, `documents`, `cars`, `drivers`, `routes`, `route_prices`, `bookings`, `car_slots`, `driver_slots`, `payments`, `refunds`) in `src/server/db/schema.ts`.
- Idempotent database scripts:
  - `npm run db:init` (`scripts/db-init.mjs`) — creates all enums, tables, foreign keys, and unique constraints.
  - `npm run db:seed` (`scripts/db-seed.mjs`) — seeds 4 cars, 3 drivers, 5 popular Bangladesh routes, 40 fixed-price entries (in integer paisa), and default Admin (`01700000000`) & Staff (`01700000001`) accounts.
- Cross-platform Next.js launcher (`scripts/run-next.mjs`) that automatically falls back to `@next/swc-wasm-nodejs` + webpack on Windows machines with Application Control enabled while running standard builds on Linux/cloud hosts.

### 2. Authentication, Roles & Security
- **Phone OTP Login** (`/login`, `/api/auth/otp`, `/api/auth/verify`, `/api/auth/logout`):
  - Bangladesh phone normalization (`+8801...` / `01...`), HMAC-SHA256 OTP hashing with constant-time compare, rate limiting (5 OTPs / 15 min), and max 5 verification attempts.
  - Dev OTP preview displayed on screen when `SMS_API_KEY` is blank.
- **Signed `httpOnly` Role Sessions** (`src/server/auth/session.ts`) supporting `customer`, `staff`, and `admin` roles.
- **HTTP Security Headers** configured in `next.config.ts` (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`).
- **Private Document Storage** (`src/server/lib/storage.ts`): NID & driving licence uploads stored outside `public/` in `.private-uploads/` and served only to authenticated owners or staff/admin via `/api/documents/[id]/file`.

### 3. Atomic Booking & Slot-Locking Engine
- **30-Minute Slot Engine** (`src/server/services/slots.ts`): Converts `Asia/Dhaka` (`UTC+06:00`) pickup dates/times to UTC and locks 30-minute blocks covering trip duration + 60-minute turnaround buffer.
- **Zero Double-Booking Guarantee** (`src/server/services/booking.ts`): `POST /api/bookings` inserts `bookings` + `car_slots` inside a single PostgreSQL transaction protected by `UNIQUE (car_id, slot)`. Verified with simultaneous concurrent requests returning strictly `[201, 409]`.
- **Lazy & Scheduled Expiry** (`src/server/services/availability.ts`, `POST /api/cron/expire`): Releases overdue unpaid 15-minute holds before every search/booking and via secret-protected cron.
- **Interactive Demo Mobile Wallet Payment** (`/checkout/[bookingId]`, `POST /api/payments/demo`): Simulates bKash, Nagad, and Rocket with live 15-minute color-shifting progress bar, idempotency, success/failure/late-expiry transitions, and automatic refund queueing if a late payment collides with a taken slot.
- **SMS Hook** (`src/server/services/sms.ts`): Wired into OTP, booking confirmation, driver assignment, and document approval/rejection (console-logged in dev; live-ready when `SMS_API_KEY` & `SMS_API_URL` are provided).

### 4. Customer Experience & Car-Rental Theme
- **Bilingual English & Bangla (`next-intl` v4):** Complete translations in `src/messages/en.json` and `src/messages/bn.json` with Hind Siliguri font and Bangla numeral formatting (`৳৪,৫০০`).
- **Automotive Visual Language:**
  - Global subtle tire-tread backdrop (`.road-backdrop`), gliding mini car on the Lenis highway scroll bar, asphalt amber dashed `RoadDivider` strips, Dhaka Metro `.licence-plate` tags, and dark-asphalt `PageCarBanner` headers.
  - **Interactive 4-Car Hero Showroom** (`HeroShowroomCard.tsx`) right above the fold on Home, floating glass search dock with 1-tap route chips, "Browse by Car Class" strip, and `RouteRoadTrack` highway route cards.
  - **Scroll-Reactive Modern Navbar** (`ModernNavbar.tsx`): Morphs into a floating glass pill on scroll, features a sliding hover pill, interactive 4-car Fleet mega-popover, `⌘K` Quick-Find command palette, account dropdown, and mobile Radix showroom drawer.
  - **GSAP + Lenis Motion** (`SmoothScrollProvider.tsx`, `MotionPrimitives.tsx`) respecting `prefers-reduced-motion`.
  - **Performance Optimized Media:** Logo reduced from 4.16 MB → 152 KB, favicon 4.16 MB → 42 KB, fleet images ~500 KB → ~45 KB each (27× total reduction).
- **Full Customer Pages:** Home (`/`), Live Availability Search (`/cars`), Car Details (`/cars/[id]` with live With-Driver ↔ Self-Drive mode switching & 360px sticky bar), Checkout (`/checkout/[bookingId]`), Payment Result (`/payment-result`), My Bookings (`/bookings`), Live Trip Tracker & Receipt (`/bookings/[id]`), Terms (`/terms`), Privacy (`/privacy`), Refund Policy (`/refund-policy`), custom 404 & Error screens.

### 5. Admin Operations Workspace & Business Charts (`/admin`)
- Modern sticky sidebar workspace (`AdminConsole.tsx`) with live search filtering, **Sync & Release Holds** button, and Sonner toast feedback.
- **Business Charts Tab (`AdminAnalyticsView.tsx`, `/api/admin/analytics`):**
  - Confirmed Income, Estimated Pipeline Income, Avg Fare / Trip, and Fleet Ready KPIs.
  - 4 Recharts graphs with plain-English read guides, `7D`/`14D`/`30D` window toggle, and `Live DB / Sample Preview` toggle:
    1. Estimated Income vs Confirmed Revenue (Area Chart + Collection Rate %)
    2. Daily Trips by Rental Mode (Stacked Bar Chart + Driver vs Self-Drive % share)
    3. Booking Status Breakdown (Donut Chart with counts & percentages)
    4. Income by Vehicle Class (Bar Chart + Top Earner badge) & Top Fixed-Price Routes leaderboard
- **Operations Tabs:** Bookings & Refunds (driver assignment with `driver_slots` unique lock, handover blocked unless self-drive docs are approved, trip completion, Admin refund approval), Self-Drive Document Reviews, Fleet Cars CRUD (with real image uploads via `/api/admin/upload`), Routes & Fixed Prices CRUD, Drivers CRUD, and Admin Team/Staff role management (`/api/admin/staff`).

### 6. Verification Status
- Unit tests (`npm test`): **10/10 passing** (`format`, `auth/session`, `slots`, `analytics`).
- Typecheck (`npm run typecheck`) & ESLint (`npm run lint`): **0 errors / 0 warnings**.
- Production build (`npm run build`): **38 routes compiled cleanly**.
- Concurrency proof: Simultaneous `POST /api/bookings` for one car verified **`[201, 409]`** against PostgreSQL 18.

## Remaining for Production Launch
1. Plug in real SSLCommerz / bKash / Nagad merchant credentials and live gateway callback verification (Phase 4).
2. Add local Bangladesh SMS provider credentials (`SMS_API_KEY`, `SMS_API_URL`) and S3/Cloudflare R2 storage keys.
3. Deploy to commercial hosting (Vercel/Render/VPS or cPanel Node.js standalone), enable automated PostgreSQL backups, and run a small-value live payment/refund test.
