"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  CalendarCheck2,
  CarFront,
  ChevronDown,
  FileText,
  Globe,
  LogOut,
  Menu,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { LocalizedText } from "@/lib/demo-catalog";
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

export function ModernNavbar({ labels, user }: ModernNavbarProps) {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [scrolled, setScrolled] = React.useState(false);
  const [accountOpen, setAccountOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const accountRef = React.useRef<HTMLDivElement | null>(null);

  const isStaffOrAdmin = user?.role === "admin" || user?.role === "staff";
  const nextLocale: AppLocale = locale === "en" ? "bn" : "en";

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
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

  const navLinks = [
    { href: "/", label: locale === "bn" ? "রুট ম্যাপ" : "Route Map" },
    { href: "/cars", label: labels.cars },
    { href: "/terms", label: labels.terms },
    ...(user ? [{ href: "/bookings", label: labels.myBookings }] : []),
  ];

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-all duration-300",
        scrolled ? "px-4 pt-3 sm:px-6" : "px-0 pt-0"
      )}
    >
      <div
        className={cn(
          "mx-auto transition-all duration-300",
          scrolled
            ? "max-w-6xl rounded-full border border-border-warm bg-surface/94 px-5 py-2.5 shadow-[0_12px_32px_-14px_rgba(24,26,32,0.16)] backdrop-blur-xl sm:px-6"
            : "max-w-full border-b border-border-warm bg-surface/90 px-5 py-3.5 backdrop-blur-md sm:px-8"
        )}
      >
        <div
          className={cn(
            "mx-auto flex items-center justify-between gap-4 lg:gap-6",
            !scrolled && "max-w-6xl"
          )}
        >
          {/* Brand */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-3 whitespace-nowrap rounded-full"
          >
            <span className="flex h-10 w-10 shrink-0 overflow-hidden rounded-2xl bg-ink ring-1 ring-ink/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo.png"
                alt={labels.brandName}
                width={40}
                height={40}
                className="h-full w-full object-cover"
              />
            </span>
            <span className="text-lg font-bold tracking-tight text-ink">
              {labels.brandName}
            </span>
          </Link>

          {/* Clean Desktop Navigation */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-1.5 md:flex"
          >
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                    active
                      ? "bg-surface-warm text-primary"
                      : "text-ink-muted hover:bg-surface-warm/70 hover:text-ink"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            {isStaffOrAdmin && (
              <Link
                href="/admin"
                className={cn(
                  "ml-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                  pathname.startsWith("/admin")
                    ? "bg-secondary text-white"
                    : "bg-secondary-soft text-secondary hover:bg-secondary hover:text-white"
                )}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{labels.admin}</span>
              </Link>
            )}
          </nav>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={handleLanguageSwitch}
              aria-label={`Switch language to ${nextLocale === "bn" ? "Bangla" : "English"}`}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full border border-border-warm bg-canvas px-3.5 text-xs font-semibold text-ink transition-colors hover:border-border-strong sm:px-4 sm:text-sm cursor-pointer"
            >
              <Globe className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>{labels.switchLanguage}</span>
            </button>

            {user ? (
              <div ref={accountRef} className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-border-warm bg-canvas pl-1.5 pr-3.5 text-xs font-semibold text-ink transition-colors hover:border-border-strong cursor-pointer"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-white">
                    <User className="h-3.5 w-3.5" />
                  </span>
                  <span className="hidden max-w-[92px] truncate lg:inline">
                    {user.phone}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
                </button>

                {accountOpen && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-2xl border border-border-warm bg-surface p-2 shadow-lg">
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

            <Link
              href="/cars"
              className={buttonClasses({
                variant: "primary",
                size: "sm",
                className: "hidden whitespace-nowrap rounded-full px-5 sm:inline-flex",
              })}
            >
              <span>{labels.bookNow}</span>
            </Link>

            {/* Mobile Drawer */}
            <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
              <Dialog.Trigger asChild>
                <button
                  type="button"
                  aria-label="Open menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-warm bg-canvas text-ink md:hidden cursor-pointer"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </Dialog.Trigger>

              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs" />
                <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[82vw] max-w-xs flex-col border-l border-border-warm bg-surface p-6 shadow-2xl focus:outline-none">
                  <div className="mb-6 flex items-center justify-between">
                    <Dialog.Title className="text-base font-bold text-ink">
                      {labels.brandName}
                    </Dialog.Title>
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label="Close menu"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-warm text-ink cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </Dialog.Close>
                  </div>
                  <Dialog.Description className="sr-only">
                    Navigation menu
                  </Dialog.Description>

                  <div className="flex-1 space-y-1.5">
                    <Link
                      href="/"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-ink hover:bg-surface-warm"
                    >
                      <CarFront className="h-4 w-4 text-secondary" />
                      <span>{locale === "bn" ? "রুট ম্যাপ" : "Route Map"}</span>
                    </Link>
                    <Link
                      href="/cars"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-ink hover:bg-surface-warm"
                    >
                      <CarFront className="h-4 w-4 text-primary" />
                      <span>{labels.cars}</span>
                    </Link>
                    {user && (
                      <Link
                        href="/bookings"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-ink hover:bg-surface-warm"
                      >
                        <CalendarCheck2 className="h-4 w-4 text-primary" />
                        <span>{labels.myBookings}</span>
                      </Link>
                    )}
                    {isStaffOrAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-secondary hover:bg-secondary-soft"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>{labels.admin}</span>
                      </Link>
                    )}
                    <Link
                      href="/terms"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-ink hover:bg-surface-warm"
                    >
                      <FileText className="h-4 w-4 text-ink-muted" />
                      <span>{labels.terms}</span>
                    </Link>
                  </div>

                  <div className="space-y-2.5 border-t border-border-warm pt-4">
                    {user ? (
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full rounded-xl bg-primary-soft px-4 py-2.5 text-sm font-semibold text-primary cursor-pointer"
                      >
                        {locale === "bn" ? "লগআউট" : "Sign out"} ({user.phone})
                      </button>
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
                      {labels.bookNow}
                    </Link>
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
        </div>
      </div>
    </header>
  );
}
