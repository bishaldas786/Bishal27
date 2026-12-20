"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger, prefersReduced, finePointer, FLAT } from "@/lib/gsap";

/* Lenis only on mouse/trackpad devices, and never with reduced motion: phones keep
   their native momentum, and nothing ever snaps or steals the scroll. */
export default function SmoothScroll() {
  useEffect(() => {
    let busyUntil = 0; // a smooth scroll we started is still travelling
    const goTo = (hash: string, lenis?: Lenis) => {
      const el = document.querySelector(hash);
      if (!el) return false;
      const target = el.getAttribute("data-land");
      // a pinned section is measured by its spacer, so we land at the start of the pin, not its end
      const box = (el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el) as HTMLElement;
      const y = target === "end" ? document.documentElement.scrollHeight - window.innerHeight : box.getBoundingClientRect().top + window.scrollY;
      busyUntil = performance.now() + 1600;
      if (lenis) lenis.scrollTo(y, { duration: 1.6 });
      else window.scrollTo({ top: y, behavior: prefersReduced() ? "auto" : "smooth" });
      return true;
    };

    let lenis: Lenis | undefined;
    let tick: ((t: number) => void) | undefined;
    if (!FLAT && finePointer() && !prefersReduced()) {
      lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
      lenis.on("scroll", ScrollTrigger.update);
      tick = (t: number) => lenis!.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      document.documentElement.classList.add("lenis");
    }
    const w = window as unknown as { __goTo: (h: string) => boolean; __lenis?: Lenis };
    w.__goTo = (h: string) => goTo(h, lenis);
    w.__lenis = lenis;
    const lock = (e: Event) => {
      const on = (e as CustomEvent<boolean>).detail;
      // no overflow:hidden on <html>: on phones that resizes the viewport, every
      // canvas and pin re-measures and the whole page blinks. The menu is opaque
      // and contains its own scroll, so only Lenis needs to stop.
      document.documentElement.classList.toggle("menu-open", on);
      if (lenis) { if (on) lenis.stop(); else lenis.start(); }
    };
    document.addEventListener("b:lock", lock);

    // in-page links glide (and land where each chapter is fully on screen)
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a[href^='#'], a[href^='/#']") as HTMLAnchorElement | null;
      if (!a) return;
      const hash = a.getAttribute("href")!.replace(/^\//, "");
      if (location.pathname !== "/" && a.getAttribute("href")!.startsWith("/#")) return;
      if (hash.length > 1 && goTo(hash, lenis)) {
        e.preventDefault();
        history.replaceState(null, "", hash);
      }
    };
    document.addEventListener("click", onClick);

    // when content changes height (an accordion opens, fonts swap), re-measure every
    // trigger so the chapters below stay where the scroll expects them
    const main = document.getElementById("main");
    let lastH = main?.offsetHeight ?? 0, rt = 0, lastScroll = 0;
    const onScroll = () => { lastScroll = performance.now(); };
    window.addEventListener("scroll", onScroll, { passive: true });
    const remeasure = () => {
      // a refresh restores the scroll position, which would cut a smooth scroll short: wait for it to settle
      const now = performance.now();
      if (now < busyUntil || now - lastScroll < 200) { rt = window.setTimeout(remeasure, 200); return; }
      const h = main!.offsetHeight;
      if (Math.abs(h - lastH) > 2) { lastH = h; ScrollTrigger.refresh(); lastH = main!.offsetHeight; }
    };
    const ro = main ? new ResizeObserver(() => {
      clearTimeout(rt);
      rt = window.setTimeout(remeasure, 180);
    }) : null;
    ro?.observe(main!);
    return () => {
      ro?.disconnect();
      window.removeEventListener("scroll", onScroll);
      clearTimeout(rt);
      document.removeEventListener("click", onClick);
      document.removeEventListener("b:lock", lock);
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
    };
  }, []);
  return null;
}
