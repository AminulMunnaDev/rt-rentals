import dotenv from "dotenv";
import path from "node:path";
import { Pool } from "pg";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Missing DATABASE_URL in .env.local");
  process.exit(1);
}

const pool = new Pool({ connectionString });

const SEED_ROUTES = [
  {
    slug: "dhaka-airport-city",
    name: {
      en: "Hazrat Shahjalal Airport ↔ Dhaka City",
      bn: "হযরত শাহজালাল এয়ারপোর্ট ↔ ঢাকা শহর",
    },
    subtitle: {
      en: "Point-to-point airport pickup or drop inside Dhaka Metro",
      bn: "ঢাকা মেট্রোর মধ্যে পয়েন্ট-টু-পয়েন্ট এয়ারপোর্ট পিকআপ বা ড্রপ",
    },
    tag: { en: "Airport Express", bn: "এয়ারপোর্ট এক্সপ্রেস" },
    durationMinutes: 180,
    distanceKm: 35,
    popular: true,
    prices: {
      sedan: { with_driver: 220000, self_drive: 190000 },
      crossover: { with_driver: 280000, self_drive: 240000 },
      mpv: { with_driver: 340000, self_drive: 310000 },
      suv: { with_driver: 460000, self_drive: 420000 },
    },
  },
  {
    slug: "dhaka-city-day",
    name: {
      en: "Dhaka Full-Day Package (10 hrs)",
      bn: "ঢাকা ফুল-ডে প্যাকেজ (১০ ঘণ্টা)",
    },
    subtitle: {
      en: "Meetings, errands & family visits inside Dhaka Metro",
      bn: "ঢাকা মেট্রোর মধ্যে অফিস মিটিং, কাজ ও পারিবারিক ভ্রমণ",
    },
    tag: { en: "Most Booked", bn: "সবচেয়ে জনপ্রিয়" },
    durationMinutes: 600,
    distanceKm: 100,
    popular: true,
    prices: {
      sedan: { with_driver: 450000, self_drive: 390000 },
      crossover: { with_driver: 580000, self_drive: 520000 },
      mpv: { with_driver: 650000, self_drive: 600000 },
      suv: { with_driver: 950000, self_drive: 880000 },
    },
  },
  {
    slug: "dhaka-chattogram",
    name: {
      en: "Dhaka → Chattogram (One-Way)",
      bn: "ঢাকা → চট্টগ্রাম (ওয়ান-ওয়ে)",
    },
    subtitle: {
      en: "Comfortable highway intercity transfer via Dhaka-Chattogram Highway",
      bn: "ঢাকা-চট্টগ্রাম মহাসড়কে আরামদায়ক আন্তঃজেলা ভ্রমণ",
    },
    tag: { en: "Intercity", bn: "আন্তঃজেলা" },
    durationMinutes: 360,
    distanceKm: 255,
    popular: true,
    prices: {
      sedan: { with_driver: 950000, self_drive: 850000 },
      crossover: { with_driver: 1180000, self_drive: 1050000 },
      mpv: { with_driver: 1290000, self_drive: 1200000 },
      suv: { with_driver: 1750000, self_drive: 1620000 },
    },
  },
  {
    slug: "dhaka-sylhet",
    name: {
      en: "Dhaka → Sylhet (One-Way)",
      bn: "ঢাকা → সিলেট (ওয়ান-ওয়ে)",
    },
    subtitle: {
      en: "Direct city-to-city journey to Sylhet or Sreemangal",
      bn: "সিলেট বা শ্রীমঙ্গলের উদ্দেশ্যে সরাসরি যাত্রা",
    },
    tag: { en: "Tea Garden Route", bn: "চা বাগান রুট" },
    durationMinutes: 360,
    distanceKm: 245,
    popular: true,
    prices: {
      sedan: { with_driver: 920000, self_drive: 820000 },
      crossover: { with_driver: 1140000, self_drive: 1020000 },
      mpv: { with_driver: 1250000, self_drive: 1160000 },
      suv: { with_driver: 1690000, self_drive: 1580000 },
    },
  },
  {
    slug: "dhaka-padma-mawa",
    name: {
      en: "Dhaka ↔ Padma Bridge & Mawa Day Trip",
      bn: "ঢাকা ↔ পদ্মা সেতু ও মাওয়া ডে-ট্রিপ",
    },
    subtitle: {
      en: "6-hour round trip via Dhaka-Mawa Expressway",
      bn: "ঢাকা-মাওয়া এক্সপ্রেসওয়ে হয়ে ৬ ঘণ্টার রাউন্ড ট্রিপ",
    },
    tag: { en: "Weekend Escape", bn: "উইকেন্ড ট্রিপ" },
    durationMinutes: 360,
    distanceKm: 110,
    popular: false,
    prices: {
      sedan: { with_driver: 520000, self_drive: 460000 },
      crossover: { with_driver: 640000, self_drive: 570000 },
      mpv: { with_driver: 740000, self_drive: 680000 },
      suv: { with_driver: 1050000, self_drive: 980000 },
    },
  },
];

