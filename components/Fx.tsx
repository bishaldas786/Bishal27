"use client";

import { useEffect, useRef } from "react";
import { world, waterline, horizon, syncFlat, clamp, lerp, range, smooth } from "@/lib/world";

/*
  The 2D layer on top of the lake: the rest of the rod (the illustration cuts
  it off), the line, the bobber, ripples, birds, motes, dive bubbles, the hook
  that becomes the depth gauge while you're underwater, and the bite at the end.
*/

type P = { x: number; y: number };
type Ripple = { x: number; y: number; r: number; max: number; a: number };
type Drop = { x: number; y: number; vx: number; vy: number; life: number };
type Bubble = { x: number; y: number; r: number; vy: number; ph: number; life: number };
type Bird = { x: number; yf: number; v: number; s: number; ph: number; wait: number };

const SIGNAL = "#f04a24";
const DEEP = "235,231,221";
const IMG_W = 700;

const pt = (el: Element | null): P | null => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

function quad(a: P, c: P, b: P, t: number): P {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

export default function Fx() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    const root = document.documentElement;
    const reduced = world.reduced || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, dpr = 1;
    // drawn in CSS pixels at the viewport's real size, resized inside the frame right
    // before drawing (a stretched canvas would pull the rod away from the figure)
    let pending = false;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    };
    resize();
    const onResize = () => { pending = true; };
    window.addEventListener("resize", onResize);

    let ink = "21,23,27";
    const readInk = () => {
      ink = root.dataset.theme === "dark" ? "233,229,219" : "21,23,27";
    };
    readInk();
    document.addEventListener("b:theme", readInk);

    // pointer (for the bobber to follow) and casts
    let pointer: P | null = null;
    const onMove = (e: PointerEvent) => { pointer = { x: e.clientX, y: e.clientY }; };
    const onLeave = () => { pointer = null; };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    const bob: P & { vx: number; vy: number } = { x: -1, y: -1, vx: 0, vy: 0 };
    let castAnim: { from: P; to: P; t: number } | null = null;
    const ripples: Ripple[] = [];
    const drops: Drop[] = [];
    const bubbles: Bubble[] = [];
    const splash = (x: number, y: number, n = 10) => {
      ripples.push({ x, y, r: 3, max: 70, a: 0.8 }, { x, y, r: 1, max: 40, a: 0.6 });
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
        const sp = 1.6 + Math.random() * 2.6;
        drops.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 });
      }
    };
    const onCast = (e: Event) => {
      const d = (e as CustomEvent<P>).detail;
      if (!d || bob.x < 0) return;
      castAnim = { from: { x: bob.x, y: bob.y }, to: d, t: 0 };
    };
    window.addEventListener("b:cast", onCast);

    const birds: Bird[] = Array.from({ length: 6 }, (_, i) => ({
      x: Math.random() * W,
      // on a phone they keep low over the ridge, clear of the headline
      yf: W > 800 ? 0.25 + Math.random() * 0.5 : 0.06 + Math.random() * 0.16,
      v: 14 + Math.random() * 16,
      s: 5 + Math.random() * 5,
      ph: Math.random() * 6,
      wait: i * 2.5,
    }));
    const motes = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, ph: Math.random() * 6 }));

    let biteT = -1, lastShift = 0;
    let lastRip = 0, lastLegRip = 0, raf = 0;
    const t0 = performance.now();
    let last = t0;

    const ROD_C = 115, ROD_T = 190;
    const drawRod = (E: P, inner: P, s: number, tension: number) => {
      const dx = E.x - inner.x, dy = E.y - inner.y;
      const len = Math.hypot(dx, dy) || 1;
      const dir = { x: dx / len, y: dy / len };
      const C = { x: E.x + dir.x * ROD_C * s, y: E.y + dir.y * ROD_C * s };
      const T = { x: E.x + dir.x * ROD_T * s + 6 * s * tension, y: E.y + dir.y * ROD_T * s + (78 + 46 * tension) * s };
      const N = 22, left: P[] = [], right: P[] = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const p = quad(E, C, T, t);
        const p2 = quad(E, C, T, Math.min(1, t + 0.01));
        const p1 = quad(E, C, T, Math.max(0, t - 0.01));
        const tx = p2.x - p1.x, ty = p2.y - p1.y, tl = Math.hypot(tx, ty) || 1;
        const nx = -ty / tl, ny = tx / tl;
        const hw = lerp(12.2, 1.6, t) * s;
        left.push({ x: p.x + nx * hw, y: p.y + ny * hw });
        right.push({ x: p.x - nx * hw, y: p.y - ny * hw });
      }
      ctx.fillStyle = "#101114";
      ctx.beginPath();
      left.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
      ctx.closePath();
      ctx.fill();
      // a hand-inked highlight and three guides
      ctx.strokeStyle = "rgba(255,255,255,.55)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i <= 17; i++) {
        const p = left[i], q = right[i];
        const x = lerp(p.x, q.x, 0.3), y = lerp(p.y, q.y, 0.3);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = "#101114";
      ctx.lineWidth = Math.max(1, 1.6 * s * 2);
      [0.36, 0.62, 0.84].forEach((t) => {
        const p = quad(E, C, T, t);
        ctx.beginPath();
        ctx.arc(p.x, p.y + 6 * s * 2, 3.2 * s * 2, 0, Math.PI * 2);
        ctx.stroke();
      });
      return T;
    };

    const drawBobber = (x: number, y: number, sc: number, sunk: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      const r = 7;
      // the part under water is hidden by the surface
      ctx.beginPath();
      ctx.rect(-20, -30, 40, 30 + r * (1 - sunk) * 0.25);
      ctx.clip();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#101114";
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(0, -r - 9);
      ctx.stroke();
      ctx.fillStyle = "#fbf8f2";
      ctx.beginPath();
      ctx.arc(0, sunk * 12, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = SIGNAL;
      ctx.beginPath();
      ctx.arc(0, sunk * 12, r, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, sunk * 12, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    const drawHook = (x: number, y: number, col: string, sc = 1) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(0, 14);
      ctx.arc(-5, 14, 5, 0, Math.PI, false);
      ctx.lineTo(-10, 9);
      ctx.lineTo(-7.5, 11.5);
      ctx.stroke();
      ctx.fillStyle = SIGNAL;
      ctx.beginPath();
      ctx.arc(0, -5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // the pixel cursor from the banner, the thing he catches
    const drawCursorFish = (x: number, y: number, rot: number, sc: number) => {
      const shape = [[0, 0], [0, 15], [4, 11], [7, 17], [9, 16], [6, 10], [11, 10]];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(sc, sc);
      ctx.translate(-4, -8);
      ctx.beginPath();
      shape.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
      ctx.closePath();
      ctx.fillStyle = "#fbf8f2";
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.lineJoin = "miter";
      ctx.strokeStyle = "#101114";
      ctx.stroke();
      ctx.restore();
    };

    const frame = (now: number) => {
      syncFlat(now);
      if (world.paused || world.covered) { last = now; raf = requestAnimationFrame(frame); return; }
      if (pending || window.innerWidth !== W || window.innerHeight !== H) { pending = false; resize(); }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const time = (now - t0) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const wl = waterline();
      const hY = horizon();
      const surfY = (1 - wl) * H; // px from top where the camera's waterline is
      const horY = (1 - hY) * H;
      const aboveVis = surfY > 0; // some sky/surface on screen
      const sunsetMode = world.rise > 0;
      const gx = Math.max(16, Math.min(W * 0.028, 40));
      const lineDeep = `rgba(${DEEP},.62)`;

      // ── motes and birds, only while there's sky ──
      if (aboveVis && !reduced) {
        const skyH = Math.max(40, horY);
        ctx.fillStyle = `rgba(${sunsetMode ? "40,22,30" : ink},.32)`;
        motes.forEach((m) => {
          const x = ((m.x * W + Math.sin(time * 0.3 + m.ph) * 18 + world.mx * m.z * 16) % W + W) % W;
          const y = (((m.y - time * 0.006 * m.z) % 1) + 1) % 1 * H;
          if (y > surfY) return;
          ctx.beginPath();
          ctx.arc(x, y, 0.7 + m.z * 0.9, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.strokeStyle = `rgba(${sunsetMode ? "26,14,22" : ink},.78)`;
        ctx.lineWidth = 1.35;
        ctx.lineCap = "round";
        birds.forEach((b) => {
          if (b.wait > 0) { b.wait -= dt; return; }
          b.x += b.v * dt;
          if (b.x > W + 40) { b.x = -40; b.yf = W > 800 ? 0.25 + Math.random() * 0.5 : 0.06 + Math.random() * 0.16; b.wait = 3 + Math.random() * 6; }
          const y = horY - skyH * b.yf + Math.sin(time * 0.6 + b.ph) * 6;
          if (y > surfY - 4) return;
          const x = b.x + world.mx * b.s * 3;
          const f = Math.sin(time * (5 + b.s * 0.3) + b.ph);
          const s = b.s;
          ctx.beginPath();
          ctx.moveTo(x - s, y - s * 0.35 * f);
          ctx.quadraticCurveTo(x - s * 0.45, y - s * 0.5 - s * 0.25 * f, x, y);
          ctx.quadraticCurveTo(x + s * 0.45, y - s * 0.5 - s * 0.25 * f, x + s, y - s * 0.35 * f);
          ctx.stroke();
        });
      }

      // ── where the rod is ──
      const rodEl = document.querySelector<HTMLElement>(sunsetMode ? '[data-rod="sunset"]' : '[data-rod="hero"]');
      const E = pt(rodEl?.querySelector(".rod-a") ?? null);
      const I = pt(rodEl?.querySelector(".rod-b") ?? null);
      const s = rodEl ? rodEl.getBoundingClientRect().width / IMG_W : 0.6;

      // bobber's resting place on the surface
      // — just right of the rod tip, so the line never cuts through the copy
      let restX = sunsetMode ? W * (W > 800 ? 0.66 : 0.3) : W * (W > 800 ? 0.56 : 0.28);
      if (E && I) {
        const dl = Math.hypot(E.x - I.x, E.y - I.y) || 1;
        restX = E.x + ((E.x - I.x) / dl) * ROD_T * s + W * (W > 800 ? 0.045 : 0.06);
      }
      // on a phone the sunset copy fills the top; the bobber sits low, under the buttons
      const restY = sunsetMode && W <= 800 ? Math.max(horY + 30, H * 0.8) : horY + (H - horY) * (sunsetMode ? 0.36 : 0.42);
      if (bob.x < 0) { bob.x = restX; bob.y = restY; }
      // the lake scrolls with the page: carry the float and its rings with it, no lag
      const dShift = (world.shift - lastShift) * H;
      lastShift = world.shift;
      if (dShift && bob.x >= 0 && Math.abs(dShift) < H) {
        bob.y -= dShift;
        ripples.forEach((r) => { r.y -= dShift; });
        if (castAnim) { castAnim.from.y -= dShift; castAnim.to.y -= dShift; }
      }

      let target: P = { x: restX, y: restY };
      const heroLive = !sunsetMode && world.dive < 0.05 && world.cast < 0.05;
      if (heroLive && pointer && pointer.y > horY + 12 && E) {
        target = { x: clamp(pointer.x, W * 0.06, E.x - 90 * s * 2), y: clamp(pointer.y, horY + 16, H * 0.94) };
      }
      if (castAnim) {
        castAnim.t += dt / 0.75;
        const k = smooth(clamp(castAnim.t));
        bob.x = lerp(castAnim.from.x, castAnim.to.x, k);
        bob.y = lerp(castAnim.from.y, castAnim.to.y, k) - Math.sin(k * Math.PI) * 140;
        if (castAnim.t >= 1) { splash(castAnim.to.x, castAnim.to.y, 12); castAnim = null; }
      } else {
        bob.vx = (bob.vx + (target.x - bob.x) * 0.0016) * 0.94;
        bob.vy = (bob.vy + (target.y - bob.y) * 0.0016) * 0.94;
        bob.x += bob.vx * 60 * dt;
        bob.y += bob.vy * 60 * dt;
      }
      const floatY = Math.min(bob.y + (reduced ? 0 : Math.sin(time * 1.9) * 1.6), surfY - 4);

      // ── the bite at the very bottom ──
      let tension = clamp(Math.hypot(bob.vx, bob.vy) * 0.25) + world.cast * 0.8;
      let dip = 0;
      let fish: { x: number; y: number; r: number } | null = null;
      if (world.bite > 0.5 && biteT < 0) { biteT = 0; }
      if (world.bite < 0.5) biteT = -1;
      if (biteT >= 0 && sunsetMode && !reduced) {
        biteT += dt;
        if (biteT < 0.9) { dip = Math.max(0, Math.sin(biteT * 14)) * 7; tension = 0.6; }
        else if (biteT < 2.1) {
          const k = (biteT - 0.9) / 1.2;
          if (k < 0.03 && !drops.length) splash(bob.x, floatY, 14);
          const x = bob.x - 150 * k;
          const leap = W > 800 ? 170 : Math.min(170, H * 0.1);
          const y = floatY - Math.sin(k * Math.PI) * leap;
          const vx = -150, vy = -Math.cos(k * Math.PI) * leap * Math.PI;
          fish = { x, y, r: Math.atan2(vy, vx) + Math.PI / 2 };
          tension = 1;
          if (k > 0.97 && drops.length < 3) splash(x, floatY, 10);
        }
      }

      // ── rod + line + bobber (surface scenes) ──
      const diveK = smooth(range(world.dive, 0.28, 1));
      const riseK = smooth(range(world.rise, 0.25, 0.95));
      const hookDeep: P = { x: gx + Math.sin(time * 0.8) * 1.5, y: H * lerp(0.16, 0.84, world.hook) };
      const topAnchor: P = { x: gx, y: -30 };
      let tip: P | null = null;
      if (E && I && rodEl && (aboveVis || diveK < 1)) {
        tip = drawRod(E, I, s, tension);
      }

      let anchor: P, end: P;
      let surfaceBob: P = { x: bob.x, y: floatY + dip };
      if (!sunsetMode) {
        const sunk = world.cast;
        const hookUnder: P = { x: surfaceBob.x - 6, y: surfaceBob.y + sunk * H * 0.22 };
        anchor = tip ? { x: lerp(tip.x, topAnchor.x, smooth(range(world.dive, 0.5, 1))), y: lerp(tip.y, topAnchor.y, smooth(range(world.dive, 0.5, 1))) } : topAnchor;
        end = { x: lerp(hookUnder.x, hookDeep.x, diveK), y: lerp(hookUnder.y, hookDeep.y, diveK) };
        // line from the rod to where it meets the water, then on down to the hook
        const col = world.dive > 0.6 ? lineDeep : `rgba(${ink},.82)`;
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.1;
        if (world.dive < 0.6 && sunk < 0.98) {
          const mid = { x: (anchor.x + surfaceBob.x) / 2, y: (anchor.y + surfaceBob.y) / 2 + lerp(46, 6, clamp(tension)) };
          ctx.beginPath();
          ctx.moveTo(anchor.x, anchor.y);
          ctx.quadraticCurveTo(mid.x, mid.y, surfaceBob.x, surfaceBob.y - 16);
          ctx.stroke();
          if (sunk > 0.02) {
            ctx.strokeStyle = lineDeep;
            ctx.beginPath();
            ctx.moveTo(surfaceBob.x, surfaceBob.y);
            ctx.lineTo(end.x, end.y);
            ctx.stroke();
            drawHook(end.x, end.y, `rgba(${DEEP},.85)`);
          }
          if (sunk < 0.95) drawBobber(surfaceBob.x, surfaceBob.y, 1 + world.zoom * 0.3, sunk);
        } else {
          ctx.beginPath();
          ctx.moveTo(anchor.x, anchor.y);
          ctx.lineTo(end.x, end.y);
          ctx.stroke();
          drawHook(end.x, end.y, `rgba(${DEEP},.92)`);
        }
        if (diveK > 0.98) {
          // depth readout beside the hook
          ctx.font = "500 10.5px 'JetBrains Mono Variable', ui-monospace, monospace";
          ctx.fillStyle = `rgba(${DEEP},.7)`;
          ctx.fillText(`−${Math.round(world.depth * 120)} m`, end.x + 12, end.y + 14);
        }
      } else {
        surfaceBob = { x: bob.x, y: floatY + dip };
        anchor = tip ? { x: lerp(topAnchor.x, tip.x, riseK), y: lerp(topAnchor.y, tip.y, riseK) } : topAnchor;
        end = { x: lerp(hookDeep.x, surfaceBob.x, riseK), y: lerp(hookDeep.y, surfaceBob.y, riseK) };
        const col = riseK > 0.5 ? `rgba(26,14,22,.85)` : lineDeep;
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.1;
        const mid = { x: (anchor.x + end.x) / 2, y: (anchor.y + end.y) / 2 + 40 * riseK * (1 - tension * 0.8) };
        ctx.beginPath();
        ctx.moveTo(anchor.x, anchor.y);
        ctx.quadraticCurveTo(mid.x, mid.y, end.x, end.y - 16 * riseK);
        ctx.stroke();
        if (riseK > 0.98) drawBobber(end.x, end.y, 1, dip / 12);
        else drawHook(end.x, end.y, `rgba(${DEEP},.92)`);
        if (fish) {
          ctx.strokeStyle = "rgba(26,14,22,.85)";
          ctx.beginPath();
          ctx.moveTo(end.x, end.y);
          ctx.lineTo(fish.x, fish.y);
          ctx.stroke();
          drawCursorFish(fish.x, fish.y, fish.r, 1.6);
        }
      }

      // ── ripples: under the bobber, around the window's leg ──
      if (aboveVis && !reduced) {
        if (time - lastRip > 2.4 && surfaceBob.y < surfY) { ripples.push({ x: surfaceBob.x, y: surfaceBob.y + 2, r: 4, max: 46, a: 0.55 }); lastRip = time; }
        const leg = document.querySelector<HTMLElement>(sunsetMode ? '[data-leg="sunset"]' : '[data-leg="hero"]');
        if (leg && time - lastLegRip > 3.1) {
          const r = leg.getBoundingClientRect();
          if (r.bottom < surfY && r.bottom > 0) ripples.push({ x: r.left + r.width / 2, y: r.bottom, r: 6, max: 80, a: 0.4 });
          lastLegRip = time;
        }
      }
      ctx.lineWidth = 1;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.r += (r.max - r.r) * 0.03 + 0.2;
        const a = r.a * (1 - r.r / r.max);
        if (a <= 0.01 || r.y > surfY) { ripples.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(${sunsetMode ? "26,14,22" : ink},${a})`;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(${sunsetMode ? "26,14,22" : ink},.7)`;
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.vy += 9 * dt;
        d.x += d.vx * 60 * dt * 0.5;
        d.y += d.vy * 60 * dt * 0.5;
        d.life -= dt * 1.4;
        if (d.life <= 0) { drops.splice(i, 1); continue; }
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // ── bubbles: the dunk, the climb, and anything moving fast down there ──
      if (!reduced) {
        const dunk = (world.dive > 0.35 && world.dive < 0.97) || (world.rise > 0.05 && world.rise < 0.7);
        if (dunk) for (let i = 0; i < 2; i++) bubbles.push({ x: Math.random() * W, y: H + 10, r: 1.5 + Math.random() * 5, vy: 3 + Math.random() * 5, ph: Math.random() * 6, life: 1 });
        if (Math.abs(world.vel) > 6 && wl > 1 && Math.random() < 0.5) bubbles.push({ x: hookDeep.x + (Math.random() - 0.5) * 8, y: hookDeep.y, r: 1 + Math.random() * 2.4, vy: 1.2 + Math.random(), ph: Math.random() * 6, life: 1 });
      }
      ctx.lineWidth = 1;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.y -= b.vy * 60 * dt;
        b.x += Math.sin(time * 3 + b.ph) * 0.4;
        b.life -= dt * 0.25;
        if (b.y < surfY || b.y < -10 || b.life <= 0) { bubbles.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(${DEEP},${0.45 * b.life})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (bubbles.length > 220) bubbles.splice(0, bubbles.length - 220);

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("b:cast", onCast);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("b:theme", readInk);
    };
  }, []);

  return <canvas ref={ref} className="fx" aria-hidden="true" />;
}
