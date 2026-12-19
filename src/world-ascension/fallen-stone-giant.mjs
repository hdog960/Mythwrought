import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as rock } from '../manual-biomes/desert-m3.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';

const dry = new Set([rock.red, rock.pale, rock.hardpan, rock.sandstone, rock.banded, rock.varnish]);

function roundedHeight(run, side, center, length, width, rise) {
  const relief = 1 - ((run - center) / length) ** 2 - (side / width) ** 2;
  return relief > 0 ? Math.ceil(rise * Math.sqrt(relief)) : 0;
}

function figureHeight(run, side) {
  const lateral = Math.abs(side);
  const torso = roundedHeight(run, side, 0, 9, 5, 6);
  const head = roundedHeight(run, side, 12, 5, 4, 5);
  const neck = run >= 7 && run <= 9 && lateral <= 2 ? 3 : 0;
  const arm = roundedHeight(run, lateral - (run >= 2 ? 5 : 6), -1, 8, 2, 3);
  const leg = roundedHeight(run, lateral - (run <= -12 ? 3 : 2), -12, 7, 2.5, 4);
  const heel = roundedHeight(run, lateral - 3, -17, 3, 2, 3);
  return Math.max(torso, head, neck, arm, leg, heel);
}

export function surveyDesertFallenGiant(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  const at = (run, side) => axis === 'x' ? [x + run, z + side] : [x + side, z + run];
  const protectedAt = (a, y, b) => reservedAt(a, y, b) || world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  function cap(a, b) {
    const biome = v6BiomeAt(a, b, world.seed);
    if (biome?.name !== 'desert' || biome.weight < .91 || world._oasisNear(a, b, 3, biome)) return null;
    const column = world._columnPlan(a, b), y = Math.max(...column.keys());
    return y >= 3 && y <= 12 && dry.has(column.get(y)) && world.get(a, y, b) === column.get(y) &&
      world.get(a, y - 1, b) !== BLOCK.AIR && !protectedAt(a, y, b) && !protectedAt(a, y - 1, b) ? y : null;
  }
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  const level = cap(x, z);
  if (level === null) return null;

  const cells = [], footings = [], route = [];
  for (let run = -12; run <= 12; run++) {
    const [a, b] = at(run, -9), y = cap(a, b);
    if (y === null || Math.abs(y - level) > 2 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(rise => clear(a, y + rise, b))) return null;
    route.push([a, y + 1, b]);
  }
  for (let run = -19; run <= 16; run++) for (let side = -7; side <= 7; side++) {
    const height = figureHeight(run, side);
    if (!height) continue;
    const [a, b] = at(run, side), y = cap(a, b);
    if (y === null || Math.abs(y - level) > 2) return null;
    footings.push([a, y, b]);
    for (let rise = 1; rise <= height; rise++) {
      if (!clear(a, y + rise, b)) return null;
      const eye = run === 12 && Math.abs(side) === 1 && rise === height;
      const id = eye ? rock.varnish : rise === height ? rock.banded : rock.sandstone;
      cells.push([a, y + rise, b, id]);
    }
  }
  return { name: 'Fallen Stone Giant', origin: [x, level, z], axis, cells, footings, route };
}
