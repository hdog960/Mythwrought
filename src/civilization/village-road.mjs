import { groundCell } from '../block-packs/pack-2/ground.mjs';
import { isWorldAscensionGenerator } from '../environment-ground.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { readSettlementBearingColumn, settlementBiomeAt } from './site-discovery.mjs';

const walkingCobbles = 71;

/** Plan a paved connection between the existing, separately protected approaches. */
export function prepareVillageRoad(world, { site, route, reserved }) {
  const base = world.base ?? world;
  if (!isWorldAscensionGenerator(base.generationProfile?.generator) || site?.classification !== 'village' ||
      typeof reserved !== 'function' || !Array.isArray(route) || route.length < 3 ||
      !route.every(point => Array.isArray(point) && point.length === 3 && point.every(Number.isSafeInteger))) return null;

  const path = route.map(point => [...point]);
  if (new Set(path.map(([x, , z]) => x + ',' + z)).size !== path.length ||
      path.slice(1).some(([x, feet, z], i) => Math.abs(x - path[i][0]) + Math.abs(z - path[i][2]) !== 1 ||
        Math.abs(feet - path[i][1]) > 1)) return null;

  const revision = createMobSourceRevision(world), expectedRevision = revision();
  function read() {
    const cells = [];
    for (let i = 1; i < path.length - 1; i++) {
      const [x, feet, z] = path[i], y = feet - 1;
      if (reserved(x, z) || settlementBiomeAt(x, z, base.seed) !== site.biome) return null;
      const column = readSettlementBearingColumn(world, x, z);
      if (column?.topY !== y || column.water) return null;
      const state = groundCell(walkingCobbles, path[i + 1][0] === x ? 0 : 1);
      cells.push(Object.freeze({ at: Object.freeze([x, y, z]), prior: column.id, state }));
    }
    return revision() === expectedRevision ? Object.freeze(cells) : null;
  }
  const cells = read();
  if (!cells) return null;
  return Object.freeze({ cells, isCurrent() {
    return revision() === expectedRevision && JSON.stringify(read()) === JSON.stringify(cells);
  } });
}
