import type { AppLocale } from "@/i18n/routing";

const BANGLA_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toLocaleDigits(value: string | number, locale: AppLocale): string {
  const str = String(value);
  if (locale !== "bn") return str;
  return str.replace(/\d/g, (digit) => BANGLA_DIGITS[Number(digit)] ?? digit);
}

/**
 * Formats an integer amount stored in paisa (100 paisa = 1 BDT) for display.
 * Uses South Asian grouping (e.g. 1,25,000) and Bangla digits when locale is "bn".
 */
export function formatPaisa(paisa: number, locale: AppLocale): string {
  const taka = Math.round(paisa / 100);
  const formatted = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-IN", {
    maximumFractionDigits: 0,
  }).format(taka);

  return `৳${formatted}`;
}

export function formatCountdown(secondsRemaining: number, locale: AppLocale): string {
  const safeSeconds = Math.max(0, Math.floor(secondsRemaining));
  const mins = String(Math.floor(safeSeconds / 60)).padStart(2, "0");
  const secs = String(safeSeconds % 60).padStart(2, "0");
  return toLocaleDigits(`${mins}:${secs}`, locale);
}
