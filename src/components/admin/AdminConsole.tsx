"use client";

import * as React from "react";
import {
  BarChart3,
  CalendarCheck2,
  CarFront,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserCog,
  Users,
} from "lucide-react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { LocalizedText } from "@/lib/demo-catalog";
import { formatDhakaDateTime } from "@/lib/dates";
import { formatPaisa } from "@/lib/format";
import type { AnalyticsSnapshot } from "@/server/services/analytics";
import { AdminAnalyticsView } from "@/components/admin/AdminAnalyticsView";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

export interface AdminCarRow {
  id: string;
  slug: string;
  name: LocalizedText;
  type: "sedan" | "crossover" | "mpv" | "suv";
  plate: string;
  seats: number;
  modes: string[];
  perKmPaisa: number;
  minFarePaisa: number;
  driverId: string | null;
  images: string[];
  active: boolean;
}

export interface AdminRouteRow {
  id: string;
  slug: string;
  name: LocalizedText;
  durationMinutes: number;
  distanceKm: number;
  popular: boolean;
  active: boolean;
}

export interface AdminPriceRow {
  id: string;
  routeId: string;
  carType: "sedan" | "crossover" | "mpv" | "suv";
  mode: "with_driver" | "self_drive";
  pricePaisa: number;
}

export interface AdminDriverRow {
  id: string;
  name: string;
  phone: string;
  licenceNo: string;
  active: boolean;
}

export interface AdminBookingRow {
  id: string;
  code: string;
  status: string;
  docStatus: string;
  mode: "with_driver" | "self_drive";
  driverId: string | null;
  pricePaisa: number;
  startAt: string;
  customerPhone: string;
  customerName: string;
  carName: LocalizedText;
  carPlate: string;
  routeName: LocalizedText;
}

export interface AdminRefundRow {
  id: string;
  amountPaisa: number;
  reason: string;
  status: string;
  paymentTranId: string;
  bookingId: string;
}

export interface AdminDocumentRow {
  id: string;
  type: "nid" | "driving_licence";
  status: string;
  reviewNote: string | null;
  createdAt: string;
  userPhone: string;
  userName: string;
}

export interface AdminStaffRow {
  id: string;
  phone: string;
  name: string;
  role: "customer" | "staff" | "admin";
}

interface AdminConsoleProps {
  user: { phone: string; name: string; role: string };
  initialCars: AdminCarRow[];
  initialRoutes: AdminRouteRow[];
  initialPrices: AdminPriceRow[];
  initialDrivers: AdminDriverRow[];
  initialBookings: AdminBookingRow[];
  initialRefunds: AdminRefundRow[];
  initialDocuments?: AdminDocumentRow[];
  initialStaff: AdminStaffRow[];
  initialAnalytics: AnalyticsSnapshot;
}

type TabId =
  | "analytics"
  | "bookings"
  | "cars"
  | "routes"
  | "drivers"
  | "staff";

type BookingStatusFilter =
  | "all"
  | "confirmed"
  | "ongoing"
  | "pending_payment"
  | "completed"
  | "cancelled";

const CAR_IMAGE_PRESETS = [
  { label: "Sedan Studio", value: "/images/car-sedan.jpg" },
  { label: "Crossover Studio", value: "/images/car-crossover.jpg" },
  { label: "MPV Studio", value: "/images/car-mpv.jpg" },
  { label: "SUV Studio", value: "/images/car-suv.jpg" },
];

