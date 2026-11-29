// A ruined ice shrine around a clear White Expanse approach.
import { BLOCK, worldKey } from '../voxel.mjs';
import { prepareCandidateEffects } from '../nonblock/candidate-effects.mjs';
import { whiteExpanseWeight } from './s4-white-expanse.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const stones = [[0, 0, 4], [-1, 0, 2], [1, 0, 2], [0, -1, 2], [0, 1, 2],
  [-4, -1, 5], [-3, -1, 3], [4, -1, 5], [3, -1, 3], [-3, 3, 3], [3, 3, 3], [-4, 5, 2], [4, 5, 2]];

export function surveyFrostfireShrine(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || turn < 0 || turn > 3 || typeof reservedAt !== 'function' ||
      whiteExpanseWeight(x, z, world.seed) < .8) return null;
  const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
  const at = (run, cross) => [x + run * dx - cross * dz, z + run * dz + cross * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const vacant = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (whiteExpanseWeight(a, b, world.seed) < .64) return null;
    const floor = Math.max(...world._columnPlan(a, b).keys());
    if (floor < 4 || floor > 14 || !caps.has(world.get(a, floor, b)) || protectedAt(a, floor, b) ||
        protectedAt(a, floor - 1, b) || world.get(a, floor - 1, b) === BLOCK.AIR) return null;
    return floor;
  }
  const floor = cap(x, z);
  if (floor === null || ![5, 6].every(dy => vacant(x, floor + dy, z))) return null;
  const cells = [], footings = [], route = [];
  for (let run = -6; run <= 6; run++) {
    const [a, b] = at(run, 2), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 2 ||
        (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => vacant(a, ground + dy, b))) return null;
    route.push([a, ground + 1, b]);
  }
  for (const [run, cross, rise] of stones) {
    const [a, b] = at(run, cross), ground = cap(a, b), top = floor + rise;
    if (ground === null || Math.abs(ground - floor) > 2 || ground >= top) return null;
    footings.push([a, ground, b]);
    for (let y = ground + 1; y <= top; y++) {
      if (!vacant(a, y, b)) return null;
      cells.push([a, y, b, y === top ? (run === 0 && cross === 0 ? clearIce : rime) : blueIce]);
    }
  }
  return { name: 'Frostfire Shrine', origin: [x, floor, z], axis: turn % 2 === 0 ? 'x' : 'z',
    anchor: [x, floor + 5, z], cells, footings, route };
}

export const openFrostfireShrineWitness = openFrostboundIceFormationWitness;

export function prepareFrostfireShrineEffects(world, shrine) {
  const { anchor: [x, y, z] } = shrine;
  const layout = ['flame', 'flicker'].map(effect => ({ sceneId: 'scene48:' + effect, anchor: shrine.anchor }));
  const sample = prepareCandidateEffects(layout);
  return state => {
    if (world.get(x, y - 1, z) !== clearIce || world.get(x, y, z) !== BLOCK.AIR || world.get(x, y + 1, z) !== BLOCK.AIR)
      return { instances: 0, vertices: new Float32Array() };
    const result = sample(state);
    for (let i = 0; i < result.vertices.length; i += 9) {
      result.vertices[i + 3] *= .43;
      result.vertices[i + 4] = .67 + result.vertices[i + 4] * .26;
      result.vertices[i + 5] = 1;
    }
    return result;
  };
}
