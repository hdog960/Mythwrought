// An open sandstone ring on an existing dry Desert crossing.
import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as rock } from './desert-m3.mjs';
import { v6BiomeAt } from './v6-balanced-biomes.mjs';
import { openDesertCelestialWitness } from './forgotten-sands-three-moon-observatory.mjs';

const dry = new Set([rock.pale, rock.red, rock.hardpan, rock.salt, rock.sandstone, rock.banded]);

export function surveyHollowSun(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  const at = (span, run) => axis === 'x' ? [x + run, z + span] : [x + span, z + run];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    const biome = v6BiomeAt(a, b, world.seed);
    if (biome?.name !== 'desert' || biome.weight < .9 || world._oasisNear(a, b, 3, biome)) return null;
    const column = world._columnPlan(a, b), y = Math.max(...column.keys());
    if (y < 3 || y > 12 || !dry.has(column.get(y)) || world.get(a, y, b) !== column.get(y) ||
        protectedAt(a, y, b) || protectedAt(a, y - 1, b) || world.get(a, y - 1, b) === BLOCK.AIR) return null;
    return y;
  }
  const floor = cap(x, z);
  if (floor === null || floor > 6) return null;
  const route = [], footings = [], cells = new Map(), center = [x, floor + 8, z];
  function put(a, y, b, id) {
    if (!clear(a, y, b)) return false;
    cells.set(worldKey(a, y, b), [a, y, b, id]);
    return true;
  }
  for (let run = -6; run <= 6; run++) {
    const [a, b] = at(0, run), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 1 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => clear(a, y + dy, b))) return null;
    route.push([a, y + 1, b]);
  }
  const crownY = floor + 8;
  for (let span = -5; span <= 5; span++) for (const run of [0, 1]) {
    const [a, b] = at(span, run);
    if (cap(a, b) === null) return null;
    for (let dy = -5; dy <= 5; dy++) {
      const radius = span * span + dy * dy, y = crownY + dy;
      if (radius < 13) {
        if (!clear(a, y, b)) return null;
      } else if (radius <= 26 && !put(a, y, b, run === 0 ? rock.sandstone : rock.banded)) return null;
    }
  }
  for (const span of [-4, 4]) for (const run of [0, 1]) {
    const [a, b] = at(span, run), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 1) return null;
    footings.push([a, ground, b]);
    for (let y = ground + 1; y < crownY; y++) {
      if (!cells.has(worldKey(a, y, b)) && !put(a, y, b, rock.banded)) return null;
    }
  }
  if (route.some(([a, feet, b]) => cells.has(worldKey(a, feet, b)) || cells.has(worldKey(a, feet + 1, b)))) return null;
  return { name: 'Hollow Sun', origin: [x, floor, z], axis, center, cells: [...cells.values()], footings, route };
}

export const openHollowSunWitness = (world, plan) => openDesertCelestialWitness(world, plan, 'Hollow Sun');
