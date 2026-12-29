"use client";

import * as React from "react";
import { KeyRound, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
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
      toast.success("OTP sent");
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
        redirectTo || (role === "admin" || role === "staff" ? "/admin" : "/");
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
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          <span>{t("badge")}</span>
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
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
              <Smartphone className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.5} aria-hidden="true" />
              <span>{t("phoneLabel")}</span>
            </span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XXXXXXXX"
              required
              className="h-12 w-full rounded-lg border border-border-warm bg-surface px-4 text-base font-medium tabular-nums text-ink focus:border-primary focus:outline-none"
            />
          </label>

          {error && (
            <p className="rounded-xl bg-primary-soft px-3.5 py-2.5 text-xs font-medium text-primary-text">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" disabled={busy} className="w-full">
            {busy ? t("sending") : t("sendOtp")}
          </Button>

          <div className="rounded-xl bg-surface-warm p-4 text-xs text-ink-muted">
            <p className="font-semibold text-ink">{t("devHintTitle")}</p>
            <p className="mt-1 leading-relaxed">{t("devHintBody")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPhone("01700000000")}
                className="cursor-pointer rounded-lg border border-border-strong bg-surface px-3 py-1.5 font-medium tabular-nums text-ink transition-colors duration-150 hover:border-primary"
              >
                Admin: 01700000000
              </button>
              <button
                type="button"
                onClick={() => setPhone("01700000001")}
                className="cursor-pointer rounded-lg border border-border-strong bg-surface px-3 py-1.5 font-medium tabular-nums text-ink transition-colors duration-150 hover:border-secondary"
              >
                Staff: 01700000001
              </button>
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4">
          {devOtp && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-accent-soft px-4 py-3 text-sm font-medium text-ink">
              <span className="flex items-center gap-1.5 text-accent">
                <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                <span>{t("devOtpLabel")}</span>
              </span>
              <span className="rounded-lg bg-surface px-3 py-1 font-mono text-base font-bold tracking-widest text-ink">
                {devOtp}
              </span>
            </div>
          )}

          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
              <KeyRound className="h-3.5 w-3.5 text-secondary" strokeWidth={1.5} aria-hidden="true" />
              <span>{t("otpLabel")}</span>
            </span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              required
              className="h-12 w-full rounded-lg border border-border-warm bg-surface px-4 text-center font-mono text-xl font-bold tracking-[0.35em] text-ink focus:border-primary focus:outline-none"
            />
          </label>

          {error && (
            <p className="rounded-xl bg-primary-soft px-3.5 py-2.5 text-xs font-medium text-primary-text">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" disabled={busy} className="w-full">
            {busy ? t("verifying") : t("verifyAndLogin")}
          </Button>

          <button
            type="button"
            onClick={() => {
              setStep("phone");
              setError(null);
            }}
            className="w-full cursor-pointer text-center text-xs font-medium text-ink-muted transition-colors duration-150 hover:text-ink"
          >
            {t("changePhone")}
          </button>
        </form>
      )}
    </Card>
  );
}
