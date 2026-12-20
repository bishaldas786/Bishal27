"use client";

import { useEffect, useRef } from "react";
import { world, waterline, horizon, syncFlat, lerp, clamp } from "@/lib/world";

/*
  The whole lake is one fragment shader: sky, ink-contoured clouds, two ridges,
  a reflective surface with ink ripple strokes, the waterline the camera dives
  through, and the water column below it (caustics, light shafts, marine snow,
  hatching in the deep). Everything is driven by `world`, so scrolling back
  plays it all in reverse for free.
*/

const VERT = `
attribute vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime, uHorizon, uWater, uDepth, uSun, uNight, uScroll, uDpr, uZoom;
uniform vec2 uMouse;

float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++){ v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
float ridge(float x){ return fbm(vec2(x, 0.37)); }

// palette: day / night / sunset / dusk
vec3 pal(vec3 day, vec3 night, vec3 sunset, vec3 dusk){
  return mix(mix(day, night, uNight), mix(sunset, dusk, uNight), uSun);
}

vec3 INK, SKY_T, SKY_H, HILL_F, HILL_N, WATER, SUNC, CLOUD_L, CLOUD_D;
vec2 SUNP; float SUNR;

void setup(float aspect){
  INK    = pal(vec3(.08,.09,.11), vec3(.34,.39,.47), vec3(.10,.05,.09), vec3(.30,.20,.30));
  SKY_T  = pal(vec3(.875,.866,.846), vec3(.030,.045,.075), vec3(.74,.64,.70), vec3(.035,.035,.085));
  SKY_H  = pal(vec3(.955,.93,.885), vec3(.105,.135,.19), vec3(.99,.72,.50), vec3(.42,.22,.27));
  HILL_F = pal(vec3(.79,.785,.77), vec3(.085,.105,.145), vec3(.70,.50,.54), vec3(.19,.11,.17));
  HILL_N = pal(vec3(.62,.62,.61), vec3(.05,.065,.095), vec3(.44,.29,.37), vec3(.085,.05,.09));
  WATER  = pal(vec3(.80,.815,.81), vec3(.05,.07,.10), vec3(.72,.55,.55), vec3(.12,.08,.12));
  SUNC   = pal(vec3(.99,.975,.94), vec3(.92,.91,.85), vec3(1.0,.87,.62), vec3(.98,.66,.46));
  CLOUD_L= pal(vec3(.975,.965,.94), vec3(.17,.20,.26), vec3(1.0,.88,.76), vec3(.36,.20,.27));
  CLOUD_D= pal(vec3(.84,.835,.815), vec3(.085,.105,.145), vec3(.80,.60,.64), vec3(.13,.08,.14));
  // on a portrait screen the copy fills the top-left, so the sun sits low on the right, over the ridge
  float portrait = step(aspect, 0.9);
  vec2 daySun = mix(mix(vec2(0.06 * aspect, 0.84), vec2(0.26 * aspect, 0.8), uNight),
                    vec2(0.8 * aspect, uHorizon + mix(0.1, 0.14, uNight)), portrait);
  SUNP = mix(daySun, vec2(-0.12 * aspect, uHorizon + 0.075), uSun);
  SUNR = mix(0.042, 0.088, uSun);
}

// sky + sun + ridges at height y. full = clouds too (skipped in reflections).
vec3 above(vec2 p, float y, float aspect, bool full){
  float hY = uHorizon;
  float t = clamp((y - hY) / max(1.0 - hY, 0.01), 0.0, 1.0);
  vec3 col = mix(SKY_H, SKY_T, pow(t, 0.75));
  col = mix(col, mix(vec3(.96,.55,.42), vec3(.86,.36,.31), uNight), uSun * exp(-pow((t - 0.18) * 4.0, 2.0)) * 0.42);

  // sun (day: an ink-drawn circle; sunset: a warm disc with a glow; night: the moon)
  float d = length(p - SUNP);
  col += SUNC * exp(-d * mix(9.0, 4.5, uSun)) * mix(0.10, 0.42, uSun);
  float disc = smoothstep(SUNR, SUNR - 0.004, d);
  col = mix(col, SUNC, disc * mix(0.55, 1.0, max(uSun, uNight)));
  col = mix(col, INK, smoothstep(0.0035, 0.0, abs(d - SUNR)) * 0.45 * (1.0 - uSun));

  if (full) {
    // two bands of flat-based cumulus with ink contours, drifting
    for (int i = 0; i < 2; i++) {
      float fi = float(i);
      float yc = hY + mix(0.17, 0.43, fi), th = mix(0.075, 0.05, fi);
      float drift = uTime * mix(0.006, 0.0035, fi) + uMouse.x * mix(0.02, 0.01, fi);
      float v = (y - yc) / th;
      float vb = v < 0.0 ? v * 2.3 : v * 0.8;
      float cov = smoothstep(mix(0.38, 0.55, fi), 0.75, noise(vec2(p.x * mix(0.75, 1.6, fi) + drift * 0.6 + fi * 5.0, fi * 3.0)));
      float n = fbm(vec2(p.x * mix(1.5, 1.1, fi) + drift + fi * 9.0, v * 0.35 + fi * 4.0));
      float sh = n - abs(vb) * 0.3 - mix(0.27, 0.33, fi) - (1.0 - cov) * 0.4;
      float cm = smoothstep(0.0, 0.025, sh);
      float shade = clamp(sh * 5.0 + v * 0.35 + 0.35, 0.0, 1.0);
      col = mix(col, mix(CLOUD_D, CLOUD_L, shade), cm * 0.95);
      col = mix(col, INK, (1.0 - smoothstep(0.0, 0.007, abs(sh))) * 0.4);
      // a few hatch strokes in the shaded bellies
      float hs = step(0.8, fract((gl_FragCoord.x - gl_FragCoord.y) / (6.0 * uDpr)));
      col = mix(col, INK, hs * cm * (1.0 - shade) * 0.18 * (1.0 - uNight * 0.6));
    }
  }

  // far ridge, then a nearer one heavier on the left
  float hf = hY + 0.012 + 0.12 * smoothstep(0.28, 0.82, ridge(p.x * 1.25 + 2.0 + uMouse.x * 0.03));
  float side = 0.3 + 0.7 * smoothstep(0.2, -0.9, p.x / (0.5 * aspect));
  float hn = hY + 0.004 + 0.085 * smoothstep(0.32, 0.8, ridge(p.x * 2.0 + 9.0 + uMouse.x * 0.07)) * side;
  if (y > hY - 0.001 && y < hf) {
    col = mix(HILL_F, SKY_H, smoothstep(hY + 0.05, hY, y) * 0.5);
  }
  col = mix(col, INK, (1.0 - smoothstep(0.0, 0.0026, abs(y - hf))) * step(hY, y) * 0.5);
  if (y > hY - 0.001 && y < hn) {
    col = mix(HILL_N, SKY_H, smoothstep(hY + 0.03, hY, y) * 0.35);
    float hh = step(0.78, fract((gl_FragCoord.x + gl_FragCoord.y * 0.35) / (5.0 * uDpr)));
    col = mix(col, INK, hh * 0.22 * smoothstep(hY, hn, y) * (1.0 - uNight * 0.7));
  }
  col = mix(col, INK, (1.0 - smoothstep(0.0, 0.0028, abs(y - hn))) * step(hY, y) * 0.7);
  return col;
}

vec3 surface(vec2 p, vec2 uv, float aspect){
  float hY = uHorizon;
  if (uv.y >= hY) return above(p, uv.y, aspect, true);

  float d = (hY - uv.y) / max(hY, 0.001);
  float rz = 1.0 / (d + 0.035);
  float wob = noise(vec2(p.x * rz * 1.4, rz * 2.0 - uTime * 0.6)) - 0.5;
  float ry = hY + (hY - uv.y) + wob * 0.025 * d;
  vec3 refl = above(vec2(p.x + wob * 0.012, ry), ry, aspect, false);
  vec3 col = mix(refl, WATER, 0.30 + 0.38 * d);
  col *= mix(1.0, 0.84, d);

  vec2 q = vec2(p.x * rz * 0.32 + sin(rz * 0.5 + uTime * 0.3) * 0.15, rz * 4.2 - uTime * 0.7);
  float stroke = smoothstep(0.77, 0.84, noise(q)) * smoothstep(0.03, 0.3, d);
  col = mix(col, INK, stroke * 0.34);
  float hl = smoothstep(0.84, 0.9, noise(q * vec2(1.3, 1.1) + 11.0)) * smoothstep(0.02, 0.3, d);
  col = mix(col, mix(vec3(1.0), SUNC, uSun), hl * 0.4);

  // sun / moon path on the water: narrow at the horizon, widening toward you
  float path = exp(-pow((p.x - SUNP.x) * mix(26.0, 5.0, d), 2.0));
  float glit = smoothstep(0.62, 0.8, noise(vec2(p.x * rz * 2.2, rz * 9.0 - uTime * 1.2)));
  col += SUNC * path * glit * mix(0.1, 0.75, max(uSun, uNight * 0.7));

  col = mix(col, INK, (1.0 - smoothstep(0.0, 0.0024, abs(uv.y - hY))) * 0.35);
  return col;
}

vec3 under(vec2 p, vec2 uv, float wl){
  float D = uDepth;
  vec3 shallow = vec3(.16,.31,.34), mid = vec3(.055,.14,.17), deep = vec3(.018,.036,.052);
  vec3 base = D < 0.5 ? mix(shallow, mid, D * 2.0) : mix(mid, deep, (D - 0.5) * 2.0);
  base *= mix(0.62, 1.22, uv.y);
  vec3 col = base;

  // light from the surface when it's on screen
  float near = exp(-max(wl - uv.y, 0.0) * 5.0) * step(uv.y, wl);
  col += vec3(.45,.62,.62) * near * 0.35 * (1.0 - D);

  float sc = uScroll * 0.00022;
  // thin, moving caustic net (iterated warp), broken up so it never reads as a grid
  vec2 cp = mod(vec2(p.x, uv.y + sc) * 7.0, 6.2831) - 250.0;
  vec2 ci = cp; float cc = 1.0;
  for (int n = 0; n < 4; n++) {
    float tt = uTime * 0.35 * (1.0 - 3.5 / float(n + 1));
    ci = cp + vec2(cos(tt - ci.x) + sin(tt + ci.y), sin(tt - ci.y) + cos(tt + ci.x));
    cc += 1.0 / length(vec2(cp.x / (sin(ci.x + tt) / 0.005), cp.y / (cos(ci.y + tt) / 0.005)));
  }
  cc /= 4.0;
  float caus = pow(abs(1.17 - pow(cc, 1.4)), 8.0);
  caus *= smoothstep(0.25, 0.7, noise(p * 1.3 + vec2(uTime * 0.03, sc)));
  col += caus * 0.42 * pow(1.0 - D, 2.0) * (0.3 + 0.7 * uv.y);

  float ang = p.x * 1.1 + (1.0 - uv.y) * 0.32;
  float rays = pow(noise(vec2(ang * 5.0 + uTime * 0.04, 0.5)), 3.0) * smoothstep(0.1, 1.0, uv.y) * (1.0 - D * 0.75);
  col += rays * vec3(.5,.7,.7) * 0.16;

  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float s = 20.0 + 16.0 * fi;
    vec2 g = vec2(p.x * s, (uv.y + uTime * 0.01 * (1.0 + fi) + sc * (1.0 + fi * 0.6)) * s);
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id + fi * 7.0);
    if (h > 0.72) {
      vec2 o = vec2(hash(id + 1.3), hash(id + 2.7)) - 0.5;
      float m = smoothstep(0.075 - fi * 0.02, 0.0, length(f - o * 0.7));
      col += m * vec3(.75,.86,.85) * (0.22 + 0.18 * (1.0 - D)) * (0.6 + 0.4 * sin(uTime + h * 30.0));
    }
  }

  float hatch = step(0.84, fract((gl_FragCoord.x + gl_FragCoord.y) / (7.0 * uDpr)));
  col = mix(col, col * 0.5, hatch * smoothstep(0.45, 1.0, D) * 0.6);
  return col;
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y);
  setup(aspect);

  float wy = uWater + 0.011 * sin(p.x * 9.0 + uTime * 1.8) + 0.005 * sin(p.x * 23.0 - uTime * 2.7);
  vec3 col;
  if (uv.y > wy) col = surface(p, uv, aspect);
  else col = under(p, uv, wy);

  // the waterline itself: a bright meniscus with an ink edge under it
  float m = 1.0 - smoothstep(0.0, 0.0045, abs(uv.y - wy));
  col = mix(col, vec3(.97,.96,.93), m * 0.7 * step(-0.1, uWater) * step(uWater, 1.1));
  col = mix(col, INK, (1.0 - smoothstep(0.0, 0.003, abs(uv.y - (wy - 0.007)))) * 0.35 * step(-0.1, uWater) * step(uWater, 1.1));

  vec2 v = uv - 0.5;
  col *= 1.0 - 0.22 * pow(length(v * vec2(1.0, 1.15)) * 1.25, 2.6);
  gl_FragColor = vec4(col, 1.0);
}
`;

