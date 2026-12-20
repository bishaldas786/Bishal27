"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, prefersReduced, noPin } from "@/lib/gsap";
import { prog, direct } from "@/lib/director";
import { world } from "@/lib/world";
import { contact, source } from "@/lib/data";
import { Character } from "./Hero";
import Btn from "./Btn";

/* Chapter 06. The camera surfaces into a sunset; the same figure, in
   silhouette, on the same window. Reach the very bottom and something bites. */
export default function Contact() {
  const sec = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const el = sec.current!;
    const reduced = prefersReduced();
    const still = noPin();
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "none" } });
      tl.fromTo(q(".cta-scene"), { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out" }, 0.15)
        .from(q(".cta-h .ln > span"), { yPercent: 115, duration: 0.25, stagger: 0.05, ease: "power3.out" }, 0.42)
        .from(q(".cta-k, .cta-lede, .cta-go, .cta-foot"), { autoAlpha: 0, y: 30, duration: 0.2, stagger: 0.04 }, 0.5)
        .to({}, { duration: 0.3 });
      ScrollTrigger.create({
        trigger: el,
        // flat page: the sunset rises as the section comes up, the copy is simply there
        start: still ? "top bottom" : "top top",
        end: "bottom bottom",
        scrub: still ? true : 0.5,
        animation: still ? undefined : tl,
        onUpdate: (s) => {
          prog.contact = s.progress;
          direct();
          world.bite = s.progress > 0.985 ? 1 : 0;
          el.classList.toggle("is-bite", s.progress > 0.985);
        },
        onRefresh: (s) => { prog.contact = s.progress; direct(); },
      });
      if (still) tl.progress(1);
    }, el);
    return () => ctx.revert();
  }, []);

  const copy = async () => {
    try { await navigator.clipboard.writeText(contact.email); setCopied(true); setTimeout(() => setCopied(false), 2200); } catch {}
  };

  return (
    <section id="contact" ref={sec} className="cta" data-chapter="contact" data-land="end" aria-labelledby="cta-title">
      <div className="cta-pin">
        <div className="cta-scene" aria-hidden="true">
          <Character which="sunset" />
        </div>
        <div className="cta-copy wrap">
          <p className="kicker cta-k"><span className="mono">06</span> Back at the surface</p>
          <h2 id="cta-title" className="display cta-h">
            <span className="ln"><span>Let&apos;s create</span></span>
            <span className="ln"><span>something <em>worth</em></span></span>
            <span className="ln"><span><em>remembering.</em></span></span>
          </h2>
          <p className="lede cta-lede">Send the product, the launch date and what you need. I reply on X fastest.</p>
          <div className="cta-go">
            <Btn href={contact.x.url} external arrow cursor="DM">{`DM on X · ${contact.x.handle}`}</Btn>
            <Btn href={contact.telegram.url} external variant="btn--ghost" cursor="Telegram">{`Telegram · ${contact.telegram.handle}`}</Btn>
            <span className="cta-mail">
              <Btn href={`mailto:${contact.email}?subject=${encodeURIComponent("Collab enquiry — Bishal27")}`} variant="btn--ghost" cursor="Email">Email</Btn>
              <button type="button" className="cta-copy-b mono" onClick={copy} aria-live="polite">{copied ? "Copied ✓" : contact.email}</button>
            </span>
          </div>
        </div>
        <p className="cta-bite mono" aria-live="polite">Caught one. It&apos;s you — thanks for scrolling all the way.</p>
        <footer className="cta-foot wrap">
          <span>© 2026 Bishal27 · {contact.x.handle}</span>
          <span>Figures — {source}</span>
          <a href="#surface" data-cursor="Up">Back to the surface ↑</a>
        </footer>
      </div>
    </section>
  );
}
