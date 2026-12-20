"use client";

import { useEffect, useRef, useState } from "react";

type Pref = "light" | "system" | "dark";
const OPTS: { t: Pref; label: string; icon: React.ReactNode }[] = [
  { t: "light", label: "Light", icon: <><circle cx="12" cy="12" r="4.2" /><path d="M12 2v2.4M12 19.6V22M4.2 4.2l1.7 1.7M18.1 18.1l1.7 1.7M2 12h2.4M19.6 12H22M4.2 19.8l1.7-1.7M18.1 5.9l1.7-1.7" /></> },
  { t: "system", label: "System", icon: <><rect x="3" y="4" width="18" height="12.5" rx="2.2" /><path d="M8.5 20.5h7M12 16.5v4" /></> },
  { t: "dark", label: "Dark", icon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /> },
];

/** Light / System / Dark. Day or night on the lake; the deep is the deep either way. */
export default function ThemeSwitch() {
  const [pref, setPref] = useState<Pref>("light");
  const seg = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    setPref((document.documentElement.dataset.pref as Pref) || "light");
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSys = () => {
      if (document.documentElement.dataset.pref === "system") apply("system", false);
    };
    mq.addEventListener("change", onSys);
    return () => mq.removeEventListener("change", onSys);
  }, []);

  useEffect(() => {
    const on = seg.current?.querySelector<HTMLElement>(`[data-t="${pref}"]`);
    if (on && thumb.current) {
      thumb.current.style.width = on.offsetWidth + "px";
      thumb.current.style.transform = `translateX(${on.offsetLeft}px)`;
    }
  }, [pref]);

  function apply(p: Pref, save = true) {
    const root = document.documentElement;
    root.dataset.pref = p;
    const dark = p === "dark" || (p === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    root.dataset.theme = dark ? "dark" : "light";
    document.dispatchEvent(new Event("b:theme"));
    if (save) try { localStorage.setItem("b-theme", p); } catch {}
    setPref(p);
  }

  return (
    <div className="seg" role="group" aria-label="Theme" ref={seg}>
      <span className="seg-t" ref={thumb} aria-hidden="true" />
      {OPTS.map((o) => (
        <button key={o.t} type="button" data-t={o.t} aria-pressed={pref === o.t} aria-label={o.label} title={o.label} onClick={() => apply(o.t)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{o.icon}</svg>
          <span className="lbl" aria-hidden="true">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
