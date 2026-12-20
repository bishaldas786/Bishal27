"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReduced } from "@/lib/gsap";
import { pages, contact, source } from "@/lib/data";
import Header from "./Header";
import Cursor from "./Cursor";
import SmoothScroll from "./SmoothScroll";
import Btn from "./Btn";

/* The separate pages: paper (or ink, at night), the same type and parts as
   the dive, a reading-progress line, and a door to the next page. */
export default function PageShell({ current, kicker, title, lede, children }: {
  current: string; kicker: string; title: React.ReactNode; lede?: string; children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const i = pages.findIndex((p) => p.href === current);
  const next = pages[i + 1];

  useEffect(() => {
    const el = ref.current!;
    if (prefersReduced()) document.documentElement.classList.add("reduced");
    const ctx = gsap.context(() => {
      gsap.to(bar.current, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });
      if (prefersReduced()) return;
      gsap.from(".pg-hd .ln > span", { yPercent: 115, duration: 1.3, stagger: 0.08, ease: "expo.out", delay: 0.1 });
      gsap.from(".pg-hd .kicker, .pg-hd .lede", { y: 20, autoAlpha: 0, duration: 1, stagger: 0.08, ease: "expo.out", delay: 0.3 });
      gsap.utils.toArray<HTMLElement>(".rv").forEach((r) => {
        gsap.from(r, { y: 50, autoAlpha: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: r, start: "top 85%", toggleActions: "play none none reverse" } });
      });
    }, el);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    document.documentElement.classList.add("loaded");
    return () => ctx.revert();
  }, []);

  return (
    <>
      <div className="pg-bar" ref={bar} aria-hidden="true" />
      <div className="pg-aura" aria-hidden="true"><i /><i /><i /></div>
      <div className="grain" aria-hidden="true" />
      <SmoothScroll />
      <Header current={current} />
      <Cursor />
      <main id="main" ref={ref} className="pg">
        <div className="wrap">
          <nav className="pg-chips" aria-label="Pages">
            {pages.map((p) => (
              <a key={p.href} href={p.href} aria-current={p.href === current ? "page" : undefined}>{p.label}</a>
            ))}
          </nav>
          <header className="pg-hd">
            <p className="kicker">{kicker}</p>
            <h1 className="display pg-h">{title}</h1>
            {lede && <p className="lede">{lede}</p>}
          </header>
          {children}
          <section className="pg-next rv">
            {next ? (
              <a href={next.href} className="pg-nextlink" data-cursor="Next">
                <span className="kicker">Next</span>
                <span className="serif">{next.label} <i aria-hidden="true">→</i></span>
              </a>
            ) : (
              <a href="/" className="pg-nextlink" data-cursor="Dive">
                <span className="kicker">Back to the lake</span>
                <span className="serif">The whole dive, in one scroll <i aria-hidden="true">→</i></span>
              </a>
            )}
            <div className="pg-contact">
              <Btn href={contact.x.url} external arrow>{`DM on X · ${contact.x.handle}`}</Btn>
              <Btn href={contact.telegram.url} external variant="btn--ghost">{`Telegram · ${contact.telegram.handle}`}</Btn>
              <Btn href={`mailto:${contact.email}`} variant="btn--ghost">{contact.email}</Btn>
            </div>
          </section>
          <footer className="pg-foot">
            <span>© 2026 Bishal27 · {contact.x.handle}</span>
            <span>Figures — {source}</span>
          </footer>
        </div>
      </main>
    </>
  );
}

/** Splits a title into masked lines: pass lines as an array of nodes. */
export function Lines({ lines }: { lines: React.ReactNode[] }) {
  return <>{lines.map((l, i) => <span className="ln" key={i}><span>{l}</span></span>)}</>;
}
