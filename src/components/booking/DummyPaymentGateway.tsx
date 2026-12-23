"use client";

import * as React from "react";
import {
  AlertCircle,
  CarFront,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { formatCountdown, formatPaisa } from "@/lib/format";
import { dummyPaymentSchema } from "@/server/validators/booking";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

type WalletId = "bkash" | "nagad" | "rocket";

const TOTAL_HOLD_SECONDS = 15 * 60;

interface DummyPaymentGatewayProps {
  bookingId: string;
  bookingCode: string;
  isLiveBooking?: boolean;
  stripeEnabled?: boolean;
  stripeCancelled?: boolean;
  holdExpiresAtIso?: string;
  initialContactPhone?: string;
  initialPickupAddress?: string;
  carName: string;
  driverName?: string;
  driverPhone?: string;
  routeName: string;
  modeLabel: string;
  pickupSummary: string;
  pricePaisa: number;
}

const WALLETS: {
  id: WalletId;
  name: string;
  nameBn: string;
  dotColor: string;
  tintClass: string;
}[] = [
  {
    id: "bkash",
    name: "bKash",
    nameBn: "বিকাশ",
    dotColor: "#E2136E",
    tintClass: "border-[#E2136E]/50 bg-[#FFF0F6]",
  },
  {
    id: "nagad",
    name: "Nagad",
    nameBn: "নগদ",
    dotColor: "#F6921E",
    tintClass: "border-[#F6921E]/50 bg-[#FFF7EC]",
  },
  {
    id: "rocket",
    name: "Rocket",
    nameBn: "রকেট",
    dotColor: "#8C3494",
    tintClass: "border-[#8C3494]/50 bg-[#FBF2FC]",
  },
];

export function DummyPaymentGateway({
  bookingId,
  bookingCode,
  isLiveBooking = false,
  stripeEnabled = false,
  stripeCancelled = false,
  holdExpiresAtIso,
  initialContactPhone = "01711000000",
  initialPickupAddress = "House 24, Road 11, Banani, Dhaka",
  carName,
  driverName,
  driverPhone,
  routeName,
  modeLabel,
  pickupSummary,
  pricePaisa,
}: DummyPaymentGatewayProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("checkout");
  const router = useRouter();

  const [secondsLeft, setSecondsLeft] = React.useState(TOTAL_HOLD_SECONDS);
  const [pickupAddress, setPickupAddress] = React.useState(
    initialPickupAddress || "House 24, Road 11, Banani, Dhaka"
  );
  const [contactPhone, setContactPhone] = React.useState(initialContactPhone);
  const [wallet, setWallet] = React.useState<WalletId>("bkash");
  const [walletNumber, setWalletNumber] = React.useState(initialContactPhone);
  const [walletPin, setWalletPin] = React.useState("12345");
  const [acceptedTerms, setAcceptedTerms] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [isStripeRedirecting, setIsStripeRedirecting] = React.useState(false);

  React.useEffect(() => {
    const sync = () => {
      if (holdExpiresAtIso) {
        const remaining = Math.max(
          0,
          Math.floor((new Date(holdExpiresAtIso).getTime() - Date.now()) / 1000)
        );
        setSecondsLeft(remaining);
      } else {
        setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      }
    };

    const immediate = holdExpiresAtIso ? window.setTimeout(sync, 0) : null;
    const timer = window.setInterval(sync, 1000);
    return () => {
      if (immediate !== null) window.clearTimeout(immediate);
      window.clearInterval(timer);
    };
  }, [holdExpiresAtIso]);

  const progressPct = Math.min(
    100,
    Math.max(0, (secondsLeft / TOTAL_HOLD_SECONDS) * 100)
  );
  const timerUrgency =
    secondsLeft <= 120 ? "critical" : secondsLeft <= 300 ? "warning" : "calm";

  async function handleStripeCheckout() {
    setError(null);
    if (pickupAddress.trim().length < 6 || !/^(\+?88)?01[3-9]\d{8}$/.test(contactPhone.trim()) || !acceptedTerms) {
      const msg = t("validationError");
      setError(msg);
      toast.error(msg);
      return;
    }

    setIsStripeRedirecting(true);
    try {
      const res = await fetch("/api/payments/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId,
          pickupAddress: pickupAddress.trim(),
          contactPhone: contactPhone.trim(),
          locale,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        const msg = data.error ?? "Could not start Stripe checkout.";
        setError(msg);
        toast.error(msg);
        setIsStripeRedirecting(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      const msg = "Network error connecting to Stripe checkout.";
      setError(msg);
      toast.error(msg);
      setIsStripeRedirecting(false);
    }
  }

  async function simulateOutcome(outcome: "success" | "failed" | "late") {
    setError(null);
    const parsed = dummyPaymentSchema.safeParse({
      pickupAddress,
      contactPhone,
      wallet,
      walletNumber,
      walletPin,
      acceptedTerms,
    });

    if (!parsed.success) {
      const msg = t("validationError");
      setError(msg);
      toast.error(msg);
      return;
    }

    setIsProcessing(true);

    if (isLiveBooking) {
      try {
        const res = await fetch("/api/payments/demo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookingId,
            wallet,
            outcome,
            pickupAddress,
            contactPhone,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          const msg = data.error ?? "Payment failed to process.";
          setError(msg);
          toast.error(msg);
          setIsProcessing(false);
          return;
        }
        if (data.resultStatus === "success") {
          toast.success("Booking confirmed!");
        }
        const params = new URLSearchParams({
          status: data.resultStatus,
          bookingId: data.bookingCode,
          bookingUuid: bookingId,
          tranId: data.tranId,
          wallet,
          amountPaisa: String(data.amountPaisa),
        });
        router.push(`/payment-result?${params.toString()}`);
        return;
      } catch {
        setError("Network error contacting payment server.");
        toast.error("Network error contacting payment server.");
        setIsProcessing(false);
        return;
      }
    }

    const tranId = `DEMO-${wallet.toUpperCase()}-${Date.now().toString().slice(-6)}`;
    window.setTimeout(() => {
      const params = new URLSearchParams({
        status: outcome,
        bookingId: bookingCode,
        tranId,
        wallet,
        amountPaisa: String(pricePaisa),
      });
      router.push(`/payment-result?${params.toString()}`);
    }, 600);
  }

  return (
    <div className="space-y-6">
      {/* Clean Minimal 3-Step Checkout Progress */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border-warm bg-surface p-2 text-center text-xs font-semibold">
        <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-secondary-soft px-2 py-2 text-secondary">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>1. Car Locked</span>
        </div>
        <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink px-2 py-2 text-white">
          <CarFront className="h-3.5 w-3.5 shrink-0" />
          <span>2. Payment</span>
        </div>
        <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-warm px-2 py-2 text-ink-muted">
          <span>3. Confirmed</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Hold Timer with Animated Progress Track */}
          <div
            className={cn(
              "overflow-hidden rounded-3xl border",
              timerUrgency === "critical"
                ? "border-primary/40 bg-primary-soft text-primary"
                : timerUrgency === "warning"
                ? "border-accent/70 bg-accent-soft text-ink"
                : "border-secondary/30 bg-secondary-soft/75 text-ink"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
              <div className="flex items-center gap-2.5 text-sm font-bold">
                <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{secondsLeft > 0 ? t("holdActive") : t("holdExpired")}</span>
              </div>
              <span className="rounded-xl bg-surface px-3.5 py-1 text-base font-bold tabular-nums text-ink shadow-xs">
                {formatCountdown(secondsLeft, locale)}
              </span>
            </div>
            <div className="h-1.5 w-full bg-ink/8">
              <div
                className={cn(
                  "h-full transition-all duration-1000 ease-linear",
                  timerUrgency === "critical"
                    ? "bg-primary"
                    : timerUrgency === "warning"
                    ? "bg-accent"
                    : "bg-secondary"
                )}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <Card className="p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-ink-muted">
                  {t("pickupAddressLabel")}
                </span>
                <input
                  type="text"
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  placeholder={t("pickupAddressPlaceholder")}
                  className="h-12 w-full rounded-2xl border border-border-warm bg-canvas px-4 text-sm font-medium text-ink focus:border-primary focus:bg-surface focus:outline-none"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-ink-muted">
                  {t("contactPhoneLabel")}
                </span>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="h-12 w-full rounded-2xl border border-border-warm bg-canvas px-4 text-sm font-medium text-ink focus:border-primary focus:bg-surface focus:outline-none"
                />
              </label>
            </div>
          </Card>

          {stripeCancelled && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-accent/70 bg-accent-soft px-4 py-3 text-sm font-medium text-ink">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                Stripe payment was cancelled. Your 15-minute slot hold is still active — you can retry anytime below.
              </span>
            </div>
          )}

          {stripeEnabled && isLiveBooking && (
            <Card className="border-secondary/30 p-5 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
                  <CreditCard className="h-5 w-5 text-secondary" aria-hidden="true" />
                  <span>Pay with Card (Stripe)</span>
                </h2>
                <Badge tone="secondary">Stripe Sandbox</Badge>
              </div>
              <p className="mb-4 text-xs leading-relaxed text-ink-muted">
                Pay securely on Stripe Hosted Checkout in BDT. Use test card{" "}
                <span className="font-mono font-bold text-ink">4242 4242 4242 4242</span>{" "}
                with any future expiry and 3-digit CVC.
              </p>
              <Button
                type="button"
                size="lg"
                variant="secondary"
                disabled={isStripeRedirecting || isProcessing || secondsLeft <= 0}
                onClick={handleStripeCheckout}
                className="w-full"
              >
                {isStripeRedirecting ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <CreditCard className="h-5 w-5" aria-hidden="true" />
                )}
                <span>
                  {isStripeRedirecting
                    ? "Redirecting to Stripe..."
                    : `Pay ${formatPaisa(pricePaisa, locale)} with Stripe`}
                </span>
              </Button>
            </Card>
          )}

          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
                <Smartphone className="h-5 w-5 text-primary" aria-hidden="true" />
                {t("walletTitle")}
              </h2>
              <Badge tone={isLiveBooking ? "secondary" : "accent"}>
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {isLiveBooking ? "PostgreSQL Hold Active" : t("eyebrow")}
              </Badge>
            </div>

            <div className="mb-5 grid grid-cols-3 gap-2.5 sm:gap-3">
              {WALLETS.map((item) => {
                const selected = wallet === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setWallet(item.id)}
                    className={cn(
                      "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl border p-3 text-sm font-bold transition-all cursor-pointer",
                      selected
                        ? cn(item.tintClass, "ring-2 ring-ink/15 shadow-xs")
                        : "border-border-warm bg-canvas text-ink-muted hover:bg-surface-warm hover:text-ink"
                    )}
                  >
                    <span className="flex items-center gap-1.5 text-ink">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.dotColor }}
                      />
                      {locale === "bn" ? item.nameBn : item.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink-muted">
                  {t("walletNumberLabel")}
                </span>
                <input
                  type="tel"
                  value={walletNumber}
                  onChange={(e) => setWalletNumber(e.target.value)}
                  className="h-12 w-full rounded-2xl border border-border-warm bg-canvas px-4 text-sm font-medium text-ink focus:border-primary focus:bg-surface focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink-muted">
                  {t("walletPinLabel")}
                </span>
                <input
                  type="password"
                  value={walletPin}
                  onChange={(e) => setWalletPin(e.target.value)}
                  maxLength={6}
                  className="h-12 w-full rounded-2xl border border-border-warm bg-canvas px-4 text-sm font-medium tracking-widest text-ink focus:border-primary focus:bg-surface focus:outline-none"
                />
              </label>
            </div>

            <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-ink-muted">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-border-warm accent-primary"
              />
              <span>{t("acceptTerms")}</span>
            </label>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-2xl border border-primary/30 bg-primary-soft px-4 py-3 text-sm font-medium text-primary">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-6 space-y-2.5">
              <Button
                type="button"
                size="lg"
                disabled={isProcessing}
                onClick={() => simulateOutcome("success")}
                className="w-full"
              >
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <span>{isProcessing ? t("processing") : t("paySuccess")}</span>
              </Button>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isProcessing}
                  onClick={() => simulateOutcome("failed")}
                  className="w-full"
                >
                  {t("payFail")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isProcessing}
                  onClick={() => simulateOutcome("late")}
                  className="w-full border border-dashed border-border-warm"
                >
                  {t("payLate")}
                </Button>
              </div>
            </div>

            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-surface-warm p-3 text-xs leading-relaxed text-ink-muted">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" aria-hidden="true" />
              <span>{t("demoNotice")}</span>
            </p>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card className="p-5 sm:sticky sm:top-24 sm:p-6">
            <h2 className="mb-4 text-lg font-bold text-ink">{t("summaryTitle")}</h2>

            <dl className="space-y-3 text-sm">
              <div className="flex items-start justify-between gap-4">
                <dt className="text-ink-muted">{t("bookingRef")}</dt>
                <dd className="font-mono font-semibold text-ink">{bookingCode}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-ink-muted">{t("vehicle")}</dt>
                <dd className="text-right font-semibold text-ink">{carName}</dd>
              </div>
              {driverName && (
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-muted">Assigned Driver</dt>
                  <dd className="text-right font-semibold text-ink">
                    {driverName}
                    {driverPhone ? ` (${driverPhone})` : ""}
                  </dd>
                </div>
              )}
              <div className="flex items-start justify-between gap-4">
                <dt className="text-ink-muted">{t("route")}</dt>
                <dd className="text-right font-semibold text-ink">{routeName}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-ink-muted">{t("mode")}</dt>
                <dd className="font-semibold text-secondary">{modeLabel}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-ink-muted">{t("pickup")}</dt>
                <dd className="text-right font-semibold text-ink">{pickupSummary}</dd>
              </div>
            </dl>

            <div className="mt-5 flex items-center justify-between border-t border-border-warm pt-4">
              <span className="text-sm font-semibold text-ink-muted">
                {t("payableNow")}
              </span>
              <span className="text-3xl font-bold tabular-nums tracking-tight text-ink">
                {formatPaisa(pricePaisa, locale)}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-secondary-soft px-3.5 py-2.5 text-xs font-semibold text-secondary">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{modeLabel}</span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
