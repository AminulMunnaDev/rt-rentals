import type { AppLocale } from "@/i18n/routing";

export type RentalMode = "with_driver" | "self_drive";
export type CarType = "sedan" | "crossover" | "mpv" | "suv";

export interface LocalizedText {
  en: string;
  bn: string;
}

export interface DemoRoute {
  id: string;
  name: LocalizedText;
  subtitle: LocalizedText;
  durationMinutes: number;
  distanceKm: number;
  popular?: boolean;
  tag: LocalizedText;
}

export interface DemoCar {
  id: string;
  name: LocalizedText;
  type: CarType;
  typeLabel: LocalizedText;
  plate: string;
  seats: number;
  luggage: number;
  transmission: LocalizedText;
  fuelType: LocalizedText;
  image: string;
  modes: RentalMode[];
  accentBadge?: LocalizedText;
}

export const DEMO_ROUTES: DemoRoute[] = [
  {
    id: "dhaka-airport-city",
    name: {
      en: "Hazrat Shahjalal Airport ↔ Dhaka City",
      bn: "হযরত শাহজালাল এয়ারপোর্ট ↔ ঢাকা শহর",
    },
    subtitle: {
      en: "Point-to-point airport pickup or drop inside Dhaka Metro",
      bn: "ঢাকা মেট্রোর মধ্যে পয়েন্ট-টু-পয়েন্ট এয়ারপোর্ট পিকআপ বা ড্রপ",
    },
    durationMinutes: 180,
    distanceKm: 35,
    popular: true,
    tag: { en: "Airport Express", bn: "এয়ারপোর্ট এক্সপ্রেস" },
  },
  {
    id: "dhaka-city-day",
    name: {
      en: "Dhaka Full-Day Package (10 hrs)",
      bn: "ঢাকা ফুল-ডে প্যাকেজ (১০ ঘণ্টা)",
    },
    subtitle: {
      en: "Meetings, errands & family visits inside Dhaka Metro",
      bn: "ঢাকা মেট্রোর মধ্যে অফিস মিটিং, কাজ ও পারিবারিক ভ্রমণ",
    },
    durationMinutes: 600,
    distanceKm: 100,
    popular: true,
    tag: { en: "Most Booked", bn: "সবচেয়ে জনপ্রিয়" },
  },
  {
    id: "dhaka-chattogram",
    name: {
      en: "Dhaka → Chattogram (One-Way)",
      bn: "ঢাকা → চট্টগ্রাম (ওয়ান-ওয়ে)",
    },
    subtitle: {
      en: "Comfortable highway intercity transfer via Dhaka-Chattogram Highway",
      bn: "ঢাকা-চট্টগ্রাম মহাসড়কে আরামদায়ক আন্তঃজেলা ভ্রমণ",
    },
    durationMinutes: 360,
    distanceKm: 255,
    popular: true,
    tag: { en: "Intercity", bn: "আন্তঃজেলা" },
  },
  {
    id: "dhaka-sylhet",
    name: {
      en: "Dhaka → Sylhet (One-Way)",
      bn: "ঢাকা → সিলেট (ওয়ান-ওয়ে)",
    },
    subtitle: {
      en: "Direct city-to-city journey to Sylhet or Sreemangal",
      bn: "সিলেট বা শ্রীমঙ্গলের উদ্দেশ্যে সরাসরি যাত্রা",
    },
    durationMinutes: 360,
    distanceKm: 245,
    popular: true,
    tag: { en: "Tea Garden Route", bn: "চা বাগান রুট" },
  },
  {
    id: "dhaka-padma-mawa",
    name: {
      en: "Dhaka ↔ Padma Bridge & Mawa Day Trip",
      bn: "ঢাকা ↔ পদ্মা সেতু ও মাওয়া ডে-ট্রিপ",
    },
    subtitle: {
      en: "6-hour round trip via Dhaka-Mawa Expressway",
      bn: "ঢাকা-মাওয়া এক্সপ্রেসওয়ে হয়ে ৬ ঘণ্টার রাউন্ড ট্রিপ",
    },
    durationMinutes: 360,
    distanceKm: 110,
    tag: { en: "Weekend Escape", bn: "উইকেন্ড ট্রিপ" },
  },
];

