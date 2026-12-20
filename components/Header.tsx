"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ThemeSwitch from "./ThemeSwitch";
import { chapters, pages, contact } from "@/lib/data";
import { useMagnetic } from "@/lib/useMagnetic";

/*
  Wordmark, the chapter you're in, the theme switch and a menu. The menu opens
  as an ink circle from the button and lists the chapters of the dive, the
  separate pages and the three ways to reach Bishal.
*/
export default function Header({ home = false, current }: { home?: boolean; current?: string }) {
  const [open, setOpen] = useState(false);
  const [chapter, setChapter] = useState(chapters[0]);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [origin, setOrigin] = useState("100% 0%");
  useMagnetic(btn, 0.25);

  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      const c = chapters.find((x) => x.id === id);
      if (c) setChapter(c);
    };
    document.addEventListener("b:chapter", on);
    return () => document.removeEventListener("b:chapter", on);
  }, []);

  useEffect(() => {
    document.dispatchEvent(new CustomEvent("b:lock", { detail: open }));
    if (!open) return;
    const first = panel.current?.querySelector<HTMLElement>("a, button");
    setTimeout(() => first?.focus(), 60);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); btn.current?.focus(); }
      if (e.key === "Tab" && panel.current) {
        const f = Array.from(panel.current.querySelectorAll<HTMLElement>("a, button"));
        if (!f.length) return;
        const a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);

  const toggle = () => {
    const r = btn.current?.getBoundingClientRect();
    if (r) setOrigin(`${r.left + r.width / 2}px ${r.top + r.height / 2}px`);
    setOpen((o) => !o);
  };
  const close = () => setOpen(false);
  const pre = home ? "" : "/";

  return (
    <>
      <header className={`hd ${home ? "" : "hd--page"} ${open ? "is-open" : ""}`}>
        <a className="hd-brand" href="/" aria-label="Bishal27, home" data-cursor="Home">
          <img src="/pfp.webp" alt="" width={30} height={30} />
          <span>Bishal<b>27</b></span>
        </a>
        {home && (
          <div className="hd-chapter" aria-hidden="true">
            <span className="mono">{chapter.n}</span>
            <span className="hd-chl" key={chapter.id}>{chapter.label}</span>
          </div>
        )}
        <div className="hd-r">
          <ThemeSwitch />
          <button ref={btn} type="button" className="hd-menu" aria-expanded={open} aria-controls="menu" onClick={toggle} data-cursor={open ? "Close" : "Menu"}>
            <span className="hd-menu-t">{open ? "Close" : "Menu"}</span>
            <span className="hd-menu-i" aria-hidden="true"><i /><i /></span>
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="menu"
            data-lenis-prevent
            ref={panel}
            className="menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ clipPath: `circle(0px at ${origin})` }}
            animate={{ clipPath: `circle(150vmax at ${origin})` }}
            exit={{ clipPath: `circle(0px at ${origin})` }}
            transition={{ duration: 0.75, ease: [0.65, 0, 0.35, 1] }}
          >
            <div className="menu-in">
              <nav className="menu-ch" aria-label="Chapters">
                <p className="kicker">The dive</p>
                <ol>
                  {chapters.map((c, i) => (
                    <motion.li key={c.id} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.18 + i * 0.05, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
                      <a href={`${pre}#${c.id}`} onClick={close} data-cursor="Go">
                        <span className="mono">{c.n}</span>
                        <span className="serif">{c.label}</span>
                      </a>
                    </motion.li>
                  ))}
                </ol>
              </nav>
              <motion.div className="menu-side" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.6 }}>
                <nav aria-label="Pages">
                  <p className="kicker">Pages</p>
                  <ul>
                    {pages.map((p) => (
                      <li key={p.href}>
                        <a href={p.href} aria-current={current === p.href ? "page" : undefined}>{p.label}</a>
                      </li>
                    ))}
                  </ul>
                </nav>
                <div>
                  <p className="kicker">Reach me</p>
                  <ul>
                    <li><a href={contact.x.url} target="_blank" rel="noopener">X · {contact.x.handle}</a></li>
                    <li><a href={contact.telegram.url} target="_blank" rel="noopener">Telegram · {contact.telegram.handle}</a></li>
                    <li><a href={`mailto:${contact.email}`}>{contact.email}</a></li>
                  </ul>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
