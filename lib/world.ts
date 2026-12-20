// One mutable object describes where the camera is. Scroll triggers write it,
// the WebGL lake and the 2D effects layer read it every frame. No React state:
// nothing re-renders while you scroll.

/** The site scrolls like a normal page. The lake is only the first and last
    screens; everything between is plain paper, so the camera never dives. */
export const FLAT = true;

export type Scene = "story" | "deep" | "surface" | "sunset";

export const world = {
  scene: "story" as Scene,
  /** hero: 0 wide shot → 1 close on the character */
  zoom: 0,
  /** hero: 0 bobber floating → 1 line pulled deep */
  cast: 0,
  /** 0 above water → 1 camera fully under */
  dive: 0,
  /** 0 just under the surface → 1 the deepest point */
  depth: 0,
  /** 0 underwater → 1 surfaced at sunset */
  rise: 0,
  /** hook position on the depth rail, 0 top → 1 bottom */
  hook: 0,
  /** the bottom-of-page bite: 0 → 1 plays it */
  bite: 0,
  /** smoothed 0 day → 1 night */
  night: 0,
  /** smoothed pointer, -1..1 */
  mx: 0,
  my: 0,
  /** raw pointer in px (for the line) and whether it's over the hero water */
  px: -1,
  py: -1,
  /** scroll speed, px per frame, smoothed */
  vel: 0,
  reduced: false,
  ready: false,
  /** true while the menu covers the page: both canvases stop drawing */
  paused: false,
  /** flat page: how far the lake has scrolled with the page, in screen heights (+ up) */
  shift: 0,
  /** flat page: the paper sections cover the whole screen, nothing to draw */
  covered: false,
  shiftAt: -1,
};

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);

/** Where the waterline sits on screen, 0 = bottom edge, 1 = top edge (can overshoot). */
export function waterline() {
  if (world.rise > 0) return lerp(1.16, -0.16, smooth(world.rise));
  return lerp(-0.16, 1.16, smooth(world.dive));
}

/** Horizon height (0 bottom → 1 top) when the camera is above water. */
export function horizon() {
  const base = world.rise > 0 ? 0.44 : 0.4 - 0.05 * world.zoom;
  return Math.max(base, waterline() + 0.07) + world.shift;
}

/** Flat page: the lake scrolls away with the hero and comes up with the sunset.
    Both canvases call this every frame; the first call in a frame does the work. */
export function syncFlat(now: number) {
  if (!FLAT || world.shiftAt === now) return;
  world.shiftAt = now;
  const H = window.innerHeight;
  const c = document.getElementById("contact");
  const top = c ? c.getBoundingClientRect().top : 1e9;
  if (world.rise > 0) world.shift = -clamp(top, 0, H * 1.5) / H;
  else world.shift = clamp(window.scrollY, 0, H * 1.5) / H;
  world.covered = window.scrollY > H * 1.05 && top > H;
}
