import { ShieldCheck } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as AppLocale);
  const t = await getTranslations("privacyPage");

  const sections = [
    { title: t("s1Title"), body: t("s1Body") },
    { title: t("s2Title"), body: t("s2Body") },
    { title: t("s3Title"), body: t("s3Body") },
    { title: t("s4Title"), body: t("s4Body") },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8">
        <Badge tone="secondary" className="mb-2.5">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {t("eyebrow")}
        </Badge>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
          {t("subtitle")}
        </p>
      </div>

      <div className="space-y-4">
        {sections.map((section) => (
          <Card key={section.title} className="p-5 sm:p-6">
            <h2 className="text-lg font-bold text-ink">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
              {section.body}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
