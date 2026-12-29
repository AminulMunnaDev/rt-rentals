# RT Rentals — Build Progress Log

Last updated: December 30, 2026

## Latest Product Update (60-30-10 Signature UI Redesign + Interactive Showcase + GSAP/Lenis)
- **60–30–10 Signature Color System (`src/app/globals.css`):**
  - **60% Unique Warm White:** Warm Alabaster Ivory canvas (`#F6F3ED`), Porcelain Pearl cards (`#FDFCFA`), and Sand Mist wells (`#EFECE4`).
  - **30% Warm Architectural Charcoal:** Carbon Graphite (`#171614` / `#22201D`) for the full-bleed Hero banner, Dark 4-Mode Simulator band, Atomic Lock bento card, Footer masthead, and primary typography.
  - **10% Unique Burnt Vermilion Orange:** Bespoke automotive Burnt Vermilion (`#D94E1F` / `#BE4116` hover) strictly for primary CTAs, active map route/Pin B, simulator accents, and highlights, harmonized with Deep Pine Teal (`#146C5E`) for availability & Pin A.
- **Executive Typography & Modern Scroll-Morphing Navbar:**
  - Paired **`Syne`** (display/brand), **`DM Sans`** (UI & tabular BDT pricing), **`JetBrains Mono`** (plates/timers), and **`Hind Siliguri`** (Bangla).
  - Rebuilt `ModernNavbar` with generous spacing, single-line non-wrapping links, compact avatar account menu, scroll-morphing frosted porcelain glass bar, and a GSAP-animated responsive mobile/tablet drawer.
- **Interactive Flagship Homepage & GSAP + Lenis Motion:**
  - Full-bleed dark editorial automotive hero (`public/images/hero-chauffeur.webp`, 64 KB) with overlapping Bangladesh Route Booking Hub and `createPortal` Full-Screen OpenStreetMap picker (Bangladesh-locked, scroll zoom, `+`/`−`, Fit Route).
  - Interactive Featured Fleet Showroom (category tabs, Daily Body Rent vs 100 km Drop-Off live toggle, sort, GPU hover zoom), interactive **4-Mode Rental Simulator** (distance slider + days stepper + live RT RENTAL vs Guest cost split), dynamic **Scenario Rate Table**, and interactive **Bento Highlights Grid** (live 1-to-1 driver switcher, 15-min lock timer preview, Standard vs Body Rent Only flip, pickup hub ETAs).
  - Synchronized **GSAP + ScrollTrigger** with **Lenis** smooth scrolling (`gsap.ticker`, smooth `#anchor` scrolling, automatic pause when modals/drawers open, `prefers-reduced-motion` support).
