// Native site discovery only: list mountain village regions on the same pristine v120 world.
import { imp, clone } from './setup.mjs';
const { discoverSettlementSite } = await imp('src/civilization/site-discovery.mjs');
const { world } = clone();
const [r0, r1] = (process.env.RANGE ?? '-6,24').split(',').map(Number);
const t0 = performance.now(), found = [];
for (let rx = r0; rx <= r1; rx++) for (let rz = r0; rz <= r1; rz++) {
  const site = discoverSettlementSite(world, rx, rz);
  if (site?.biome === 'mountain' && site.classification === 'village') { found.push({ region: [rx, rz], id: site.id, center: site.center, radius: site.radius, waterSamples: site.waterSamples });
    console.log(JSON.stringify(found.at(-1))); }
}
console.log(JSON.stringify({ ms: Math.round(performance.now() - t0), found: found.length }));
