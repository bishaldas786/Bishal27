"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { gsap, prefersReduced } from "@/lib/gsap";
import { services, terms, contact, type Service } from "@/lib/data";

/* Chapter 04. Six rows. Open one to see exactly what you get; add it to the
   brief and the total, the email and the DM write themselves. */

const ICONS: Record<Service["icon"], React.ReactNode> = {
  motion: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M10 9.2v5.6l4.8-2.8z" /></>,
  post: <><path d="M5 6h14M5 10h14M5 14h9" /><path d="M16 15.5l3 3M15 18.5l1-3 2 2z" /></>,
  quote: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M8 13c0-2 1-3 2.5-3.5M13 13c0-2 1-3 2.5-3.5M8 13v2h2v-2zM13 13v2h2v-2z" /></>,
  promo: <><path d="M4 9h11l-2.5-2.5M20 15H9l2.5 2.5" /><path d="M20 9v3M4 15v-3" /></>,
  launch: <><path d="M3 19c5-1 9-5 11-12" /><circle cx="15" cy="5.5" r="2" /><path d="M3 21h18" /></>,
  partner: <><circle cx="9" cy="12" r="5" /><circle cx="15" cy="12" r="5" /></>,
};

export function ServiceRows({ id = "svc" }: { id?: string }) {
  const [open, setOpen] = useState<string | null>("motion");
  const [picked, setPicked] = useState<string[]>(["motion"]);
  const [toast, setToast] = useState("");

  const brief = useMemo(() => {
    const items = services.filter((s) => picked.includes(s.id));
    const oneOff = items.filter((s) => s.price !== null && !s.unit).reduce((a, s) => a + (s.price as number), 0);
    const monthly = items.find((s) => s.unit);
    const bundle = items.some((s) => s.price === null);
    const parts: string[] = [];
    if (oneOff) parts.push(`$${oneOff}`);
    if (monthly) parts.push(`$${monthly.price}–${monthly.price2}/mo`);
    if (bundle) parts.push(oneOff || monthly ? "+ launch plan" : "Launch plan, quoted");
    const total = parts.join(" + ").replace("+ + ", "+ ") || "$0";
    const lines = items.map((s) => `• ${s.name}${s.tag !== s.name ? ` (${s.tag})` : ""} — ${s.price === null ? "quoted" : s.priceLabel + (s.unit ?? "")}`);
    const text = [
      "Hi Bishal — here's a brief.",
      "",
      "Services:",
      ...lines,
      "",
      `Estimated: ${total} (USD)`,
      "",
      "Product:",
      "Launch date:",
      "Links:",
    ].join("\n");
    return { items, total, text };
  }, [picked]);

  const toggle = (sid: string) => setPicked((p) => (p.includes(sid) ? p.filter((x) => x !== sid) : [...p, sid]));
  const mail = `mailto:${contact.email}?subject=${encodeURIComponent("Brief — " + (brief.items.map((s) => s.name).join(", ") || "collab"))}&body=${encodeURIComponent(brief.text)}`;
  const dm = async () => {
    try { await navigator.clipboard.writeText(brief.text); setToast("Brief copied — paste it into the DM"); }
    catch { setToast("Opening X — tell me what you need"); }
    window.open(contact.x.url, "_blank", "noopener");
    setTimeout(() => setToast(""), 3200);
  };

  return (
    <div className="svc-box">
      <ul className="svc-rows">
        {services.map((s, i) => {
          const isOpen = open === s.id;
          const isPicked = picked.includes(s.id);
          return (
            <li key={s.id} className={`svc-row ${isOpen ? "is-open" : ""} ${isPicked ? "is-picked" : ""} ${s.featured ? "is-feat" : ""}`}>
              <div className="svc-top">
                <button type="button" className="svc-head" aria-expanded={isOpen} aria-controls={`${id}-${s.id}`} onClick={() => setOpen(isOpen ? null : s.id)} data-cursor={isOpen ? "Close" : "Open"}>
                  <span className="mono svc-n">{String(i + 1).padStart(2, "0")}</span>
                  <svg className="svc-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[s.icon]}</svg>
                  <span className="svc-name serif">{s.name}</span>
                  <span className="svc-tag mono">{[s.tag !== s.name && s.tag, s.featured && "most booked"].filter(Boolean).join(" · ")}</span>
                  <span className="svc-price serif num">{s.priceLabel}{s.unit && <small>{s.unit}</small>}</span>
                  <span className="svc-chev" aria-hidden="true"><i /><i /></span>
                </button>
                <button type="button" className="svc-add" aria-pressed={isPicked} onClick={() => toggle(s.id)} aria-label={`${isPicked ? "Remove" : "Add"} ${s.name} ${isPicked ? "from" : "to"} the brief`} data-cursor={isPicked ? "Remove" : "Add"}>
                  <span aria-hidden="true">{isPicked ? "Added" : "Add"}</span>
                  <i aria-hidden="true" />
                </button>
              </div>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div id={`${id}-${s.id}`} className="svc-body" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}>
                    <div className="svc-in">
                      <p className="svc-line serif">{s.line}</p>
                      <ul>
                        {s.deliverables.map((d) => <li key={d}>{d}</li>)}
                      </ul>
                      <p className="mono svc-turn">{s.turnaround}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>

      <div className="svc-brief" aria-live="polite">
        <div className="svc-sum">
          <p className="kicker">Your brief</p>
          <p className="svc-total serif num">{brief.total}</p>
          <p className="svc-items">{brief.items.map((s) => s.name).join(" · ") || "Add a service above"}</p>
        </div>
        <div className="svc-go">
          <a className="btn btn--deep" href={mail} data-cursor="Send">
            <span className="btn-t"><span>Email this brief</span><span aria-hidden="true">Email this brief</span></span>
          </a>
          <button type="button" className="btn btn--deep btn--ghost" onClick={dm} data-cursor="DM">
            <span className="btn-t"><span>Copy &amp; DM on X</span><span aria-hidden="true">Copy &amp; DM on X</span></span>
          </button>
        </div>
        <AnimatePresence>
          {toast && (
            <motion.p className="svc-toast mono" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -6, opacity: 0 }}>{toast}</motion.p>
          )}
        </AnimatePresence>
      </div>
      <p className="svc-terms">{terms} Posts typically go live within 48 hours, video in 3–4 days, and every deal ends with a performance report 72 hours after it goes live.</p>
    </div>
  );
}

export default function Services() {
  const sec = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = sec.current!;
    if (prefersReduced()) return;
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      gsap.from(q(".svc-hd > *"), { y: 50, autoAlpha: 0, stagger: 0.08, duration: 1.2, ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 72%", toggleActions: "play none none reverse" } });
      gsap.from(q(".svc-row"), { y: 40, autoAlpha: 0, stagger: 0.07, duration: 1, ease: "expo.out",
        scrollTrigger: { trigger: q(".svc-rows")[0], start: "top 82%", toggleActions: "play none none reverse" } });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section id="services" ref={sec} className="svc deep" data-chapter="services" aria-labelledby="svc-title">
      <div className="wrap">
        <div className="svc-hd">
          <p className="kicker"><span className="mono">04</span> Services &amp; rates</p>
          <h2 id="svc-title" className="h2">Every price, <em>in public.</em></h2>
          <p className="lede">Anyone can tweet. Few can make you look good. Every deal includes the asset, the post, and the numbers afterwards — no vague &ldquo;exposure&rdquo;.</p>
        </div>
        <ServiceRows />
      </div>
    </section>
  );
}
