export const SLOT_MS = 30 * 60 * 1000;
export const DEFAULT_BUFFER_MINUTES = 60;

/**
 * Converts a local Asia/Dhaka (UTC+06:00) date ("YYYY-MM-DD") and time ("HH:mm")
 * into an exact UTC Date object. Bangladesh does not observe DST.
 */
export function parseDhakaDateTime(date: string, time: string): Date {
  const iso = `${date}T${time}:00+06:00`;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid Dhaka date/time: ${date} ${time}`);
  }
  return parsed;
}

/**
 * Generates discrete 30-minute UTC slot timestamps covering [startAt, endAt + buffer].
 * Flooring startAt and ceiling endAt+buffer ensures adjacent trips never collide.
 */
export function buildSlotTimestamps(
  startAt: Date,
  durationMinutes: number,
  bufferMinutes = DEFAULT_BUFFER_MINUTES
): { endAt: Date; slots: Date[] } {
  const endAt = new Date(startAt.getTime() + durationMinutes * 60 * 1000);
  const bufferedEndMs = endAt.getTime() + bufferMinutes * 60 * 1000;

  const firstSlotMs = Math.floor(startAt.getTime() / SLOT_MS) * SLOT_MS;
  const lastSlotExclusiveMs = Math.ceil(bufferedEndMs / SLOT_MS) * SLOT_MS;

  const slots: Date[] = [];
  for (let ms = firstSlotMs; ms < lastSlotExclusiveMs; ms += SLOT_MS) {
    slots.push(new Date(ms));
  }

  return { endAt, slots };
}
