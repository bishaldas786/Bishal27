"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReduced, noPin } from "@/lib/gsap";
import { stats, engagementParts, source } from "@/lib/data";

/*
  Chapter 01. Four frames, scrubbed by the scroll (so they run backwards too):
  the reach, saves beating likes, what the engagements are made of, and who
  the followers are — one dot per hundred.
*/

const ENG_TOTAL = stats.engagements.value;
const OTHER = +(ENG_TOTAL - engagementParts.reduce((a, b) => a + b.value, 0)).toFixed(1);
const PARTS = [...engagementParts, { label: "Everything else X counts", value: OTHER }];
const DOTS = 38; // 3.8K followers, one dot per hundred
const VERIFIED = 15; // 1.5K
const ACTIVE = 34; // 3.4K

function Count({ v, dec = 1, suf = "", pre = "" }: { v: number; dec?: number; suf?: string; pre?: string }) {
  return (
    <span className="num" data-count={v} data-dec={dec} data-suf={suf} data-pre={pre}>
      {pre}{v.toFixed(dec)}{suf}
    </span>
  );
}

export function ReachFrames({ standalone = false }: { standalone?: boolean }) {
  return (
    <div className={`rf ${standalone ? "rf--static" : ""}`}>
      <div className="rf-f rf-1">
        <p className="kicker">Impressions · last 90 days on X</p>
        <p className="rf-big serif"><Count v={6.1} suf="M" /></p>
        <p className="rf-cap">
          From an account of <b>3.8K followers</b> — roughly <b>1,600 impressions for every one of them</b>. Straight out of X Analytics; nothing cropped out of a good week.
        </p>
      </div>

      <div className="rf-f rf-2">
        <h3 className="rf-h serif">More people save my posts <em>than like them.</em></h3>
        <div className="rf-vs">
          <div className="rf-row">
            <span className="rf-lab">Bookmarks</span>
            <span className="rf-val serif"><Count v={62.2} suf="K" /></span>
            <span className="rf-bar"><i data-w="1" className="is-hot" /></span>
          </div>
          <div className="rf-row">
            <span className="rf-lab">Likes</span>
            <span className="rf-val serif"><Count v={41.5} suf="K" /></span>
            <span className="rf-bar"><i data-w={(41.5 / 62.2).toFixed(3)} /></span>
          </div>
        </div>
        <p className="rf-cap">A like is a reflex. A bookmark is intent — somebody plans to come back and act on it, which is exactly what you pay for at launch.</p>
      </div>

      <div className="rf-f rf-3">
        <p className="kicker">Engagements · 90 days</p>
        <p className="rf-mid serif"><Count v={ENG_TOTAL} suf="K" /></p>
        <div className="rf-stack" role="img" aria-label={PARTS.map((p) => `${p.label} ${p.value}K`).join(", ")}>
          {PARTS.map((p, i) => (
            <i key={p.label} style={{ flexGrow: p.value }} className={i === 0 ? "is-hot" : ""} />
          ))}
        </div>
        <ul className="rf-legend">
          {PARTS.map((p, i) => (
            <li key={p.label} className={i === 0 ? "is-hot" : ""}>
              <span>{p.label}</span>
              <b className="num">{p.value.toFixed(1)}K</b>
            </li>
          ))}
        </ul>
        <div className="rf-pair">
          <p><b className="serif"><Count v={7.6} suf="K" /></b><span>profile visits — went looking for more</span></p>
          <p><b className="serif"><Count v={1.9} suf="%" /></b><span>engagement rate across 6.1M impressions</span></p>
        </div>
      </div>

      <div className="rf-f rf-4">
        <h3 className="rf-h serif"><Count v={3.8} suf="K" /> followers. <em>Mostly people who build.</em></h3>
        <div className="rf-dots" role="img" aria-label="3.8K followers: 1.5K verified, 3.4K active">
          {Array.from({ length: DOTS }, (_, i) => (
            <i key={i} className={`${i < VERIFIED ? "is-v" : ""} ${i < ACTIVE ? "is-a" : ""}`} />
          ))}
        </div>
        <ul className="rf-key">
          <li><i className="is-v is-a" /><b className="num">1.5K</b> verified · 39%</li>
          <li><i className="is-a" /><b className="num">3.4K</b> active · 89%</li>
          <li><i /><span>one dot = 100 followers</span></li>
        </ul>
      </div>
      <p className="rf-src mono">Source — {source}</p>
    </div>
  );
}

