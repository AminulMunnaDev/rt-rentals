export interface GeoPoint {
  name: string;
  nameBn?: string;
  lat: number;
  lng: number;
}

export const BANGLADESH_PLACES: GeoPoint[] = [
  { name: "Dhaka City (Banani / Gulshan)", nameBn: "ঢাকা শহর (বনানী / গুলশান)", lat: 23.7937, lng: 90.4066 },
  { name: "Hazrat Shahjalal Airport, Dhaka", nameBn: "হযরত শাহজালাল এয়ারপোর্ট, ঢাকা", lat: 23.8433, lng: 90.3978 },
  { name: "Dhaka (Motijheel / Farmgate)", nameBn: "ঢাকা (মতিঝিল / ফার্মগেট)", lat: 23.7330, lng: 90.4172 },
  { name: "Uttara, Dhaka", nameBn: "উত্তরা, ঢাকা", lat: 23.8759, lng: 90.3795 },
  { name: "Pakundia, Kishoreganj", nameBn: "পাকুন্দিয়া, কিশোরগঞ্জ", lat: 24.3316, lng: 90.6803 },
  { name: "Kishoreganj Sadar", nameBn: "কিশোরগঞ্জ সদর", lat: 24.4449, lng: 90.7766 },
  { name: "Gazipur", nameBn: "গাজীপুর", lat: 23.9999, lng: 90.4203 },
  { name: "Narayanganj", nameBn: "নারায়ণগঞ্জ", lat: 23.6238, lng: 90.5000 },
  { name: "Mawa / Padma Bridge", nameBn: "মাওয়া / পদ্মা সেতু", lat: 23.4706, lng: 90.2640 },
  { name: "Mymensingh", nameBn: "ময়মনসিংহ", lat: 24.7471, lng: 90.4203 },
  { name: "Tangail", nameBn: "টাঙ্গাইল", lat: 24.2513, lng: 89.9167 },
  { name: "Cumilla", nameBn: "কুমিল্লা", lat: 23.4607, lng: 91.1809 },
  { name: "Brahmanbaria", nameBn: "ব্রাহ্মণবাড়িয়া", lat: 23.9571, lng: 91.1119 },
  { name: "Sylhet", nameBn: "সিলেট", lat: 24.8949, lng: 91.8687 },
  { name: "Sreemangal", nameBn: "শ্রীমঙ্গল", lat: 24.3065, lng: 91.7296 },
  { name: "Chattogram", nameBn: "চট্টগ্রাম", lat: 22.3569, lng: 91.7832 },
  { name: "Cox's Bazar", nameBn: "কক্সবাজার", lat: 21.4272, lng: 92.0058 },
  { name: "Rajshahi", nameBn: "রাজশাহী", lat: 24.3745, lng: 88.6042 },
  { name: "Bogura", nameBn: "বগুড়া", lat: 24.8465, lng: 89.3773 },
  { name: "Khulna", nameBn: "খুলনা", lat: 22.8456, lng: 89.5403 },
];

export const DEFAULT_DEPARTURE = BANGLADESH_PLACES[0]; // Dhaka City
export const DEFAULT_DESTINATION = BANGLADESH_PLACES[4]; // Pakundia, Kishoreganj

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes road distance estimate (km) from straight-line Haversine × 1.32
 * Bangladesh highway factor. Used as instant server-side & offline fallback.
 */
export function estimateRoadDistanceKm(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): number {
  const R = 6371;
  const dLat = toRad(toLat - fromLat);
  const dLng = toRad(toLng - fromLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(fromLat)) *
      Math.cos(toRad(toLat)) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightKm = R * c;
  return Math.max(1, Math.round(straightKm * 1.32));
}

export function estimateDurationMinutes(distanceKm: number): number {
  // Average Bangladesh intercity/suburban driving speed ~42 km/h + 20m buffer
  return Math.max(60, Math.round((distanceKm / 42) * 60 + 20));
}

/**
 * Calculates chauffeur-driven trip fare in integer paisa strictly by distance
 * (distanceKm × perKmPaisa, floored at minFarePaisa, rounded to nearest ৳10).
 * Highway & bridge tolls are excluded and paid separately as per actuals.
 */
export function calculateDistanceFarePaisa(params: {
  distanceKm: number;
  perKmPaisa: number;
  minFarePaisa: number;
}): number {
  const safeKm = Math.max(1, Math.round(params.distanceKm));
  const rawPaisa = safeKm * params.perKmPaisa;
  const floored = Math.max(params.minFarePaisa, rawPaisa);
  // Round to nearest 10 BDT (1000 paisa) for clean fares
  return Math.round(floored / 1000) * 1000;
}

export function findPresetPlaceByName(name?: string | null): GeoPoint | null {
  if (!name) return null;
  const q = name.trim().toLowerCase();
  if (!q) return null;
  return (
    BANGLADESH_PLACES.find(
      (p) =>
        p.name.toLowerCase() === q ||
        p.name.toLowerCase().includes(q) ||
        (p.nameBn && p.nameBn.includes(name.trim()))
    ) ?? null
  );
}
