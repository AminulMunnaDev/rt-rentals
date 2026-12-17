import * as React from "react";
import { cn } from "@/lib/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "accent" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: Pick<ButtonProps, "variant" | "size" | "className">) {
  return cn(
    "inline-flex items-center justify-center gap-2 font-semibold rounded-2xl transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    variant === "primary" &&
      "bg-primary text-white hover:bg-primary-hover shadow-[0_6px_18px_-6px_rgba(255,90,54,0.55)] hover:shadow-[0_10px_24px_-6px_rgba(255,90,54,0.65)]",
    variant === "secondary" &&
      "bg-secondary text-white hover:bg-secondary-hover shadow-[0_6px_18px_-6px_rgba(15,157,138,0.45)]",
    variant === "accent" &&
      "bg-accent text-ink hover:brightness-95 shadow-[0_6px_18px_-6px_rgba(255,197,50,0.55)]",
    variant === "outline" &&
      "bg-surface text-ink border border-border-warm hover:border-ink/25 hover:bg-surface-warm",
    variant === "ghost" && "bg-transparent text-ink hover:bg-surface-warm",
    size === "sm" && "min-h-10 px-4 text-sm",
    size === "md" && "min-h-12 px-5 text-base",
    size === "lg" && "min-h-13 px-6 text-base",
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
