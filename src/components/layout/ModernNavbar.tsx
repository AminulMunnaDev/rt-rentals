"use client";

import * as React from "react";
import gsap from "gsap";
import {
  ArrowRight,
  CalendarCheck2,
  CarFront,
  ChevronDown,
  Compass,
  Globe,
  LogOut,
  MapPin,
  Menu,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Tag,
  User,
  X,
} from "lucide-react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { LocalizedText } from "@/lib/demo-catalog";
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

export function ModernNavbar({ labels, user }: ModernNavbarProps) {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [accountOpen, setAccountOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);

  const headerRef = React.useRef<HTMLElement | null>(null);
  const accountRef = React.useRef<HTMLDivElement | null>(null);
  const drawerPanelRef = React.useRef<HTMLDivElement | null>(null);
  const drawerLinksRef = React.useRef<HTMLElement | null>(null);

  const isStaffOrAdmin = user?.role === "admin" || user?.role === "staff";
  const nextLocale: AppLocale = locale === "en" ? "bn" : "en";
  const isHome = pathname === "/";
  const isDarkHeroState = isHome && !scrolled;

  // GSAP subtle navbar entrance on first mount
  React.useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { y: -14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          ease: "power3.out",
          clearProps: "transform,opacity",
        }
      );
    }, el);

    return () => ctx.revert();
  }, []);

  // GSAP mobile drawer slide-in & link stagger
  React.useEffect(() => {
    if (!mobileOpen) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const panel = drawerPanelRef.current;
    const links = drawerLinksRef.current;
    if (!panel) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        panel,
        { x: 48, opacity: 0.6 },
        { x: 0, opacity: 1, duration: 0.36, ease: "power3.out", clearProps: "transform" }
      );
      if (links && links.children.length > 0) {
        gsap.fromTo(
          Array.from(links.children),
          { x: 18, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.34,
            stagger: 0.045,
            delay: 0.06,
            ease: "power2.out",
            clearProps: "transform,opacity",
          }
        );
      }
    }, panel);

    return () => ctx.revert();
  }, [mobileOpen]);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAccountOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.__rtLenis?.stop();
    return () => {
      document.body.style.overflow = prev;
      window.__rtLenis?.start();
    };
  }, [mobileOpen]);

  function handleLanguageSwitch() {
    const query = searchParams.toString();
    const target = query ? `${pathname}?${query}` : pathname;
    router.replace(target, { locale: nextLocale });
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAccountOpen(false);
    setMobileOpen(false);
    toast.success(locale === "bn" ? "সাইন আউট সম্পন্ন হয়েছে" : "Signed out");
    router.push("/");
    router.refresh();
  }

  const navLinks = [
    {
      href: "/cars",
      label: locale === "bn" ? "ফ্লিট" : "Fleet",
      isActive: pathname === "/cars" || pathname.startsWith("/cars/"),
      icon: CarFront,
    },
    {
      href: "/#rental-modes",
      label: locale === "bn" ? "ভাড়ার ধরন" : "Modes",
      isActive: false,
      icon: Sparkles,
    },
    {
      href: "/#pricing",
      label: locale === "bn" ? "রেট" : "Pricing",
      isActive: false,
      icon: Tag,
    },
    {
      href: "/#locations",
      label: locale === "bn" ? "লোকেশন" : "Locations",
      isActive: false,
      icon: MapPin,
    },
    {
      href: "/#why-rt",
      label: locale === "bn" ? "আমাদের সম্পর্কে" : "About",
      isActive: false,
      icon: Compass,
    },
  ];

  const userInitials = (user?.name || "RT")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header
        ref={headerRef}
        className={cn(
          "sticky top-0 z-[300] w-full transition-all duration-300",
          scrolled ? "px-4 pt-3 sm:px-6 lg:px-8" : "px-0 pt-0"
        )}
      >
        <div
          className={cn(
            "mx-auto transition-all duration-300 backdrop-blur-xl",
            scrolled
              ? "max-w-7xl rounded-2xl border border-border-warm bg-surface/94 text-ink shadow-[0_16px_42px_-16px_rgba(23,22,20,0.22)]"
              : isDarkHeroState
              ? "max-w-full border-b border-white/10 bg-charcoal/92 text-charcoal-ink"
              : "max-w-full border-b border-border-warm bg-surface/96 text-ink"
          )}
        >
          <div
            className={cn(
              "mx-auto flex max-w-7xl items-center justify-between gap-4 transition-all duration-300",
              scrolled
                ? "h-[68px] px-4 sm:px-6"
                : "h-[74px] px-4 sm:px-6 lg:h-[78px] lg:px-8"
            )}
          >
            {/* Brand Lockup (always English RT RENTAL) */}
            <Link
              href="/"
              aria-label={`${labels.brandName} home`}
              className="group flex shrink-0 items-center gap-3 whitespace-nowrap rounded-xl py-1"
            >
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 overflow-hidden rounded-xl transition-transform duration-200 group-hover:scale-[1.04]",
                  isDarkHeroState
                    ? "bg-white/10 ring-1 ring-white/18"
                    : "bg-charcoal ring-1 ring-border-warm"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo.png"
                  alt=""
                  width={36}
                  height={36}
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="flex flex-col leading-none">
                <span
                  className={cn(
                    "font-display text-base font-extrabold tracking-[-0.03em] transition-colors sm:text-[17px]",
                    isDarkHeroState ? "text-charcoal-ink" : "text-ink"
                  )}
                >
                  {labels.brandName}
                </span>
                <span
                  className={cn(
                    "mt-0.5 hidden font-mono text-[9px] font-semibold uppercase tracking-[0.15em] sm:block",
                    isDarkHeroState ? "text-primary" : "text-primary-text"
                  )}
                >
                  Chauffeur Fleet
                </span>
              </span>
            </Link>

            {/* Single-Line Spacious Desktop Navigation (never wraps, never clips) */}
            <nav
              aria-label="Primary"
              className="hidden min-w-0 items-center gap-1 lg:flex xl:gap-1.5"
            >
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative inline-flex shrink-0 items-center whitespace-nowrap rounded-xl px-3 py-2 text-[13.5px] font-semibold tracking-[-0.01em] transition-all duration-150 xl:px-3.5",
                    isDarkHeroState
                      ? item.isActive
                        ? "bg-white/12 text-charcoal-ink"
                        : "text-charcoal-muted hover:bg-white/8 hover:text-charcoal-ink"
                      : item.isActive
                      ? "bg-surface-warm text-ink"
                      : "text-ink-muted hover:bg-surface-warm/75 hover:text-ink"
                  )}
                >
                  <span>{item.label}</span>
                  {item.isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full bg-primary"
                    />
                  )}
                </Link>
              ))}

              {user && (
                <Link
                  href="/bookings"
                  className={cn(
                    "relative inline-flex shrink-0 items-center whitespace-nowrap rounded-xl px-3 py-2 text-[13.5px] font-semibold tracking-[-0.01em] transition-all duration-150 xl:px-3.5",
                    isDarkHeroState
                      ? pathname.startsWith("/bookings")
                        ? "bg-white/12 text-charcoal-ink"
                        : "text-charcoal-muted hover:bg-white/8 hover:text-charcoal-ink"
                      : pathname.startsWith("/bookings")
                      ? "bg-surface-warm text-ink"
                      : "text-ink-muted hover:bg-surface-warm/75 hover:text-ink"
                  )}
                >
                  <span>{locale === "bn" ? "বুকিং" : "Bookings"}</span>
                  {pathname.startsWith("/bookings") && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full bg-primary"
                    />
                  )}
                </Link>
              )}

              {isStaffOrAdmin && (
                <Link
                  href="/admin"
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-[13.5px] font-semibold transition-all duration-150 xl:px-3.5",
                    isDarkHeroState
                      ? pathname.startsWith("/admin")
                        ? "bg-primary/20 text-charcoal-ink"
                        : "text-primary hover:bg-white/8"
                      : pathname.startsWith("/admin")
                      ? "bg-primary-soft text-primary-text"
                      : "text-primary-text hover:bg-primary-soft/60"
                  )}
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>{labels.admin}</span>
                </Link>
              )}
            </nav>

            {/* Right Controls (Clean, Compact & Always Fits Inside Viewport) */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={handleLanguageSwitch}
                aria-label={`Switch language to ${nextLocale === "bn" ? "Bangla" : "English"}`}
                className={cn(
                  "inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-colors duration-150",
                  isDarkHeroState
                    ? "border-white/14 bg-white/6 text-charcoal-ink hover:bg-white/12"
                    : "border-border-warm bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
                )}
              >
                <Globe className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2} aria-hidden="true" />
                <span>{labels.switchLanguage}</span>
              </button>

              {user ? (
                <div ref={accountRef} className="relative hidden md:block">
                  <button
                    type="button"
                    onClick={() => setAccountOpen((prev) => !prev)}
                    aria-expanded={accountOpen}
                    aria-haspopup="menu"
                    title={`${user.name} (${user.phone})`}
                    className={cn(
                      "inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border pl-1.5 pr-2.5 text-xs font-semibold transition-colors duration-150",
                      isDarkHeroState
                        ? "border-white/15 bg-white/8 text-charcoal-ink hover:bg-white/14"
                        : "border-border-warm bg-surface text-ink hover:border-border-strong hover:bg-surface-warm/60"
                    )}
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-[11px] font-bold text-primary-ink">
                      {userInitials}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-150",
                        isDarkHeroState ? "text-charcoal-muted" : "text-ink-muted",
                        accountOpen && "rotate-180"
                      )}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </button>

                  {accountOpen && (
                    <div
                      role="menu"
                      className="exec-panel-elevated absolute right-0 top-full z-[120] mt-2.5 w-60 rounded-2xl p-2.5"
                    >
                      <div className="mb-2 rounded-xl bg-surface-warm px-3.5 py-2.5">
                        <p className="truncate text-xs font-bold text-ink">
                          {user.name}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] tabular-nums text-ink-muted">
                          {user.phone}
                        </p>
                      </div>

                      <Link
                        href="/bookings"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex h-10 items-center gap-2.5 rounded-xl px-3.5 text-sm font-medium text-ink transition-colors hover:bg-surface-warm"
                      >
                        <CalendarCheck2 className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                        <span>{labels.myBookings}</span>
                      </Link>

                      {isStaffOrAdmin && (
                        <Link
                          href="/admin"
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="flex h-10 items-center gap-2.5 rounded-xl px-3.5 text-sm font-medium text-primary-text transition-colors hover:bg-primary-soft"
                        >
                          <ShieldCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                          <span>{labels.admin}</span>
                        </Link>
                      )}

                      <div className="my-2 h-px bg-border-warm" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 text-left text-sm font-medium text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
                      >
                        <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>{locale === "bn" ? "সাইন আউট" : "Sign out"}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  href="/login"
                  className={cn(
                    "hidden h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors duration-150 md:inline-flex",
                    isDarkHeroState
                      ? "text-charcoal-muted hover:bg-white/8 hover:text-charcoal-ink"
                      : "text-ink-muted hover:bg-surface-warm hover:text-ink"
                  )}
                >
                  <User className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>{labels.login}</span>
                </Link>
              )}

              {/* Primary Burnt-Vermilion Book Now CTA */}
              <Link
                href="/cars"
                className="group inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-primary px-4 text-xs font-semibold text-primary-ink shadow-xs transition-all duration-150 hover:bg-primary-hover active:scale-[0.98] sm:px-4.5 sm:text-[13.5px]"
              >
                <span>{labels.bookNow}</span>
                <ArrowRight
                  className="hidden h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 sm:inline"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </Link>

              {/* Mobile / Tablet Drawer Toggle */}
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileOpen}
                className={cn(
                  "inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border transition-colors duration-150 lg:hidden",
                  isDarkHeroState
                    ? "border-white/15 bg-white/10 text-charcoal-ink hover:bg-white/20"
                    : "border-border-warm bg-surface text-ink hover:bg-surface-warm"
                )}
              >
                <Menu className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Responsive Mobile & Tablet Drawer (GSAP Animated) */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          data-lenis-prevent
          className="fixed inset-0 z-[500] flex justify-end bg-charcoal/55 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div
            ref={drawerPanelRef}
            className="flex h-full w-[340px] max-w-[90vw] flex-col justify-between overflow-y-auto border-l border-border-warm bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              {/* Charcoal Drawer Header */}
              <div className="flex items-center justify-between border-b border-charcoal-rule bg-charcoal px-6 py-5 text-charcoal-ink">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/15">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/logo.png"
                      alt=""
                      width={40}
                      height={40}
                      className="h-full w-full object-cover"
                    />
                  </span>
                  <div>
                    <p className="font-display text-base font-extrabold leading-none tracking-tight text-charcoal-ink">
                      {labels.brandName}
                    </p>
                    <p className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
                      Chauffeur Fleet
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-charcoal-surface text-charcoal-ink transition-colors hover:bg-white/15"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>

              {/* Generously Spaced Mobile Nav Links */}
              <nav
                ref={drawerLinksRef}
                aria-label="Mobile links"
                className="flex flex-col gap-1.5 p-5"
              >
                {navLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3.5 rounded-xl px-4 py-3.5 text-sm font-semibold transition-colors",
                        item.isActive
                          ? "bg-primary-soft text-primary-text"
                          : "text-ink hover:bg-surface-warm"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4.5 w-4.5",
                          item.isActive ? "text-primary-text" : "text-ink-subtle"
                        )}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}

                {user && (
                  <Link
                    href="/bookings"
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3.5 rounded-xl px-4 py-3.5 text-sm font-semibold transition-colors",
                      pathname.startsWith("/bookings")
                        ? "bg-primary-soft text-primary-text"
                        : "text-ink hover:bg-surface-warm"
                    )}
                  >
                    <CalendarCheck2 className="h-4.5 w-4.5 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
                    <span>{labels.myBookings}</span>
                  </Link>
                )}

                {isStaffOrAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3.5 rounded-xl bg-primary-soft/65 px-4 py-3.5 text-sm font-semibold text-primary-text transition-colors hover:bg-primary-soft"
                  >
                    <ShieldCheck className="h-4.5 w-4.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>{labels.admin}</span>
                  </Link>
                )}
              </nav>

              {/* Quick 24/7 Dispatch Card */}
              <div className="px-5 pb-2">
                <a
                  href="tel:+8801700000000"
                  className="flex items-center justify-between rounded-2xl bg-surface-warm p-4 text-xs transition-colors hover:bg-surface-tint"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-primary-text">
                      <PhoneCall className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-semibold text-ink">24/7 Dhaka Dispatch</p>
                      <p className="mt-0.5 font-mono text-[11px] tabular-nums text-ink-muted">
                        +880 1700-000000
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="space-y-3 border-t border-border-warm bg-canvas/70 p-5">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface text-sm font-semibold text-ink transition-colors hover:bg-surface-warm"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {locale === "bn" ? "সাইন আউট" : "Sign out"} ({user.phone})
                  </span>
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface text-sm font-semibold text-ink transition-colors hover:bg-surface-warm"
                >
                  <User className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>{labels.login}</span>
                </Link>
              )}

              <Link
                href="/cars"
                onClick={() => setMobileOpen(false)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-ink hover:bg-primary-hover"
              >
                <span>{labels.bookNow}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
