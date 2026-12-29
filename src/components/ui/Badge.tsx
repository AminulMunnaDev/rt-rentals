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
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium",
        tone === "primary" && "bg-primary-soft text-primary-text",
        tone === "secondary" && "bg-secondary-soft text-secondary",
        tone === "accent" && "bg-accent-soft text-accent",
        tone === "neutral" && "bg-surface-warm text-ink-muted",
        className
      )}
      {...props}
    />
  );
}
