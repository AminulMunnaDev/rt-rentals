# Backend Structure

```
src/
  app/api/        route handlers (thin)
  server/
    db/           Drizzle schema, migrations, client
    services/     booking, pricing, availability, payment, document, sms
    validators/   Zod schemas
    auth/         sessions, role checks
    lib/          db.ts, redis.ts, storage.ts
```

## Tables (PostgreSQL)
| Table | Main columns |
|---|---|
| users | id, phone (unique), name, role, created_at |
| otps | id, phone, code_hash, expires_at, attempts, created_at |
| documents | id, user_id (FK), type, file_key, status, reviewed_by (FK), created_at |
| cars | id, name (jsonb {en,bn}), type, plate (unique), seats, images (jsonb), modes (text[]), per_km_paisa, min_fare_paisa, driver_id (unique FK → drivers), active |
| drivers | id, name, phone, licence_no, active |
| routes | id, name (jsonb {en,bn}), duration_minutes, active |
| route_prices | id, route_id (FK), car_type, mode, price_paisa (unique on route_id, car_type, mode) |
| bookings | id, user_id (FK), car_id (FK), driver_id (FK), route_id (nullable FK), from_name, to_name, distance_km, mode, start_at (timestamptz), end_at (timestamptz), price_paisa, status, doc_status, hold_expires_at (timestamptz) |
| car_slots | car_id (FK), slot (timestamptz), booking_id (FK) — UNIQUE (car_id, slot) |
| driver_slots | driver_id (FK), slot (timestamptz), booking_id (FK) — UNIQUE (driver_id, slot) |
| payments | id, booking_id (FK), gateway, tran_id (unique), amount_paisa, status, raw_response (jsonb) |
| refunds | id, payment_id (FK), amount_paisa, status, approved_by (FK) |

Store money as integers (paisa) and timestamps as `timestamptz` in UTC; display in Asia/Dhaka.

## Availability
- Slots are 30-minute blocks from `start_at` to `end_at` plus a turnaround buffer.
- Unique constraint on `(car_id, slot)` in `car_slots`.
- Create the booking and its `car_slots` rows inside one PostgreSQL transaction.
- Before searching or holding, expire overdue unpaid bookings and delete their `car_slots` rows. A cron call does the same as a backup.
- Drivers have the same protection via `driver_slots` with `UNIQUE (driver_id, slot)`.

## Redis Caching & Rate Limiting (`src/server/lib/redis.ts`)
- Connected via `REDIS_URL` using `ioredis` with fail-fast timeouts and automatic bypass when Redis is unavailable.
- **Geo proxy caching:** `/api/geo/search` (24h), `/api/geo/reverse` (24h), and `/api/geo/route` OSRM polylines (12h), exposing `X-Cache: hit | miss | bypass`.
- **Catalog caching:** `getPublicCatalog()` cached 5 min (`rt:catalog:public:v1`), invalidated immediately on Admin car create/update/delete.
- **Admin analytics caching:** `getLiveAdminAnalytics()` cached 60s (`rt:analytics:admin:v1`), invalidated on new bookings, cancellations, and car changes.
- **OTP rate limiting:** atomic `INCR` + `EXPIRE` per phone (`5 / 15 min`) and per IP (`15 / 15 min`) before hitting PostgreSQL (DB count check preserved as fallback).

## API
| Method | Path | Purpose |
|---|---|---|
| GET | /api/health | PostgreSQL + Redis connectivity & latency |
| GET | /api/geo/search, /api/geo/reverse, /api/geo/route | Bangladesh place search, pin reverse-geocode, OSRM route (Redis-cached) |
| POST | /api/auth/otp, /api/auth/verify | login (Redis rate-limited) |
| GET | /api/search | available cars and prices |
| POST | /api/bookings | hold a car |
| GET | /api/bookings, /api/bookings/:id | own bookings |
| POST | /api/bookings/:id/cancel | request cancellation |
| POST | /api/documents | upload |
| POST | /api/payments/stripe/checkout | create Stripe Hosted Checkout session (BDT) |
| POST | /api/payments/stripe/webhook | signature-verified Stripe webhook (`checkout.session.completed`, `charge.refunded`) |
| POST | /api/payments/demo | interactive mobile wallet payment simulator |
| * | /api/admin/... | management (staff or admin) |
| POST | /api/cron/expire | secret-protected cleanup |

## Security
- httpOnly session cookies; check role and ownership on every request.
- Rate limit OTP requests and attempts.
- Verify transaction ID, amount and currency with the gateway.
- Make the callback idempotent.
- Private file storage with short-lived links.
