"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, prefersReduced } from "@/lib/gsap";
import { countries, source } from "@/lib/data";
import dots from "@/lib/world-dots.json";

/* Chapter 02. A dotted world (precomputed, no map library shipped) with one
   marker per country sized by its share; the list and the map light each other up. */

const W = 1000, LAT_T = 80, LAT_B = -58;
const H = Math.round((W * (LAT_T - LAT_B)) / 360);
const proj = (lon: number, lat: number) => [((lon + 180) / 360) * W, ((LAT_T - lat) / (LAT_T - LAT_B)) * H] as const;
const FLAGS: Record<string, string> = { US: "🇺🇸", IN: "🇮🇳", JP: "🇯🇵", ID: "🇮🇩", GB: "🇬🇧", DE: "🇩🇪", FR: "🇫🇷" };

export function AudienceMap() {
  const [hot, setHot] = useState<string | null>(null);
  const max = countries[0].share;
  return (
    <div className="aud-grid">
      <figure className="aud-map" aria-label="Where my followers are">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="map-t">
          <title id="map-t">{countries.map((c) => `${c.name} ${c.share.toFixed(1)}%`).join(", ")}</title>
          <g className="aud-land">
            {(dots as [number, number][]).map(([lon, lat], i) => {
              const [x, y] = proj(lon, lat);
              return <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r="2.1" />;
            })}
          </g>
          <g className="aud-pins">
            {countries.map((c) => {
              const [x, y] = proj(c.lon, c.lat);
              const r = 5 + (c.share / max) * 17;
              return (
                <g key={c.code} className={`aud-pin ${hot === c.code ? "is-hot" : ""}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
                  onPointerEnter={() => setHot(c.code)} onPointerLeave={() => setHot(null)}>
                  <circle className="aud-ring" r={r} />
                  <circle className="aud-core" r={Math.max(3.5, r * 0.32)} />
                  <text y={-r - 8} textAnchor="middle">{c.share.toFixed(1)}%</text>
                </g>
              );
            })}
          </g>
        </svg>
      </figure>
      <ol className="aud-list">
        {countries.map((c, i) => (
          <li key={c.code} className={hot === c.code ? "is-hot" : ""}>
            <button type="button" onPointerEnter={() => setHot(c.code)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(c.code)} onBlur={() => setHot(null)}
              aria-label={`${c.name}, ${c.share}% of followers`}>
              <span className="mono aud-n">{String(i + 1).padStart(2, "0")}</span>
              <span className="aud-name"><span aria-hidden="true">{FLAGS[c.code]}</span> {c.name}</span>
              <span className="aud-share num">{c.share.toFixed(1)}%</span>
              <span className="aud-bar"><i style={{ transform: `scaleX(${c.share / max})` }} /></span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function Audience() {
  const sec = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = sec.current!;
    if (prefersReduced()) return;
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      gsap.from(q(".aud-hd > *"), {
        y: 50, autoAlpha: 0, stagger: 0.08, duration: 1.2, ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 72%", toggleActions: "play none none reverse" },
      });
      // the map inks itself in west → east as you scroll through it
      gsap.fromTo(q(".aud-land"), { clipPath: "inset(0 100% 0 0)" }, {
        clipPath: "inset(0 0% 0 0)", ease: "none",
        scrollTrigger: { trigger: q(".aud-map")[0], start: "top 85%", end: "center 45%", scrub: 0.6 },
      });
      gsap.from(q(".aud-pin"), {
        scale: 0, transformOrigin: "center", stagger: 0.07, duration: 0.9, ease: "back.out(2.2)",
        scrollTrigger: { trigger: q(".aud-map")[0], start: "center 70%", toggleActions: "play none none reverse" },
      });
      gsap.from(q(".aud-list li"), {
        x: 30, autoAlpha: 0, stagger: 0.06, duration: 0.9, ease: "expo.out",
        scrollTrigger: { trigger: q(".aud-list")[0], start: "top 80%", toggleActions: "play none none reverse" },
      });
      gsap.from(q(".aud-bar i"), {
        scaleX: 0, stagger: 0.06, duration: 1.2, ease: "expo.out",
        scrollTrigger: { trigger: q(".aud-list")[0], start: "top 80%", toggleActions: "play none none reverse" },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section id="audience" ref={sec} className="aud deep" data-chapter="audience" aria-labelledby="aud-title">
      <div className="wrap">
        <div className="aud-hd">
          <p className="kicker"><span className="mono">02</span> Audience</p>
          <h2 id="aud-title" className="h2">Followers are a number. <em>These are people.</em></h2>
          <p className="lede">
            Nearly four in ten of my followers are verified accounts — builders, founders and engineers, not passive scrollers. Top-heavy in the US, then Japan and India, with the UK, Germany and France behind: Western buying power with real Asian reach.
          </p>
        </div>
        <AudienceMap />
        <p className="rf-src mono">Share of followers by country · {source}</p>
      </div>
    </section>
  );
}
