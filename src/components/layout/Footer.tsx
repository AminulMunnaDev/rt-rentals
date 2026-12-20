import { Clock, MapPin, PhoneCall } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function Footer() {
  const [tBrand, tNav, tFooter] = await Promise.all([
    getTranslations("brand"),
    getTranslations("nav"),
    getTranslations("footer"),
  ]);
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-border-warm bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
        <div className="space-y-3 sm:col-span-2">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 overflow-hidden rounded-2xl bg-ink ring-1 ring-ink/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo.png"
                alt={tBrand("name")}
                width={40}
                height={40}
                className="h-full w-full object-cover"
              />
            </span>
            <span className="text-lg font-bold text-ink">{tBrand("name")}</span>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
            {tFooter("description")}
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
            {tFooter("quickLinks")}
          </h3>
          <ul className="space-y-2.5 text-sm font-medium text-ink-muted">
            <li>
              <Link href="/cars" className="hover:text-primary">
                {tNav("cars")}
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-primary">
                {tNav("terms")}
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-primary">
                {tNav("privacy")}
              </Link>
            </li>
            <li>
              <Link href="/refund-policy" className="hover:text-primary">
                {tNav("refundPolicy")}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
            {tFooter("support")}
          </h3>
          <ul className="space-y-2.5 text-sm text-ink-muted">
            <li className="flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-primary" aria-hidden="true" />
              <span className="font-semibold text-ink">+880 1700-000000</span>
            </li>
            <li className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
              <span>{tFooter("hours")}</span>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
              <span>Banani, Dhaka</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border-warm px-5 py-4 text-center text-xs text-ink-muted">
        {tFooter("copyright", { year })}
      </div>
    </footer>
  );
}
