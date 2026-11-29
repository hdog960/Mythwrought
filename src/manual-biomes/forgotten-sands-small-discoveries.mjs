// Low-profile D9 discoveries use existing stone and keep original cave and oasis ownership.
import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as rock } from './desert-m3.mjs';
import { v6BiomeAt } from './v6-balanced-biomes.mjs';

const dryCaps = new Set([rock.pale, rock.red, rock.hardpan, rock.salt, rock.sandstone, rock.banded]);
const ribs = [[-2, 0], [-1, 0], [-1, 1], [0, 0], [0, -1], [1, 0], [1, 1], [2, 0]];
const fragments = [[-2, 0, 1], [-1, 0, 3], [0, 0, 2], [1, 0, 1], [2, 0, 1], [-1, -1, 1], [0, -1, 1]];

export function surveyDesertDiscovery(world, { x, z, axis, family, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) ||
      !['exposed-fossil', 'buried-fragment'].includes(family) || typeof reservedAt !== 'function') return null;
  const at = (run, cross) => axis === 'x' ? [x + run, z + cross] : [x + cross, z + run];
  const protectedAt = (a, y, b) => reservedAt(a, y, b) || world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  function cap(a, b) {
    const biome = v6BiomeAt(a, b, world.seed);
    if (biome?.name !== 'desert' || biome.weight < .88 || world._oasisNear(a, b, 3, biome)) return null;
    const column = world._columnPlan(a, b), y = Math.max(...column.keys());
    if (y < 3 || y > 14 || !dryCaps.has(column.get(y)) || world.get(a, y, b) !== column.get(y) ||
        protectedAt(a, y, b) || protectedAt(a, y - 1, b) || world.get(a, y - 1, b) === BLOCK.AIR) return null;
    return y;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const cells = [], footings = [], approach = [];
  for (let run = -3; run <= 3; run++) {
    const [a, b] = at(run, 2), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 1 || (approach.length && Math.abs(y + 1 - approach.at(-1)[1]) > 1)) return null;
    for (const dy of [1, 2, 3]) if (protectedAt(a, y + dy, b) || world.get(a, y + dy, b) !== BLOCK.AIR) return null;
    approach.push([a, y + 1, b]);
  }
  const fossil = family === 'exposed-fossil';
  for (const [run, cross, height = 0] of fossil ? ribs : fragments) {
    const [a, b] = at(run, cross), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 1) return null;
    for (let dy = 1; dy <= height + 1; dy++) {
      if (protectedAt(a, y + dy, b) || world.get(a, y + dy, b) !== BLOCK.AIR) return null;
    }
    if (fossil) cells.push([a, y, b, rock.fossil]);
    for (let dy = 1; dy <= height; dy++) cells.push([a, y + dy, b, dy === height ? rock.banded : rock.varnish]);
    footings.push([a, fossil ? y - 1 : y, b]);
  }
  return { name: fossil ? 'Exposed Fossil' : 'Buried Fragment', family, origin: [x, floor, z], axis, cells, footings, approach };
}

export function openDesertDiscoveryWitness(world, plan) {
  const cells = new Map(plan.cells.map(([x, y, z, id]) => [worldKey(x, y, z), id]));
  return Object.create(world, {
    _columnPlan: { value: (x, z) => world._columnPlan(x, z) },
    get: { value: (x, y, z) => {
      const key = worldKey(x, y, z);
      return world.edits.has(key) ? world.get(x, y, z) : cells.get(key) ?? world.get(x, y, z);
    } },
    naturalAndLandmarkBlock: { value: (x, y, z) => cells.get(worldKey(x, y, z)) ?? world.naturalAndLandmarkBlock(x, y, z) },
    upperSourceProfile: { get: () => world.upperSourceProfile },
    upperNaturalRevision: { get: () => world.upperNaturalRevision },
    upperNaturalOccupied: { value: key => world.upperNaturalOccupied?.(key) ?? false },
    upperSupportedCells: { value: (...point) => world.upperSupportedCells?.(...point) ?? [] },
    set: { value() { throw Error('Read-only Desert discovery witness'); } },
    save: { value() { throw Error('Desert discovery research requires an approved save profile'); } }
  });
}
