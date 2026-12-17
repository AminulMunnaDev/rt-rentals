import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { formatPaisa } from "@/lib/format";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";

export default async function PaymentResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    status?: string;
    bookingId?: string;
    bookingUuid?: string;
    tranId?: string;
    wallet?: string;
    amountPaisa?: string;
  }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const t = await getTranslations("paymentResult");

  const status =
    query.status === "failed" || query.status === "late"
      ? query.status
      : "success";
  const bookingId = query.bookingId ?? "DEMO-BK-1042";
  const tranId = query.tranId ?? "DEMO-BKASH-902184";
  const wallet = (query.wallet ?? "bkash").toUpperCase();
  const amountPaisa = Number(query.amountPaisa) || 450000;

  const config =
    status === "success"
      ? {
          icon: CheckCircle2,
          iconBg: "bg-secondary-soft text-secondary",
          badgeTone: "secondary" as const,
          statusText: "CONFIRMED",
          title: t("successTitle"),
          desc: t("successDesc"),
        }
      : status === "failed"
      ? {
          icon: XCircle,
          iconBg: "bg-primary-soft text-primary",
          badgeTone: "primary" as const,
          statusText: "PENDING_PAYMENT",
          title: t("failedTitle"),
          desc: t("failedDesc"),
        }
      : {
          icon: AlertTriangle,
          iconBg: "bg-accent text-ink",
          badgeTone: "accent" as const,
          statusText: "REVIEW_OR_REFUND",
          title: t("lateTitle"),
          desc: t("lateDesc"),
        };

  const Icon = config.icon;

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6 sm:py-16">
      <Card className="p-6 text-center sm:p-8">
        <span
          className={`mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-3xl ${config.iconBg}`}
        >
          <Icon className="h-8 w-8" aria-hidden="true" />
        </span>

        <div className="mb-3 flex justify-center">
          <Badge tone={config.badgeTone}>{config.statusText}</Badge>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {config.title}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
          {config.desc}
        </p>

        <dl className="mt-6 space-y-3 rounded-2xl border border-border-warm bg-surface-warm/70 p-4 text-left text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-ink-muted">{t("bookingId")}</dt>
            <dd className="font-mono font-bold text-ink">{bookingId}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-ink-muted">{t("tranId")}</dt>
            <dd className="font-mono font-semibold text-ink">{tranId}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-ink-muted">{t("gateway")}</dt>
            <dd className="font-semibold text-ink">{wallet}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-border-warm pt-3">
            <dt className="font-semibold text-ink-muted">{t("amountPaid")}</dt>
            <dd className="text-lg font-bold text-ink">
              {formatPaisa(amountPaisa, appLocale)}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          {status === "failed" ? (
            <Link
              href={`/checkout/${query.bookingUuid ?? bookingId.toLowerCase()}`}
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t("retryPayment")}</span>
            </Link>
          ) : (
            <Link
              href={query.bookingUuid ? "/bookings" : "/cars"}
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              <span>{query.bookingUuid ? "My Bookings" : t("browseMore")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
          <Link
            href="/"
            className={buttonClasses({ variant: "outline", size: "md" })}
          >
            {t("backHome")}
          </Link>
        </div>
      </Card>
    </div>
  );
}
