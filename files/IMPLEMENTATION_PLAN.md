# Implementation Plan

Apply for the payment merchant account and SMS provider in week 1, since approval can take time. Durations assume one developer working full time and are rough.

## Phase 1: Setup (week 1) — Completed
- [x] Next.js 16, Tailwind CSS v4, next-intl v4 (EN/BN), PostgreSQL 18 + Drizzle ORM setup, standalone build ready
- [x] Operational v1 defaults configured in `src/server/lib/config.ts` (full payment, 15-min hold, 30-min slots, 60-min buffer, Asia/Dhaka)
- **Done when:** both languages load cleanly on `/en` and `/bn`.

## Phase 2: Data and admin (weeks 2-3) — Completed
- [x] Drizzle schema (12 PostgreSQL tables + unique slot/price/plate constraints), Phone OTP login (`httpOnly` signed sessions), roles (`customer`, `staff`, `admin`)
- [x] Admin Operations Workspace (`/admin`) for cars (with real photo uploads), routes, fixed prices, drivers, and staff roles
- **Done when:** staff/admin can add cars, routes, fixed prices, and drivers live in PostgreSQL.

## Phase 3: Search and booking (weeks 4-5) — Completed
- [x] Live slot-aware search (`/cars`, `/api/search`), car details (`/cars/[id]` with instant mode switch & 360px sticky bar), live checkout (`/checkout/[bookingId]`)
- [x] Atomic 15-min slot holds (`car_slots`), lazy + `/api/cron/expire` cleanup, self-drive NID/licence private uploads and staff review, driver slot locking (`driver_slots`)
- [x] Customer `/bookings` & `/bookings/[id]` Live Trip Tracker + cancellation/refund requests
- **Done when:** two simultaneous `POST /api/bookings` requests for one car give strictly `[201, 409]`.

## Phase 4: Payments & Notifications (week 6) — Interactive Demo Built (Live Merchant Deferred)
- [x] Interactive dummy mobile wallet screen (bKash / Nagad / Rocket) wired to PostgreSQL `payments` & `refunds` covering success, failure, and late-payment after expiry
- [x] SMS notification service (`src/server/services/sms.ts`) wired into OTP, booking confirmation, driver assignment, and document reviews (dev console mode ready for live API key)
- [ ] Live SSLCommerz / bKash / Nagad merchant credentials & gateway callback verification *(deferred until merchant account is approved)*

## Phase 5: UI/UX Redesign, Analytics & Launch Polish (weeks 7-8) — Mostly Completed
- [x] Full car-rental automotive redesign (interactive 4-car Hero Showroom, curved highway motifs, Dhaka licence plates, floating scroll-reactive `ModernNavbar` with Fleet mega-menu & `⌘K` Quick-Find)
- [x] Lenis smooth scrolling + GSAP ScrollTrigger animations + Radix UI accessible dialogs + Sonner toast feedback
- [x] Admin Business Charts dashboard (Recharts: Estimated Income vs Confirmed Revenue, Daily Trips by Mode, Booking Status Mix, Vehicle Class Income, Top Fixed-Price Routes)
- [x] 27× media optimization (logo, favicon, fleet images)
- [x] Full Bangla (`bn`) coverage, `/terms`, `/privacy`, `/refund-policy`, custom 404 & error pages, HTTP security headers
- [ ] Production hosting, S3/R2 bucket keys, automated DB backups, and live small-value payment/refund test
