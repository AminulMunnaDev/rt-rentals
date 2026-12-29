import * as React from "react";
import { cn } from "@/lib/cn";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "accent" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: Pick<ButtonProps, "variant" | "size" | "className">) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors duration-150 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    variant === "primary" &&
      "bg-primary text-primary-ink hover:bg-primary-hover",
    variant === "secondary" &&
      "bg-charcoal text-charcoal-ink hover:bg-charcoal-surface",
    variant === "accent" &&
      "bg-secondary text-primary-ink hover:bg-secondary-hover",
    variant === "outline" &&
      "border border-border-strong bg-surface text-ink hover:bg-surface-warm",
    variant === "ghost" &&
      "bg-transparent text-ink-muted hover:bg-surface-warm hover:text-ink",
    size === "sm" && "h-9 px-3.5 text-sm",
    size === "md" && "h-11 px-4 text-sm",
    size === "lg" && "h-12 px-5 text-base",
    className
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonClasses({ variant, size, className })}
      {...props}
    />
  );
}
