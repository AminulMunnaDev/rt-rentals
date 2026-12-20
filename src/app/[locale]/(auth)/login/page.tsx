import { CarFront, KeyRound, ShieldCheck } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { OtpLoginForm } from "@/components/auth/OtpLoginForm";
import { Badge } from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale as AppLocale);
  const tBrand = await getTranslations("brand");
  const tHero = await getTranslations("hero");

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="grid items-center gap-8 lg:grid-cols-12">
        {/* Automotive Brand Showroom Panel */}
        <div className="relative overflow-hidden rounded-[2rem] bg-ink p-6 text-white shadow-[0_24px_56px_-22px_rgba(27,31,42,0.5)] sm:p-8 lg:col-span-6">
          <Badge tone="accent" className="mb-4">
            <CarFront className="h-3.5 w-3.5" aria-hidden="true" />
            {tBrand("name")}
          </Badge>
          <h2 className="text-2xl font-bold leading-snug tracking-tight sm:text-3xl">
            {tBrand("tagline")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/75">
            {tHero("trust1")} • {tHero("trust2")}
          </p>

          <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-surface-warm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/car-suv.jpg"
              alt="RT Rentals Executive Fleet"
              width={640}
              height={400}
              className="aspect-[16/10] w-full object-cover"
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-3 text-xs font-semibold text-white/80">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-secondary" />
              Verified Fleet & Drivers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="h-4 w-4 text-accent" />
              Self-Drive & Chauffeur
            </span>
          </div>
          <div className="highway-strip mt-5 h-[2px] w-full opacity-75" />
        </div>

        {/* OTP Login Card */}
        <div className="lg:col-span-6">
          <OtpLoginForm redirectTo={query.next} />
        </div>
      </div>
    </div>
  );
}
