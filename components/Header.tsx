"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ThemeSwitch from "./ThemeSwitch";
import { chapters, pages, contact } from "@/lib/data";
import { useMagnetic } from "@/lib/useMagnetic";
import { world } from "@/lib/world";

/*
  Top row: wordmark, Light / System / Dark, menu. Under it a row of chips you can
  swipe: on the dive they jump to a chapter (and light up as you reach it), on the
  separate pages they move between pages. The chips tuck away while you scroll
  down and come back the moment you scroll up.
*/
const homeChips = [
  ...chapters.filter((c) => c.id !== "surface").map((c) => ({ href: `#${c.id}`, id: c.id, label: c.id === "contact" ? "Contact" : c.label })),
  ...pages.filter((p) => p.href !== "/partners" && p.href !== "/audience").map((p) => ({ href: p.href, id: p.href, label: p.label })),
];
const pageChips = [{ href: "/", id: "/", label: "Home" }, ...pages.map((p) => ({ href: p.href, id: p.href, label: p.label }))];

export default function Header({ home = false, current }: { home?: boolean; current?: string }) {
  const [open, setOpen] = useState(false);
  const [chapter, setChapter] = useState(chapters[0]);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLElement>(null);
  useMagnetic(btn, 0.25);
  const chips = home ? homeChips : pageChips;
  const active = home ? chapter.id : current;

  // keep the lit chip in view inside its own row (never scrolls the page)
  useEffect(() => {
    const row = chipsRef.current;
    const on = row?.querySelector<HTMLElement>('[aria-current]');
    if (!row || !on) return;
    const l = on.offsetLeft - 16, r = on.offsetLeft + on.offsetWidth + 16;
    if (l < row.scrollLeft || r > row.scrollLeft + row.clientWidth) row.scrollTo({ left: Math.max(0, l - 24), behavior: "smooth" });
  }, [active]);

  // chips tuck while scrolling down, return on the way up and near the top
  useEffect(() => {
    const root = document.documentElement;
    let lastY = window.scrollY, ticking = false;
    const read = () => {
      ticking = false;
      const y = window.scrollY, d = y - lastY;
      if (y < 60) root.classList.remove("hd-tuck");
      else if (d > 6) root.classList.add("hd-tuck");
      else if (d < -6) root.classList.remove("hd-tuck");
      if (Math.abs(d) > 6 || y < 60) lastY = y;
    };
    const on = () => { if (!ticking) { ticking = true; requestAnimationFrame(read); } };
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); root.classList.remove("hd-tuck"); };
  }, []);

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
    // the menu is opaque: stop drawing the lake underneath while it's open
    world.paused = open;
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

  const toggle = () => setOpen((o) => !o);
  const close = () => setOpen(false);
  const pre = home ? "" : "/";

  return (
    <>
      <header className={`hd ${home ? "" : "hd--page"} ${open ? "is-open" : ""}`}>
        <div className="hd-row">
          <a className="hd-brand" href="/" aria-label="Bishal27, home" data-cursor="Home">
            <img src="/pfp.webp" alt="" width={30} height={30} />
            <span>Bishal<b>27</b></span>
          </a>
          <div className="hd-r">
            <ThemeSwitch />
            <button ref={btn} type="button" className="hd-menu" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="menu" onClick={toggle} data-cursor={open ? "Close" : "Menu"}>
              <span className="hd-menu-t" aria-hidden="true">{open ? "Close" : "Menu"}</span>
              <span className="hd-menu-i" aria-hidden="true"><i /><i /></span>
            </button>
          </div>
        </div>
        <nav className="hd-chips" ref={chipsRef} aria-label={home ? "Sections" : "Pages"} aria-hidden={open || undefined}>
          {chips.map((c) => (
            <a key={c.id} href={c.href} tabIndex={open ? -1 : undefined} aria-current={c.id === active ? (home ? "location" : "page") : undefined}>{c.label}</a>
          ))}
        </nav>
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
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.33, 1, 0.68, 1] }}
          >
            <div className="menu-in">
              <nav className="menu-ch" aria-label="Chapters">
                <p className="kicker">The dive</p>
                <ol>
                  {chapters.map((c, i) => (
                    <motion.li key={c.id} initial={{ y: 28, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.08 + i * 0.04, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
                      <a href={`${pre}#${c.id}`} onClick={close} data-cursor="Go">
                        <span className="mono">{c.n}</span>
                        <span className="serif">{c.label}</span>
                      </a>
                    </motion.li>
                  ))}
                </ol>
              </nav>
              <motion.div className="menu-side" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22, duration: 0.5 }}>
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
