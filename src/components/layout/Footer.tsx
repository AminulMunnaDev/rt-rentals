import { Clock, PhoneCall } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function Footer() {
  const tBrand = await getTranslations("brand");
  const tNav = await getTranslations("nav");
  const tFooter = await getTranslations("footer");
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-border-warm bg-surface-warm/70">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-3 sm:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ink ring-1 ring-ink/10 shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo.png"
                alt={tBrand("name")}
                className="h-full w-full object-cover"
              />
            </span>
            <span className="text-lg font-bold text-ink">{tBrand("name")}</span>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-ink-muted">
            {tFooter("description")}
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-ink">{tFooter("quickLinks")}</h3>
          <ul className="space-y-2 text-sm text-ink-muted">
            <li>
              <Link href="/cars" className="hover:text-primary">
                {tNav("cars")}
              </Link>
            </li>
            <li>
              <Link href="/checkout/demo-bk-1042" className="hover:text-primary">
                {tNav("paymentDemo")}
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
          <h3 className="text-sm font-bold text-ink">{tFooter("support")}</h3>
          <ul className="space-y-2.5 text-sm text-ink-muted">
            <li className="flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-secondary" aria-hidden="true" />
              <span>+880 1700-000000</span>
            </li>
            <li className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>{tFooter("hours")}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border-warm/80 px-4 py-4 text-center text-xs text-ink-muted sm:px-6">
        {tFooter("copyright", { year })}
      </div>
    </footer>
  );
}
