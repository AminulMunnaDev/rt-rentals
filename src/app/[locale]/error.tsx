"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function LocaleErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("errors");

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6 sm:py-24">
      <Card className="p-8 text-center">
        <span className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          {t("errorTitle")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {t("errorDesc")}
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Button type="button" onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t("tryAgain")}</span>
          </Button>
          <Link
            href="/"
            className={buttonClasses({ variant: "outline", size: "md" })}
          >
            {t("goHome")}
          </Link>
        </div>
      </Card>
    </div>
  );
}
