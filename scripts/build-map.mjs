// Builds a dotted world map once (lib/world-dots.json) so the site ships no map library.
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";
import { geoContains } from "d3-geo";

const topo = JSON.parse(readFileSync("node_modules/world-atlas/land-110m.json", "utf8"));
const land = feature(topo, topo.objects.land);
const STEP = 2.6; // degrees between dots
const dots = [];
for (let lat = 78; lat >= -56; lat -= STEP) {
  const off = (Math.round((78 - lat) / STEP) % 2) * (STEP / 2); // staggered rows
  for (let lon = -170 + off; lon <= 180; lon += STEP) {
    if (geoContains(land, [lon, lat])) dots.push([+lon.toFixed(1), +lat.toFixed(1)]);
  }
}
writeFileSync("lib/world-dots.json", JSON.stringify(dots));
console.log(dots.length, "dots");
