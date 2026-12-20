"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReduced, finePointer } from "@/lib/gsap";
import { partners, roles } from "@/lib/data";

/* Chapter 05, on the way back up. An editorial list, not a logo wall: each
   name opens their X profile; on desktop the logo follows the pointer. */

export function PartnerList() {
  const list = useRef<HTMLUListElement>(null);
  const float = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!finePointer() || !float.current || !list.current) return;
    const f = float.current;
    const xTo = gsap.quickTo(f, "x", { duration: 0.55, ease: "expo.out" });
    const yTo = gsap.quickTo(f, "y", { duration: 0.55, ease: "expo.out" });
    const img = f.querySelector("img")!;
    let px = -1, py = -1;
    const move = (e: PointerEvent) => { px = e.clientX; py = e.clientY; xTo(px + 28); yTo(py - 44); };
    const enter = (e: Event) => {
      const a = (e.currentTarget as HTMLElement);
      img.src = a.dataset.logo || "";
      gsap.to(f, { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.4, ease: "back.out(2)" });
    };
    const leave = () => gsap.to(f, { autoAlpha: 0, scale: 0.6, rotate: -8, duration: 0.3 });
    const rows = list.current.querySelectorAll<HTMLElement>("a");
    rows.forEach((r) => { r.addEventListener("pointerenter", enter); r.addEventListener("pointerleave", leave); });
    window.addEventListener("pointermove", move, { passive: true });
    // the page can scroll out from under a still pointer without a pointerleave
    const onScroll = () => {
      const over = px >= 0 && document.elementFromPoint(px, py)?.closest(".ptn-list a");
      if (!over && gsap.getProperty(f, "autoAlpha") as number > 0) leave();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      rows.forEach((r) => { r.removeEventListener("pointerenter", enter); r.removeEventListener("pointerleave", leave); });
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return (
    <>
      <ul className="ptn-list" ref={list}>
        {partners.map((p, i) => (
          <li key={p.handle}>
            <a href={`https://x.com/${p.handle}`} target="_blank" rel="noopener" data-logo={p.logo} data-cursor="View on X">
              <span className="mono ptn-n">{String(i + 1).padStart(2, "0")}</span>
              <img className="ptn-logo" src={p.logo} alt="" width={40} height={40} loading="lazy" />
              <span className="ptn-name serif">{p.name}</span>
              {p.bio && <span className="ptn-bio">{p.bio}</span>}
              <span className="ptn-h mono">@{p.handle} ↗</span>
            </a>
          </li>
        ))}
      </ul>
      <div ref={float} className="ptn-float" aria-hidden="true"><img alt="" width={96} height={96} /></div>
    </>
  );
}

export default function Partners() {
  const sec = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = sec.current!;
    if (prefersReduced()) return;
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      gsap.from(q(".ptn-hd > *"), { y: 50, autoAlpha: 0, stagger: 0.08, duration: 1.2, ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 72%", toggleActions: "play none none reverse" } });
      gsap.from(q(".ptn-list li"), { yPercent: 60, autoAlpha: 0, stagger: 0.07, duration: 1.1, ease: "expo.out",
        scrollTrigger: { trigger: q(".ptn-list")[0], start: "top 82%", toggleActions: "play none none reverse" } });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section id="partners" ref={sec} className="ptn deep" data-chapter="partners" aria-labelledby="ptn-title">
      <div className="wrap">
        <div className="ptn-hd">
          <p className="kicker"><span className="mono">05</span> Partners</p>
          <h2 id="ptn-title" className="h2">Already <em>on the line.</em></h2>
          <p className="lede">AI labs, model hubs and creative tools I&apos;ve worked with on X.</p>
          <ul className="ptn-roles">
            {roles.map((r) => <li key={r.org}><span className="mono">{r.role}</span> {r.org}</li>)}
          </ul>
        </div>
        <PartnerList />
      </div>
    </section>
  );
}
