import * as React from "react";
import { cn } from "@/lib/cn";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: "primary" | "secondary" | "accent" | "neutral";
}

export function Badge({
  tone = "neutral",
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide",
        tone === "primary" && "bg-primary-soft text-primary",
        tone === "secondary" && "bg-secondary-soft text-secondary",
        tone === "accent" && "bg-accent text-ink",
        tone === "neutral" && "bg-surface-warm text-ink-muted border border-border-warm",
        className
      )}
      {...props}
    />
  );
}
