import { Clock, Mail, MapPin, PhoneCall } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

const PICKUP_HUBS = [
  {
    name: "Hazrat Shahjalal International Airport (DAC)",
    detail: "Terminal 1 and 2 arrival pickup",
  },
  {
    name: "Banani and Gulshan Dispatch Hub",
    detail: "Road 11, Banani, Dhaka 1213",
  },
  {
    name: "Uttara Sector 7 and Mirpur",
    detail: "North Dhaka dispatch coverage",
  },
  {
    name: "Intercity Highway Corridors",
    detail: "Chattogram, Sylhet, Kishoreganj, and nationwide",
  },
];

export async function Footer() {
  const [tBrand, tNav, tFooter] = await Promise.all([
    getTranslations("brand"),
    getTranslations("nav"),
    getTranslations("footer"),
  ]);
  const year = new Date().getFullYear();

  return (
    <footer
      id="locations"
      className="mt-20 border-t-2 border-primary bg-charcoal text-charcoal-ink"
    >
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="space-y-4 lg:col-span-4">
            <Link
              href="/"
              aria-label={`${tBrand("name")} home`}
              className="inline-flex items-center gap-3"
            >
              <span className="flex h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-charcoal-rule bg-charcoal-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo.png"
                  alt=""
                  width={36}
                  height={36}
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight text-charcoal-ink">
                {tBrand("name")}
              </span>
            </Link>

            <p className="text-sm font-medium text-charcoal-ink">
              {tBrand("tagline")}
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-charcoal-muted">
              {tFooter("description")}
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-4 lg:col-span-2">
            <h2 className="text-sm font-semibold text-charcoal-ink">
              {tFooter("quickLinks")}
            </h2>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  href="/cars"
                  className="text-charcoal-muted transition-colors duration-150 hover:text-charcoal-ink"
                >
                  {tNav("cars")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#pricing"
                  className="text-charcoal-muted transition-colors duration-150 hover:text-charcoal-ink"
                >
                  Pricing
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="text-charcoal-muted transition-colors duration-150 hover:text-charcoal-ink"
                >
                  {tNav("terms")}
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="text-charcoal-muted transition-colors duration-150 hover:text-charcoal-ink"
                >
                  {tNav("privacy")}
                </Link>
              </li>
              <li>
                <Link
                  href="/refund-policy"
                  className="text-charcoal-muted transition-colors duration-150 hover:text-charcoal-ink"
                >
                  {tNav("refundPolicy")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Pickup Hubs */}
          <div className="space-y-4 lg:col-span-3">
            <h2 className="text-sm font-semibold text-charcoal-ink">
              Pickup hubs
            </h2>
            <ul className="space-y-3 text-sm">
              {PICKUP_HUBS.map((hub) => (
                <li key={hub.name} className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-charcoal-muted"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium text-charcoal-ink">{hub.name}</p>
                    <p className="text-xs text-charcoal-muted">{hub.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Dispatch */}
          <div className="space-y-4 lg:col-span-3">
            <h2 className="text-sm font-semibold text-charcoal-ink">
              {tFooter("support")}
            </h2>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2.5">
                <PhoneCall
                  className="h-4 w-4 shrink-0 text-primary"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <a
                  href="tel:+8801700000000"
                  className="font-medium tabular-nums text-charcoal-ink transition-colors duration-150 hover:text-primary"
                >
                  +880 1700-000000
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail
                  className="h-4 w-4 shrink-0 text-charcoal-muted"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <a
                  href="mailto:dispatch@rtrental.com.bd"
                  className="text-charcoal-muted transition-colors duration-150 hover:text-charcoal-ink"
                >
                  dispatch@rtrental.com.bd
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock
                  className="h-4 w-4 shrink-0 text-charcoal-muted"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="text-charcoal-muted">{tFooter("hours")}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-charcoal-muted"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="text-charcoal-muted">
                  House 24, Road 11, Banani, Dhaka 1213
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-charcoal-rule">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-6 py-5 text-xs text-charcoal-muted sm:flex-row lg:px-8">
          <p>{tFooter("copyright", { year })}</p>
          <p>Chauffeur-driven private fleet across Bangladesh</p>
        </div>
      </div>
    </footer>
  );
}
