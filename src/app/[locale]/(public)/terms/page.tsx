import { getTranslations, setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { PageCarBanner } from "@/components/automotive/CarMotifs";
import { Card } from "@/components/ui/Card";

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as AppLocale);

  const t = await getTranslations("termsPage");

  const sections = [
    { title: t("sections.limitsTitle"), body: t("sections.limitsBody") },
    { title: t("sections.fuelTitle"), body: t("sections.fuelBody") },
    { title: t("sections.cancelTitle"), body: t("sections.cancelBody") },
    { title: t("sections.selfDriveTitle"), body: t("sections.selfDriveBody") },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <PageCarBanner
        eyebrow={t("eyebrow")}
        eyebrowTone="secondary"
        title={t("title")}
        subtitle={t("subtitle")}
      />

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
