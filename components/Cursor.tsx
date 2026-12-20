"use client";

import { useEffect, useRef } from "react";
import { gsap, finePointer, prefersReduced } from "@/lib/gsap";

/* Desktop only. A dot and a ring; the ring grows into a label over anything
   that does something (data-cursor), and becomes a lure over the hero's water. */
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!finePointer() || prefersReduced()) return;
    document.documentElement.classList.add("has-cursor");
    const d = dot.current!, r = ring.current!;
    const label = r.querySelector("span")!;
    const dx = gsap.quickTo(d, "x", { duration: 0.08 }), dy = gsap.quickTo(d, "y", { duration: 0.08 });
    const rx = gsap.quickTo(r, "x", { duration: 0.45, ease: "expo.out" }), ry = gsap.quickTo(r, "y", { duration: 0.45, ease: "expo.out" });
    let state = "";
    const move = (e: PointerEvent) => {
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      const t = (e.target as Element).closest?.("[data-cursor], a, button, input, [data-cursor-zone]") as HTMLElement | null;
      let next = "";
      if (t) {
        if (t.matches("input")) next = "drag";
        else if (t.hasAttribute("data-cursor-zone")) next = "zone";
        else next = "label:" + (t.getAttribute("data-cursor") ?? "");
      }
      if (next !== state) {
        state = next;
        r.classList.toggle("is-hover", next.startsWith("label:"));
        r.classList.toggle("is-zone", next === "zone");
        r.classList.toggle("is-drag", next === "drag");
        const text = next.startsWith("label:") ? next.slice(6) : next === "zone" ? "Cast" : "";
        label.textContent = text;
        r.classList.toggle("has-label", Boolean(text));
      }
    };
    const down = () => r.classList.add("is-down");
    const up = () => r.classList.remove("is-down");
    const leave = () => { d.style.opacity = "0"; r.style.opacity = "0"; };
    const enter = () => { d.style.opacity = ""; r.style.opacity = ""; };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.addEventListener("pointerleave", leave);
    document.addEventListener("pointerenter", enter);
    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("pointerleave", leave);
      document.removeEventListener("pointerenter", enter);
    };
  }, []);

  return (
    <>
      <div ref={ring} className="cur-ring" aria-hidden="true"><span /></div>
      <div ref={dot} className="cur-dot" aria-hidden="true" />
    </>
  );
}
