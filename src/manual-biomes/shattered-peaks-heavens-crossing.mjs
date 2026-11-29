// A walkable gneiss span between two retained mountain shoulders.
import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';

export function surveyHeavensCrossing(world, { x, z, axis, span, reservedAt = () => false }) {
  if (![x, z, span].every(Number.isSafeInteger) || ![7, 9, 11].includes(span) || !['x', 'z'].includes(axis) ||
      typeof reservedAt !== 'function') return null;
  const at = (run, side) => axis === 'x' ? [x + run, z + side] : [x + side, z + run];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves?.get(a, y, b) !== undefined || reservedAt(a, y, b);
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    const y = world.terraceColumn(a, b)?.topY;
    return Number.isInteger(y) && y >= 24 && y <= 226 && [0, 1].every(dy =>
      mountainV8Material(world.get(a, y - dy, b))?.terrain && !protectedAt(a, y - dy, b)) ? y : null;
  }
  const first = cap(x, z), last = cap(...at(span + 1, 0));
  if (first === null || last === null || Math.abs(first - last) > 2) return null;
  const deck = Math.max(first, last) + 1;
  const route = [], footings = [], cells = [], openings = [];
  const put = (a, y, b, id) => {
    if (!clear(a, y, b)) return false;
    cells.push([a, y, b, id]);
    return true;
  };
  for (let run = -2; run <= span + 3; run++) {
    const crossing = run >= 0 && run <= span + 1;
    const shore = run === 0 || run === span + 1;
    for (const side of crossing ? [-1, 0, 1] : [0]) {
      const [a, b] = at(run, side), ground = !crossing || shore ? cap(a, b) : null;
      if ((!crossing || shore) && ground === null) return null;
      const floor = crossing ? deck : ground;
      if (side === 0) {
        if (route.length && Math.abs(floor + 1 - route.at(-1)[1]) > 1) return null;
        if (![1, 2, 3].every(dy => clear(a, floor + dy, b))) return null;
        route.push([a, floor + 1, b]);
      }
      if (!crossing) continue;
      if (shore) {
        if (ground >= deck || deck - ground > 3) return null;
        footings.push([a, ground, b]);
        for (let y = ground + 1; y < deck; y++) if (!put(a, y, b, material.gneiss)) return null;
      } else {
        const spring = Math.max(0, 3 - Math.min(run, span + 1 - run));
        if (!clear(a, deck - spring - 1, b)) return null;
        for (let dy = 1; dy <= spring; dy++) if (!put(a, deck - dy, b, material.gneiss)) return null;
        if (side === 0 && [2, 3, 4, 5].every(dy => clear(a, deck - spring - dy, b)))
          openings.push([a, deck - spring - 4, b]);
      }
      if (!put(a, deck, b, side ? material.gneiss : material.slate)) return null;
      if (Math.abs(side) === 1 && run % 3 !== 0 && !put(a, deck + 1, b, material.slate)) return null;
    }
  }
  if (openings.length < Math.ceil(span / 2)) return null;
  const [a, b] = at(Math.floor((span + 1) / 2), 0);
  return { name: "Heaven's Crossing", origin: [x, deck, z], axis, span, cells, footings, route, openings, deck: [a, deck, b] };
}

export const openHeavensCrossingWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'heavens-crossing');
