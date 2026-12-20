import { ArrowRight, CarFront, Clock, MapPin, PhoneCall } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/Button";

export async function Footer() {
  const [tBrand, tNav, tFooter] = await Promise.all([
    getTranslations("brand"),
    getTranslations("nav"),
    getTranslations("footer"),
  ]);
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-border-warm bg-surface-warm/80">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        {/* Night-Highway Pre-Footer CTA Band */}
        <div className="relative mb-12 overflow-hidden rounded-[2rem] bg-ink p-6 text-white shadow-[0_20px_50px_-20px_rgba(27,31,42,0.5)] sm:p-8">
          <svg
            viewBox="0 0 600 180"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 bottom-0 h-full w-[340px] opacity-30"
          >
            <path
              d="M20 170 C 180 120, 320 40, 590 25"
              stroke="#FFC532"
              strokeWidth="3"
              strokeDasharray="12 10"
            />
            <path
              d="M0 178 C 170 148, 340 82, 600 64"
              stroke="#FF5A36"
              strokeWidth="3.5"
              strokeOpacity="0.7"
            />
          </svg>

          <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-accent">
                <CarFront className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                {tBrand("badge")}
              </span>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                {tBrand("tagline")}
              </h2>
              <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-bold text-white/75">
                <Link href="/cars?type=sedan" className="rounded-full bg-white/8 px-2.5 py-0.5 hover:bg-white/15 hover:text-white">
                  Sedan
                </Link>
                <Link href="/cars?type=crossover" className="rounded-full bg-white/8 px-2.5 py-0.5 hover:bg-white/15 hover:text-white">
                  Crossover
                </Link>
                <Link href="/cars?type=mpv" className="rounded-full bg-white/8 px-2.5 py-0.5 hover:bg-white/15 hover:text-white">
                  7-Seater MPV
                </Link>
                <Link href="/cars?type=suv" className="rounded-full bg-white/8 px-2.5 py-0.5 hover:bg-white/15 hover:text-white">
                  Executive SUV
                </Link>
              </div>
            </div>

            <Link
              href="/cars"
              className={buttonClasses({
                variant: "primary",
                size: "md",
                className: "shrink-0",
              })}
            >
              <span>{tNav("bookNow")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="highway-strip relative mt-6 h-[2.5px] w-full opacity-75" />
        </div>

        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3.5 sm:col-span-2">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-ink ring-1 ring-ink/10 shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo.png"
                  alt={tBrand("name")}
                  width={44}
                  height={44}
                  className="h-full w-full object-cover"
                />
              </span>
              <div>
                <span className="block text-lg font-bold text-ink">
                  {tBrand("name")}
                </span>
                <span className="block text-xs font-medium text-ink-muted">
                  Dhaka • Chattogram • Sylhet
                </span>
              </div>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-ink-muted">
              {tFooter("description")}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
              {tFooter("quickLinks")}
            </h3>
            <ul className="space-y-2.5 text-sm font-medium text-ink-muted">
              <li>
                <Link href="/cars" className="transition-colors hover:text-primary">
                  {tNav("cars")}
                </Link>
              </li>
              <li>
                <Link
                  href="/checkout/demo-bk-1042"
                  className="transition-colors hover:text-primary"
                >
                  {tNav("paymentDemo")}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition-colors hover:text-primary">
                  {tNav("terms")}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="transition-colors hover:text-primary">
                  {tNav("privacy")}
                </Link>
              </li>
              <li>
                <Link
                  href="/refund-policy"
                  className="transition-colors hover:text-primary"
                >
                  {tNav("refundPolicy")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
              {tFooter("support")}
            </h3>
            <ul className="space-y-3 text-sm text-ink-muted">
              <li className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-secondary-soft text-secondary">
                  <PhoneCall className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="font-semibold text-ink">+880 1700-000000</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>{tFooter("hours")}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-ink">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>Banani, Dhaka 1213</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-border-warm/80 px-4 py-4 text-center text-xs font-medium text-ink-muted sm:px-6">
        {tFooter("copyright", { year })}
      </div>
    </footer>
  );
}
