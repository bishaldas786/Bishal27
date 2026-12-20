"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReduced } from "@/lib/gsap";
import { films } from "@/lib/data";
import { Player } from "./Reel";

/* Four films. Each one plays, muted, while it's on screen; tap for controls. */
const order = [3, 2, 1, 0]; // Unvault leads, then the Hooja launch, the Glider teaser and the vertical identity piece
const names: Record<string, [string, string]> = { unvault: ["Unvault", "Product film"], launch: ["Hooja", "Launch film"], glider: ["Glider", "Product teaser"], identity: ["Identity system", "Vertical"] };

export default function Work() {
  const sec = useRef<HTMLElement>(null);
  const [on, setOn] = useState<number[]>([]);
  const [warm, setWarm] = useState(false);

  useEffect(() => {
    const el = sec.current!;
    if (prefersReduced()) return; // nothing autoplays; every film waits for its play button
    const vis = new Map<number, boolean>();
    const obs = new IntersectionObserver((es) => {
      es.forEach((e) => vis.set(Number((e.target as HTMLElement).dataset.i), e.intersectionRatio >= 0.45));
      setOn([...vis].filter(([, v]) => v).map(([i]) => i));
    }, { threshold: [0, 0.45, 0.9] });
    el.querySelectorAll<HTMLElement>(".wk-card").forEach((c) => obs.observe(c));
    // start fetching once the section is a screen or two away
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setWarm(true); near.disconnect(); } }, { rootMargin: "200% 0px" });
    near.observe(el);
    return () => { obs.disconnect(); near.disconnect(); };
  }, []);

  return (
    <section id="work" ref={sec} className="sx wk" data-chapter="work" aria-labelledby="wk-title">
      <div className="wrap">
        <header className="sx-hd">
          <p className="sx-k" data-rv>Selected work</p>
          <h2 id="wk-title" className="sx-h" data-rv><span>Motion that makes people <em>stop.</em></span></h2>
        </header>
        <div className="wk-grid">
          {order.map((i) => {
            const f = films[i];
            return (
              <article key={f.id} className={`wk-card ${i === 3 ? "wk-card--lead" : ""}`} data-i={i} data-rv>
                <Player index={i} active={on.includes(i)} warm={warm || i === 3} />
                <div className="wk-cap">
                  <h3>{names[f.id][0]}</h3>
                  <p>{names[f.id][1]} · {f.duration}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
