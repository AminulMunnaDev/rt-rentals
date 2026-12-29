import { getTranslations, setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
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
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-6 py-12 lg:px-8 lg:py-16">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {t("title")}
        </h1>
        <p className="text-base leading-relaxed text-ink-muted">
          {t("subtitle")}
        </p>
      </div>

      <div className="space-y-4">
        {sections.map((section) => (
          <Card key={section.title} className="p-6">
            <h2 className="text-lg font-semibold text-ink">{section.title}</h2>
            <p className="mt-2 text-base leading-[1.7] text-ink-muted">
              {section.body}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