const SEED_CARS = [
  {
    slug: "toyota-premio-2021",
    name: { en: "Toyota Premio F-EX", bn: "টয়োটা প্রিমিও এফ-ইএক্স" },
    type: "sedan",
    typeLabel: { en: "Executive Sedan", bn: "এক্সিকিউটিভ সেডান" },
    plate: "DHAKA METRO-GA 42-1890",
    seats: 4,
    luggage: 3,
    transmission: { en: "Automatic", bn: "অটোমেটিক" },
    fuelType: { en: "Octane / Hybrid", bn: "অকটেন / হাইব্রিড" },
    images: ["/images/car-sedan.jpg"],
    modes: ["with_driver"],
    perKmPaisa: 2800,
    minFarePaisa: 120000,
    bodyRentPaisa: 250000,
    accentBadge: { en: "Best Value", bn: "সেরা ভ্যালু" },
  },
  {
    slug: "honda-vezel-hybrid",
    name: { en: "Honda Vezel RS Hybrid", bn: "হোন্ডা ভেজেল আরএস হাইব্রিড" },
    type: "crossover",
    typeLabel: { en: "Urban Crossover", bn: "আরবান ক্রসওভার" },
    plate: "DHAKA METRO-GHA 18-7731",
    seats: 5,
    luggage: 3,
    transmission: { en: "Automatic", bn: "অটোমেটিক" },
    fuelType: { en: "Hybrid", bn: "হাইব্রিড" },
    images: ["/images/car-crossover.jpg"],
    modes: ["with_driver"],
    perKmPaisa: 3400,
    minFarePaisa: 150000,
    bodyRentPaisa: 300000,
    accentBadge: { en: "Comfort Ride", bn: "আরামদায়ক যাত্রা" },
  },
  {
    slug: "toyota-noah-si",
    name: { en: "Toyota Noah Si WxB", bn: "টয়োটা নোয়াহ এসআই" },
    type: "mpv",
    typeLabel: { en: "7-Seater Family MPV", bn: "৭ সিটের ফ্যামিলি এমপিভি" },
    plate: "DHAKA METRO-CHA 56-4402",
    seats: 7,
    luggage: 5,
    transmission: { en: "Automatic", bn: "অটোমেটিক" },
    fuelType: { en: "Octane / Hybrid", bn: "অকটেন / হাইব্রিড" },
    images: ["/images/car-mpv.jpg"],
    modes: ["with_driver"],
    perKmPaisa: 3800,
    minFarePaisa: 180000,
    bodyRentPaisa: 350000,
    accentBadge: { en: "Family Choice", bn: "পরিবারের পছন্দ" },
  },
  {
    slug: "toyota-harrier-premium",
    name: { en: "Toyota Harrier Premium", bn: "টয়োটা হ্যারিয়ার প্রিমিয়াম" },
    type: "suv",
    typeLabel: { en: "Executive SUV", bn: "এক্সিকিউটিভ এসইউভি" },
    plate: "DHAKA METRO-GHA 21-9045",
    seats: 5,
    luggage: 4,
    transmission: { en: "Automatic", bn: "অটোমেটিক" },
    fuelType: { en: "Octane", bn: "অকটেন" },
    images: ["/images/car-suv.jpg"],
    modes: ["with_driver"],
    perKmPaisa: 5200,
    minFarePaisa: 250000,
    bodyRentPaisa: 550000,
    accentBadge: { en: "VIP Comfort", bn: "ভিআইপি কমফোর্ট" },
  },
];