export function AdminConsole({
  user,
  initialCars,
  initialRoutes,
  initialPrices,
  initialDrivers,
  initialBookings,
  initialRefunds,
  initialStaff,
  initialAnalytics,
}: AdminConsoleProps) {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const isAdmin = user.role === "admin";

  const [tab, setTab] = React.useState<TabId>("analytics");
  const [bookingStatusFilter, setBookingStatusFilter] =
    React.useState<BookingStatusFilter>("all");
  const [searchTerm, setSearchTerm] = React.useState("");
  const [analytics, setAnalytics] = React.useState(initialAnalytics);
  const [cars, setCars] = React.useState(initialCars);
  const [routes, setRoutes] = React.useState(initialRoutes);
  const [prices, setPrices] = React.useState(initialPrices);
  const [drivers, setDrivers] = React.useState(initialDrivers);
  const [bookings, setBookings] = React.useState(initialBookings);
  const [refunds, setRefunds] = React.useState(initialRefunds);
  const [staffMembers, setStaffMembers] = React.useState(initialStaff);
  const [uploadingPhoto, setUploadingPhoto] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  // Form states
  const [carNameEn, setCarNameEn] = React.useState("");
  const [carNameBn, setCarNameBn] = React.useState("");
  const [carType, setCarType] = React.useState<"sedan" | "crossover" | "mpv" | "suv">("sedan");
  const [carPlate, setCarPlate] = React.useState("");
  const [carSeats, setCarSeats] = React.useState("4");
  const [carPerKmTaka, setCarPerKmTaka] = React.useState("28");
  const [carMinFareTaka, setCarMinFareTaka] = React.useState("1200");
  const [carImage, setCarImage] = React.useState("/images/car-sedan.jpg");
  const [carDriverMode, setCarDriverMode] = React.useState<"new" | "existing">("new");
  const [carDriverId, setCarDriverId] = React.useState("");
  const [carDriverName, setCarDriverName] = React.useState("");
  const [carDriverPhone, setCarDriverPhone] = React.useState("");
  const [carDriverLicence, setCarDriverLicence] = React.useState("");

  const [routeNameEn, setRouteNameEn] = React.useState("");
  const [routeNameBn, setRouteNameBn] = React.useState("");
  const [routeDuration, setRouteDuration] = React.useState("360");
  const [routeBaseTaka, setRouteBaseTaka] = React.useState("5500");

  const [selectedRouteId, setSelectedRouteId] = React.useState(initialRoutes[0]?.id ?? "");
  const [priceCarType, setPriceCarType] = React.useState<"sedan" | "crossover" | "mpv" | "suv">("sedan");
  const [priceMode, setPriceMode] = React.useState<"with_driver" | "self_drive">("with_driver");
  const [priceTaka, setPriceTaka] = React.useState("4500");

  const [driverName, setDriverName] = React.useState("");
  const [driverPhone, setDriverPhone] = React.useState("");
  const [driverLicence, setDriverLicence] = React.useState("");

  const [staffName, setStaffName] = React.useState("");
  const [staffPhone, setStaffPhone] = React.useState("");
  const [staffRole, setStaffRole] = React.useState<"staff" | "admin">("staff");

  const q = searchTerm.trim().toLowerCase();

  async function refreshAll() {
    const [carsRes, routesRes, driversRes, bookingsRes, analyticsRes] =
      await Promise.all([
        fetch("/api/admin/cars"),
        fetch("/api/admin/routes"),
        fetch("/api/admin/drivers"),
        fetch("/api/admin/bookings"),
        fetch("/api/admin/analytics"),
      ]);
    if (carsRes.ok) setCars((await carsRes.json()).cars);
    if (routesRes.ok) {
      const d = await routesRes.json();
      setRoutes(d.routes);
      setPrices(d.prices);
    }
    if (driversRes.ok) setDrivers((await driversRes.json()).drivers);
    if (bookingsRes.ok) {
      const d = await bookingsRes.json();
      setBookings(d.bookings);
      setRefunds(d.refunds);
    }
    if (analyticsRes.ok) setAnalytics((await analyticsRes.json()).analytics);
    if (isAdmin) {
      const staffRes = await fetch("/api/admin/staff");
      if (staffRes.ok) setStaffMembers((await staffRes.json()).staff);
    }
  }

  async function handleRunCleanup() {
    const res = await fetch("/api/cron/expire", { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      await refreshAll();
      toast.success(
        `Synced live state (${data.expiredCount ?? 0} overdue holds released).`
      );
    } else {
      await refreshAll();
      toast.success("Refreshed live PostgreSQL state.");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out.");
    router.push("/login");
    router.refresh();
  }

  async function handleBookingAction(
    payload: Record<string, unknown>,
    okMsg: string
  ) {
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "Action failed");
      return;
    }
    await refreshAll();
    toast.success(okMsg);
  }

  async function handleCarPhotoUpload(file: File | null) {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Car photo upload failed");
        return;
      }
      setCarImage(data.url);
      toast.success("Car photo uploaded and ready to save.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleAddCar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/cars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameEn: carNameEn,
          nameBn: carNameBn || carNameEn,
          type: carType,
          plate: carPlate,
          seats: Number(carSeats),
          perKmTaka: Number(carPerKmTaka),
          minFareTaka: Number(carMinFareTaka),
          image: carImage,
          driverMode: carDriverMode,
          ...(carDriverMode === "existing"
            ? { driverId: carDriverId }
            : {
                driverName: carDriverName,
                driverPhone: carDriverPhone,
                driverLicenceNo: carDriverLicence,
              }),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to add car");
        return;
      }
      setCarNameEn("");
      setCarNameBn("");
      setCarPlate("");
      setCarDriverId("");
      setCarDriverName("");
      setCarDriverPhone("");
      setCarDriverLicence("");
      await refreshAll();
      toast.success("Car and dedicated driver saved to PostgreSQL.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAssignCarDriver(carId: string, driverId: string) {
    if (!driverId) return;
    const res = await fetch("/api/admin/cars", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: carId, driverId }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "Could not assign driver to car");
      return;
    }
    await refreshAll();
    toast.success("Car driver updated.");
  }

  async function handleToggleCar(id: string, active: boolean) {
    const res = await fetch("/api/admin/cars", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active: !active }),
    });
    if (res.ok) {
      await refreshAll();
      toast.success("Car availability updated.");
    }
  }

  async function handleUpdateCarRate(id: string, currentPerKmPaisa: number) {
    const input = window.prompt(
      "Enter new rate per km (BDT, without tolls):",
      String(Math.round(currentPerKmPaisa / 100))
    );
    if (!input) return;
    const perKmTaka = Number(input);
    if (!Number.isFinite(perKmTaka) || perKmTaka < 10) {
      toast.error("Please enter a valid BDT rate per km (minimum 10).");
      return;
    }
    const res = await fetch("/api/admin/cars", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, perKmTaka }),
    });
    if (res.ok) {
      await refreshAll();
      toast.success(`Updated rate to ৳${perKmTaka}/km.`);
    }
  }

  async function handleDeleteCar(id: string) {
    const res = await fetch(`/api/admin/cars?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshAll();
      toast.success("Car removed.");
    }
  }

  async function handleAddRoute(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/routes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameEn: routeNameEn,
          nameBn: routeNameBn || routeNameEn,
          durationMinutes: Number(routeDuration),
          baseSedanTaka: Number(routeBaseTaka),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to add route");
        return;
      }
      setRouteNameEn("");
      setRouteNameBn("");
      await refreshAll();
      toast.success("Route & default fixed prices saved.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSavePrice(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRouteId) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/routes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routeId: selectedRouteId,
          carType: priceCarType,
          mode: priceMode,
          priceTaka: Number(priceTaka),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to update price");
        return;
      }
      await refreshAll();
      toast.success("Fixed trip fare updated.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddDriver(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/drivers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: driverName,
          phone: driverPhone,
          licenceNo: driverLicence,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to add driver");
        return;
      }
      setDriverName("");
      setDriverPhone("");
      setDriverLicence("");
      await refreshAll();
      toast.success("Driver added.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleDriver(id: string, active: boolean) {
    const res = await fetch("/api/admin/drivers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active: !active }),
    });
    if (res.ok) {
      await refreshAll();
      toast.success("Driver status updated.");
    }
  }

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: staffName,
          phone: staffPhone,
          role: staffRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to save staff account");
        return;
      }
      setStaffName("");
      setStaffPhone("");
      await refreshAll();
      toast.success("Team member saved.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDemoteStaff(id: string) {
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, role: "customer" }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "Could not update role");
      return;
    }
    await refreshAll();
    toast.success("Staff access revoked.");
  }

  const pendingRefundsCount = refunds.filter((r) => r.status === "requested").length;

  const filteredBookings = bookings.filter((b) => {
    const matchesStatus =
      bookingStatusFilter === "all" ||
      (bookingStatusFilter === "cancelled"
        ? b.status === "cancelled" || b.status === "expired"
        : b.status === bookingStatusFilter);
    const matchesQuery =
      !q ||
      b.code.toLowerCase().includes(q) ||
      b.customerPhone.includes(q) ||
      b.carName.en.toLowerCase().includes(q) ||
      b.routeName.en.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });
  const filteredCars = cars.filter(
    (c) =>
      !q ||
      c.name.en.toLowerCase().includes(q) ||
      c.plate.toLowerCase().includes(q) ||
      c.type.includes(q)
  );
  const filteredRoutes = routes.filter(
    (r) =>
      !q || r.name.en.toLowerCase().includes(q) || r.name.bn.includes(q)
  );
  const filteredDrivers = drivers.filter(
    (d) =>
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.phone.includes(q) ||
      d.licenceNo.toLowerCase().includes(q)
  );

  const navItems = [
    {
      id: "analytics" as const,
      label: "Overview & Charts",
      count: undefined as number | undefined,
      highlight: false,
      icon: BarChart3,
    },
    {
      id: "bookings" as const,
      label: "Bookings",
      count: bookings.length,
      highlight: pendingRefundsCount > 0,
      icon: CalendarCheck2,
    },
    { id: "cars" as const, label: "Fleet & Cars", count: cars.length, highlight: false, icon: CarFront },
    { id: "drivers" as const, label: "Drivers", count: drivers.length, highlight: false, icon: Users },
    { id: "routes" as const, label: "Routes", count: routes.length, highlight: false, icon: MapPin },
    ...(isAdmin
      ? [
          {
            id: "staff" as const,
            label: "Team & Roles",
            count: staffMembers.length,
            highlight: false,
            icon: UserCog,
          },
        ]
      : []),
  ];

  const bookingFilterTabs: { id: BookingStatusFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: bookings.length },
    {
      id: "confirmed",
      label: "Confirmed",
      count: bookings.filter((b) => b.status === "confirmed").length,
    },
    {
      id: "ongoing",
      label: "On Trip",
      count: bookings.filter((b) => b.status === "ongoing").length,
    },
    {
      id: "pending_payment",
      label: "Pending",
      count: bookings.filter((b) => b.status === "pending_payment").length,
    },
    {
      id: "completed",
      label: "Completed",
      count: bookings.filter((b) => b.status === "completed").length,
    },
    {
      id: "cancelled",
      label: "Cancelled",
      count: bookings.filter(
        (b) => b.status === "cancelled" || b.status === "expired"
      ).length,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
      {/* Executive Workspace Header */}
      <div className="mb-7 flex flex-col gap-4 rounded-2xl border border-border-warm bg-surface px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <Badge tone="secondary" className="whitespace-nowrap">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {user.role.toUpperCase()} • {user.phone}
              </span>
            </Badge>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-canvas px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
              Chauffeur Fleet Console
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            RT Fleet Operations
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRunCleanup} className="px-3.5">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sync &amp; Release Holds</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="px-3.5">
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </Button>
        </div>
      </div>

      {/* Sidebar + Main Workspace Grid */}
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-7">
        {/* Executive Sidebar Rail */}
        <aside className="lg:col-span-3">
          <Card className="rounded-2xl p-3 shadow-none lg:sticky lg:top-24">
            <div className="mb-2 hidden px-3 pt-1.5 lg:block">
              <p className="text-[10px] font-bold uppercase tracking-widest text-ink-subtle">
                Workspace
              </p>
            </div>
            <div className="flex gap-1.5 overflow-x-auto lg:flex-col lg:gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setSearchTerm("");
                    }}
                    className={cn(
                      "flex h-11 shrink-0 items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-semibold transition-all cursor-pointer",
                      active
                        ? "bg-ink text-white"
                        : "text-ink-muted hover:bg-surface-warm hover:text-ink"
                    )}
                  >
                    <span className="flex items-center gap-2.5 whitespace-nowrap">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === "number" && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                          active
                            ? "bg-white/15 text-white"
                            : item.highlight
                            ? "bg-primary text-white"
                            : "bg-surface-warm text-ink-muted"
                        )}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {pendingRefundsCount > 0 && (
              <div className="mt-3 hidden rounded-xl border border-primary/20 bg-primary-soft/60 p-3 text-xs lg:block">
                <p className="font-bold text-primary">
                  {pendingRefundsCount} Refund Request
                  {pendingRefundsCount > 1 ? "s" : ""}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  Review inside Bookings tab.
                </p>
              </div>
            )}
          </Card>
        </aside>

        {/* Main Workspace Column */}
        <div className="space-y-5 lg:col-span-9">
          {/* Live Search Bar */}
          {tab !== "analytics" && tab !== "staff" && (
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={`Search ${tab}...`}
                className="h-12 w-full rounded-2xl border border-border-warm bg-surface pl-11 pr-4 text-sm font-medium text-ink shadow-xs focus:border-primary focus:outline-none"
              />
            </div>
          )}

          {/* BUSINESS ANALYTICS & CHARTS */}
          {tab === "analytics" && (
            <AdminAnalyticsView liveAnalytics={analytics} />
          )}

          {/* BOOKINGS & REFUNDS */}
          {tab === "bookings" && (
            <div className="space-y-5">
              {refunds.length > 0 && (
                <Card className="p-5">
                  <h2 className="mb-3 text-base font-bold text-ink">
                    Refund Requests ({pendingRefundsCount} pending)
                  </h2>
                  <div className="space-y-2.5">
                    {refunds.map((rf) => (
                      <div
                        key={rf.id}
                        className="flex flex-col gap-3 rounded-2xl border border-border-warm bg-surface-warm/60 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-ink">
                              {rf.paymentTranId}
                            </span>
                            <Badge
                              tone={rf.status === "approved" ? "secondary" : "accent"}
                            >
                              {rf.status.toUpperCase()}
                            </Badge>
                            <span className="text-sm font-bold tabular-nums text-ink">
                              {formatPaisa(rf.amountPaisa, locale)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-ink-muted">{rf.reason}</p>
                        </div>
                        {isAdmin && rf.status === "requested" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              handleBookingAction(
                                { action: "approve_refund", refundId: rf.id },
                                "Refund approved and booking cancelled."
                              )
                            }
                          >
                            Approve Refund
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {/* Booking Status Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {bookingFilterTabs.map((item) => {
                  const active = bookingStatusFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setBookingStatusFilter(item.id)}
                      className={cn(
                        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer",
                        active
                          ? "border-ink bg-ink text-white"
                          : "border-border-warm bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
                      )}
                    >
                      <span>{item.label}</span>
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                          active
                            ? "bg-white/20 text-white"
                            : "bg-surface-warm text-ink-muted"
                        )}
                      >
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {filteredBookings.length === 0 ? (
                <Card className="rounded-2xl p-10 text-center text-sm text-ink-muted shadow-none">
                  No bookings match this filter.
                </Card>
              ) : (
                <div className="divide-y divide-border-warm overflow-hidden rounded-2xl border border-border-warm bg-surface">
                  {filteredBookings.map((b) => {
                    const assignedDriver = drivers.find((d) => d.id === b.driverId);
                    return (
                      <div
                        key={b.id}
                        className="flex flex-col gap-4 p-5 transition-colors hover:bg-canvas/60 xl:flex-row xl:items-center xl:justify-between"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-ink">
                              {b.code}
                            </span>
                            <Badge
                              tone={
                                b.status === "confirmed" || b.status === "completed"
                                  ? "secondary"
                                  : b.status === "pending_payment"
                                  ? "accent"
                                  : "primary"
                              }
                              className="whitespace-nowrap"
                            >
                              {b.status.replace("_", " ").toUpperCase()}
                            </Badge>
                            {assignedDriver && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-surface-warm px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                                <UserCheck className="h-3 w-3 text-secondary" />
                                <span>
                                  {assignedDriver.name} • {assignedDriver.phone}
                                </span>
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <h3 className="text-sm font-bold text-ink sm:text-base">
                              {b.carName.en}
                            </h3>
                            <span className="font-mono text-[11px] text-ink-subtle">
                              {b.carPlate}
                            </span>
                          </div>

                          <p className="text-xs text-ink-muted">
                            <span className="font-semibold text-ink">
                              {b.routeName.en}
                            </span>{" "}
                            • {formatDhakaDateTime(b.startAt, "en")} BST • Customer:{" "}
                            <span className="font-mono font-medium text-ink">
                              {b.customerPhone}
                            </span>
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2.5 xl:justify-end">
                          <span className="mr-1 text-base font-bold tabular-nums text-ink sm:text-lg">
                            {formatPaisa(b.pricePaisa, locale)}
                          </span>

                          {b.status === "confirmed" && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                handleBookingAction(
                                  {
                                    action: "transition_status",
                                    bookingId: b.id,
                                    status: "ongoing",
                                  },
                                  "Car handed over (ongoing)."
                                )
                              }
                            >
                              Start Trip
                            </Button>
                          )}

                          {b.status === "ongoing" && (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() =>
                                handleBookingAction(
                                  {
                                    action: "transition_status",
                                    bookingId: b.id,
                                    status: "completed",
                                  },
                                  "Trip marked completed."
                                )
                              }
                            >
                              Complete
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* CARS */}
          {tab === "cars" && (
            <div className="space-y-5">
              {isAdmin && (
                <Card className="p-5">
                  <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-ink">
                    <Plus className="h-4 w-4 text-primary" aria-hidden="true" />
                    Add new vehicle
                  </h2>
                  <form
                    onSubmit={handleAddCar}
                    className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                  >
                    <input
                      value={carNameEn}
                      onChange={(e) => setCarNameEn(e.target.value)}
                      placeholder="Car name (English)"
                      required
                      className="h-11 rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
                    />
                    <input
                      value={carNameBn}
                      onChange={(e) => setCarNameBn(e.target.value)}
                      placeholder="গাড়ির নাম (বাংলা)"
                      className="h-11 rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
                    />
                    <input
                      value={carPlate}
                      onChange={(e) => setCarPlate(e.target.value)}
                      placeholder="Plate e.g. DHAKA METRO-GA 33-9901"
                      required
                      className="h-11 rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
                    />
                    <select
                      value={carType}
                      onChange={(e) =>
                        setCarType(
                          e.target.value as "sedan" | "crossover" | "mpv" | "suv"
                        )
                      }
                      className="h-11 rounded-xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink"
                    >
                      <option value="sedan">Sedan</option>
                      <option value="crossover">Crossover</option>
                      <option value="mpv">7-Seater MPV</option>
                      <option value="suv">SUV</option>
                    </select>
                    <input
                      type="number"
                      min={2}
                      max={14}
                      value={carSeats}
                      onChange={(e) => setCarSeats(e.target.value)}
                      placeholder="Seats"
                      required
                      className="h-11 rounded-xl border border-border-warm bg-canvas px-3 text-sm font-medium text-ink"
                    />
                    <div className="flex items-center gap-2">
                      <select
                        value={
                          CAR_IMAGE_PRESETS.some((p) => p.value === carImage)
                            ? carImage
                            : ""
                        }
                        onChange={(e) => {
                          if (e.target.value) setCarImage(e.target.value);
                        }}
                        className="h-11 flex-1 rounded-xl border border-border-warm bg-canvas px-2.5 text-xs font-medium text-ink"
                      >
                        <option value="">Uploaded photo</option>
                        {CAR_IMAGE_PRESETS.map((p) => (
                          <option key={p.value} value={p.value}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                      <label className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-border-warm bg-surface px-3 text-xs font-semibold text-ink hover:border-primary/40">
                        <Upload className="h-3.5 w-3.5 text-primary" />
                        <span>{uploadingPhoto ? "..." : "Photo"}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={uploadingPhoto}
                          onChange={(e) =>
                            handleCarPhotoUpload(e.target.files?.[0] ?? null)
                          }
                          className="hidden"
                        />
                      </label>
                    </div>
                    <input
                      type="number"
                      min={10}
                      max={500}
                      value={carPerKmTaka}
                      onChange={(e) => setCarPerKmTaka(e.target.value)}
                      placeholder="Rate per km (BDT)"
                      required
                      className="h-11 rounded-xl border border-border-warm bg-canvas px-3 text-sm font-medium text-ink"
                    />
                    <input
                      type="number"
                      min={500}
                      max={50000}
                      value={carMinFareTaka}
                      onChange={(e) => setCarMinFareTaka(e.target.value)}
                      placeholder="Min fare (BDT)"
                      required
                      className="h-11 rounded-xl border border-border-warm bg-canvas px-3 text-sm font-medium text-ink"
                    />

                    {/* Dedicated Driver Assignment (1 driver = 1 car) */}
                    <div className="rounded-2xl border border-border-warm bg-surface-warm/50 p-4 sm:col-span-2 lg:col-span-3">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-ink">
                          Assigned Car Driver (Required)
                        </span>
                        <div className="inline-flex rounded-xl border border-border-warm bg-surface p-0.5 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => setCarDriverMode("new")}
                            className={cn(
                              "rounded-lg px-3 py-1 transition-colors cursor-pointer",
                              carDriverMode === "new"
                                ? "bg-ink text-white"
                                : "text-ink-muted hover:text-ink"
                            )}
                          >
                            New Driver
                          </button>
                          <button
                            type="button"
                            onClick={() => setCarDriverMode("existing")}
                            className={cn(
                              "rounded-lg px-3 py-1 transition-colors cursor-pointer",
                              carDriverMode === "existing"
                                ? "bg-ink text-white"
                                : "text-ink-muted hover:text-ink"
                            )}
                          >
                            Existing Unassigned
                          </button>
                        </div>
                      </div>

                      {carDriverMode === "new" ? (
                        <div className="grid gap-3 sm:grid-cols-3">
                          <input
                            value={carDriverName}
                            onChange={(e) => setCarDriverName(e.target.value)}
                            placeholder="Driver full name"
                            required
                            className="h-11 rounded-xl border border-border-warm bg-surface px-3.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
                          />
                          <input
                            value={carDriverPhone}
                            onChange={(e) => setCarDriverPhone(e.target.value)}
                            placeholder="Driver phone (017XXXXXXXX)"
                            required
                            className="h-11 rounded-xl border border-border-warm bg-surface px-3.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
                          />
                          <input
                            value={carDriverLicence}
                            onChange={(e) => setCarDriverLicence(e.target.value)}
                            placeholder="Driving licence no"
                            required
                            className="h-11 rounded-xl border border-border-warm bg-surface px-3.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
                          />
                        </div>
                      ) : (
                        <select
                          value={carDriverId}
                          onChange={(e) => setCarDriverId(e.target.value)}
                          required
                          className="h-11 w-full rounded-xl border border-border-warm bg-surface px-3 text-sm font-semibold text-ink"
                        >
                          <option value="">Select an unassigned driver...</option>
                          {drivers
                            .filter(
                              (d) =>
                                d.active &&
                                !cars.some((existingCar) => existingCar.driverId === d.id)
                            )
                            .map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name} • {d.phone} ({d.licenceNo})
                              </option>
                            ))}
                        </select>
                      )}
                    </div>

                    <Button
                      type="submit"
                      size="sm"
                      disabled={busy}
                      className="sm:col-span-2 lg:col-span-3"
                    >
                      Save Car &amp; Driver
                    </Button>
                  </form>
                </Card>
              )}

              <div className="space-y-3">
                {filteredCars.map((car) => {
                  const assignedDriver = drivers.find((d) => d.id === car.driverId);
                  const availableDrivers = drivers.filter(
                    (d) =>
                      d.active &&
                      (d.id === car.driverId ||
                        !cars.some((other) => other.driverId === d.id))
                  );
                  return (
                    <Card
                      key={car.id}
                      className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={car.images[0] ?? "/images/car-sedan.jpg"}
                          alt={car.name.en}
                          width={96}
                          height={64}
                          className="h-16 w-24 shrink-0 rounded-2xl bg-surface-warm object-cover"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="font-bold text-ink">{car.name.en}</h3>
                            <Badge tone={car.active ? "secondary" : "neutral"}>
                              {car.active ? "Active" : "Paused"}
                            </Badge>
                          </div>
                          <p className="text-xs text-ink-muted">
                            {car.plate} • {car.type.toUpperCase()} • {car.seats} seats •{" "}
                            <strong className="text-ink">
                              ৳{Math.round(car.perKmPaisa / 100)}/km
                            </strong>{" "}
                            (min ৳{Math.round(car.minFarePaisa / 100)})
                          </p>
                          <p className="mt-1 text-xs font-semibold text-secondary">
                            {assignedDriver
                              ? `Driver: ${assignedDriver.name} • ${assignedDriver.phone} (${assignedDriver.licenceNo})`
                              : "No driver assigned yet"}
                          </p>
                        </div>
                      </div>

                      {isAdmin && (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={`Assigned driver for ${car.name.en}`}
                            value={car.driverId ?? ""}
                            onChange={(e) =>
                              handleAssignCarDriver(car.id, e.target.value)
                            }
                            className="h-9 rounded-xl border border-border-warm bg-canvas px-2.5 text-xs font-semibold text-ink"
                          >
                            <option value="">Assign driver...</option>
                            {availableDrivers.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              handleUpdateCarRate(car.id, car.perKmPaisa)
                            }
                          >
                            Edit ৳/km
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggleCar(car.id, car.active)}
                          >
                            {car.active ? "Pause" : "Activate"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete ${car.name.en}`}
                            onClick={() => handleDeleteCar(car.id)}
                            className="text-primary hover:bg-primary-soft"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* ROUTES & PRICING */}
          {tab === "routes" && (
            <div className="space-y-5">
              {isAdmin && (
                <div className="grid gap-4 md:grid-cols-2">
                  <Card className="p-5">
                    <h2 className="mb-3.5 flex items-center gap-2 text-base font-bold text-ink">
                      <Plus className="h-4 w-4 text-primary" />
                      Add fixed-price route
                    </h2>
                    <form onSubmit={handleAddRoute} className="space-y-3">
                      <input
                        value={routeNameEn}
                        onChange={(e) => setRouteNameEn(e.target.value)}
                        placeholder="Route (English)"
                        required
                        className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink"
                      />
                      <input
                        value={routeNameBn}
                        onChange={(e) => setRouteNameBn(e.target.value)}
                        placeholder="রুট (বাংলা)"
                        className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="number"
                          value={routeDuration}
                          onChange={(e) => setRouteDuration(e.target.value)}
                          placeholder="Duration (mins)"
                          required
                          className="h-11 rounded-xl border border-border-warm bg-canvas px-3 text-sm font-medium text-ink"
                        />
                        <input
                          type="number"
                          value={routeBaseTaka}
                          onChange={(e) => setRouteBaseTaka(e.target.value)}
                          placeholder="Base Sedan BDT"
                          required
                          className="h-11 rounded-xl border border-border-warm bg-canvas px-3 text-sm font-medium text-ink"
                        />
                      </div>
                      <Button type="submit" size="sm" disabled={busy} className="w-full">
                        Create Route & Auto-Price
                      </Button>
                    </form>
                  </Card>

                  <Card className="p-5">
                    <h2 className="mb-3.5 text-base font-bold text-ink">
                      Update fixed route fare (BDT)
                    </h2>
                    <form onSubmit={handleSavePrice} className="space-y-3">
                      <select
                        value={selectedRouteId}
                        onChange={(e) => setSelectedRouteId(e.target.value)}
                        className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink"
                      >
                        {routes.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name.en}
                          </option>
                        ))}
                      </select>
                      <div className="grid grid-cols-2 gap-2.5">
                        <select
                          value={priceCarType}
                          onChange={(e) =>
                            setPriceCarType(
                              e.target.value as "sedan" | "crossover" | "mpv" | "suv"
                            )
                          }
                          className="h-11 rounded-xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink"
                        >
                          <option value="sedan">Sedan</option>
                          <option value="crossover">Crossover</option>
                          <option value="mpv">MPV</option>
                          <option value="suv">SUV</option>
                        </select>
                        <select
                          value={priceMode}
                          onChange={(e) =>
                            setPriceMode(e.target.value as "with_driver")
                          }
                          className="h-11 rounded-xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink"
                        >
                          <option value="with_driver">With Driver</option>
                        </select>
                      </div>
                      <input
                        type="number"
                        min={100}
                        value={priceTaka}
                        onChange={(e) => setPriceTaka(e.target.value)}
                        placeholder="BDT amount"
                        required
                        className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-semibold text-ink"
                      />
                      <Button
                        type="submit"
                        variant="secondary"
                        size="sm"
                        disabled={busy}
                        className="w-full"
                      >
                        Save Fixed Fare
                      </Button>
                    </form>
                  </Card>
                </div>
              )}

              <div className="space-y-3">
                {filteredRoutes.map((route) => {
                  const routePriceList = prices.filter(
                    (p) => p.routeId === route.id
                  );
                  return (
                    <Card key={route.id} className="p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-bold text-ink">{route.name.en}</h3>
                          <p className="text-xs text-ink-muted">
                            {route.name.bn} • {Math.round(route.durationMinutes / 60)}h
                          </p>
                        </div>
                        <Badge tone={route.active ? "secondary" : "neutral"}>
                          {route.active ? "Active" : "Hidden"}
                        </Badge>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {(["sedan", "crossover", "mpv", "suv"] as const).map(
                          (type) => {
                            const withDriver = routePriceList.find(
                              (p) => p.carType === type && p.mode === "with_driver"
                            );
                            const selfDrive = routePriceList.find(
                              (p) => p.carType === type && p.mode === "self_drive"
                            );
                            return (
                              <div
                                key={type}
                                className="rounded-xl bg-surface-warm p-2.5 text-xs"
                              >
                                <span className="font-bold uppercase text-ink-muted">
                                  {type}
                                </span>
                                <p className="mt-1 font-bold tabular-nums text-ink">
                                  {withDriver
                                    ? formatPaisa(withDriver.pricePaisa, locale)
                                    : "—"}
                                </p>
                                <p className="text-[11px] text-ink-muted">
                                  Self:{" "}
                                  {selfDrive
                                    ? formatPaisa(selfDrive.pricePaisa, locale)
                                    : "—"}
                                </p>
                              </div>
                            );
                          }
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* DRIVERS */}
          {tab === "drivers" && (
            <div className="space-y-5">
              <Card className="p-5">
                <h2 className="mb-3.5 flex items-center gap-2 text-base font-bold text-ink">
                  <Plus className="h-4 w-4 text-primary" />
                  Add verified driver
                </h2>
                <form
                  onSubmit={handleAddDriver}
                  className="grid gap-3 sm:grid-cols-4"
                >
                  <input
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    placeholder="Full name"
                    required
                    className="h-11 rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink"
                  />
                  <input
                    value={driverPhone}
                    onChange={(e) => setDriverPhone(e.target.value)}
                    placeholder="Phone (017XXXXXXXX)"
                    required
                    className="h-11 rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink"
                  />
                  <input
                    value={driverLicence}
                    onChange={(e) => setDriverLicence(e.target.value)}
                    placeholder="Licence No"
                    required
                    className="h-11 rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink"
                  />
                  <Button type="submit" size="sm" disabled={busy}>
                    Add Driver
                  </Button>
                </form>
              </Card>

              <div className="space-y-3">
                {filteredDrivers.map((driver) => {
                  const ownedCar = cars.find((c) => c.driverId === driver.id);
                  return (
                    <Card
                      key={driver.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-ink">{driver.name}</h3>
                          <Badge tone={driver.active ? "secondary" : "neutral"}>
                            {driver.active ? "Active" : "Inactive"}
                          </Badge>
                          {ownedCar ? (
                            <Badge tone="neutral">
                              Car: {ownedCar.name.en} ({ownedCar.plate})
                            </Badge>
                          ) : (
                            <Badge tone="accent">Unassigned</Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {driver.phone} • {driver.licenceNo}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleDriver(driver.id, driver.active)}
                      >
                        {driver.active ? "Deactivate" : "Activate"}
                      </Button>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* STAFF */}
          {tab === "staff" && isAdmin && (
            <div className="space-y-5">
              <Card className="p-5">
                <h2 className="mb-3.5 flex items-center gap-2 text-base font-bold text-ink">
                  <Plus className="h-4 w-4 text-primary" />
                  Add or promote team member
                </h2>
                <form
                  onSubmit={handleAddStaff}
                  className="grid gap-3 sm:grid-cols-4"
                >
                  <input
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    placeholder="Full name"
                    required
                    className="h-11 rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink"
                  />
                  <input
                    value={staffPhone}
                    onChange={(e) => setStaffPhone(e.target.value)}
                    placeholder="Phone (017XXXXXXXX)"
                    required
                    className="h-11 rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink"
                  />
                  <select
                    value={staffRole}
                    onChange={(e) =>
                      setStaffRole(e.target.value as "staff" | "admin")
                    }
                    className="h-11 rounded-xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink"
                  >
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                  <Button type="submit" size="sm" disabled={busy}>
                    Save Member
                  </Button>
                </form>
              </Card>

              <div className="space-y-3">
                {staffMembers.map((member) => (
                  <Card
                    key={member.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-ink">
                          {member.name || "Team Member"}
                        </h3>
                        <Badge
                          tone={member.role === "admin" ? "primary" : "secondary"}
                        >
                          {member.role.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {member.phone}
                      </p>
                    </div>
                    {member.phone !== user.phone && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDemoteStaff(member.id)}
                      >
                        Revoke Access
                      </Button>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
