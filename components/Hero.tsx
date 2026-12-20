"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReduced, noPin } from "@/lib/gsap";
import { world, waterline, horizon, range, smooth } from "@/lib/world";
import { prog, direct } from "@/lib/director";
import Btn from "./Btn";

export function Character({ which }: { which: "hero" | "sunset" }) {
  return (
    <div className={`chr chr--${which}`}>
      <div className="chr-fig" data-rod={which}>
        <picture>
          <source srcSet="/char-cut.webp" type="image/webp" />
          <img src="/char-cut.png" alt={which === "hero" ? "Bishal, drawn in ink, fishing from the top of a browser window" : ""} width={700} height={724} draggable={false} />
        </picture>
        <i className="rod-a" />
        <i className="rod-b" />
        {which === "hero" && (
          <>
            <span className="blink blink--l" />
            <span className="blink blink--r" />
          </>
        )}
      </div>
      <div className="chr-leg" data-leg={which} />
      <div className="chr-refl" aria-hidden="true">
        <img src="/char-cut.webp" alt="" width={700} height={724} />
      </div>
    </div>
  );
}

export default function Hero() {
  const sec = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sec.current!;
    const reduced = prefersReduced();
    const still = noPin();
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      // entrance, once the loader lifts (with reduced motion there is no entrance: it's simply there)
      const intro = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
      if (!reduced) intro
        .from(q(".hero-h .ln > span"), { yPercent: 118, rotate: 4, duration: 1.5, stagger: 0.1 }, 0)
        .from(q(".hero-dot"), { y: -140, opacity: 0, duration: 1.1, ease: "bounce.out" }, 0.55)
        .from(q(".hero-k, .hero-lede, .hero-cta"), { y: 18, opacity: 0, duration: 1.1, stagger: 0.08 }, 0.35)
        .from(q(".hero-scene"), { y: 40, opacity: 0, duration: 1.6 }, 0.2)
;
      const play = () => { if (!reduced) intro.play(); };
      if (document.documentElement.classList.contains("loaded")) play();
      else document.addEventListener("b:loaded", play, { once: true });

      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: still ? "bottom top" : () => "+=" + window.innerHeight * 2.1,
        pin: !still,
        scrub: still ? true : 0.6,
        onUpdate: (self) => { prog.hero = self.progress; direct(); },
        onRefresh: (self) => { prog.hero = self.progress; direct(); },
      });
    }, el);

    // the camera: every frame, from `world`
    const scene = el.querySelector<HTMLElement>(".hero-scene")!;
    const copy = el.querySelector<HTMLElement>(".hero-copy")!;
    const tick = () => {
      const z = smooth(world.zoom);
      const H = window.innerHeight;
      const small = window.innerWidth < 800;
      const wl = waterline();
      // things on the surface ride up with the waterline as the camera goes under
      const contact = small ? 0.15 : 0.2;
      const lift = Math.max(0, wl - contact) * H;
      const hz = horizon();
      gsap.set(scene, {
        x: (small ? -8 : -11) * z + "vw",
        y: z * H * 0.05 - lift,
        scale: 1 + z * (small ? 0.18 : 0.3),
      });
      const fade = 1 - range(world.zoom, 0.08, 0.55);
      gsap.set(copy, { autoAlpha: fade, y: -z * 70 - lift * 0.4 });
      el.style.setProperty("--hz", String(hz));
    };
    gsap.ticker.add(tick);

    // click or tap the water to cast
    const pin = el.querySelector<HTMLElement>(".hero-pin")!;
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest("a, button")) return;
      const horY = (1 - horizon()) * window.innerHeight;
      if (e.clientY < horY + 14 || world.zoom > 0.05) return;
      window.dispatchEvent(new CustomEvent("b:cast", { detail: { x: e.clientX, y: e.clientY } }));
    };
    pin.addEventListener("pointerdown", onDown);

    return () => {
      gsap.ticker.remove(tick);
      pin.removeEventListener("pointerdown", onDown);
      ctx.revert();
    };
  }, []);

  return (
    <section id="surface" ref={sec} className="hero" data-chapter="surface" aria-labelledby="hero-title">
      <div className="hero-pin" data-cursor-zone="water">
        <div className="hero-copy wrap">
          <p className="kicker hero-k">AI researcher · <span className="hk-long">content </span>creator · motion designer</p>
          <h1 id="hero-title" className="display hero-h">
            <span className="ln"><span>I catch</span></span>
            <span className="ln"><span>what others</span></span>
            <span className="ln"><span><em>miss</em><span className="hero-dot" aria-hidden="true" /><span className="sr-only">.</span></span></span>
          </h1>
          <p className="lede hero-lede">Motion graphics and launch content for AI products.</p>
          <div className="hero-cta">
            <Btn href="#contact" arrow>Work with me</Btn>
          </div>
        </div>

        <div className="hero-scene">
          <Character which="hero" />
        </div>

        <p className="sr-only">Tip: click or tap the water to cast the line.</p>
      </div>
    </section>
  );
}
