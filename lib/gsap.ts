"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
}

export { gsap, ScrollTrigger };

export const prefersReduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** The site scrolls like a normal page: no pinned chapters, no scrubbed scenes, no smooth-scroll. */
export const FLAT = true;
/** Lay chapters out one after another instead of pinning them (flat site, or reduced motion). */
export const noPin = () => FLAT || prefersReduced();
export const finePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
