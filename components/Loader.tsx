"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReduced } from "@/lib/gsap";
import { world } from "@/lib/world";

/* Real progress (fonts, the character, the lake), a line lowered on a bobber,
   then the curtain lifts like the line being reeled in. Short on repeat visits. */
export default function Loader() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const root = document.documentElement;
    const num = el.querySelector<HTMLElement>(".ld-n")!;
    const line = el.querySelector<HTMLElement>(".ld-line")!;
    let seen = false;
    try { seen = sessionStorage.getItem("b-seen") === "1"; sessionStorage.setItem("b-seen", "1"); } catch {}
    const reduced = prefersReduced();
    const minTime = seen || reduced ? 250 : 1100;
    const t0 = performance.now();

    const jobs: Promise<unknown>[] = [
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise<void>((r) => {
        const img = new Image();
        img.onload = img.onerror = () => r();
        img.src = "/char-cut.webp";
      }),
      new Promise<void>((r) => {
        const check = () => (world.ready ? r() : setTimeout(check, 50));
        check();
      }),
    ];
    let done = 0;
    const shown = { v: 0 };
    jobs.forEach((j) => j.then(() => { done++; }));
    const tick = () => {
      const target = Math.min(done / jobs.length, (performance.now() - t0) / minTime);
      shown.v += (target - shown.v) * 0.12;
      num.textContent = String(Math.round(shown.v * 100)).padStart(2, "0");
      line.style.transform = `scaleY(${0.15 + shown.v * 0.85})`;
    };
    gsap.ticker.add(tick);

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      const tl = gsap.timeline({
        onComplete: () => {
          el.style.display = "none";
          gsap.ticker.remove(tick);
        },
      });
      tl.to(el.querySelector(".ld-bob"), { y: 10, duration: 0.18, ease: "power2.in" })
        .to(el.querySelector(".ld-bob"), { y: -40, duration: 0.3, ease: "power2.out" })
        .to(el, { clipPath: "inset(0% 0% 100% 0%)", duration: reduced ? 0.01 : 1.05, ease: "expo.inOut" }, "-=0.15");
      // the page starts to arrive while the curtain is still lifting (never at a negative time)
      tl.add(() => {
        root.classList.add("loaded");
        document.dispatchEvent(new Event("b:loaded"));
      }, Math.max(0.05, tl.duration() - 0.55));
    };
    Promise.all(jobs).then(() => {
      const wait = Math.max(0, minTime - (performance.now() - t0));
      setTimeout(finish, wait + 120);
    });
    const safety = setTimeout(finish, 4500);
    return () => { clearTimeout(safety); gsap.ticker.remove(tick); };
  }, []);

  return (
    <div ref={ref} className="ld" role="status" aria-label="Loading">
      <div className="ld-rig" aria-hidden="true">
        <i className="ld-line" />
        <span className="ld-bob" />
      </div>
      <p className="ld-brand serif">Bishal<b>27</b></p>
      <p className="ld-n mono" aria-hidden="true">00</p>
    </div>
  );
}
