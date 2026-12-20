"use client";

import { useEffect } from "react";
import { gsap, ScrollTrigger, prefersReduced } from "@/lib/gsap";
import { prog, direct } from "@/lib/director";
import World from "./World";
import Fx from "./Fx";
import Header from "./Header";
import Cursor from "./Cursor";
import Loader from "./Loader";
import SmoothScroll from "./SmoothScroll";
import Hero from "./Hero";
import Reach from "./Reach";
import Audience from "./Audience";
import Reel from "./Reel";
import Services from "./Services";
import Partners from "./Partners";
import Contact from "./Contact";

/* The home page: one continuous dive. Sections build their own pins and
   reveals; this ties the depth of the water to where you are between them. */
export default function Experience() {
  useEffect(() => {
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: "#reach",
        start: "top top",
        endTrigger: "#services",
        end: "bottom bottom",
        onUpdate: (s) => { prog.deep = s.progress; direct(); },
        onRefresh: (s) => { prog.deep = s.progress; direct(); },
      });
      ScrollTrigger.create({
        trigger: "#partners",
        start: "top bottom",
        end: "bottom top",
        onUpdate: (s) => { prog.ascend = s.progress; direct(); },
        onRefresh: (s) => { prog.ascend = s.progress; direct(); },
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
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);
    if (prefersReduced()) document.documentElement.classList.add("reduced");
    return () => {
      ctx.revert();
      window.removeEventListener("load", refresh);
    };
  }, []);

  return (
    <>
      <World />
      <Fx />
      <div className="grain" aria-hidden="true" />
      <SmoothScroll />
      <Header home />
      <Cursor />
      <main id="main">
        <Hero />
        <Reach />
        <Audience />
        <Reel />
        <Services />
        <Partners />
        <Contact />
      </main>
      <Loader />
    </>
  );
}
