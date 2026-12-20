"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, prefersReduced, noPin, finePointer } from "@/lib/gsap";
import { films } from "@/lib/data";

/*
  Chapter 03. A pinned player: scrolling moves from one film to the next with
  a wipe, the active one plays, the rest wait. Custom controls, scrubbing,
  fullscreen, and hover previews on the timeline. The cuts carry no audio
  track, so the sound control says so instead of pretending.
*/

const PIN = 2.6; // screens of scroll the reel stays pinned for

const fmt = (t: number) => (isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}` : "0:00");

function hasAudio(v: HTMLVideoElement) {
  const a = v as HTMLVideoElement & { mozHasAudio?: boolean; webkitAudioDecodedByteCount?: number; audioTracks?: { length: number } };
  return Boolean(a.mozHasAudio || (a.webkitAudioDecodedByteCount ?? 0) > 0 || (a.audioTracks && a.audioTracks.length));
}

export function Player({ index, active, warm = true, onReady }: { index: number; active: boolean; warm?: boolean; onReady?: () => void }) {
  const f = films[index];
  const v = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0); // whole seconds, for the label only
  const seekEl = useRef<HTMLInputElement>(null);
  const fill = useRef<HTMLCanvasElement>(null); // ambient light around a vertical film
  const dragging = useRef(false);
  const [dur, setDur] = useState(0);
  const [audio, setAudio] = useState<boolean | null>(null);
  const [muted, setMuted] = useState(true);
  const [waiting, setWaiting] = useState(false);
  const [ui, setUi] = useState(false); // touch: controls shown after a tap, then tucked away
  const uiT = useRef(0);
  const peek = () => { setUi(true); clearTimeout(uiT.current); uiT.current = window.setTimeout(() => setUi(false), 2600); };
  const userPaused = useRef(false);

  // a film that comes back on screen starts from its first frame
  const wasActive = useRef(false);
  useEffect(() => {
    const el = v.current!;
    if (active && !wasActive.current) {
      userPaused.current = false;
      if (el.currentTime > 0.05 && el.readyState >= 1) el.currentTime = 0;
    }
    wasActive.current = active;
    if (active && !userPaused.current) el.play().catch(() => {});
    else if (!active) el.pause();
  }, [active]);

  // fetch the whole file before it's needed, so a switch never waits on the network
  useEffect(() => {
    const el = v.current!;
    if (!warm || el.preload === "auto") return;
    el.preload = "auto";
    if (el.readyState < 3 && el.paused) el.load();
  }, [warm]);

  // the progress line follows every decoded frame, not the 4-per-second timeupdate
  useEffect(() => {
    const el = v.current as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: () => void) => number;
      cancelVideoFrameCallback?: (id: number) => void;
    };
    const rvfc = typeof el.requestVideoFrameCallback === "function";
    let id = 0, alive = true, lastSec = -1, looping = false;
    const draw = () => {
      const d = el.duration || 0;
      if (d) box.current?.style.setProperty("--pp", String(el.currentTime / d));
      if (!dragging.current && seekEl.current && d) {
        seekEl.current.value = String(el.currentTime);
        seekEl.current.style.setProperty("--p", String(el.currentTime / d));
      }
      // ambient: the film itself, 12×20 px, blurred by CSS around the frame (a few µs a frame)
      if (fill.current && el.readyState >= 2) {
        try { fill.current.getContext("2d")?.drawImage(el, 0, 0, 12, 20); } catch {}
      }
      const sec = Math.floor(el.currentTime);
      if (sec !== lastSec) { lastSec = sec; setT(sec); }
    };
    const cancel = () => { if (rvfc) el.cancelVideoFrameCallback?.(id); else cancelAnimationFrame(id); };
    // exactly one loop, alive only while the film plays
    const loop = () => {
      if (!alive || el.paused) { looping = false; return; }
      draw();
      id = rvfc ? el.requestVideoFrameCallback!(loop) : requestAnimationFrame(loop);
    };
    const start = () => { if (looping) return; looping = true; cancel(); loop(); };
    const stop = () => { looping = false; cancel(); draw(); };
    el.addEventListener("play", start);
    el.addEventListener("pause", stop);
    el.addEventListener("seeked", draw);
    el.addEventListener("loadeddata", draw);
    if (!el.paused) start(); else draw();
    return () => {
      alive = false;
      el.removeEventListener("play", start);
      el.removeEventListener("pause", stop);
      el.removeEventListener("seeked", draw);
      el.removeEventListener("loadeddata", draw);
      cancel();
    };
  }, []);

  useEffect(() => {
    const el = v.current!;
    const meta = () => { setDur(el.duration); onReady?.(); };
    const pl = () => { setPlaying(true); setTimeout(() => setAudio(hasAudio(el)), 600); };
    const pa = () => setPlaying(false);
    const wt = () => setWaiting(true);
    const go = () => setWaiting(false);
    el.addEventListener("waiting", wt);
    el.addEventListener("playing", go);
    el.addEventListener("canplay", go);
    el.addEventListener("loadedmetadata", meta);
    el.addEventListener("play", pl);
    el.addEventListener("pause", pa);
    if (el.readyState >= 1) meta(); // metadata can land before hydration
    return () => {
      el.removeEventListener("loadedmetadata", meta);
      el.removeEventListener("play", pl);
      el.removeEventListener("pause", pa);
      el.removeEventListener("waiting", wt);
      el.removeEventListener("playing", go);
      el.removeEventListener("canplay", go);
      clearTimeout(uiT.current);
    };
  }, [onReady]);

  // on a touchscreen the first tap on the picture shows the controls instead of stopping the film
  const tapVideo = () => {
    if (window.matchMedia("(hover: none)").matches && !ui && !v.current!.paused) { peek(); return; }
    toggle();
  };
  const toggle = () => {
    const el = v.current!;
    peek();
    if (el.paused) { userPaused.current = false; el.play().catch(() => {}); }
    else { userPaused.current = true; el.pause(); }
  };
  // scrubbing: one seek per frame at most, fastSeek where the browser has it
  const pendingSeek = useRef<number | null>(null);
  const seek = (val: number) => {
    const el = v.current as HTMLVideoElement & { fastSeek?: (t: number) => void };
    seekEl.current?.style.setProperty("--p", String(el.duration ? val / el.duration : 0));
    setT(Math.floor(val));
    if (pendingSeek.current !== null) { pendingSeek.current = val; return; }
    pendingSeek.current = val;
    requestAnimationFrame(() => {
      const to = pendingSeek.current!;
      pendingSeek.current = null;
      if (dragging.current && el.fastSeek) el.fastSeek(to); else el.currentTime = to;
    });
  };
  const endDrag = () => {
    dragging.current = false;
    const el = v.current!;
    if (seekEl.current) el.currentTime = Number(seekEl.current.value); // land on the exact frame
  };
  const full = () => {
    const el = box.current as HTMLDivElement & { webkitRequestFullscreen?: () => void };
    const vid = v.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (el.requestFullscreen) el.requestFullscreen().catch(() => vid.webkitEnterFullscreen?.());
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    else vid.webkitEnterFullscreen?.();
  };
  const sound = () => {
    const el = v.current!;
    if (!audio) return;
    if (el.muted) {
      el.muted = false;
      el.volume = 0;
      gsap.to(el, { volume: 1, duration: 0.6 });
      setMuted(false);
    } else {
      gsap.to(el, { volume: 0, duration: 0.4, onComplete: () => { el.muted = true; } });
      setMuted(true);
    }
  };

  return (
    <div ref={box} className={`pl ${f.h > f.w ? "pl--v" : ""} ${playing ? "is-playing" : ""} ${ui ? "ui-on" : ""} ${waiting && playing ? "is-waiting" : ""}`}
      data-cursor={playing ? "Pause" : "Play"}>
      {f.h > f.w && <canvas ref={fill} className="pl-fill" width={12} height={20} aria-hidden="true" />}
      <span className="pl-spin" aria-hidden="true" />
      <video ref={v} src={f.src} poster={f.poster} muted playsInline loop preload="metadata" width={f.w} height={f.h} disableRemotePlayback
        onClick={tapVideo} aria-label={`${f.title}, ${f.kind}`} />
      <div className="pl-ui" data-cursor="">
        <button type="button" className="pl-b" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
          {playing ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" /></svg>
          )}
        </button>
        <span className="pl-t mono">{fmt(t)} / {dur ? fmt(dur) : f.duration}</span>
        <input ref={seekEl} className="pl-seek" type="range" min={0} max={dur || 1} step={0.01} defaultValue={0}
          onPointerDown={() => { dragging.current = true; }} onPointerUp={endDrag} onPointerCancel={endDrag}
          onInput={(e) => seek(Number((e.target as HTMLInputElement).value))}
          aria-label="Seek" aria-valuetext={`${fmt(t)} of ${dur ? fmt(dur) : f.duration}`} />
        <button type="button" className={`pl-b pl-snd ${audio ? "" : "is-mute"}`} onClick={sound} disabled={!audio} aria-label={audio ? (muted ? "Sound on" : "Sound off") : "This cut has no audio"}
          title={audio ? undefined : "Silent cut — sound is added per brief"}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 9v6h4l5 4V5L8 9z" />
            {audio && !muted ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
          </svg>
        </button>
        <button type="button" className="pl-b" onClick={full} aria-label="Fullscreen">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
        </button>
      </div>
    </div>
  );
}

export default function Reel() {
  const sec = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  activeRef.current = active;
  const [inView, setInView] = useState(false);
  const [warm, setWarm] = useState(false);
  const [live, setLive] = useState(1); // bitmask: films allowed to play (both during a wipe)
  const st = useRef<ScrollTrigger | null>(null);
  const prev = useRef<HTMLDivElement>(null);
  const prevV = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = sec.current!;
    const reduced = prefersReduced();
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      // "on screen" has to span the whole pin, not just the section's own height
      const io = ScrollTrigger.create({
        trigger: el, start: "top 60%",
        end: () => "+=" + (el.offsetHeight + window.innerHeight * 0.2 + (noPin() ? 0 : window.innerHeight * PIN)),
        onToggle: (s) => setInView(s.isActive),
      });
      // start pulling every film down while the reel is still a few screens away
      ScrollTrigger.create({ trigger: el, start: "top 300%", once: true, onEnter: () => setWarm(true) });
      if (reduced) { setLive(0); return; } // reduced motion: nothing autoplays; every film waits for its play button
      if (noPin()) {
        // flat page: the films sit one under another and each plays while it's mostly on screen
        const vis = new Map<number, number>();
        const obs = new IntersectionObserver((es) => {
          es.forEach((e) => vis.set(Number((e.target as HTMLElement).dataset.i), e.intersectionRatio));
          // the most visible film is the current one and always plays; any other plays while it's half on screen
          let mask = 0, best = -1, bestR = 0.2;
          vis.forEach((r, i) => { if (r >= 0.5) mask |= 1 << i; if (r > bestR) { bestR = r; best = i; } });
          if (best >= 0) { mask |= 1 << best; setActive(best); }
          setLive(mask);
        }, { threshold: [0, 0.2, 0.35, 0.5, 0.65, 0.8, 1] });
        q(".reel-pane").forEach((p: Element, i: number) => { (p as HTMLElement).dataset.i = String(i); obs.observe(p); });
        return () => obs.disconnect();
      }
      const panes = q(".reel-pane");
      const inner = q(".reel-pane-in");
      const titles = q(".reel-title");
      // the wipe is a transform mask (pane slides up, its content counter-slides),
      // so the compositor moves it and the playing video never repaints
      gsap.set(panes.slice(1), { yPercent: 100 });
      gsap.set(inner.slice(1), { yPercent: -100, scale: 1.12 });
      gsap.set(titles.slice(1), { yPercent: 110 });
      const tl = gsap.timeline({ defaults: { ease: "none" } });
      for (let i = 1; i < panes.length; i++) {
        const at = i - 0.35;
        tl.to(panes[i], { yPercent: 0, duration: 0.35, ease: "power3.inOut" }, at)
          .to(inner[i], { yPercent: 0, duration: 0.35, ease: "power3.inOut" }, at)
          .to(inner[i], { scale: 1, duration: 0.5, ease: "power2.out" }, at)
          .to(inner[i - 1], { scale: 0.94, yPercent: -6, opacity: 0, duration: 0.35, ease: "power2.in" }, at)
          .to(titles[i - 1], { yPercent: -110, duration: 0.25, ease: "power2.in" }, at)
          .to(titles[i], { yPercent: 0, duration: 0.3, ease: "power3.out" }, at + 0.1);
      }
      tl.to({}, { duration: 0.35 });
      st.current = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: () => "+=" + window.innerHeight * PIN,
        pin: true,
        scrub: 0.5,
        animation: tl,
        onUpdate: (s) => {
          const time = s.progress * tl.duration();
          setActive(Math.max(0, Math.min(films.length - 1, Math.floor(time + 0.175))));
          // the incoming film plays from the first pixel of its wipe; the outgoing one until it's covered
          let mask = 0;
          for (let i = 0; i < films.length; i++) {
            const from = i === 0 ? -1 : i - 0.36, to = i === films.length - 1 ? 1e9 : i + 1;
            if (time > from && time < to) mask |= 1 << i;
          }
          setLive(mask);
          el.style.setProperty("--rp", String(s.progress));
        },
      });
      void io;
    }, el);
    return () => ctx.revert();
  }, []);

  // timeline: click to jump (scrolls to that film), hover to preview
  const jump = useCallback((i: number) => {
    const s = st.current;
    if (!s) {
      // flat page: glide to that film
      const pane = sec.current?.querySelectorAll<HTMLElement>(".reel-pane")[i];
      if (pane) window.scrollTo({ top: pane.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.18, behavior: "smooth" });
      setActive(i);
      return;
    }
    const total = s.animation ? s.animation.duration() : films.length;
    const y = s.start + (s.end - s.start) * Math.min(1, (i + (i ? 0.05 : 0)) / total) + 2;
    const w = window as unknown as { __lenis?: { scrollTo: (y: number, o?: object) => void } };
    if (w.__lenis) w.__lenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  }, []);

  const lastPt = useRef({ x: -1, y: -1, i: -1 });
  useEffect(() => {
    // scrolling (or the pin advancing) can move a row out from under a still pointer
    const onScroll = () => {
      const { x, y, i } = lastPt.current;
      if (i < 0 || !prev.current) return;
      const row = x >= 0 ? document.elementFromPoint(x, y)?.closest<HTMLElement>(".reel-tl li") : null;
      const idx = row ? Array.from(row.parentElement!.children).indexOf(row) : -1;
      if (idx !== i || idx === activeRef.current) { lastPt.current.i = -1; gsap.to(prev.current, { autoAlpha: 0, scale: 0.9, duration: 0.25 }); prevV.current?.pause(); }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const showPrev = (i: number | null, e?: React.PointerEvent) => {
    if (!finePointer() || !prev.current || !prevV.current) return;
    lastPt.current = e ? { x: e.clientX, y: e.clientY, i: i ?? -1 } : { ...lastPt.current, i: i ?? -1 };
    if (i === null || i === active) { gsap.to(prev.current, { autoAlpha: 0, scale: 0.9, duration: 0.25 }); prevV.current.pause(); return; }
    if (prevV.current.getAttribute("src") !== films[i].src) prevV.current.src = films[i].src;
    prevV.current.play().catch(() => {});
    gsap.to(prev.current, { autoAlpha: 1, scale: 1, duration: 0.35, ease: "expo.out" });
    if (e) gsap.to(prev.current, { x: e.clientX + 24, y: e.clientY - 60, duration: 0.5, ease: "expo.out" });
  };

  return (
    <section id="reel" ref={sec} className="reel deep" data-chapter="reel" aria-labelledby="reel-title">
      <div className="reel-pin wrap">
        <div className="reel-info">
          <p className="kicker"><span className="mono">03</span> Reel</p>
          <h2 id="reel-title" className="h2 reel-h">This is the part <em>you&apos;re actually buying.</em></h2>
          <div className="reel-titles" aria-live="polite">
            {films.map((f, i) => (
              <div key={f.id} className="reel-title" aria-hidden={i !== active}>
                <p className="mono reel-kind">{f.n} — {f.kind}</p>
                <h3 className="serif">{f.title}</h3>
                <p className="reel-blurb">{f.blurb}</p>
              </div>
            ))}
          </div>
          <ol className="reel-tl" aria-label="Films">
            {films.map((f, i) => (
              <li key={f.id} className={i === active ? "is-on" : ""}>
                <button type="button" onClick={() => jump(i)} aria-current={i === active} data-cursor="Watch"
                  onPointerEnter={(e) => showPrev(i, e)} onPointerMove={(e) => showPrev(i, e)} onPointerLeave={() => showPrev(null)}>
                  <span className="mono">{f.n}</span>
                  <span>{f.title}</span>
                  <span className="mono reel-d">{f.duration}</span>
                  <i />
                </button>
              </li>
            ))}
          </ol>
          <p className="reel-note">Every frame built from scratch — type, 3D, UI and timing. These cuts are silent on purpose; sound is added per brief.</p>
        </div>
        <div className="reel-stage">
          {films.map((f, i) => (
            <div key={f.id} className={`reel-pane ${i === active ? "is-on" : ""}`} style={{ zIndex: i + 1 }}>
              <div className="reel-pane-in">
                <Player index={i} active={inView && (live & (1 << i)) !== 0} warm={warm || i === 0} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div ref={prev} className="reel-prev" aria-hidden="true">
        <video ref={prevV} muted playsInline loop preload="none" />
      </div>
    </section>
  );
}
