"use client";

import * as React from "react";
import { ArrowRight, KeyRound, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export function OtpLoginForm({ redirectTo }: { redirectTo?: string }) {
  const t = useTranslations("auth");
  const router = useRouter();

  const [step, setStep] = React.useState<"phone" | "verify">("phone");
  const [phone, setPhone] = React.useState("01700000000");
  const [code, setCode] = React.useState("");
  const [devOtp, setDevOtp] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error ?? t("genericError");
        setError(msg);
        toast.error(msg);
        return;
      }
      setDevOtp(data.devOtp ?? null);
      if (data.devOtp) {
        setCode(data.devOtp);
      }
      toast.success("OTP sent!");
      setStep("verify");
    } catch {
      setError(t("genericError"));
      toast.error(t("genericError"));
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error ?? t("genericError");
        setError(msg);
        toast.error(msg);
        return;
      }

      toast.success(`Signed in as ${data.user?.role ?? "customer"}`);
      const role = data.user?.role;
      const target =
        redirectTo ||
        (role === "admin" || role === "staff" ? "/admin" : "/");
      router.push(target);
      router.refresh();
    } catch {
      setError(t("genericError"));
      toast.error(t("genericError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mx-auto max-w-md p-6 sm:p-8">
      <div className="mb-6">
        <Badge tone="secondary" className="mb-3">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {t("badge")}
        </Badge>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          {step === "phone" ? t("title") : t("verifyTitle")}
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          {step === "phone" ? t("subtitle") : t("verifySubtitle", { phone })}
        </p>
      </div>

      {step === "phone" ? (
        <form onSubmit={handleSendOtp} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
              <Smartphone className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {t("phoneLabel")}
            </span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XXXXXXXX"
              required
              className="h-12 w-full rounded-2xl border border-border-warm bg-canvas px-4 text-base font-semibold text-ink focus:border-primary focus:bg-surface focus:outline-none"
            />
          </label>

          {error && (
            <p className="rounded-2xl border border-primary/30 bg-primary-soft px-3.5 py-2.5 text-xs font-semibold text-primary">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" disabled={busy} className="w-full">
            <span>{busy ? t("sending") : t("sendOtp")}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>

          <div className="rounded-2xl border border-border-warm bg-surface-warm/80 p-3.5 text-xs text-ink-muted">
            <p className="font-bold text-ink">{t("devHintTitle")}</p>
            <p className="mt-1 leading-relaxed">{t("devHintBody")}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPhone("01700000000")}
                className="rounded-full border border-border-warm bg-surface px-3 py-1 font-semibold text-ink hover:border-primary/40 cursor-pointer"
              >
                Admin: 01700000000
              </button>
              <button
                type="button"
                onClick={() => setPhone("01700000001")}
                className="rounded-full border border-border-warm bg-surface px-3 py-1 font-semibold text-ink hover:border-secondary/40 cursor-pointer"
              >
                Staff: 01700000001
              </button>
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4">
          {devOtp && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-accent/60 bg-accent-soft px-4 py-3 text-sm font-semibold text-ink">
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {t("devOtpLabel")}
              </span>
              <span className="rounded-xl bg-surface px-3 py-1 font-mono text-base font-bold tracking-widest">
                {devOtp}
              </span>
            </div>
          )}

          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
              <KeyRound className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
              {t("otpLabel")}
            </span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              required
              className="h-12 w-full rounded-2xl border border-border-warm bg-canvas px-4 text-center font-mono text-xl font-bold tracking-[0.35em] text-ink focus:border-primary focus:bg-surface focus:outline-none"
            />
          </label>

          {error && (
            <p className="rounded-2xl border border-primary/30 bg-primary-soft px-3.5 py-2.5 text-xs font-semibold text-primary">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" disabled={busy} className="w-full">
            <span>{busy ? t("verifying") : t("verifyAndLogin")}</span>
          </Button>

          <button
            type="button"
            onClick={() => {
              setStep("phone");
              setError(null);
            }}
            className="w-full text-center text-xs font-semibold text-ink-muted hover:text-primary cursor-pointer"
          >
            {t("changePhone")}
          </button>
        </form>
      )}
    </Card>
  );
}
