import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as rock } from './desert-m3.mjs';
import { v6BiomeAt } from './v6-balanced-biomes.mjs';

const ledges = [[7, 9], [7, 9], [6, 8], [5, 8], [4, 7], [0, 6], [0, 4]];
const dry = new Set([rock.red, rock.pale, rock.hardpan, rock.sandstone, rock.banded, rock.varnish]);

export function surveySandstoneArch(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  const at = (run, span) => axis === 'x' ? [x + run, z + span] : [x + span, z + run];
  const protectedAt = (a, y, b) => reservedAt(a, y, b) || world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  function cap(a, b) {
    const biome = v6BiomeAt(a, b, world.seed);
    if (biome?.name !== 'desert' || biome.weight < .91 || world._oasisNear(a, b, 3, biome)) return null;
    const column = world._columnPlan(a, b), y = Math.max(...column.keys());
    return y >= 3 && y <= 12 && dry.has(column.get(y)) && world.get(a, y, b) === column.get(y) &&
      world.get(a, y - 1, b) !== BLOCK.AIR && !protectedAt(a, y, b) && !protectedAt(a, y - 1, b) ? y : null;
  }
  const floor = cap(x, z);
  if (floor === null || floor > 10) return null;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  const cells = [], footings = [], route = [];
  for (let run = -8; run <= 8; run++) {
    const [a, b] = at(run, 0), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 2 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(rise => clear(a, y + rise, b))) return null;
    route.push([a, y + 1, b]);
  }
  for (let span = -6; span <= 6; span++) for (let run = -1; run <= 1; run++) {
    const [a, b] = at(run, span), ground = cap(a, b), bank = Math.abs(span) >= 5;
    if (ground === null || Math.abs(ground - floor) > 2) return null;
    const [low, high] = ledges[Math.abs(span)];
    const top = floor + high - (run === 1 ? 1 : 0);
    const start = bank ? ground + 1 : floor + low;
    if (bank) footings.push([a, ground, b]);
    for (let y = start; y <= top; y++) {
      if (!clear(a, y, b)) return null;
      const id = (y - floor) % 4 === 1 ? rock.banded : rock.sandstone;
      cells.push([a, y, b, id]);
    }
  }
  const [a, b] = at(0, 0);
  return { name: 'Sandstone Arch', origin: [x, floor, z], axis, cells, footings, route, crest: [a, floor + 9, b] };
}
