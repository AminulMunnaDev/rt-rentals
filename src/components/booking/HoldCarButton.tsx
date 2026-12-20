"use client";

import * as React from "react";
import { AlertCircle, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";

interface HoldCarButtonProps {
  carSlug: string;
  fromName: string;
  toName: string;
  distanceKm: number;
  durationMinutes: number;
  date: string;
  time: string;
  label: string;
  size?: "md" | "lg";
  className?: string;
}

export function HoldCarButton({
  carSlug,
  fromName,
  toName,
  distanceKm,
  durationMinutes,
  date,
  time,
  label,
  size = "lg",
  className,
}: HoldCarButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleHold() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carId: carSlug,
          fromName,
          toName,
          distanceKm,
          durationMinutes,
          date,
          time,
        }),
      });

      if (res.status === 401) {
        toast.info("Sign in with your phone OTP to hold this car.");
        const returnPath = `/cars/${carSlug}?from=${encodeURIComponent(fromName)}&to=${encodeURIComponent(toName)}&km=${distanceKm}&mins=${durationMinutes}&date=${date}&time=${time}`;
        router.push(`/login?next=${encodeURIComponent(returnPath)}`);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        const msg =
          data.error ?? "Slot unavailable. Please choose another car or time.";
        setError(msg);
        toast.error(msg);
        return;
      }

      toast.success("Car slot locked for 15 minutes!");
      router.push(`/checkout/${data.booking.id}`);
    } catch {
      const msg = "Network error while holding this car. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      <Button
        type="button"
        size={size}
        disabled={busy}
        onClick={handleHold}
        className="w-full"
      >
        <span>{busy ? "Locking slot..." : label}</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>
      {error && (
        <div className="mt-2.5 flex items-start gap-2 rounded-2xl border border-primary/30 bg-primary-soft px-3.5 py-2.5 text-xs font-semibold text-primary">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
