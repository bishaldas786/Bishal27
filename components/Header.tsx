"use client";

import { useEffect, useState } from "react";
import ThemeSwitch from "./ThemeSwitch";

/*
  Wordmark, four links, Light / System / Dark. On phones the links sit on their
  own row under the wordmark; that row tucks away while you scroll down and
  comes back on the way up. The link for the section you're in is lit.
*/
const nav = [
  { id: "work", label: "Work" },
  { id: "analytics", label: "Analytics" },
  { id: "services", label: "Services" },
  { id: "contact", label: "Contact" },
];

export default function Header({ home = false }: { home?: boolean; current?: string }) {
  const [active, setActive] = useState("");

  useEffect(() => {
    const on = (e: Event) => setActive((e as CustomEvent<string>).detail);
    document.addEventListener("b:chapter", on);
    return () => document.removeEventListener("b:chapter", on);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    let lastY = window.scrollY, ticking = false;
    const read = () => {
      ticking = false;
      const y = window.scrollY, d = y - lastY;
      root.classList.toggle("hd-solid", y > 24);
      if (y < 60) root.classList.remove("hd-tuck");
      else if (d > 6) root.classList.add("hd-tuck");
      else if (d < -6) root.classList.remove("hd-tuck");
      if (Math.abs(d) > 6 || y < 60) lastY = y;
    };
    const on = () => { if (!ticking) { ticking = true; requestAnimationFrame(read); } };
    window.addEventListener("scroll", on, { passive: true });
    read();
    return () => { window.removeEventListener("scroll", on); root.classList.remove("hd-tuck", "hd-solid"); };
  }, []);

  const pre = home ? "" : "/";
  return (
    <header className={`hd ${home ? "" : "hd--page"}`}>
      <div className="hd-row">
        <a className="hd-brand" href={home ? "#surface" : "/"} aria-label="Bishal27, home">
          Bishal<b>27</b>
        </a>
        <nav className="hd-nav" aria-label="Sections">
          {nav.map((n) => (
            <a key={n.id} href={`${pre}#${n.id}`} aria-current={active === n.id ? "location" : undefined}>{n.label}</a>
          ))}
        </nav>
        <div className="hd-r">
          <ThemeSwitch />
        </div>
      </div>
    </header>
  );
}
