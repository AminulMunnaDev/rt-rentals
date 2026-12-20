"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck2,
  CarFront,
  ChevronDown,
  FileText,
  Globe,
  KeyRound,
  LogOut,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  UserCheck,
  X,
} from "lucide-react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized, type CarType, type LocalizedText } from "@/lib/demo-catalog";
import { CarSilhouette } from "@/components/automotive/CarMotifs";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export interface NavbarRouteItem {
  slug: string;
  name: LocalizedText;
  tag: LocalizedText;
}

export interface ModernNavbarProps {
  labels: {
    brandName: string;
    brandBadge: string;
    cars: string;
    routes: string;
    paymentDemo: string;
    terms: string;
    myBookings: string;
    admin: string;
    login: string;
    bookNow: string;
    switchLanguage: string;
    withDriver: string;
    selfDrive: string;
  };
  user: { phone: string; name: string; role: string } | null;
  routes: NavbarRouteItem[];
}

const FLEET_CLASSES: {
  type: CarType;
  en: string;
  bn: string;
  seats: string;
  image: string;
}[] = [
  {
    type: "sedan",
    en: "Executive Sedan",
    bn: "এক্সিকিউটিভ সেডান",
    seats: "4",
    image: "/images/car-sedan.jpg",
  },
  {
    type: "crossover",
    en: "Urban Crossover",
    bn: "আরবান ক্রসওভার",
    seats: "5",
    image: "/images/car-crossover.jpg",
  },
  {
    type: "mpv",
    en: "7-Seater MPV",
    bn: "৭ সিট এমপিভি",
    seats: "7",
    image: "/images/car-mpv.jpg",
  },
  {
    type: "suv",
    en: "VIP Executive SUV",
    bn: "ভিআইপি এসইউভি",
    seats: "5",
    image: "/images/car-suv.jpg",
  },
];