- **4 Rental Modes + Per-Car Daily Body Rent (`cars.body_rent_paisa`, `bookings.trip_type`, `bookings.trip_days`):** Every car has its own daily body rent (Sedan `৳2,500/day`, Crossover `৳3,000/day`, 7-Seat MPV `৳3,500/day`, SUV `৳5,500/day`, all editable in `/admin`). On `/cars/[id]`, guests choose between **Drop-Off (One-Way)** (`1× distance + 1d body rent`), **Round Trip** (`2× distance + body rent/day`), **Round Trip + Car Stays** (`2× distance + multi-day body rent`), or **Body Rent Only (All Guest Side)** where fuel, driver cost, and tolls are covered by the guest and RT Rentals charges strictly the car's body rent (`days × bodyRent`).
- **Human-Crafted UI & Load Performance Optimization:** Replaced eager root GSAP/ScrollTrigger/Lenis bundle with zero-JS CSS entrance, tiny `IntersectionObserver` scroll reveals, idle-loaded desktop Lenis, route `loading.tsx` skeletons, and `Plus Jakarta Sans` + `Hind Siliguri` typography. Redesigned Home with an asymmetric editorial header, instant zero-reload `HomeFleetShowcase` category filter, and Bangladesh-locked Leaflet map (`maxBounds`, `minZoom: 7`, clamped pins, bounded search).
- **1-to-1 Car & Dedicated Driver Assignment (`cars.driver_id`):** Every driver owns one dedicated car (`cars_driver_id_unique`). Admin assigns the driver (create new inline or pick unassigned) directly during car entry in `/admin` — no post-booking driver assignment step. Customers see the assigned driver's name, licence number, and phone on car cards, car details, checkout, and bookings, and booking automatically locks both `car_slots` and `driver_slots` in one PostgreSQL transaction.
- **Stripe Card Payments (Sandbox Ready — `stripe`, `src/server/services/stripe-payment.ts`):** Added real Stripe Hosted Checkout (`POST /api/payments/stripe/checkout` in BDT minor units), signature-verified webhook (`POST /api/payments/stripe/webhook` for `checkout.session.completed`, `checkout.session.expired`, `charge.refunded`), server-side return verification on `/payment-result?session_id=...`, idempotent slot re-lock/auto-refund handling, and automatic Stripe API refunds when Admin approves a Stripe refund.
- **Redis Caching & Rate Limiting (`ioredis`, `src/server/lib/redis.ts`):** Connected to local Redis (`REDIS_URL`) with graceful fallback. Caches `/api/geo/search` (24h), `/api/geo/reverse` (24h), `/api/geo/route` OSRM polylines (12h), `getPublicCatalog()` (5m, auto-invalidated on Admin car edits), and Admin analytics (60s), plus atomic phone+IP OTP rate limiting (`5/15m` phone, `15/15m` IP) and live `/api/health` Redis reporting.
- **Chauffeur-Driven Only:** Removed all self-drive toggles, badges, mode switchers, and self-drive customer document steps across storefront, checkout, bookings, and Admin car forms.
- **Interactive Departure → Destination Map on Home (`/`):** Built with Leaflet + OpenStreetMap (`/api/geo/search`, `/api/geo/reverse`, `/api/geo/route` via Nominatim & OSRM). Includes mouse-wheel scroll zoom, `+`/`−` zoom buttons, Fit Route recenter button, and a **Full-Screen Map Picker** modal so users can search or pin Departure (`A`) and Destination (`B`) accurately (e.g. **Dhaka → Pakundia**).
- **Dedicated Browse Cars & Car Info (`/cars`, `/cars/[id]`):** Exploring cars shows pure vehicle information (specs, plate, AC, transmission, fuel, seating, luggage, `৳/km` rate, and minimum fare) with zero destination clutter. Once a route is chosen on the Home map (or via `Choose Route on Map to Book` from a car page), the booking screen switches cleanly to the selected Departure → Destination fare breakdown and 15-minute slot hold.
- **Per-KM Pricing (Without Tolls):** Added `per_km_paisa` and `min_fare_paisa` to PostgreSQL `cars` + custom `from_name`, `to_name`, `distance_km` on `bookings`. Fares calculate strictly server-side (`distanceKm × perKmRate`, rounded to nearest ৳10, tolls excluded) and Admin can edit any car's `৳/km` rate directly in `/admin`.
- **Clean, Minimal UI Redesign:** Simplified palette (`#FAFAF8` canvas, `#FFFFFF` cards, `#181A20` ink, `#FF5A36` coral CTA, `#0F9D8A` confirmation teal), removed busy background textures/dark strips/excess cards, and applied generous margins & padding everywhere.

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