export type WorldPreset = { depth?: number; surface?: "day" | "sunset" };

export default function World({ preset }: { preset?: WorldPreset }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fallback = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 800px), (pointer: coarse)").matches;
    world.reduced = reduced;

    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" });
    let raf = 0;

    const nightTarget = () => (root.dataset.theme === "dark" ? 1 : 0);
    world.night = nightTarget();

    if (!gl) {
      root.classList.add("no-webgl");
      // a calm gradient that still follows the story
      const tick = () => {
        world.night = lerp(world.night, nightTarget(), 0.08);
        const wl = waterline();
        const el = fallback.current;
        if (el) {
          const deep = Math.round(lerp(42, 6, world.depth));
          const sky = world.rise > 0.5 ? (world.night > 0.5 ? "#2a1a26" : "#e9925c") : world.night > 0.5 ? "#141b26" : "#ece7dc";
          el.style.background = `linear-gradient(to top, hsl(190 35% ${deep}%) 0%, hsl(190 35% ${deep}%) ${wl * 100}%, ${sky} ${wl * 100}%)`;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }

    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U: Record<string, WebGLUniformLocation | null> = {};
    ["uRes", "uTime", "uHorizon", "uWater", "uDepth", "uSun", "uNight", "uScroll", "uDpr", "uZoom", "uMouse"].forEach(
      (n) => (U[n] = gl.getUniformLocation(prog, n))
    );

    // render below device resolution and let the browser upscale; adapt if frames run long
    let scale = small ? 0.55 : Math.min(window.devicePixelRatio || 1, 1.5) * 0.8;
    let w = 0, h = 0;
    // The buffer always matches the viewport (a stretched one puts the horizon in the
    // wrong place when a phone's URL bar slides). It's resized inside the frame, right
    // before drawing, so the cleared buffer is never shown.
    let pending = false;
    const resize = () => {
      w = Math.max(2, Math.round(window.innerWidth * scale));
      h = Math.max(2, Math.round(window.innerHeight * scale));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    };
    resize();
    const onResize = () => { pending = true; };
    window.addEventListener("resize", onResize);

    let mx = 0, my = 0;
    const onMove = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const t0 = performance.now();
    let last = t0, acc = 0, frames = 0, sunS = preset?.surface === "sunset" ? 1 : 0;
    let lastY = window.scrollY;

    const frame = (now: number) => {
      syncFlat(now);
      if (world.covered) sunS = world.rise > 0 ? 1 : 0; // the sunset is already set when it comes into view
      if (world.paused || world.covered) { last = now; raf = requestAnimationFrame(frame); return; }
      if (pending || Math.round(window.innerHeight * scale) !== h || Math.round(window.innerWidth * scale) !== w) { pending = false; resize(); }
      const dt = now - last;
      last = now;
      acc += dt;
      frames++;
      if (frames === 45) {
        const avg = acc / frames;
        if (avg > 24 && scale > 0.4) { scale = Math.max(0.4, scale - 0.15); resize(); }
        acc = 0;
        frames = 0;
      }

      if (preset) {
        world.dive = preset.depth !== undefined ? 1 : 0;
        world.depth = preset.depth ?? 0;
      }
      world.night = lerp(world.night, nightTarget(), 0.07);
      world.mx = lerp(world.mx, mx, 0.05);
      world.my = lerp(world.my, my, 0.05);
      const y = window.scrollY;
      world.vel = lerp(world.vel, y - lastY, 0.2);
      lastY = y;
      sunS = lerp(sunS, world.rise > 0 || preset?.surface === "sunset" ? 1 : 0, 0.08);

      const time = reduced ? 12.0 : (now - t0) / 1000;
      gl.uniform2f(U.uRes, w, h);
      gl.uniform1f(U.uTime, time);
      gl.uniform1f(U.uHorizon, horizon());
      gl.uniform1f(U.uWater, waterline());
      gl.uniform1f(U.uDepth, clamp(world.depth));
      gl.uniform1f(U.uSun, sunS);
      gl.uniform1f(U.uNight, world.night);
      gl.uniform1f(U.uScroll, y);
      gl.uniform1f(U.uDpr, scale);
      gl.uniform1f(U.uZoom, world.zoom);
      gl.uniform2f(U.uMouse, world.mx, world.my);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      root.classList.toggle("is-deep", waterline() > 0.55);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    world.ready = true;

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
    };
  }, [preset]);

  return (
    <>
      <canvas ref={ref} className="world" aria-hidden="true" />
      <div ref={fallback} className="world world-fallback" aria-hidden="true" />
    </>
  );
}
