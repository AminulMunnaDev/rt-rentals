# Implementation Plan

Apply for the payment merchant account and SMS provider in week 1, since approval can take time. Durations assume one developer working full time and are rough.

## Phase 1: Setup (week 1)
- [x] Next.js, Tailwind, next-intl, PostgreSQL setup, deployable app
- [ ] Settle the open decisions in PRD.md
- **Done when:** both languages load on the live URL.

## Phase 2: Data and admin (weeks 2-3)
- [x] Drizzle schema, constraints/indexes, OTP login, roles
- [x] Admin for cars, routes, prices, drivers
- **Done when:** staff can add a car and price it.

## Phase 3: Search and booking (weeks 4-5)
- [x] Search, car details, checkout
- [x] Slot holds, expiry, document upload and review
- **Done when:** two simultaneous bookings for one car give exactly one success.

## Phase 4: Payments (week 6)
- [ ] Sandbox integration, callback verification, SMS, refunds
- **Done when:** success, failure, duplicate callback and late payment all behave correctly.

## Phase 5: Polish and launch (weeks 7-8)
- [ ] Bangla review, mobile testing, error states
- [ ] Terms, privacy and refund pages
- [ ] Security check, database backups, production keys
- **Done when:** a real small-value payment is booked and refunded.
