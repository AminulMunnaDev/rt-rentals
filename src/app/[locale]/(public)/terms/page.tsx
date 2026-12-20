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
    <div className="mx-auto max-w-4xl space-y-8 px-5 py-10 sm:px-8 sm:py-14">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">
          {t("eyebrow")}
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-4xl">
          {t("title")}
        </h1>
        <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
          {t("subtitle")}
        </p>
      </div>

      <div className="space-y-4">
        {sections.map((section) => (
          <Card key={section.title} className="p-6 sm:p-7">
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
