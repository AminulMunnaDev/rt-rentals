"use client";

import { Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

export function LanguageSwitcher() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("nav");
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const nextLocale: AppLocale = locale === "en" ? "bn" : "en";

  function handleSwitch() {
    const query = searchParams.toString();
    const target = query ? `${pathname}?${query}` : pathname;
    router.replace(target, { locale: nextLocale });
  }

  return (
    <button
      type="button"
      onClick={handleSwitch}
      aria-label={`Switch language to ${nextLocale === "bn" ? "Bangla" : "English"}`}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border-warm bg-surface px-3.5 text-sm font-semibold text-ink shadow-[0_1px_2px_rgba(27,31,42,0.04)] transition-all hover:border-primary/40 hover:bg-primary-soft/50 active:scale-[0.98] cursor-pointer"
    >
      <Globe className="h-4 w-4 text-primary" aria-hidden="true" />
      <span>{t("switchLanguage")}</span>
    </button>
  );
}
