"use client";

import { useEffect } from "react";
import { gsap, ScrollTrigger, prefersReduced } from "@/lib/gsap";
import { prog, direct } from "@/lib/director";
import World from "./World";
import Fx from "./Fx";
import Header from "./Header";
import SmoothScroll from "./SmoothScroll";
import Hero from "./Hero";
import Work from "./Work";
import Analytics from "./Analytics";
import Clients from "./Clients";
import Pricing from "./Pricing";
import Contact from "./Contact";

/* The home page: the lake, then plain paper (work, numbers, partners, prices),
   then the sunset. No loading screen: the page is ready as soon as the type is. */
export default function Experience() {
  useEffect(() => {
    const root = document.documentElement;
    const ctx = gsap.context(() => {
      // while the paper covers the lake, it quietly turns into the sunset
      ScrollTrigger.create({
        trigger: "#work",
        start: "top top",
        endTrigger: "#services",
        end: "bottom bottom",
        onUpdate: (s) => { prog.deep = s.progress; direct(); },
        onRefresh: (s) => { prog.deep = s.progress; direct(); },
      });
      document.querySelectorAll<HTMLElement>("[data-chapter]").forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 55%",
          end: "bottom 45%",
          onToggle: (s) => { if (s.isActive) document.dispatchEvent(new CustomEvent("b:chapter", { detail: el.dataset.chapter })); },
        });
      });
    });
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    if (prefersReduced()) root.classList.add("reduced");

    // ready: as soon as the fonts are in (never more than 600ms)
    let done = false;
    const ready = () => {
      if (done) return;
      done = true;
      root.classList.add("loaded");
      document.dispatchEvent(new Event("b:loaded"));
      refresh();
    };
    document.fonts?.ready.then(ready);
    const cap = window.setTimeout(ready, 600);

    // smooth text reveal: things rise into place the first time they arrive
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll("[data-rv]").forEach((n) => io.observe(n));

    return () => {
      ctx.revert();
      io.disconnect();
      clearTimeout(cap);
      window.removeEventListener("load", refresh);
    };
  }, []);

  return (
    <>
      <World />
      <Fx />
      <SmoothScroll />
      <Header home />
      <main id="main">
        <Hero />
        <Work />
        <Analytics />
        <Clients />
        <Pricing />
        <Contact />
      </main>
    </>
  );
}
