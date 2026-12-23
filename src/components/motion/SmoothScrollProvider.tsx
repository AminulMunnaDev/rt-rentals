"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Toaster } from "sonner";

/**
 * Lightweight scroll provider:
 * - Zero eager GSAP/Lenis JS on initial paint for instant FCP/LCP.
 * - Native passive scroll listener drives the 2px progress bar at 60fps.
 * - Lazily enhances desktop wheel scrolling with Lenis only after idle.
 */
export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const progressRef = React.useRef<HTMLDivElement | null>(null);

  // Ultra-lightweight native passive scroll progress bar
  React.useEffect(() => {
    const updateProgress = () => {
      if (!progressRef.current) return;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      progressRef.current.style.transform = `scaleX(${ratio})`;
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [pathname]);

  // Idle-load Lenis only on desktop fine-pointer devices (zero impact on first paint or mobile)
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    let rafId = 0;
    let cleanupLenis: (() => void) | undefined;
    let cancelled = false;

    const startLenis = async () => {
      if (cancelled) return;
      const { default: Lenis } = await import("lenis");
      if (cancelled) return;

      const lenis = new Lenis({
        duration: 0.9,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });

      const raf = (time: number) => {
        lenis.raf(time);
        rafId = window.requestAnimationFrame(raf);
      };
      rafId = window.requestAnimationFrame(raf);

      cleanupLenis = () => {
        window.cancelAnimationFrame(rafId);
        lenis.destroy();
      };
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const idleHandle =
      typeof win.requestIdleCallback === "function"
        ? win.requestIdleCallback(() => void startLenis(), { timeout: 1800 })
        : globalThis.setTimeout(() => void startLenis(), 600);

    return () => {
      cancelled = true;
      if (typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleHandle as number);
      } else {
        globalThis.clearTimeout(idleHandle as ReturnType<typeof setTimeout>);
      }
      cleanupLenis?.();
    };
  }, []);

  React.useEffect(() => {
    if (progressRef.current) {
      progressRef.current.style.transform = "scaleX(0)";
    }
  }, [pathname]);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent"
      >
        <div
          ref={progressRef}
          className="h-full origin-left scale-x-0 bg-primary will-change-transform"
        />
      </div>

      <div className="flex min-h-screen flex-col bg-canvas">{children}</div>

      <Toaster
        position="bottom-right"
        richColors
        toastOptions={{
          style: {
            borderRadius: "0.875rem",
            border: "1px solid #e4e0d7",
            fontFamily: "var(--font-sans)",
          },
        }}
      />
    </>
  );
}
