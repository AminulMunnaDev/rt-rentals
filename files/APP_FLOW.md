# App Flow

## Customer booking
1. Home: choose language, route, date, time and mode.
2. Results: available cars with price.
3. Car details: photos, seats, trip inclusions, terms.
4. Log in with phone OTP.
5. Checkout: pickup address, contact details, accept terms.
6. Self-drive: upload NID and licence (skip if already approved).
7. Server creates a booking and holds the slots for 15 minutes.
8. Pay at the gateway.
9. Server verifies payment and shows the result page.
10. SMS confirmation.

## Booking status
| From | Event | To |
|---|---|---|
| new | slots held | pending_payment |
| pending_payment | payment verified | confirmed |
| pending_payment | 15 minutes pass | expired |
| confirmed | car handed over | ongoing |
| ongoing | car returned | completed |
| confirmed | cancellation approved | cancelled |

Document status is tracked separately: `not_required`, `pending`, `approved`, `rejected`. A car cannot be handed over unless it is `not_required` or `approved`.

## Admin flow
1. Add cars, routes and prices.
2. Review new bookings and documents.
3. Assign a driver for with-driver trips.
4. Mark handover and return.
5. Handle cancellations and refunds.

## Failure cases
- **Slot already taken:** show "not available" and return to results.
- **Payment failed:** allow retry while the hold is active.
- **Paid after expiry:** try to hold the slots again, otherwise mark for refund.
- **Browser closed after paying:** the gateway callback still confirms it.
- **Documents rejected:** ask for re-upload, or cancel and refund.
