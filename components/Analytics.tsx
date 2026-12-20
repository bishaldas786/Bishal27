"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReduced } from "@/lib/gsap";
import { stats, source, countries } from "@/lib/data";

/* Four numbers, straight from X Analytics. They count up once, when they arrive. */
const pick = [
  { s: stats.impressions, note: "Last 90 days" },
  { s: stats.engagements, note: "Last 90 days" },
  { s: stats.bookmarks, note: "Saved to come back to" },
  { s: stats.followers, note: "1.5K verified" },
];

export default function Analytics() {
  const sec = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sec.current!;
    if (prefersReduced()) return;
    const nums = Array.from(el.querySelectorAll<HTMLElement>(".an-n b"));
    nums.forEach((n) => (n.textContent = (0).toFixed(Number(n.dataset.dec))));
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      nums.forEach((n, i) => {
        const o = { v: 0 };
        gsap.to(o, { v: Number(n.dataset.v), duration: 1.6, delay: i * 0.08, ease: "power3.out", onUpdate: () => { n.textContent = o.v.toFixed(Number(n.dataset.dec)); } });
      });
    }, { threshold: 0.35 });
    io.observe(el.querySelector(".an-grid")!);
    return () => io.disconnect();
  }, []);

  return (
    <section id="analytics" ref={sec} className="sx an" data-chapter="analytics" aria-labelledby="an-title">
      <div className="wrap">
        <header className="sx-hd">
          <p className="sx-k" data-rv>Analytics</p>
          <h2 id="an-title" className="sx-h" data-rv><span>Real reach, <em>no rounding up.</em></span></h2>
        </header>
        <dl className="an-grid">
          {pick.map(({ s, note }) => (
            <div key={s.id} className="an-item" data-rv>
              <dt>{s.label}</dt>
              <dd className="an-n"><b data-v={s.value} data-dec={s.dec}>{s.value.toFixed(s.dec)}</b>{s.suffix}</dd>
              <dd className="an-note">{note}</dd>
            </div>
          ))}
        </dl>
        <div className="an-geo">
          <p className="an-geo-k" data-rv>Country</p>
          <p className="an-geo-sub" data-rv>{countries[0].share}% of the audience is in the {countries[0].name}.</p>
          <ol className="an-geo-list">
            {countries.slice(0, 4).map((c) => (
              <li key={c.code} data-rv>
                <img className="an-geo-flag" src={`/flags/${c.code.toLowerCase()}.svg`} alt="" width={30} height={20} loading="lazy" decoding="async" />
                <span className="an-geo-name">{c.name}</span>
                <span className="an-geo-pct">{c.share.toFixed(c.share % 1 ? 1 : 0)}%</span>
                <span className="an-geo-bar" aria-hidden="true"><i style={{ width: `${(c.share / countries[0].share) * 100}%` }} /></span>
              </li>
            ))}
          </ol>
        </div>
        <p className="sx-src" data-rv>Source — {source}</p>
      </div>
    </section>
  );
}
