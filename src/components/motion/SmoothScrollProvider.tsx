"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { Toaster } from "sonner";

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    __rtLenis?: Lenis | null;
  }
}

/**
 * Global Lenis + GSAP ScrollTrigger provider:
 * - Synchronizes Lenis smooth wheel scrolling directly with gsap.ticker & ScrollTrigger.
 * - Drives the 2px Burnt Vermilion scroll progress bar at 60fps.
 * - Smooth-scrolls same-page #anchor links cleanly with navbar offset.
 * - Respects prefers-reduced-motion and data-lenis-prevent (Leaflet maps/modals).
 */
export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const progressRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const updateNativeProgress = () => {
      if (!progressRef.current) return;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      progressRef.current.style.transform = `scaleX(${ratio})`;
    };

    if (reducedMotion) {
      updateNativeProgress();
      window.addEventListener("scroll", updateNativeProgress, { passive: true });
      window.addEventListener("resize", updateNativeProgress, { passive: true });
      return () => {
        window.removeEventListener("scroll", updateNativeProgress);
        window.removeEventListener("resize", updateNativeProgress);
      };
    }

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.4,
    });

    window.__rtLenis = lenis;

    const onLenisScroll = ({ progress }: { progress: number }) => {
      ScrollTrigger.update();
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${Math.min(
          1,
          Math.max(0, progress)
        )})`;
      }
    };

    lenis.on("scroll", onLenisScroll);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Smooth-scroll in-page anchor links via Lenis with generous navbar offset
    const onAnchorClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement | null)?.closest("a");
      if (!target) return;
      const href = target.getAttribute("href");
      if (!href) return;

      const hashIndex = href.indexOf("#");
      if (hashIndex === -1) return;

      const basePath = href.slice(0, hashIndex);
      const hash = href.slice(hashIndex);
      if (hash.length <= 1) return;

      const currentNoLocale = window.location.pathname.replace(/^\/(en|bn)(?=\/|$)/, "") || "/";
      const targetBase = basePath.replace(/^\/(en|bn)(?=\/|$)/, "") || "/";
      const isSamePage =
        basePath === "" ||
        basePath === window.location.pathname ||
        targetBase === currentNoLocale;

      if (!isSamePage) return;

      const section = document.querySelector(hash) as HTMLElement | null;
      if (!section) return;

      event.preventDefault();
      lenis.scrollTo(section, {
        offset: -100,
        duration: 1.05,
      });
    };

    document.addEventListener("click", onAnchorClick);
    updateNativeProgress();

    return () => {
      document.removeEventListener("click", onAnchorClick);
      lenis.off("scroll", onLenisScroll);
      gsap.ticker.remove(tick);
      lenis.destroy();
      window.__rtLenis = null;
    };
  }, []);

  // Reset progress bar & refresh ScrollTrigger measurements on route transitions
  React.useEffect(() => {
    if (progressRef.current) {
      progressRef.current.style.transform = "scaleX(0)";
    }
    const timer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[350] h-[2px] bg-transparent"
      >
        <div
          ref={progressRef}
          className="h-full origin-left scale-x-0 bg-primary will-change-transform"
        />
      </div>

      <div className="flex min-h-screen flex-col bg-canvas">{children}</div>

      <Toaster
        theme="light"
        position="bottom-right"
        richColors
        toastOptions={{
          style: {
            borderRadius: "0.75rem",
            background: "var(--paper-surface)",
            border: "1px solid var(--rule-subtle)",
            color: "var(--ink-primary)",
            fontFamily: "var(--font-sans)",
          },
        }}
      />
    </>
  );
}