export function ModernNavbar({ labels, user, routes }: ModernNavbarProps) {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [scrolled, setScrolled] = React.useState(false);
  const [fleetOpen, setFleetOpen] = React.useState(false);
  const [accountOpen, setAccountOpen] = React.useState(false);
  const [quickSearchOpen, setQuickSearchOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [quickQuery, setQuickQuery] = React.useState("");

  // Sliding hover indicator for desktop nav links
  const navRef = React.useRef<HTMLDivElement | null>(null);
  const [hoverRect, setHoverRect] = React.useState<{
    left: number;
    width: number;
    opacity: number;
  }>({ left: 0, width: 0, opacity: 0 });

  const fleetTimeoutRef = React.useRef<number | null>(null);
  const accountRef = React.useRef<HTMLDivElement | null>(null);

  const isStaffOrAdmin = user?.role === "admin" || user?.role === "staff";
  const nextLocale: AppLocale = locale === "en" ? "bn" : "en";

  // Scroll-reactive floating morph
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Ctrl+K / Cmd+K quick-book shortcut
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close account dropdown on outside click
  React.useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function handleLanguageSwitch() {
    const query = searchParams.toString();
    const target = query ? `${pathname}?${query}` : pathname;
    router.replace(target, { locale: nextLocale });
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAccountOpen(false);
    setMobileOpen(false);
    toast.success(locale === "bn" ? "লগআউট সম্পন্ন হয়েছে" : "Signed out.");
    router.push("/");
    router.refresh();
  }

  function openFleetMenu() {
    if (fleetTimeoutRef.current) window.clearTimeout(fleetTimeoutRef.current);
    setFleetOpen(true);
  }

  function scheduleCloseFleetMenu() {
    fleetTimeoutRef.current = window.setTimeout(() => setFleetOpen(false), 140);
  }

  function moveHoverPill(el: HTMLElement | null) {
    if (!el || !navRef.current) return;
    const parentRect = navRef.current.getBoundingClientRect();
    const itemRect = el.getBoundingClientRect();
    setHoverRect({
      left: itemRect.left - parentRect.left,
      width: itemRect.width,
      opacity: 1,
    });
  }

  function clearHoverPill() {
    setHoverRect((prev) => ({ ...prev, opacity: 0 }));
  }

  const filteredQuickRoutes = routes.filter((r) => {
    if (!quickQuery.trim()) return true;
    const q = quickQuery.toLowerCase();
    return (
      r.name.en.toLowerCase().includes(q) ||
      r.name.bn.includes(quickQuery.trim()) ||
      r.tag.en.toLowerCase().includes(q)
    );
  });

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-all duration-300 ease-out",
        scrolled ? "px-4 pt-3 sm:px-6" : "px-0 pt-0"
      )}
    >
      <div
        className={cn(
          "mx-auto transition-all duration-300 ease-out",
          scrolled
            ? "max-w-7xl rounded-full border border-border-warm/95 bg-surface/94 px-5 py-2.5 shadow-[0_14px_38px_-14px_rgba(27,31,42,0.22)] backdrop-blur-xl sm:px-6"
            : "max-w-full border-b border-border-warm/80 bg-canvas/92 px-5 py-3.5 backdrop-blur-md sm:px-8"
        )}
      >
        <div
          className={cn(
            "mx-auto flex items-center justify-between gap-4 lg:gap-6",
            !scrolled && "max-w-7xl"
          )}
        >
          {/* Brand Lockup */}
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-3 rounded-full pr-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-ink ring-1 ring-ink/10 shadow-[0_8px_18px_-8px_rgba(27,31,42,0.45)] transition-transform duration-200 group-hover:scale-105">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo.png"
                alt={labels.brandName}
                width={40}
                height={40}
                className="h-full w-full object-cover"
              />
            </span>
            <div className="whitespace-nowrap leading-tight">
              <span className="flex items-center gap-1.5 text-base font-bold tracking-tight text-ink sm:text-lg">
                <span>{labels.brandName}</span>
                <span className="hidden h-1.5 w-1.5 rounded-full bg-primary sm:inline-block" />
              </span>
              <span className="mt-0.5 hidden text-[11px] font-semibold tracking-wide text-ink-muted xl:block">
                {labels.brandBadge}
              </span>
            </div>
          </Link>

          {/* Interactive Desktop Navigation with Sliding Hover Pill + Fleet Mega-Menu */}
          <nav
            aria-label="Primary"
            className="relative hidden items-center lg:flex"
            onMouseLeave={clearHoverPill}
          >
            <div
              ref={navRef}
              className="relative flex items-center gap-1.5 xl:gap-2"
            >
              {/* Sliding Magnetic Pill Backdrop */}
              <span
                aria-hidden="true"
                style={{
                  transform: `translateX(${hoverRect.left}px)`,
                  width: `${hoverRect.width}px`,
                  opacity: hoverRect.opacity,
                }}
                className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-surface-warm transition-all duration-200 ease-out"
              />

              {/* Fleet Dropdown Trigger */}
              <div
                className="relative"
                onMouseEnter={(e) => {
                  moveHoverPill(e.currentTarget);
                  openFleetMenu();
                }}
                onMouseLeave={scheduleCloseFleetMenu}
              >
                <button
                  type="button"
                  aria-expanded={fleetOpen}
                  onClick={() => setFleetOpen((prev) => !prev)}
                  className={cn(
                    "relative z-10 inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold leading-none transition-colors cursor-pointer",
                    pathname.startsWith("/cars")
                      ? "text-primary"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  <CarFront className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{labels.cars}</span>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 transition-transform duration-200",
                      fleetOpen && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </button>

                {/* Fleet Mega-Popover */}
                {fleetOpen && (
                  <div
                    onMouseEnter={openFleetMenu}
                    onMouseLeave={scheduleCloseFleetMenu}
                    className="absolute left-0 top-full z-50 mt-3 w-[470px] overflow-hidden rounded-3xl border border-border-warm bg-surface p-4 shadow-[0_24px_60px_-20px_rgba(27,31,42,0.28)]"
                  >
                    <div className="mb-3 flex items-center justify-between px-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-subtle">
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                        {locale === "bn" ? "গাড়ির ধরন বেছে নিন" : "Choose Your Ride"}
                      </span>
                      <Link
                        href="/cars"
                        onClick={() => setFleetOpen(false)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                      >
                        <span>{locale === "bn" ? "সব গাড়ি" : "View all"}</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {FLEET_CLASSES.map((cls) => (
                        <Link
                          key={cls.type}
                          href={`/cars?type=${cls.type}`}
                          onClick={() => setFleetOpen(false)}
                          className="group flex items-center gap-2.5 rounded-2xl border border-border-warm/80 bg-canvas p-2 transition-all hover:border-primary/40 hover:bg-primary-soft/35"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={cls.image}
                            alt={locale === "bn" ? cls.bn : cls.en}
                            width={96}
                            height={60}
                            className="h-12 w-16 shrink-0 rounded-xl bg-surface-warm object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-ink group-hover:text-primary">
                              {locale === "bn" ? cls.bn : cls.en}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                              <CarSilhouette
                                type={cls.type}
                                className="h-3 w-6 text-primary"
                              />
                              <span>{cls.seats} seats</span>
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>

                    {/* Quick Mode Bar */}
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border-warm pt-3">
                      <Link
                        href="/cars?mode=with_driver"
                        onClick={() => setFleetOpen(false)}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-secondary-soft px-3 py-2 text-xs font-bold text-secondary transition-colors hover:bg-secondary hover:text-white"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>{labels.withDriver}</span>
                      </Link>
                      <Link
                        href="/cars?mode=self_drive"
                        onClick={() => setFleetOpen(false)}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-primary-soft px-3 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-white"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>{labels.selfDrive}</span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {[
                { href: "/#routes", label: labels.routes },
                { href: "/checkout/demo-bk-1042", label: labels.paymentDemo },
                { href: "/terms", label: labels.terms },
              ].map((item) => {
                const active =
                  item.href !== "/#routes" &&
                  (pathname === item.href ||
                    pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onMouseEnter={(e) => moveHoverPill(e.currentTarget)}
                    className={cn(
                      "relative z-10 inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold leading-none transition-colors",
                      active ? "text-primary" : "text-ink-muted hover:text-ink"
                    )}
                  >
                    {active && (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    )}
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              {isStaffOrAdmin && (
                <Link
                  href="/admin"
                  onMouseEnter={(e) => moveHoverPill(e.currentTarget)}
                  className={cn(
                    "relative z-10 ml-1 inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-bold leading-none transition-colors",
                    pathname.startsWith("/admin")
                      ? "bg-secondary text-white"
                      : "bg-secondary-soft text-secondary hover:bg-secondary hover:text-white"
                  )}
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{labels.admin}</span>
                </Link>
              )}
            </div>
          </nav>

          {/* Right Interactive Controls: Quick Search (⌘K), Language, Account, Book CTA, Mobile Drawer */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {/* Interactive Quick-Book Search Trigger (⌘K) */}
            <button
              type="button"
              onClick={() => setQuickSearchOpen(true)}
              aria-label="Quick search routes and cars"
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-border-warm bg-surface px-3.5 text-xs font-semibold text-ink-muted shadow-2xs transition-all hover:border-primary/40 hover:bg-primary-soft/40 hover:text-ink cursor-pointer"
            >
              <Search className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="hidden 2xl:inline">
                {locale === "bn" ? "দ্রুত খুঁজুন" : "Quick find"}
              </span>
              <kbd className="hidden rounded-md border border-border-warm bg-surface-warm px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink-subtle xl:inline">
                ⌘K
              </kbd>
            </button>

            {/* Language Switcher Pill */}
            <button
              type="button"
              onClick={handleLanguageSwitch}
              aria-label={`Switch language to ${nextLocale === "bn" ? "Bangla" : "English"}`}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-border-warm bg-surface px-3.5 text-xs font-bold leading-none text-ink shadow-2xs transition-all hover:border-primary/40 hover:bg-primary-soft/40 active:scale-[0.98] sm:px-4 sm:text-sm cursor-pointer"
            >
              <Globe className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{labels.switchLanguage}</span>
            </button>

            {/* Interactive Account Menu or Sign In */}
            {user ? (
              <div ref={accountRef} className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  aria-expanded={accountOpen}
                  className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-border-warm bg-surface pl-1.5 pr-3.5 text-xs font-bold text-ink shadow-2xs transition-all hover:border-secondary/50 cursor-pointer"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-white">
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="hidden max-w-[96px] truncate xl:inline">
                    {user.phone}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                </button>

                {accountOpen && (
                  <div className="absolute right-0 top-full z-50 mt-2.5 w-56 overflow-hidden rounded-2xl border border-border-warm bg-surface p-2 shadow-[0_20px_48px_-16px_rgba(27,31,42,0.25)]">
                    <div className="mb-1.5 rounded-xl bg-surface-warm px-3 py-2">
                      <p className="text-xs font-bold text-ink">{user.phone}</p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-secondary">
                        {user.role}
                      </p>
                    </div>
                    <Link
                      href="/bookings"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-ink hover:bg-surface-warm"
                    >
                      <CalendarCheck2 className="h-4 w-4 text-primary" />
                      <span>{labels.myBookings}</span>
                    </Link>
                    {isStaffOrAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-secondary hover:bg-secondary-soft"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>{labels.admin}</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-primary hover:bg-primary-soft cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{locale === "bn" ? "লগআউট" : "Sign out"}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className={buttonClasses({
                  variant: "outline",
                  size: "sm",
                  className: "hidden whitespace-nowrap rounded-full px-4 sm:inline-flex",
                })}
              >
                {labels.login}
              </Link>
            )}

            {/* Primary CTA */}
            <Link
              href="/cars"
              className={buttonClasses({
                variant: "primary",
                size: "sm",
                className: "hidden whitespace-nowrap rounded-full px-5 sm:inline-flex",
              })}
            >
              <CarFront className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{labels.bookNow}</span>
            </Link>

            {/* Mobile Showroom Drawer Trigger */}
            <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
              <Dialog.Trigger asChild>
                <button
                  type="button"
                  aria-label="Open menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-warm bg-surface text-ink shadow-2xs transition-colors hover:bg-surface-warm lg:hidden cursor-pointer"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
              </Dialog.Trigger>

              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-xs" />
                <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[88vw] max-w-sm flex-col overflow-y-auto border-l border-border-warm bg-canvas p-5 shadow-2xl focus:outline-none">
                  <div className="mb-5 flex items-center justify-between">
                    <Dialog.Title className="flex items-center gap-2.5 text-base font-bold text-ink">
                      <span className="flex h-9 w-9 overflow-hidden rounded-xl bg-ink ring-1 ring-ink/10">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/logo.png"
                          alt={labels.brandName}
                          width={36}
                          height={36}
                          className="h-full w-full object-cover"
                        />
                      </span>
                      <span>{labels.brandName}</span>
                    </Dialog.Title>
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label="Close menu"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-warm bg-surface text-ink hover:bg-surface-warm cursor-pointer"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                  </div>

                  <Dialog.Description className="sr-only">
                    Mobile navigation and fleet selector
                  </Dialog.Description>

                  {/* Mini 4-Car Visual Grid Inside Mobile Drawer */}
                  <div className="mb-5">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
                      {locale === "bn" ? "গাড়ির ধরন" : "Fleet Classes"}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {FLEET_CLASSES.map((cls) => (
                        <Link
                          key={cls.type}
                          href={`/cars?type=${cls.type}`}
                          onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-2 rounded-2xl border border-border-warm bg-surface p-2 hover:border-primary/40"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={cls.image}
                            alt={cls.en}
                            width={64}
                            height={40}
                            className="h-9 w-12 shrink-0 rounded-lg object-cover"
                          />
                          <span className="truncate text-xs font-bold text-ink">
                            {locale === "bn" ? cls.bn : cls.en}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 space-y-1">
                    {[
                      { href: "/cars", label: labels.cars, icon: CarFront },
                      {
                        href: "/checkout/demo-bk-1042",
                        label: labels.paymentDemo,
                        icon: Smartphone,
                      },
                      ...(user
                        ? [
                            {
                              href: "/bookings",
                              label: labels.myBookings,
                              icon: CalendarCheck2,
                            },
                          ]
                        : []),
                      ...(isStaffOrAdmin
                        ? [
                            {
                              href: "/admin",
                              label: labels.admin,
                              icon: ShieldCheck,
                            },
                          ]
                        : []),
                      { href: "/terms", label: labels.terms, icon: FileText },
                    ].map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          className={cn(
                            "flex items-center justify-between rounded-2xl px-3.5 py-3 text-sm font-semibold transition-colors",
                            active
                              ? "bg-primary-soft text-primary"
                              : "text-ink hover:bg-surface-warm"
                          )}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className="h-4 w-4 shrink-0" />
                            <span>{item.label}</span>
                          </span>
                          <ArrowUpRight className="h-4 w-4 opacity-45" />
                        </Link>
                      );
                    })}
                  </div>

                  <div className="mt-5 space-y-2.5 border-t border-border-warm pt-4">
                    {user ? (
                      <div className="flex items-center justify-between rounded-2xl bg-surface-warm px-3.5 py-2.5">
                        <span className="flex items-center gap-2 text-xs font-bold text-ink">
                          <User className="h-4 w-4 text-secondary" />
                          {user.phone}
                        </span>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="text-xs font-bold text-primary cursor-pointer"
                        >
                          {locale === "bn" ? "লগআউট" : "Sign out"}
                        </button>
                      </div>
                    ) : (
                      <Link
                        href="/login"
                        onClick={() => setMobileOpen(false)}
                        className={buttonClasses({
                          variant: "outline",
                          size: "md",
                          className: "w-full",
                        })}
                      >
                        {labels.login}
                      </Link>
                    )}
                    <Link
                      href="/cars"
                      onClick={() => setMobileOpen(false)}
                      className={buttonClasses({
                        variant: "primary",
                        size: "md",
                        className: "w-full",
                      })}
                    >
                      <CarFront className="h-4 w-4" />
                      <span>{labels.bookNow}</span>
                    </Link>
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
        </div>
      </div>

      {/* Interactive ⌘K Quick-Book Command Palette Dialog */}
      <Dialog.Root open={quickSearchOpen} onOpenChange={setQuickSearchOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-[12vh] z-50 w-[92vw] max-w-xl -translate-x-1/2 overflow-hidden rounded-3xl border border-border-warm bg-surface shadow-[0_28px_72px_-20px_rgba(27,31,42,0.45)] focus:outline-none">
            <Dialog.Title className="sr-only">
              Quick find car rental routes and vehicles
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              Search fixed-price routes or jump directly to a vehicle class
            </Dialog.Description>

            <div className="flex items-center gap-3 border-b border-border-warm px-4 py-3.5">
              <Search className="h-5 w-5 shrink-0 text-primary" />
              <input
                type="text"
                autoFocus
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder={
                  locale === "bn"
                    ? "রুট খুঁজুন (যেমন: এয়ারপোর্ট, সিলেট, চট্টগ্রাম)..."
                    : "Search routes (Airport, Sylhet, Chattogram, Full-Day)..."
                }
                className="w-full bg-transparent text-sm font-semibold text-ink placeholder:text-ink-subtle focus:outline-none"
              />
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close quick search"
                  className="rounded-lg border border-border-warm px-2 py-1 text-[11px] font-bold text-ink-muted hover:bg-surface-warm cursor-pointer"
                >
                  ESC
                </button>
              </Dialog.Close>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
              {/* Routes Section */}
              <div>
                <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
                  {locale === "bn" ? "জনপ্রিয় নির্দিষ্ট রুট" : "Fixed-Price Routes"}
                </p>
                <div className="space-y-1">
                  {filteredQuickRoutes.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs text-ink-muted">
                      No matching routes found.
                    </p>
                  ) : (
                    filteredQuickRoutes.map((route) => (
                      <Link
                        key={route.slug}
                        href={`/cars?route=${route.slug}&mode=with_driver`}
                        onClick={() => {
                          setQuickSearchOpen(false);
                          setQuickQuery("");
                        }}
                        className="group flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-surface-warm"
                      >
                        <span className="flex items-center gap-2.5 text-sm font-semibold text-ink group-hover:text-primary">
                          <MapPin className="h-4 w-4 shrink-0 text-primary" />
                          <span>{getLocalized(route.name, locale)}</span>
                        </span>
                        <span className="shrink-0 rounded-full bg-secondary-soft px-2.5 py-0.5 text-[10px] font-bold text-secondary">
                          {getLocalized(route.tag, locale)}
                        </span>
                      </Link>
                    ))
                  )}
                </div>
              </div>

              {/* Fleet Classes Quick Jump */}
              <div>
                <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
                  {locale === "bn" ? "গাড়ির ধরন অনুযায়ী" : "Jump by Car Class"}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {FLEET_CLASSES.map((cls) => (
                    <Link
                      key={cls.type}
                      href={`/cars?type=${cls.type}`}
                      onClick={() => {
                        setQuickSearchOpen(false);
                        setQuickQuery("");
                      }}
                      className="flex items-center gap-2.5 rounded-2xl border border-border-warm bg-canvas p-2 transition-colors hover:border-primary/40 hover:bg-primary-soft/30"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cls.image}
                        alt={cls.en}
                        width={64}
                        height={40}
                        className="h-10 w-14 shrink-0 rounded-xl object-cover"
                      />
                      <span className="text-xs font-bold text-ink">
                        {locale === "bn" ? cls.bn : cls.en}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <div className="highway-strip h-[2.5px] w-full opacity-75" />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </header>
  );
}
