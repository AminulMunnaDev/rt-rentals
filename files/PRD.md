# Product Requirements: Car Rental Website

## Goal
Customers select or pin a departure and destination on an interactive map, see exact distance-based per-km fares (without tolls), book a chauffeur-driven car, and pay online. The owner and team manage everything.

## Users
- **Customer:** searches, books, pays, tracks bookings.
- **Staff:** manages bookings, documents and drivers.
- **Admin:** staff rights, plus cars, prices, refunds and staff accounts.

## In scope (v1)
- Cars only, listed by the owner's team
- **Chauffeur-driven (with-driver) rentals only** — no self-drive option
- Interactive Departure → Destination map (Leaflet + OpenStreetMap) with both place search/select and click/drag map pinning + reverse geocoding
- Distance-based per-km pricing (`distanceKm × perKmRate`, floored at minimum fare), **excluding highway & bridge tolls**
- Mobile wallet payments (bKash, Nagad, Rocket)
- English and Bangla
- Clean, minimal, mobile-first design with generous spacing

## Out of scope (v1)
Self-drive rentals, third-party car owners, other rental types, cards, cash, live GPS tracking, mobile app.

## Requirements
1. Search or pin departure and destination on the interactive map (with reverse-geocoded place names), pick date and time, and show only available chauffeur-driven cars.
2. Calculate transparent per-km pricing (`distanceKm × perKmRate`, floored at minimum fare) and clearly state that highway/bridge tolls are excluded.
3. Verify phone by OTP.
4. Hold a car for 15 minutes during payment.
5. Confirm only after server-side payment verification, then send SMS.
6. Customers can request cancellation; admin approves refunds.
7. Admin can manage cars (including `৳/km` rates and minimum fares), drivers, bookings, staff accounts, and business analytics charts.

## Success measures
No double bookings, every payment matched to a booking, booking possible in under 3 minutes.

## Decide before building
- Trip waiting and overtime charges
- Highway/bridge toll payment handling (currently excluded from per-km fare, paid by receipt)
- Cancellation and refund rules
- Full payment or advance only (these files assume full payment)
