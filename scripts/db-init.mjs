import "dotenv/config";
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

const DDL = `
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('customer', 'staff', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE rental_mode AS ENUM ('with_driver', 'self_drive');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE car_type AS ENUM ('sedan', 'crossover', 'mpv', 'suv');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE document_type AS ENUM ('nid', 'driving_licence');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE document_status AS ENUM ('not_required', 'pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE booking_status AS ENUM ('pending_payment', 'confirmed', 'expired', 'ongoing', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM ('initiated', 'verified', 'failed', 'late_received');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE refund_status AS ENUM ('requested', 'approved', 'rejected', 'processed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  name text NOT NULL DEFAULT '',
  role user_role NOT NULL DEFAULT 'customer',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_phone_unique ON users (phone);

CREATE TABLE IF NOT EXISTS otps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  code_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS otps_phone_expires_idx ON otps (phone, expires_at);

CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type document_type NOT NULL,
  file_key text NOT NULL,
  status document_status NOT NULL DEFAULT 'pending',
  review_note text,
  reviewed_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS documents_user_idx ON documents (user_id);

CREATE TABLE IF NOT EXISTS drivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  licence_no text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS drivers_phone_unique ON drivers (phone);
CREATE UNIQUE INDEX IF NOT EXISTS drivers_licence_unique ON drivers (licence_no);

CREATE TABLE IF NOT EXISTS cars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name jsonb NOT NULL,
  type car_type NOT NULL,
  type_label jsonb NOT NULL,
  plate text NOT NULL,
  seats integer NOT NULL,
  luggage integer NOT NULL DEFAULT 2,
  transmission jsonb NOT NULL,
  fuel_type jsonb NOT NULL,
  images jsonb NOT NULL DEFAULT '[]'::jsonb,
  modes text[] NOT NULL,
  per_km_paisa integer NOT NULL DEFAULT 3000,
  min_fare_paisa integer NOT NULL DEFAULT 120000,
  body_rent_paisa integer NOT NULL DEFAULT 250000,
  driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL,
  accent_badge jsonb,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS cars_slug_unique ON cars (slug);
CREATE UNIQUE INDEX IF NOT EXISTS cars_plate_unique ON cars (plate);

CREATE TABLE IF NOT EXISTS routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name jsonb NOT NULL,
  subtitle jsonb NOT NULL,
  tag jsonb NOT NULL,
  duration_minutes integer NOT NULL,
  distance_km integer NOT NULL DEFAULT 0,
  popular boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS routes_slug_unique ON routes (slug);

CREATE TABLE IF NOT EXISTS route_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id uuid NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
  car_type car_type NOT NULL,
  mode rental_mode NOT NULL,
  price_paisa integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS route_prices_unique ON route_prices (route_id, car_type, mode);

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id),
  car_id uuid NOT NULL REFERENCES cars(id),
  driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL,
  route_id uuid REFERENCES routes(id) ON DELETE SET NULL,
  from_name text NOT NULL DEFAULT '',
  to_name text NOT NULL DEFAULT '',
  distance_km integer NOT NULL DEFAULT 0,
  mode rental_mode NOT NULL DEFAULT 'with_driver',
  pickup_address text NOT NULL DEFAULT '',
  contact_phone text NOT NULL,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  price_paisa integer NOT NULL,
  status booking_status NOT NULL DEFAULT 'pending_payment',
  doc_status document_status NOT NULL DEFAULT 'not_required',
  hold_expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS bookings_code_unique ON bookings (code);
CREATE INDEX IF NOT EXISTS bookings_status_hold_idx ON bookings (status, hold_expires_at);
CREATE INDEX IF NOT EXISTS bookings_user_idx ON bookings (user_id);

CREATE TABLE IF NOT EXISTS car_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  car_id uuid NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  slot timestamptz NOT NULL,
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS car_slots_car_slot_unique ON car_slots (car_id, slot);

CREATE TABLE IF NOT EXISTS driver_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id uuid NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  slot timestamptz NOT NULL,
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS driver_slots_driver_slot_unique ON driver_slots (driver_id, slot);

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  gateway text NOT NULL,
  tran_id text NOT NULL,
  amount_paisa integer NOT NULL,
  status payment_status NOT NULL DEFAULT 'initiated',
  raw_response jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS payments_tran_id_unique ON payments (tran_id);

CREATE TABLE IF NOT EXISTS refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  amount_paisa integer NOT NULL,
  reason text NOT NULL DEFAULT '',
  status refund_status NOT NULL DEFAULT 'requested',
  approved_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS refunds_payment_idx ON refunds (payment_id);

ALTER TABLE cars ADD COLUMN IF NOT EXISTS per_km_paisa integer NOT NULL DEFAULT 3000;
ALTER TABLE cars ADD COLUMN IF NOT EXISTS min_fare_paisa integer NOT NULL DEFAULT 120000;
ALTER TABLE cars ADD COLUMN IF NOT EXISTS body_rent_paisa integer NOT NULL DEFAULT 250000;
ALTER TABLE cars ADD COLUMN IF NOT EXISTS driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS cars_driver_id_unique ON cars (driver_id) WHERE driver_id IS NOT NULL;
ALTER TABLE bookings ALTER COLUMN route_id DROP NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS from_name text NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS to_name text NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS distance_km integer NOT NULL DEFAULT 0;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS trip_type text NOT NULL DEFAULT 'drop_off';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS trip_days integer NOT NULL DEFAULT 1;
`;

async function main() {
  try {
    await pool.query(DDL);
    const res = await pool.query(`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY tablename
    `);
    console.log("Initialized PostgreSQL tables:", res.rows.map((r) => r.tablename).join(", "));
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Database initialization failed:", err.message);
  process.exit(1);
});
