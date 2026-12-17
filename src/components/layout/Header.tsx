import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { buttonClasses } from "@/components/ui/Button";
import { LanguageSwitcher } from "./LanguageSwitcher";

export async function Header() {
  const [tBrand, tNav, user] = await Promise.all([
    getTranslations("brand"),
    getTranslations("nav"),
    getCurrentUser(),
  ]);

  const isStaffOrAdmin = user?.role === "admin" || user?.role === "staff";

  return (
    <header className="sticky top-0 z-40 border-b border-border-warm/90 bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-ink ring-1 ring-ink/10 shadow-[0_6px_16px_-6px_rgba(27,31,42,0.35)] transition-transform duration-200 group-hover:scale-105 sm:h-11 sm:w-11">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo.png"
              alt={tBrand("name")}
              className="h-full w-full object-cover"
            />
          </span>
          <div className="leading-tight">
            <span className="block text-lg font-bold tracking-tight text-ink">
              {tBrand("name")}
            </span>
            <span className="hidden text-xs font-medium text-ink-muted sm:block">
              {tBrand("badge")}
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 md:flex"
        >
          <Link
            href="/cars"
            className="rounded-xl px-3.5 py-2 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
          >
            {tNav("cars")}
          </Link>
          <Link
            href="/#routes"
            className="rounded-xl px-3.5 py-2 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
          >
            {tNav("routes")}
          </Link>
          <Link
            href="/checkout/demo-bk-1042"
            className="rounded-xl px-3.5 py-2 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
          >
            {tNav("paymentDemo")}
          </Link>
          <Link
            href="/terms"
            className="rounded-xl px-3.5 py-2 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
          >
            {tNav("terms")}
          </Link>
          {user && (
            <Link
              href="/bookings"
              className="rounded-xl px-3.5 py-2 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
            >
              {tNav("myBookings")}
            </Link>
          )}
          {isStaffOrAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl bg-secondary-soft px-3.5 py-2 text-sm font-bold text-secondary transition-colors hover:bg-secondary hover:text-white"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {tNav("admin")}
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <Suspense
            fallback={
              <span className="inline-flex min-h-10 w-20 items-center justify-center rounded-full border border-border-warm bg-surface text-xs text-ink-muted">
                ...
              </span>
            }
          >
            <LanguageSwitcher />
          </Suspense>

          {!user ? (
            <Link
              href="/login"
              className={buttonClasses({
                variant: "outline",
                size: "sm",
                className: "hidden sm:inline-flex",
              })}
            >
              {tNav("login")}
            </Link>
          ) : isStaffOrAdmin ? (
            <Link
              href="/admin"
              className={buttonClasses({
                variant: "secondary",
                size: "sm",
                className: "hidden sm:inline-flex md:hidden",
              })}
            >
              {tNav("admin")}
            </Link>
          ) : null}

          <Link
            href="/cars"
            className={buttonClasses({
              variant: "primary",
              size: "sm",
              className: "hidden sm:inline-flex",
            })}
          >
            {tNav("bookNow")}
          </Link>
        </div>
      </div>

      {/* Compact mobile quick-nav row for 360px ergonomics */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-t border-border-warm/60 px-4 py-2 md:hidden">
        <Link
          href="/cars"
          className="shrink-0 rounded-full bg-surface-warm px-3 py-1 text-xs font-semibold text-ink"
        >
          {tNav("cars")}
        </Link>
        <Link
          href="/checkout/demo-bk-1042"
          className="shrink-0 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-ink"
        >
          {tNav("paymentDemo")}
        </Link>
        <Link
          href={isStaffOrAdmin ? "/admin" : "/login"}
          className="shrink-0 rounded-full bg-secondary-soft px-3 py-1 text-xs font-semibold text-secondary"
        >
          {isStaffOrAdmin ? tNav("admin") : tNav("login")}
        </Link>
        {user && (
          <Link
            href="/bookings"
            className="shrink-0 rounded-full bg-surface-warm px-3 py-1 text-xs font-semibold text-ink"
          >
            {tNav("myBookings")}
          </Link>
        )}
        <Link
          href="/terms"
          className="shrink-0 rounded-full bg-surface-warm px-3 py-1 text-xs font-semibold text-ink-muted"
        >
          {tNav("terms")}
        </Link>
      </div>
    </header>
  );
}
