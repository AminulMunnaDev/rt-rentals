"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

/**
 * Zero-JS-overhead Hero wrapper: relies on GPU-composited CSS animations
 * so above-the-fold content paints immediately with zero hydration flash.
 */
export function HeroEntrance({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("animate-settle", className)}>{children}</div>;
}

/**
 * Ultra-light IntersectionObserver scroll reveal (replaces heavy GSAP ScrollTrigger).
 * Reduced-motion users are handled via CSS in globals.css without synchronous effect state.
 */
export function RevealSection({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -60px 0px", threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        visible ? "reveal-visible" : "reveal-pending",
        className
      )}
    >
      {children}
    </div>
  );
}

/**
 * Crisp reveal grid using IntersectionObserver + GPU-composited transitions.
 */
export function StaggerGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -40px 0px", threshold: 0.04 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        visible ? "reveal-visible" : "reveal-pending",
        className
      )}
    >
      {children}
    </div>
  );
}
