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
    "inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-150 active:scale-[0.985] disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    variant === "primary" &&
      "bg-primary text-white hover:bg-primary-hover shadow-[0_1px_2px_rgba(20,23,28,0.12),0_4px_12px_-4px_rgba(217,68,38,0.42)]",
    variant === "secondary" &&
      "bg-secondary text-white hover:bg-secondary-hover shadow-[0_1px_2px_rgba(20,23,28,0.12),0_4px_12px_-4px_rgba(14,124,107,0.36)]",
    variant === "accent" &&
      "bg-accent text-ink hover:brightness-95 shadow-2xs",
    variant === "outline" &&
      "bg-surface text-ink border border-border-warm hover:border-border-strong hover:bg-canvas",
    variant === "ghost" && "bg-transparent text-ink hover:bg-surface-warm",
    size === "sm" && "min-h-10 px-4 text-sm",
    size === "md" && "min-h-11 px-5 text-sm",
    size === "lg" && "min-h-12 px-6 text-base",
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
