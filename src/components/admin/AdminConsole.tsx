"use client";

import * as React from "react";
import {
  CalendarCheck2,
  CarFront,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  LogOut,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  UserCog,
  Users,
} from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { LocalizedText } from "@/lib/demo-catalog";
import { formatPaisa } from "@/lib/format";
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
  initialDocuments: AdminDocumentRow[];
  initialStaff: AdminStaffRow[];
}

type TabId = "bookings" | "documents" | "cars" | "routes" | "drivers" | "staff";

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
  initialDocuments,
  initialStaff,
}: AdminConsoleProps) {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const isAdmin = user.role === "admin";

  const [tab, setTab] = React.useState<TabId>("bookings");
  const [cars, setCars] = React.useState(initialCars);
  const [routes, setRoutes] = React.useState(initialRoutes);
  const [prices, setPrices] = React.useState(initialPrices);
  const [drivers, setDrivers] = React.useState(initialDrivers);
  const [bookings, setBookings] = React.useState(initialBookings);
  const [refunds, setRefunds] = React.useState(initialRefunds);
  const [documents, setDocuments] = React.useState(initialDocuments);
  const [staffMembers, setStaffMembers] = React.useState(initialStaff);
  const [uploadingPhoto, setUploadingPhoto] = React.useState(false);
  const [staffName, setStaffName] = React.useState("");
  const [staffPhone, setStaffPhone] = React.useState("");
  const [staffRole, setStaffRole] = React.useState<"staff" | "admin">("staff");
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  // Add Car form
  const [carNameEn, setCarNameEn] = React.useState("");
  const [carNameBn, setCarNameBn] = React.useState("");
  const [carType, setCarType] = React.useState<"sedan" | "crossover" | "mpv" | "suv">("sedan");
  const [carPlate, setCarPlate] = React.useState("");
  const [carSeats, setCarSeats] = React.useState("4");
  const [carSelfDrive, setCarSelfDrive] = React.useState(true);
  const [carImage, setCarImage] = React.useState("/images/car-sedan.jpg");

  // Add Route form
  const [routeNameEn, setRouteNameEn] = React.useState("");
  const [routeNameBn, setRouteNameBn] = React.useState("");
  const [routeDuration, setRouteDuration] = React.useState("360");
  const [routeBaseTaka, setRouteBaseTaka] = React.useState("5500");

  // Price Editor state
  const [selectedRouteId, setSelectedRouteId] = React.useState(initialRoutes[0]?.id ?? "");
  const [priceCarType, setPriceCarType] = React.useState<"sedan" | "crossover" | "mpv" | "suv">("sedan");
  const [priceMode, setPriceMode] = React.useState<"with_driver" | "self_drive">("with_driver");
  const [priceTaka, setPriceTaka] = React.useState("4500");

  // Add Driver form
  const [driverName, setDriverName] = React.useState("");
  const [driverPhone, setDriverPhone] = React.useState("");
  const [driverLicence, setDriverLicence] = React.useState("");

  function flash(msg: string) {
    setError(null);
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3500);
  }

  async function refreshAll() {
    const [carsRes, routesRes, driversRes, bookingsRes, docsRes] =
      await Promise.all([
        fetch("/api/admin/cars"),
        fetch("/api/admin/routes"),
        fetch("/api/admin/drivers"),
        fetch("/api/admin/bookings"),
        fetch("/api/admin/documents"),
      ]);
    if (carsRes.ok) {
      const d = await carsRes.json();
      setCars(d.cars);
    }
    if (routesRes.ok) {
      const d = await routesRes.json();
      setRoutes(d.routes);
      setPrices(d.prices);
    }
    if (driversRes.ok) {
      const d = await driversRes.json();
      setDrivers(d.drivers);
    }
    if (bookingsRes.ok) {
      const d = await bookingsRes.json();
      setBookings(d.bookings);
      setRefunds(d.refunds);
    }
    if (docsRes.ok) {
      const d = await docsRes.json();
      setDocuments(d.documents);
    }
    if (isAdmin) {
      const staffRes = await fetch("/api/admin/staff");
      if (staffRes.ok) {
        const d = await staffRes.json();
        setStaffMembers(d.staff);
      }
    }
  }

  async function handleCarPhotoUpload(file: File | null) {
    if (!file) return;
    setUploadingPhoto(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Car photo upload failed");
        return;
      }
      setCarImage(data.url);
      flash("Car photo uploaded and ready to save.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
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
        setError(data.error ?? "Failed to save staff account");
        return;
      }
      setStaffName("");
      setStaffPhone("");
      await refreshAll();
      flash("Staff account saved in PostgreSQL.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDemoteStaff(id: string) {
    setError(null);
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, role: "customer" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Could not update role");
      return;
    }
    await refreshAll();
    flash("Staff access revoked.");
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleBookingAction(payload: Record<string, unknown>, okMsg: string) {
    setError(null);
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Action failed");
      return;
    }
    await refreshAll();
    flash(okMsg);
  }

  async function handleReviewDocument(id: string, status: "approved" | "rejected") {
    setError(null);
    const reviewNote =
      status === "rejected"
        ? "Unclear document photo. Please re-upload a clear copy."
        : undefined;
    const res = await fetch("/api/admin/documents", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, reviewNote }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Document review failed");
      return;
    }
    await refreshAll();
    flash(`Document marked ${status}.`);
  }

  async function handleAddCar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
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
          modes: carSelfDrive ? ["with_driver", "self_drive"] : ["with_driver"],
          image: carImage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to add car");
        return;
      }
      setCarNameEn("");
      setCarNameBn("");
      setCarPlate("");
      await refreshAll();
      flash("Car added to PostgreSQL fleet.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleCar(id: string, active: boolean) {
    const res = await fetch("/api/admin/cars", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active: !active }),
    });
    if (res.ok) {
      await refreshAll();
      flash("Car status updated.");
    }
  }

  async function handleDeleteCar(id: string) {
    const res = await fetch(`/api/admin/cars?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshAll();
      flash("Car removed.");
    }
  }

  async function handleAddRoute(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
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
        setError(data.error ?? "Failed to add route");
        return;
      }
      setRouteNameEn("");
      setRouteNameBn("");
      await refreshAll();
      flash("Route & default fixed prices saved to PostgreSQL.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSavePrice(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRouteId) return;
    setBusy(true);
    setError(null);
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
        setError(data.error ?? "Failed to update price");
        return;
      }
      await refreshAll();
      flash("Fixed trip price updated in PostgreSQL.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddDriver(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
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
        setError(data.error ?? "Failed to add driver");
        return;
      }
      setDriverName("");
      setDriverPhone("");
      setDriverLicence("");
      await refreshAll();
      flash("Driver added to PostgreSQL.");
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
      flash("Driver status updated.");
    }
  }

  const pendingDocsCount = documents.filter((d) => d.status === "pending").length;
  const pendingRefundsCount = refunds.filter((r) => r.status === "requested").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Top Bar */}
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge tone="secondary">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {user.role.toUpperCase()} • {user.phone}
            </Badge>
            <Badge tone="accent">PostgreSQL 18 Live</Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Operations & Fleet Console
          </h1>
        </div>

        <Button variant="outline" size="sm" onClick={handleLogout}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign out</span>
        </Button>
      </div>

      {/* KPI Row */}
      <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <Card className="p-4 sm:p-5">
          <p className="text-xs font-semibold text-ink-muted">Bookings</p>
          <p className="mt-1 text-2xl font-bold text-ink">{bookings.length}</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-xs font-semibold text-ink-muted">Pending Docs</p>
          <p className="mt-1 text-2xl font-bold text-primary">{pendingDocsCount}</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-xs font-semibold text-ink-muted">Pending Refunds</p>
          <p className="mt-1 text-2xl font-bold text-ink">{pendingRefundsCount}</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-xs font-semibold text-ink-muted">Active Fleet</p>
          <p className="mt-1 text-2xl font-bold text-secondary">
            {cars.filter((c) => c.active).length}
          </p>
        </Card>
      </div>

      {/* Feedback Banners */}
      {notice && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl border border-secondary/30 bg-secondary-soft px-4 py-3 text-sm font-semibold text-secondary">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="mb-5 rounded-2xl border border-primary/30 bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            { id: "bookings", label: `Bookings (${bookings.length})`, icon: CalendarCheck2 },
            { id: "documents", label: `Documents (${pendingDocsCount})`, icon: FileCheck2 },
            { id: "cars", label: "Cars", icon: CarFront },
            { id: "routes", label: "Routes & Pricing", icon: MapPin },
            { id: "drivers", label: "Drivers", icon: Users },
            ...(isAdmin
              ? ([{ id: "staff", label: `Staff (${staffMembers.length})`, icon: UserCog }] as const)
              : []),
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-all cursor-pointer",
                active
                  ? "bg-ink text-white shadow-xs"
                  : "border border-border-warm bg-surface text-ink-muted hover:text-ink"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* BOOKINGS & REFUNDS TAB */}
      {tab === "bookings" && (
        <div className="space-y-6">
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
                        <Badge tone={rf.status === "approved" ? "secondary" : "accent"}>
                          {rf.status.toUpperCase()}
                        </Badge>
                        <span className="text-sm font-bold text-ink">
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

          {bookings.length === 0 ? (
            <Card className="p-8 text-center text-sm text-ink-muted">
              No bookings in PostgreSQL yet. Book a car from the storefront to see live holds and confirmations here.
            </Card>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => {
                const startDisplay = new Intl.DateTimeFormat("en-GB", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "Asia/Dhaka",
                }).format(new Date(b.startAt));

                return (
                  <Card key={b.id} className="p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div>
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
                          >
                            {b.status.toUpperCase()}
                          </Badge>
                          <Badge tone="neutral">{b.mode.replace("_", " ")}</Badge>
                          {b.mode === "self_drive" && (
                            <Badge
                              tone={
                                b.docStatus === "approved"
                                  ? "secondary"
                                  : b.docStatus === "rejected"
                                  ? "primary"
                                  : "accent"
                              }
                            >
                              DOCS: {b.docStatus.toUpperCase()}
                            </Badge>
                          )}
                        </div>
                        <h3 className="mt-1.5 text-base font-bold text-ink">
                          {b.carName.en} ({b.carPlate})
                        </h3>
                        <p className="text-xs text-ink-muted">
                          {b.routeName.en} • {startDisplay} BST • Customer: {b.customerPhone}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="mr-2 text-lg font-bold text-ink">
                          {formatPaisa(b.pricePaisa, locale)}
                        </span>

                        {b.mode === "with_driver" &&
                          (b.status === "confirmed" || b.status === "ongoing") && (
                            <select
                              aria-label="Assign driver"
                              value={b.driverId ?? ""}
                              onChange={(e) => {
                                if (!e.target.value) return;
                                handleBookingAction(
                                  {
                                    action: "assign_driver",
                                    bookingId: b.id,
                                    driverId: e.target.value,
                                  },
                                  "Driver assigned and driver_slots locked."
                                );
                              }}
                              className="h-10 rounded-xl border border-border-warm bg-canvas px-3 text-xs font-semibold text-ink"
                            >
                              <option value="">Assign driver...</option>
                              {drivers
                                .filter((d) => d.active)
                                .map((d) => (
                                  <option key={d.id} value={d.id}>
                                    {d.name}
                                  </option>
                                ))}
                            </select>
                          )}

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
                                "Car handed over (status: ongoing)."
                              )
                            }
                          >
                            Handover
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
                                "Trip marked completed and slots cleared."
                              )
                            }
                          >
                            Complete
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* DOCUMENTS REVIEW TAB */}
      {tab === "documents" && (
        <div className="space-y-3">
          {documents.length === 0 ? (
            <Card className="p-8 text-center text-sm text-ink-muted">
              No self-drive documents uploaded yet.
            </Card>
          ) : (
            documents.map((doc) => (
              <Card
                key={doc.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-ink">
                      {doc.type === "nid" ? "National ID (NID)" : "Driving Licence"}
                    </span>
                    <Badge
                      tone={
                        doc.status === "approved"
                          ? "secondary"
                          : doc.status === "rejected"
                          ? "primary"
                          : "accent"
                      }
                    >
                      {doc.status.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Customer: {doc.userPhone} ({doc.userName || "Customer"})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`/api/documents/${doc.id}/file`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border-warm bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-warm"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>View File</span>
                  </a>
                  {doc.status !== "approved" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleReviewDocument(doc.id, "approved")}
                    >
                      Approve
                    </Button>
                  )}
                  {doc.status !== "rejected" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReviewDocument(doc.id, "rejected")}
                    >
                      Reject
                    </Button>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* CARS TAB */}
      {tab === "cars" && (
        <div className="grid gap-6 lg:grid-cols-12">
          {isAdmin && (
            <Card className="p-5 lg:col-span-4">
              <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-ink">
                <Plus className="h-4 w-4 text-primary" aria-hidden="true" />
                Add new car
              </h2>
              <form onSubmit={handleAddCar} className="space-y-3">
                <input
                  value={carNameEn}
                  onChange={(e) => setCarNameEn(e.target.value)}
                  placeholder="Car name (English) e.g. Toyota Corolla Cross"
                  required
                  className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
                />
                <input
                  value={carNameBn}
                  onChange={(e) => setCarNameBn(e.target.value)}
                  placeholder="গাড়ির নাম (বাংলা)"
                  className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={carType}
                    onChange={(e) =>
                      setCarType(e.target.value as "sedan" | "crossover" | "mpv" | "suv")
                    }
                    className="h-11 rounded-xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink focus:border-primary focus:outline-none"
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
                    className="h-11 rounded-xl border border-border-warm bg-canvas px-3 text-sm font-medium text-ink focus:border-primary focus:outline-none"
                  />
                </div>
                <input
                  value={carPlate}
                  onChange={(e) => setCarPlate(e.target.value)}
                  placeholder="Plate e.g. DHAKA METRO-GA 33-9901"
                  required
                  className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
                />
                <div className="space-y-2 rounded-2xl border border-border-warm bg-surface-warm/60 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={carImage}
                    alt="Car preview"
                    className="h-28 w-full rounded-xl bg-surface object-cover"
                  />
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <select
                      value={
                        CAR_IMAGE_PRESETS.some((p) => p.value === carImage)
                          ? carImage
                          : ""
                      }
                      onChange={(e) => {
                        if (e.target.value) setCarImage(e.target.value);
                      }}
                      className="h-10 flex-1 rounded-xl border border-border-warm bg-surface px-2.5 text-xs font-medium text-ink focus:border-primary focus:outline-none"
                    >
                      <option value="">Custom uploaded photo</option>
                      {CAR_IMAGE_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                    <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border-warm bg-surface px-3 text-xs font-semibold text-ink hover:border-primary/40">
                      <Upload className="h-3.5 w-3.5 text-primary" />
                      <span>{uploadingPhoto ? "Uploading..." : "Upload Photo"}</span>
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
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-ink-muted">
                  <input
                    type="checkbox"
                    checked={carSelfDrive}
                    onChange={(e) => setCarSelfDrive(e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  Allow Self-Drive mode
                </label>
                <Button type="submit" size="md" disabled={busy} className="w-full">
                  Save Car
                </Button>
              </form>
            </Card>
          )}

          <div className={cn("space-y-3", isAdmin ? "lg:col-span-8" : "lg:col-span-12")}>
            {cars.map((car) => (
              <Card
                key={car.id}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={car.images[0] ?? "/images/car-sedan.jpg"}
                    alt={car.name.en}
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
                      {car.plate} • {car.type.toUpperCase()} • {car.seats} seats
                    </p>
                  </div>
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-2">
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
            ))}
          </div>
        </div>
      )}

      {/* ROUTES & PRICING TAB */}
      {tab === "routes" && (
        <div className="grid gap-6 lg:grid-cols-12">
          {isAdmin && (
            <div className="space-y-5 lg:col-span-5">
              <Card className="p-5">
                <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-ink">
                  <Plus className="h-4 w-4 text-primary" aria-hidden="true" />
                  Add fixed-price route
                </h2>
                <form onSubmit={handleAddRoute} className="space-y-3">
                  <input
                    value={routeNameEn}
                    onChange={(e) => setRouteNameEn(e.target.value)}
                    placeholder="Route (English) e.g. Dhaka → Cox's Bazar"
                    required
                    className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
                  />
                  <input
                    value={routeNameBn}
                    onChange={(e) => setRouteNameBn(e.target.value)}
                    placeholder="রুট (বাংলা) e.g. ঢাকা → কক্সবাজার"
                    className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className="mb-1 block text-[11px] font-semibold text-ink-muted">
                        Duration (mins)
                      </span>
                      <input
                        type="number"
                        value={routeDuration}
                        onChange={(e) => setRouteDuration(e.target.value)}
                        required
                        className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3 text-sm font-medium text-ink"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[11px] font-semibold text-ink-muted">
                        Base Sedan (BDT)
                      </span>
                      <input
                        type="number"
                        value={routeBaseTaka}
                        onChange={(e) => setRouteBaseTaka(e.target.value)}
                        required
                        className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3 text-sm font-medium text-ink"
                      />
                    </label>
                  </div>
                  <Button type="submit" size="md" disabled={busy} className="w-full">
                    Create Route & Auto-Price
                  </Button>
                </form>
              </Card>

              <Card className="p-5">
                <h2 className="mb-4 text-base font-bold text-ink">
                  Update fixed route price (BDT)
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
                        setPriceMode(e.target.value as "with_driver" | "self_drive")
                      }
                      className="h-11 rounded-xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink"
                    >
                      <option value="with_driver">With Driver</option>
                      <option value="self_drive">Self-Drive</option>
                    </select>
                  </div>
                  <input
                    type="number"
                    min={100}
                    value={priceTaka}
                    onChange={(e) => setPriceTaka(e.target.value)}
                    placeholder="Price in BDT (e.g. 4800)"
                    required
                    className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-semibold text-ink"
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    size="md"
                    disabled={busy}
                    className="w-full"
                  >
                    Save Fixed Price
                  </Button>
                </form>
              </Card>
            </div>
          )}

          <div className={cn("space-y-3", isAdmin ? "lg:col-span-7" : "lg:col-span-12")}>
            {routes.map((route) => {
              const routePriceList = prices.filter((p) => p.routeId === route.id);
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
                    {(["sedan", "crossover", "mpv", "suv"] as const).map((type) => {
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
                          <p className="mt-1 font-bold text-ink">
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
                    })}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* DRIVERS TAB */}
      {tab === "drivers" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-4">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-ink">
              <Plus className="h-4 w-4 text-primary" aria-hidden="true" />
              Add verified driver
            </h2>
            <form onSubmit={handleAddDriver} className="space-y-3">
              <input
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="Driver full name"
                required
                className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink"
              />
              <input
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
                placeholder="Phone (017XXXXXXXX)"
                required
                className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink"
              />
              <input
                value={driverLicence}
                onChange={(e) => setDriverLicence(e.target.value)}
                placeholder="Licence No (e.g. DL-DK-2024-1120)"
                required
                className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink"
              />
              <Button type="submit" size="md" disabled={busy} className="w-full">
                Add Driver
              </Button>
            </form>
          </Card>

          <div className="space-y-3 lg:col-span-8">
            {drivers.map((driver) => (
              <Card
                key={driver.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-ink">{driver.name}</h3>
                    <Badge tone={driver.active ? "secondary" : "neutral"}>
                      {driver.active ? "Active" : "Inactive"}
                    </Badge>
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
            ))}
          </div>
        </div>
      )}

      {/* STAFF MANAGEMENT TAB (Admin only) */}
      {tab === "staff" && isAdmin && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-4">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-ink">
              <Plus className="h-4 w-4 text-primary" aria-hidden="true" />
              Add or promote staff
            </h2>
            <form onSubmit={handleAddStaff} className="space-y-3">
              <input
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Full name"
                required
                className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink"
              />
              <input
                value={staffPhone}
                onChange={(e) => setStaffPhone(e.target.value)}
                placeholder="Phone (017XXXXXXXX)"
                required
                className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3.5 text-sm font-medium text-ink"
              />
              <select
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as "staff" | "admin")}
                className="h-11 w-full rounded-xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink"
              >
                <option value="staff">Staff (bookings, docs, drivers)</option>
                <option value="admin">Admin (full rights + pricing & refunds)</option>
              </select>
              <Button type="submit" size="md" disabled={busy} className="w-full">
                Save Team Member
              </Button>
            </form>
          </Card>

          <div className="space-y-3 lg:col-span-8">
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
                    <Badge tone={member.role === "admin" ? "primary" : "secondary"}>
                      {member.role.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">{member.phone}</p>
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
  );
}