/** Count-ups and bars that follow a progress value 0..1 (scroll-scrubbed or played once). */
export function setCounts(scope: Element, p: number, sel = "[data-count]") {
  scope.querySelectorAll<HTMLElement>(sel).forEach((el) => {
    const v = Number(el.dataset.count), dec = Number(el.dataset.dec || 1);
    el.textContent = (el.dataset.pre || "") + (v * p).toFixed(dec) + (el.dataset.suf || "");
  });
}

export default function Reach() {
  const sec = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sec.current!;
    const reduced = prefersReduced();
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      if (reduced || noPin()) return; // flat page: every frame simply sits there with its numbers
      const frames = q(".rf-f");
      gsap.set(frames.slice(1), { autoAlpha: 0, y: 80 });
      frames.forEach((f: Element) => setCounts(f, 0));
      const tl = gsap.timeline({ defaults: { ease: "none" } });
      const counter = (scope: Element, at: number, dur = 0.7) => {
        const o = { p: 0 };
        tl.to(o, { p: 1, duration: dur, ease: "power2.out", onUpdate: () => setCounts(scope, o.p) }, at);
      };
      // frame 1 counts up on the way in, so it's already 6.1M when it pins
      const o1 = { p: 0 };
      gsap.timeline({ scrollTrigger: { trigger: el, start: "top 85%", end: "top 8%", scrub: 0.6 } })
        .to(o1, { p: 1, duration: 1, ease: "power2.out", onUpdate: () => setCounts(frames[0], o1.p) }, 0)
        .from(q(".rf-1 .rf-cap"), { autoAlpha: 0, y: 30, duration: 0.5 }, 0.45);
      tl.to(frames[0], { autoAlpha: 0, y: -80, duration: 0.3, ease: "power1.in" }, 0.55);
      // frame 2
      tl.to(frames[1], { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" }, 0.85);
      counter(frames[1], 0.85, 0.8);
      q(".rf-2 .rf-bar i").forEach((b: Element, i: number) => {
        tl.fromTo(b, { scaleX: 0 }, { scaleX: Number((b as HTMLElement).dataset.w), duration: 0.8, ease: "power2.out" }, 0.85 + i * 0.12);
      });
      tl.to(frames[1], { autoAlpha: 0, y: -80, duration: 0.3, ease: "power1.in" }, 1.95);
      // frame 3
      tl.to(frames[2], { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" }, 2.25);
      counter(frames[2], 2.25, 0.8);
      tl.from(q(".rf-stack i"), { scaleX: 0, transformOrigin: "0 50%", duration: 0.25, stagger: 0.09, ease: "power2.out" }, 2.3);
      tl.from(q(".rf-legend li"), { autoAlpha: 0, y: 14, duration: 0.2, stagger: 0.06 }, 2.45);
      tl.to(frames[2], { autoAlpha: 0, y: -80, duration: 0.3, ease: "power1.in" }, 3.35);
      // frame 4
      tl.to(frames[3], { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" }, 3.65);
      counter(frames[3], 3.6, 0.6);
      tl.from(q(".rf-dots i"), { scale: 0, duration: 0.15, stagger: 0.012, ease: "back.out(2)" }, 3.65);
      tl.fromTo(q(".rf-dots i.is-v"), { backgroundColor: "rgba(235,231,221,.0)" }, { backgroundColor: "#f04a24", duration: 0.3, stagger: 0.015 }, 4.1);
      tl.from(q(".rf-key li"), { autoAlpha: 0, y: 12, duration: 0.2, stagger: 0.08 }, 4.25);
      tl.to({}, { duration: 0.4 });

      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: () => "+=" + window.innerHeight * 3.8,
        pin: true,
        scrub: 0.6,
        animation: tl,
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section id="reach" ref={sec} className="reach deep" data-chapter="reach" aria-labelledby="reach-title">
      <div className="reach-pin wrap">
        <div className="ch-hd">
          <p className="kicker"><span className="mono">01</span> Reach</p>
          <h2 id="reach-title" className="sr-only">Reach: my X analytics for the last 90 days</h2>
        </div>
        <ReachFrames />
      </div>
    </section>
  );
}
