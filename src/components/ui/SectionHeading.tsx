import * as React from "react";
import { Badge, type BadgeProps } from "./Badge";
import { cn } from "@/lib/cn";

interface SectionHeadingProps {
  eyebrow?: string;
  eyebrowTone?: BadgeProps["tone"];
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  eyebrowTone = "primary",
  title,
  subtitle,
  action,
  align = "left",
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        align === "center"
          ? "mx-auto max-w-2xl items-center text-center"
          : "sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className={cn(align === "center" && "flex flex-col items-center")}>
        {eyebrow && (
          <Badge tone={eyebrowTone} className="mb-2.5">
            {eyebrow}
          </Badge>
        )}
        <h2 className="text-balance text-2xl font-bold tracking-tight text-ink sm:text-3xl lg:text-[2rem] lg:leading-[1.15]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-2 max-w-xl text-pretty text-sm leading-relaxed text-ink-muted sm:text-base">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
