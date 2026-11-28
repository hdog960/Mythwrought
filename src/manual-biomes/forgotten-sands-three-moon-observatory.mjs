// D8 open-air observatory with three true sighting bays and a public approach.
import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as rock } from './desert-m3.mjs';
import { v6BiomeAt } from './v6-balanced-biomes.mjs';

const dry = new Set([rock.pale, rock.red, rock.hardpan, rock.salt, rock.sandstone, rock.fossil]);
const bearings = [[0, -1], [-1, 0], [1, 0]];

export function surveyThreeMoonObservatory(world, { x, z, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || typeof reservedAt !== 'function') return null;
  const protectedAt = (a, y, b) => reservedAt(a, y, b) || world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  function cap(a, b) {
    const biome = v6BiomeAt(a, b, world.seed);
    if (biome?.name !== 'desert' || biome.weight < .90 || world._oasisNear(a, b, 2, biome)) return null;
    const column = world._columnPlan(a, b), floor = Math.max(...column.keys());
    if (floor < 3 || floor > 12 || !dry.has(column.get(floor)) || world.get(a, floor, b) !== column.get(floor) ||
        protectedAt(a, floor, b) || protectedAt(a, floor - 1, b) || world.get(a, floor - 1, b) === BLOCK.AIR) return null;
    return floor;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const cells = [], supports = [], route = [], apertures = [];
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  for (let depth = 10; depth >= 0; depth--) {
    const b = z + depth, ground = cap(x, b);
    if (ground === null || Math.abs(ground - floor) > 1 || ![1, 2, 3].every(offset => clear(x, ground + offset, b))) return null;
    if (route.length && Math.abs(route.at(-1)[1] - ground - 1) > 1) return null;
    route.push([x, ground + 1, b]);
  }
  for (const [dx, dz] of bearings) {
    const at = (distance, width) => [x + distance * dx - width * dz, z + distance * dz + width * dx];
    for (let distance = 1; distance <= 7; distance++) {
      const [a, b] = at(distance, 0);
      for (let height = 2; height <= 4; height++) if (!clear(a, floor + height, b)) return null;
    }
    for (let width = -2; width <= 2; width++) {
      const [a, b] = at(6, width), ground = cap(a, b);
      if (ground === null || Math.abs(ground - floor) > 1) return null;
      const pillar = Math.abs(width) === 2;
      if (pillar) supports.push([a, ground, b]);
      for (let y = pillar ? ground + 1 : floor + 5; y <= floor + 6; y++) {
        if (!clear(a, y, b)) return null;
        cells.push([a, y, b, y === floor + 6 ? rock.banded : rock.sandstone]);
      }
      if (width === 0) {
        if (!clear(a, floor + 7, b)) return null;
        cells.push([a, floor + 7, b, BLOCK.CRYSTAL]);
        apertures.push([a, floor + 3, b]);
      }
    }
  }
  return { name: 'Three-Moon Observatory', origin: [x, floor, z], cells, supports, route, apertures };
}

export function openThreeMoonObservatoryWitness(world, observatory) {
  return openDesertCelestialWitness(world, observatory, 'Three-Moon Observatory');
}

export function openDesertCelestialWitness(world, plan, name) {
  const blocks = new Map(plan.cells.map(([x, y, z, id]) => [worldKey(x, y, z), id]));
  return Object.create(world, {
    _columnPlan: { value: (x, z) => world._columnPlan(x, z) },
    get: { value: (x, y, z) => {
      const key = worldKey(x, y, z);
      return world.edits.has(key) ? world.get(x, y, z) : blocks.get(key) ?? world.get(x, y, z);
    } },
    naturalAndLandmarkBlock: { value: (x, y, z) => blocks.get(worldKey(x, y, z)) ?? world.naturalAndLandmarkBlock(x, y, z) },
    set: { value() { throw Error('Read-only ' + name + ' witness'); } },
    save: { value() { throw Error(name + ' research requires a separate world profile'); } }
  });
}