export const DEMO_CARS: DemoCar[] = [
  {
    id: "toyota-premio-2021",
    name: { en: "Toyota Premio F-EX", bn: "টয়োটা প্রিমিও এফ-ইএক্স" },
    type: "sedan",
    typeLabel: { en: "Executive Sedan", bn: "এক্সিকিউটিভ সেডান" },
    plate: "DHAKA METRO-GA 42-1890",
    seats: 4,
    luggage: 3,
    transmission: { en: "Automatic", bn: "অটোমেটিক" },
    fuelType: { en: "Octane / Hybrid", bn: "অকটেন / হাইব্রিড" },
    image: "/images/car-sedan.jpg",
    modes: ["with_driver", "self_drive"],
    accentBadge: { en: "Best Value", bn: "সেরা ভ্যালু" },
  },
  {
    id: "honda-vezel-hybrid",
    name: { en: "Honda Vezel RS Hybrid", bn: "হোন্ডা ভেজেল আরএস হাইব্রিড" },
    type: "crossover",
    typeLabel: { en: "Urban Crossover", bn: "আরবান ক্রসওভার" },
    plate: "DHAKA METRO-GHA 18-7731",
    seats: 5,
    luggage: 3,
    transmission: { en: "Automatic", bn: "অটোমেটিক" },
    fuelType: { en: "Hybrid", bn: "হাইব্রিড" },
    image: "/images/car-crossover.jpg",
    modes: ["with_driver", "self_drive"],
    accentBadge: { en: "Self-Drive Favorite", bn: "সেলফ-ড্রাইভ পছন্দের" },
  },
  {
    id: "toyota-noah-si",
    name: { en: "Toyota Noah Si WxB", bn: "টয়োটা নোয়াহ এসআই" },
    type: "mpv",
    typeLabel: { en: "7-Seater Family MPV", bn: "৭ সিটের ফ্যামিলি এমপিভি" },
    plate: "DHAKA METRO-CHA 56-4402",
    seats: 7,
    luggage: 5,
    transmission: { en: "Automatic", bn: "অটোমেটিক" },
    fuelType: { en: "Octane / Hybrid", bn: "অকটেন / হাইব্রিড" },
    image: "/images/car-mpv.jpg",
    modes: ["with_driver"],
    accentBadge: { en: "Family Choice", bn: "পরিবারের পছন্দ" },
  },
  {
    id: "toyota-harrier-premium",
    name: { en: "Toyota Harrier Premium", bn: "টয়োটা হ্যারিয়ার প্রিমিয়াম" },
    type: "suv",
    typeLabel: { en: "Executive SUV", bn: "এক্সিকিউটিভ এসইউভি" },
    plate: "DHAKA METRO-GHA 21-9045",
    seats: 5,
    luggage: 4,
    transmission: { en: "Automatic", bn: "অটোমেটিক" },
    fuelType: { en: "Octane", bn: "অকটেন" },
    image: "/images/car-suv.jpg",
    modes: ["with_driver", "self_drive"],
    accentBadge: { en: "VIP Comfort", bn: "ভিআইপি কমফোর্ট" },
  },
];

/**
 * Fixed prices stored in integer paisa (100 paisa = 1 BDT) per BACKEND_STRUCTURE.md.
 * Matrix: routeId -> carType -> mode -> pricePaisa
 */
const ROUTE_PRICES_PAISA: Record<string, Record<CarType, Record<RentalMode, number>>> = {
  "dhaka-airport-city": {
    sedan: { with_driver: 220000, self_drive: 190000 },
    crossover: { with_driver: 280000, self_drive: 240000 },
    mpv: { with_driver: 340000, self_drive: 310000 },
    suv: { with_driver: 460000, self_drive: 420000 },
  },
  "dhaka-city-day": {
    sedan: { with_driver: 450000, self_drive: 390000 },
    crossover: { with_driver: 580000, self_drive: 520000 },
    mpv: { with_driver: 650000, self_drive: 600000 },
    suv: { with_driver: 950000, self_drive: 880000 },
  },
  "dhaka-chattogram": {
    sedan: { with_driver: 950000, self_drive: 850000 },
    crossover: { with_driver: 1180000, self_drive: 1050000 },
    mpv: { with_driver: 1290000, self_drive: 1200000 },
    suv: { with_driver: 1750000, self_drive: 1620000 },
  },
  "dhaka-sylhet": {
    sedan: { with_driver: 920000, self_drive: 820000 },
    crossover: { with_driver: 1140000, self_drive: 1020000 },
    mpv: { with_driver: 1250000, self_drive: 1160000 },
    suv: { with_driver: 1690000, self_drive: 1580000 },
  },
  "dhaka-padma-mawa": {
    sedan: { with_driver: 520000, self_drive: 460000 },
    crossover: { with_driver: 640000, self_drive: 570000 },
    mpv: { with_driver: 740000, self_drive: 680000 },
    suv: { with_driver: 1050000, self_drive: 980000 },
  },
};

export function getPricePaisa(
  routeId: string,
  carType: CarType,
  mode: RentalMode
): number {
  const routeTable = ROUTE_PRICES_PAISA[routeId] ?? ROUTE_PRICES_PAISA["dhaka-city-day"];
  return routeTable[carType][mode];
}

export function getLowestRoutePricePaisa(routeId: string): number {
  const routeTable = ROUTE_PRICES_PAISA[routeId];
  if (!routeTable) return 220000;
  return Math.min(
    ...Object.values(routeTable).flatMap((modes) => Object.values(modes))
  );
}

export function getLocalized(text: LocalizedText, locale: AppLocale): string {
  return locale === "bn" ? text.bn : text.en;
}
