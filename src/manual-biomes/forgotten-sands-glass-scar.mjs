// D7 fused surface trial using the original shaped volcanic-glass material.
import { BLOCK, worldKey } from '../voxel.mjs';
import { biome130Block } from '../biome130-registry.mjs';
import { M3_DESERT_IDS as rock } from './desert-m3.mjs';
import { v6BiomeAt } from './v6-balanced-biomes.mjs';

const obsidian = biome130Block('biome130:107');
const dry = new Set([rock.pale, rock.red, rock.hardpan, rock.salt, rock.sandstone]);
const radius = 20;

export function surveyDesertGlassScar(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  const at = (along, across) => axis === 'x' ? [x + along, z + across] : [x + across, z + along];
  const cells = [], core = [];
  for (let along = -radius; along <= radius; along++) {
    const width = Math.abs(along) < 10 ? 3 : Math.abs(along) < 17 ? 2 : 1;
    const drift = Math.round(2 * Math.sin(along * .17 + world.seed * .025));
    for (let across = -width; across <= width; across++) {
      const [a, b] = at(along, drift + across), biome = v6BiomeAt(a, b, world.seed);
      if (biome?.name !== 'desert' || biome.weight < .9 || world._oasisNear(a, b, 2, biome)) continue;
      const column = world._columnPlan(a, b), top = Math.max(...column.keys());
      if (top < 4 || top > 17 || !dry.has(column.get(top)) || world.get(a, top, b) !== column.get(top) ||
          world.get(a, top - 1, b) === BLOCK.AIR) continue;
      const safe = [-1, 0, 1, 2].every(offset => !reservedAt(a, top + offset, b) &&
        !world.edits.has(worldKey(a, top + offset, b)) && world.environmentCaves.get(a, top + offset, b) === undefined &&
        (offset <= 0 || world.get(a, top + offset, b) === BLOCK.AIR));
      if (!safe) continue;
      const id = Math.abs(across) < width ? obsidian.blockId : rock.varnish;
      cells.push([a, top, b, id]);
      if (across === 0) core.push([a, top, b]);
    }
  }
  if (core.length < 34 || cells.length < 125) return null;
  return { origin: [x, z], axis, cells, core };
}

export function openDesertGlassScarWitness(world, scar) {
  const entries = new Map(scar.cells.map(([x, y, z, id]) => [worldKey(x, y, z), id]));
  const natural = (x, y, z) => entries.get(worldKey(x, y, z)) ?? world.naturalAndLandmarkBlock(x, y, z);
  return Object.create(world, {
    _columnPlan: { value: (x, z) => world._columnPlan(x, z) },
    get: { value: (x, y, z) => {
      const key = worldKey(x, y, z);
      return world.edits.has(key) ? world.get(x, y, z) : entries.get(key) ?? world.get(x, y, z);
    } },
    naturalAndLandmarkBlock: { value: natural },
    set: { value() { throw Error('Read-only Glass Scar witness'); } },
    save: { value() { throw Error('Glass Scar research requires a separate world profile'); } }
  });
}
