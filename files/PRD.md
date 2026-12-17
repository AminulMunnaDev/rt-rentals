# Product Requirements: Car Rental Website

## Goal
Customers book a car for a fixed-price trip and pay online. The owner and team manage everything.

## Users
- **Customer:** searches, books, pays, tracks bookings.
- **Staff:** manages bookings, documents and drivers.
- **Admin:** staff rights, plus cars, prices, refunds and staff accounts.

## In scope (v1)
- Cars only, listed by the owner's team
- Self-drive and with-driver rentals
- Per-trip or per-route pricing
- Mobile wallet payments (bKash, Nagad etc.)
- English and Bangla
- Bright, colorful, mobile-first design

## Out of scope (v1)
Third-party car owners, other rental types, cards, cash, live GPS tracking, mobile app.

## Requirements
1. Search by route, date, time and rental mode. Show only available cars.
2. Show the full price and what it includes before payment.
3. Verify phone by OTP.
4. Self-drive needs NID and driving licence, approved by staff before pickup.
5. Hold a car for 15 minutes during payment.
6. Confirm only after server-side payment verification, then send SMS.
7. Customers can request cancellation; admin approves refunds.
8. Admin can manage cars, routes, prices, drivers and bookings.

## Success measures
No double bookings, every payment matched to a booking, booking possible in under 3 minutes (excluding document upload).

## Decide before building
- Trip limits: hours, distance, waiting and overtime charges
- Fuel and toll responsibility
- Cancellation and refund rules, including rejected documents
- Full payment or advance only (these files assume full payment)
- Security deposit for self-drive
