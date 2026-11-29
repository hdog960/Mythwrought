// A drowned sanctuary across a natural Mirrorfrost basin.
import { BLOCK, worldKey } from '../voxel.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';
import { openMirrorfrostPondWitness, surveyMirrorfrostPond } from './s5-frozen-pond.mjs';
import { inspectFrostboundFormationWalk } from './s7-glacier-bridge.mjs';

const clearIce = 275, blueIce = 276, rime = 279;

export function surveySunkenTemple(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  const pond = surveyMirrorfrostPond(world, x, z);
  if (!pond || pond.water.length < 12) return null;
  const at = (run, side) => axis === 'x' ? [x + run, z + side] : [x + side, z + run];
  const wet = new Set(pond.ice.map(([a, , b]) => `${a},${b}`));
  const shores = new Map(pond.shore.map(([a, y, b]) => [`${a},${b}`, y]));
  const water = new Set(pond.water.map(cell => worldKey(...cell)));
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && world.environmentCaves.get(a, y, b) === undefined &&
    !world.edits.has(worldKey(a, y, b)) && !reservedAt(a, y, b) && !water.has(worldKey(a, y, b));
  function span(side) {
    const run = Array.from({ length: 25 }, (_, i) => i - 12).filter(d => wet.has(at(d, side).join(',')));
    if (run.length < 5 || run.length > 12 || run.at(-1) - run[0] + 1 !== run.length) return null;
    const ends = [run[0] - 1, run.at(-1) + 1];
    const footings = ends.map(d => {
      const point = at(d, side);
      return [point[0], shores.get(point.join(',')), point[1]];
    });
    if (footings.some(([a, y, b]) => !Number.isInteger(y) || y < pond.iceY || y > pond.iceY + 1 || reservedAt(a, y, b))) return null;
    return { side, ends, footings, length: run.length };
  }
  const bands = Array.from({ length: 13 }, (_, i) => span(i - 6)).filter(Boolean)
    .sort((a, b) => b.length - a.length || Math.abs(a.side) - Math.abs(b.side) || a.side - b.side);
  const center = bands.find(row => span(row.side - 1) && span(row.side + 1));
  if (!center) return null;
  const rings = [span(center.side - 1), span(center.side + 1)];
  const cells = [], footings = [], roof = pond.iceY + 5;
  function put(run, side, y, id) {
    const [a, b] = at(run, side);
    if (!clear(a, y, b)) return false;
    cells.push([a, y, b, id]);
    return true;
  }
  for (const ring of rings) {
    const [from, to] = ring.ends;
    footings.push(...ring.footings);
    for (const [index, run] of ring.ends.entries()) {
      for (let y = ring.footings[index][1] + 1; y <= roof - 2; y++) {
        if (!put(run, ring.side, y, blueIce)) return null;
      }
    }
    for (let run = from + 1; run < to; run++) {
      const edge = Math.min(run - from, to - run);
      if (edge <= 2 && !put(run, ring.side, roof - (3 - edge), blueIce)) return null;
      if (!put(run, ring.side, roof - Number(edge === 1), edge <= 2 ? rime : clearIce)) return null;
    }
  }
  const middle = Math.floor((center.ends[0] + center.ends[1]) / 2);
  if (!put(middle, center.side, roof, rime) || !put(middle, center.side, roof + 1, clearIce)) return null;
  const route = [];
  for (let run = center.ends[0]; run <= center.ends[1]; run++) {
    const [a, b] = at(run, center.side);
    const feet = (shores.get(`${a},${b}`) ?? pond.iceY) + 1;
    route.push([a, feet, b]);
  }
  const [a, b] = at(middle, center.side);
  const bankSteps = [route[1], route.at(-2)].map(([a, , b]) => [a, pond.iceY - 1, b]);
  const nativeShelves = new Set(pond.snowRemoved.map(cell => worldKey(...cell)));
  if (!bankSteps.every(cell => nativeShelves.has(worldKey(...cell)))) return null;
  const plan = { name: 'Sunken Temple', origin: [a, pond.iceY, b], axis, cells, footings, route, pond,
    crest: [a, roof + 1, b], swimBanks: [route[0], route.at(-1)], bankSteps };
  const walk = inspectFrostboundFormationWalk(openMirrorfrostPondWitness(world, pond), plan);
  return walk ? { ...plan, walk } : null;
}

export function openSunkenTempleWitness(world, plan, { iceCover = false } = {}) {
  const solid = openFrostboundIceFormationWitness(world, plan);
  if (iceCover) return openMirrorfrostPondWitness(solid, plan.pond, { iceCover });
  const steps = new Set(plan.bankSteps.map(cell => worldKey(...cell)));
  const water = plan.pond.water.filter(cell => !steps.has(worldKey(...cell)));
  return openMirrorfrostPondWitness(solid, { ...plan.pond, water }, { iceCover });
}
