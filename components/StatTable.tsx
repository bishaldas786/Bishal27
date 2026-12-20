"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReduced } from "@/lib/gsap";
import { stats } from "@/lib/data";
import { setCounts } from "./Reach";

const ORDER = ["impressions", "engagements", "bookmarks", "likes", "followers", "verified", "active", "visits", "shares", "reposts", "replies", "rate"];

/* Every number from the window, as a ruled table; each row counts up once as
   it arrives (and back down if you scroll back past it). */
export default function StatTable() {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (prefersReduced()) return;
    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>(".st-row").forEach((row) => {
        const o = { p: 0 };
        setCounts(row, 0);
        const tl = gsap.timeline({ paused: true })
          .to(o, { p: 1, duration: 1.4, ease: "expo.out", onUpdate: () => setCounts(row, o.p) }, 0)
          .from(row.querySelector(".st-bar i"), { scaleX: 0, duration: 1.4, ease: "expo.out" }, 0);
        ScrollTrigger.create({ trigger: row, start: "top 97%", onEnter: () => tl.play(), onLeaveBack: () => tl.reverse() });
      });
    }, el);
    return () => ctx.revert();
  }, []);
  const top = stats.impressions.value * 1000; // in K
  return (
    <ol className="st" ref={ref}>
      {ORDER.map((k, i) => {
        const s = stats[k];
        const inK = s.suffix === "M" ? s.value * 1000 : s.suffix === "K" ? s.value : 0;
        return (
          <li key={k} className={`st-row ${i < 2 ? "is-lead" : ""}`}>
            <span className="mono st-n">{String(i + 1).padStart(2, "0")}</span>
            <span className="st-l">{s.label}{s.note && <small>{s.note}</small>}</span>
            <b className="serif st-v"><span className="num" data-count={s.value} data-dec={s.dec} data-suf={s.suffix}>{s.value.toFixed(s.dec)}{s.suffix}</span></b>
            <span className="st-bar" aria-hidden="true"><i style={{ transform: `scaleX(${inK ? Math.max(0.004, Math.log10(1 + inK) / Math.log10(1 + top)) : 0})` }} /></span>
          </li>
        );
      })}
      <li className="st-src mono">Bars on a log scale · source — X Analytics · 90-day window ending December 2026</li>
    </ol>
  );
}
