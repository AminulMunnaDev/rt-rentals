/**
 * Operational defaults for v1 (matching PRD.md & BACKEND_STRUCTURE.md).
 * Keep these centralized so policy adjustments apply everywhere cleanly.
 */
export const RENTAL_CONFIG = {
  displayTimeZone: "Asia/Dhaka",
  currency: "BDT",
  slotIntervalMinutes: 30,
  holdDurationMinutes: 15,
  turnaroundBufferMinutes: 60,
  paymentModel: "full" as const,
  freeCancellationHoursBeforePickup: 24,
} as const;