### 4. Clean & Minimal Customer Experience
- **Bilingual English & Bangla (`next-intl` v4):** Complete translations in `src/messages/en.json` and `src/messages/bn.json` with Hind Siliguri font and Bangla numeral formatting (`৳৩,০২০`).
- **Focused Minimal Visual Language:**
  - Calm palette (`#FAFAF8` canvas, `#FFFFFF` cards, `#181A20` ink, `#FF5A36` coral CTA, `#0F9D8A` confirmation teal) with generous margins and padding and zero decorative clutter.
  - **Minimal Home (`/`):** Clean hero + full interactive `RouteMapPlanner` (quick route chips including `Dhaka → Pakundia`, scroll-wheel zoom, `+`/`−` zoom buttons, Fit Route, and Full-Screen Map Picker modal), 4-car fleet overview with `৳/km` rates, and a concise 3-step booking strip.
  - **Dedicated Browse Cars (`/cars`) & Car Info (`/cars/[id]`):** Exploring cars shows pure vehicle specs (plate, Dual-Zone AC, seats, luggage, transmission, fuel, `৳/km` rate, min fare) with zero destination clutter; once a route is picked on the Home map, it switches seamlessly to route-priced booking & 15-minute slot hold.
  - **Clean Single-Row Navbar (`ModernNavbar.tsx`):** Focused links (`Route Map`, `Browse Cars`, `Trip Terms`, `My Bookings`, `Admin`), language switcher (`EN / বাংলা`), and account button.
  - **GSAP + Lenis Motion** (`SmoothScrollProvider.tsx`, `MotionPrimitives.tsx`) with subtle 2px top progress bar, respecting `prefers-reduced-motion`.
  - **Performance Optimized Media:** Logo reduced from 4.16 MB → 152 KB, favicon 4.16 MB → 42 KB, fleet images ~500 KB → ~45 KB each (27× total reduction).
- **Full Customer Pages:** Home (`/`), Interactive Map Search (`/cars`), Chauffeur-Only Car Details (`/cars/[id]` with per-km fare breakdown excluding tolls), Checkout (`/checkout/[bookingId]`), Payment Result (`/payment-result`), My Bookings (`/bookings`), Live Trip Tracker & Receipt (`/bookings/[id]`), Terms (`/terms`), Privacy (`/privacy`), Refund Policy (`/refund-policy`), custom 404 & Error screens.

### 5. Admin Operations Workspace & Business Charts (`/admin`)
- Modern sticky sidebar workspace (`AdminConsole.tsx`) with live search filtering, **Sync & Release Holds** button, and Sonner toast feedback.
- **Business Charts Tab (`AdminAnalyticsView.tsx`, `/api/admin/analytics`):**
  - Confirmed Income, Estimated Pipeline Income, Avg Fare / Trip, and Fleet Ready KPIs.
  - 4 Recharts graphs with plain-English read guides, `7D`/`14D`/`30D` window toggle, and `Live DB / Sample Preview` toggle:
    1. Estimated Income vs Confirmed Revenue (Area Chart + Collection Rate %)
    2. Daily Chauffeur Trips (Bar Chart + daily average badge)
    3. Booking Status Breakdown (Donut Chart with counts & percentages)
    4. Income by Vehicle Class (Bar Chart + Top Earner badge) & Top Trip Corridors leaderboard
- **Operations Tabs:** Bookings & Refunds (driver assignment with `driver_slots` unique lock, trip handover/completion, Admin refund approval), Fleet Cars CRUD (with real image uploads via `/api/admin/upload` and per-km `৳/km` + minimum fare editing), Drivers CRUD, and Admin Team/Staff role management (`/api/admin/staff`).

### 6. Verification Status
- Unit tests (`npm test`): **17/17 passing** (`format`, `pricing`, `auth/session`, `redis`, `slots`, `analytics`).
- Typecheck (`npm run typecheck`) & ESLint (`npm run lint`): **0 errors / 0 warnings**.
- Production build (`npm run build`): verified clean (43 routes).
- Live smoke test: `/api/health` verified PostgreSQL `connected` + Redis `connected`, `/api/geo/route` confirmed **`X-Cache: hit`** on repeat requests, simultaneous `POST /api/bookings` verified **`[201, 409]`** with dedicated driver assignment & body rent calculation, 2-day `body_only` booking verified `৳11,000`, and Stripe Hosted Checkout session (`cs_test_...`) verified end-to-end.

## Remaining for Production Launch
1. Plug in real SSLCommerz / bKash / Nagad merchant credentials and live gateway callback verification (Phase 4).
2. Add local Bangladesh SMS provider credentials (`SMS_API_KEY`, `SMS_API_URL`) and S3/Cloudflare R2 storage keys.
3. Deploy to commercial hosting (Vercel/Render/VPS or cPanel Node.js standalone), enable automated PostgreSQL backups, and run a small-value live payment/refund test.
