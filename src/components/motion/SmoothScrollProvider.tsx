"use client";

import * as React from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePathname } from "next/navigation";
import { Toaster } from "sonner";

gsap.registerPlugin(ScrollTrigger);

export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const lenisRef = React.useRef<Lenis | null>(null);
  const progressRef = React.useRef<HTMLDivElement | null>(null);
  const carMarkerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.35,
    });

    lenisRef.current = lenis;

    lenis.on("scroll", (instance: { progress: number }) => {
      ScrollTrigger.update();
      const p = Math.min(1, Math.max(0, instance.progress));
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${p})`;
      }
      if (carMarkerRef.current) {
        carMarkerRef.current.style.left = `calc(${p * 100}% - 12px)`;
        carMarkerRef.current.style.opacity = p > 0.01 ? "1" : "0";
      }
    });

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    if (progressRef.current) {
      progressRef.current.style.transform = "scaleX(0)";
    }
    if (carMarkerRef.current) {
      carMarkerRef.current.style.left = "0%";
      carMarkerRef.current.style.opacity = "0";
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
      ScrollTrigger.refresh();
    }
  }, [pathname]);

  return (
    <>
      {/* Highway Scroll Track with gliding mini car */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] bg-ink/10"
      >
        <div
          ref={progressRef}
          className="h-full origin-left scale-x-0 bg-gradient-to-r from-primary via-accent to-secondary will-change-transform"
        />
        <div
          ref={carMarkerRef}
          style={{ left: "0%", opacity: 0 }}
          className="absolute top-[-3px] hidden h-4 w-6 items-center justify-center rounded-full bg-ink text-accent shadow-sm transition-opacity duration-200 sm:flex"
        >
          <svg viewBox="0 0 24 12" className="h-2.5 w-4 fill-current">
            <path d="M3 8.5h1.2a2 2 0 1 0 3.8 0h8a2 2 0 1 0 3.8 0H21a1 1 0 0 0 1-1V6.2c0-.8-.5-1.5-1.3-1.7l-2.6-.7-2.4-2.4A2 2 0 0 0 14.3.8H8.6a2 2 0 0 0-1.5.7L4.7 4.2 2.4 4.8A1.5 1.5 0 0 0 1.3 6.2v1.3c0 .6.4 1 1 1H3Z" />
          </svg>
        </div>
      </div>

      <div className="road-backdrop flex min-h-screen flex-col">{children}</div>

      <Toaster
        position="bottom-right"
        richColors
        toastOptions={{
          style: {
            borderRadius: "1rem",
            border: "1px solid #e9e0d2",
            fontFamily: "var(--font-sans)",
          },
        }}
      />
    </>
  );
}
