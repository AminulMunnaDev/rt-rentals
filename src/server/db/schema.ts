import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export interface LocalizedJson {
  en: string;
  bn: string;
}

export const userRoleEnum = pgEnum("user_role", ["customer", "staff", "admin"]);
export const rentalModeEnum = pgEnum("rental_mode", ["with_driver", "self_drive"]);
export const carTypeEnum = pgEnum("car_type", ["sedan", "crossover", "mpv", "suv"]);
export const documentTypeEnum = pgEnum("document_type", ["nid", "driving_licence"]);
export const documentStatusEnum = pgEnum("document_status", [
  "not_required",
  "pending",
  "approved",
  "rejected",
]);
export const bookingStatusEnum = pgEnum("booking_status", [
  "pending_payment",
  "confirmed",
  "expired",
  "ongoing",
  "completed",
  "cancelled",
]);
export const paymentStatusEnum = pgEnum("payment_status", [
  "initiated",
  "verified",
  "failed",
  "late_received",
]);
export const refundStatusEnum = pgEnum("refund_status", [
  "requested",
  "approved",
  "rejected",
  "processed",
]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    phone: text("phone").notNull(),
    name: text("name").notNull().default(""),
    role: userRoleEnum("role").notNull().default("customer"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("users_phone_unique").on(t.phone)]
);

export const otps = pgTable(
  "otps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    phone: text("phone").notNull(),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    attempts: integer("attempts").notNull().default(0),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("otps_phone_expires_idx").on(t.phone, t.expiresAt)]
);

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: documentTypeEnum("type").notNull(),
    fileKey: text("file_key").notNull(),
    status: documentStatusEnum("status").notNull().default("pending"),
    reviewNote: text("review_note"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("documents_user_idx").on(t.userId)]
);

export const drivers = pgTable(
  "drivers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    licenceNo: text("licence_no").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("drivers_phone_unique").on(t.phone),
    uniqueIndex("drivers_licence_unique").on(t.licenceNo),
  ]
);

export const cars = pgTable(
  "cars",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: jsonb("name").$type<LocalizedJson>().notNull(),
    type: carTypeEnum("type").notNull(),
    typeLabel: jsonb("type_label").$type<LocalizedJson>().notNull(),
    plate: text("plate").notNull(),
    seats: integer("seats").notNull(),
    luggage: integer("luggage").notNull().default(2),
    transmission: jsonb("transmission").$type<LocalizedJson>().notNull(),
    fuelType: jsonb("fuel_type").$type<LocalizedJson>().notNull(),
    images: jsonb("images").$type<string[]>().notNull().default([]),
    modes: text("modes").array().notNull(),
    perKmPaisa: integer("per_km_paisa").notNull().default(3000),
    minFarePaisa: integer("min_fare_paisa").notNull().default(120000),
    bodyRentPaisa: integer("body_rent_paisa").notNull().default(250000),
    driverId: uuid("driver_id").references(() => drivers.id, {
      onDelete: "set null",
    }),
    accentBadge: jsonb("accent_badge").$type<LocalizedJson | null>(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("cars_slug_unique").on(t.slug),
    uniqueIndex("cars_plate_unique").on(t.plate),
  ]
);

export const routes = pgTable(
  "routes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: jsonb("name").$type<LocalizedJson>().notNull(),
    subtitle: jsonb("subtitle").$type<LocalizedJson>().notNull(),
    tag: jsonb("tag").$type<LocalizedJson>().notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    distanceKm: integer("distance_km").notNull().default(0),
    popular: boolean("popular").notNull().default(false),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("routes_slug_unique").on(t.slug)]
);

export const routePrices = pgTable(
  "route_prices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    routeId: uuid("route_id")
      .notNull()
      .references(() => routes.id, { onDelete: "cascade" }),
    carType: carTypeEnum("car_type").notNull(),
    mode: rentalModeEnum("mode").notNull(),
    pricePaisa: integer("price_paisa").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("route_prices_unique").on(t.routeId, t.carType, t.mode),
  ]
);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    carId: uuid("car_id")
      .notNull()
      .references(() => cars.id),
    driverId: uuid("driver_id").references(() => drivers.id, {
      onDelete: "set null",
    }),
    routeId: uuid("route_id").references(() => routes.id, {
      onDelete: "set null",
    }),
    fromName: text("from_name").notNull().default(""),
    toName: text("to_name").notNull().default(""),
    distanceKm: integer("distance_km").notNull().default(0),
    tripType: text("trip_type").notNull().default("drop_off"),
    tripDays: integer("trip_days").notNull().default(1),
    mode: rentalModeEnum("mode").notNull().default("with_driver"),
    pickupAddress: text("pickup_address").notNull().default(""),
    contactPhone: text("contact_phone").notNull(),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),
    pricePaisa: integer("price_paisa").notNull(),
    status: bookingStatusEnum("status").notNull().default("pending_payment"),
    docStatus: documentStatusEnum("doc_status").notNull().default("not_required"),
    holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("bookings_code_unique").on(t.code),
    index("bookings_status_hold_idx").on(t.status, t.holdExpiresAt),
    index("bookings_user_idx").on(t.userId),
  ]
);

export const carSlots = pgTable(
  "car_slots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    carId: uuid("car_id")
      .notNull()
      .references(() => cars.id, { onDelete: "cascade" }),
    slot: timestamp("slot", { withTimezone: true }).notNull(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
  },
  (t) => [uniqueIndex("car_slots_car_slot_unique").on(t.carId, t.slot)]
);

export const driverSlots = pgTable(
  "driver_slots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    driverId: uuid("driver_id")
      .notNull()
      .references(() => drivers.id, { onDelete: "cascade" }),
    slot: timestamp("slot", { withTimezone: true }).notNull(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
  },
  (t) => [uniqueIndex("driver_slots_driver_slot_unique").on(t.driverId, t.slot)]
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    gateway: text("gateway").notNull(),
    tranId: text("tran_id").notNull(),
    amountPaisa: integer("amount_paisa").notNull(),
    status: paymentStatusEnum("status").notNull().default("initiated"),
    rawResponse: jsonb("raw_response").$type<Record<string, unknown>>().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("payments_tran_id_unique").on(t.tranId)]
);

export const refunds = pgTable(
  "refunds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "cascade" }),
    amountPaisa: integer("amount_paisa").notNull(),
    reason: text("reason").notNull().default(""),
    status: refundStatusEnum("status").notNull().default("requested"),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("refunds_payment_idx").on(t.paymentId)]
);
