import { Compass } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Card } from "@/components/ui/Card";
import { buttonClasses } from "@/components/ui/Button";

export default async function NotFoundPage() {
  const t = await getTranslations("errors");

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6 sm:py-24">
      <Card className="p-8 text-center">
        <span className="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-primary-soft text-primary">
          <Compass className="h-8 w-8" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {t("notFoundTitle")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {t("notFoundDesc")}
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className={buttonClasses({ variant: "primary", size: "md" })}
          >
            {t("goHome")}
          </Link>
          <Link
            href="/cars"
            className={buttonClasses({ variant: "outline", size: "md" })}
          >
            {t("browseCars")}
          </Link>
        </div>
      </Card>
    </div>
  );
}
