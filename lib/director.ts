// Scroll triggers report their own progress here; one function turns all of it
// into the camera state in `world`. Keeping a single writer means jumping around
// the page (menu links, refresh mid-page, scrolling backwards) can never leave
// the lake in a mixed-up state.
import { world, range, lerp } from "./world";

export const prog = { hero: 0, deep: 0, ascend: 0, contact: 0 };

export function direct() {
  const h = prog.hero;
  world.zoom = range(h, 0, 0.5);
  world.cast = range(h, 0.38, 0.66);
  world.dive = range(h, 0.58, 1);

  // down through the numbers, the audience, the reel and the services…
  let depth = lerp(0.04, 1, prog.deep);
  // …then back up past the partners…
  if (prog.ascend > 0) depth = lerp(1, 0.22, prog.ascend);
  // …and out into the sunset
  world.rise = range(prog.contact, 0, 0.5);
  if (world.rise > 0) depth = lerp(depth, 0, world.rise);
  world.depth = depth;
  world.hook = depth;
}