const SEED_DRIVERS = [
  { name: "Md. Kamrul Hasan", phone: "01712000101", licenceNo: "DL-DK-2019-44821", carSlug: "toyota-premio-2021" },
  { name: "Md. Rafiqul Islam", phone: "01712000102", licenceNo: "DL-DK-2018-99210", carSlug: "honda-vezel-hybrid" },
  { name: "Sajib Ahmed", phone: "01712000103", licenceNo: "DL-DK-2021-31054", carSlug: "toyota-noah-si" },
  { name: "Md. Kamal Hossain", phone: "01712000104", licenceNo: "DL-DK-2020-77612", carSlug: "toyota-harrier-premium" },
];

async function main() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const adminPhone = (process.env.ADMIN_PHONE || "01700000000").trim();
    await client.query(
      `INSERT INTO users (phone, name, role)
       VALUES ($1, 'RT Admin', 'admin'), ('01700000001', 'Operations Staff', 'staff')
       ON CONFLICT (phone) DO UPDATE SET role = EXCLUDED.role`,
      [adminPhone]
    );

    const driverIdByCarSlug = new Map();
    for (const driver of SEED_DRIVERS) {
      const driverRes = await client.query(
        `INSERT INTO drivers (name, phone, licence_no, active)
         VALUES ($1, $2, $3, true)
         ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [driver.name, driver.phone, driver.licenceNo]
      );
      driverIdByCarSlug.set(driver.carSlug, driverRes.rows[0].id);
    }

    for (const car of SEED_CARS) {
      const driverId = driverIdByCarSlug.get(car.slug) ?? null;
      await client.query(
        `INSERT INTO cars (slug, name, type, type_label, plate, seats, luggage, transmission, fuel_type, images, modes, per_km_paisa, min_fare_paisa, body_rent_paisa, driver_id, accent_badge, active)
         VALUES ($1, $2::jsonb, $3::car_type, $4::jsonb, $5, $6, $7, $8::jsonb, $9::jsonb, $10::jsonb, $11::text[], $12, $13, $14, $15, $16::jsonb, true)
         ON CONFLICT (slug) DO UPDATE SET
           modes = EXCLUDED.modes,
           per_km_paisa = EXCLUDED.per_km_paisa,
           min_fare_paisa = EXCLUDED.min_fare_paisa,
           body_rent_paisa = EXCLUDED.body_rent_paisa,
           driver_id = COALESCE(cars.driver_id, EXCLUDED.driver_id)`,
        [
          car.slug,
          JSON.stringify(car.name),
          car.type,
          JSON.stringify(car.typeLabel),
          car.plate,
          car.seats,
          car.luggage,
          JSON.stringify(car.transmission),
          JSON.stringify(car.fuelType),
          JSON.stringify(car.images),
          car.modes,
          car.perKmPaisa,
          car.minFarePaisa,
          car.bodyRentPaisa,
          driverId,
          JSON.stringify(car.accentBadge),
        ]
      );
    }

    for (const route of SEED_ROUTES) {
      const routeRes = await client.query(
        `INSERT INTO routes (slug, name, subtitle, tag, duration_minutes, distance_km, popular, active)
         VALUES ($1, $2::jsonb, $3::jsonb, $4::jsonb, $5, $6, $7, true)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [
          route.slug,
          JSON.stringify(route.name),
          JSON.stringify(route.subtitle),
          JSON.stringify(route.tag),
          route.durationMinutes,
          route.distanceKm,
          route.popular,
        ]
      );
      const routeId = routeRes.rows[0].id;

      for (const [carType, modesObj] of Object.entries(route.prices)) {
        for (const [mode, pricePaisa] of Object.entries(modesObj)) {
          await client.query(
            `INSERT INTO route_prices (route_id, car_type, mode, price_paisa)
             VALUES ($1, $2::car_type, $3::rental_mode, $4)
             ON CONFLICT (route_id, car_type, mode) DO NOTHING`,
            [routeId, carType, mode, pricePaisa]
          );
        }
      }
    }

    await client.query("COMMIT");

    const counts = await client.query(`
      SELECT
        (SELECT count(*) FROM users) AS users,
        (SELECT count(*) FROM cars) AS cars,
        (SELECT count(*) FROM drivers) AS drivers,
        (SELECT count(*) FROM routes) AS routes,
        (SELECT count(*) FROM route_prices) AS route_prices
    `);
    console.log("Seeded PostgreSQL successfully:", counts.rows[0]);
    console.log("Default Admin login phone:", adminPhone);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
