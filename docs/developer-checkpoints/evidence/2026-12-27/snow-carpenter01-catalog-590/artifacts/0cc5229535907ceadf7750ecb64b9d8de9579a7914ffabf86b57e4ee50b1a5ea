import { worldKey } from '../voxel.mjs';
import { waterCell } from '../block-packs/pack-2/water.mjs';
import { MIRRORFROST_ICE, MIRRORFROST_POND_RADIUS, surveyMirrorfrostPond } from '../frostbound/s5-frozen-pond.mjs';
import { mirrorfrostWeight } from '../frostbound/mirrorfrost-weight.mjs';

const stillWater = waterCell();
// The inherited witness goes first. Every candidate, including the witness,
// must pass the original connected basin survey for the current seed.
const candidates = [
  [142, 322], [119, 347], [147, 340], [112, 368], [140, 375], [133, 417],
  [98, 375], [112, 403], [133, 333], [154, 354], [126, 389], [154, 403]
];
const minX = Math.min(...candidates.map(([x]) => x)) - MIRRORFROST_POND_RADIUS;
const maxX = Math.max(...candidates.map(([x]) => x)) + MIRRORFROST_POND_RADIUS;
const minZ = Math.min(...candidates.map(([, z]) => z)) - MIRRORFROST_POND_RADIUS;
const maxZ = Math.max(...candidates.map(([, z]) => z)) + MIRRORFROST_POND_RADIUS;
const inBasin = (x, z) => x >= minX && x <= maxX && z >= minZ && z <= maxZ;

export function createInitialMirrorfrostPond(world, readNatural) {
  // Survey against the immutable terrain. Every player edit still lives in
  // the existing world, and may override the same natural cell on reload.
  const source = {
    seed: world.seed,
    get: readNatural,
    _columnPlan: (x, z) => world._columnPlan(x, z),
    environmentCaves: world.environmentCaves,
    edits: new Map()
  };
  let compiled;
  function plan() {
    if (compiled) return compiled;
    const cells = new Map(), water = new Map();
    for (const [x, z] of candidates) {
      if (mirrorfrostWeight(x, z, source.seed) < .63) continue;
      const pond = surveyMirrorfrostPond(source, x, z);
      if (!pond) continue;
      for (const cell of pond.ice) cells.set(worldKey(...cell), MIRRORFROST_ICE);
      for (const [wx, wy, wz] of pond.water) {
        const cell = worldKey(wx, wy, wz), owner = Math.floor(wx / 16) + ',' + Math.floor(wz / 16);
        cells.set(cell, stillWater.id);
        if (!water.has(owner)) water.set(owner, []);
        water.get(owner).push([cell, stillWater]);
      }
      break;
    }
    compiled = { cells, water };
    return compiled;
  }
  return Object.freeze({
    get: (x, y, z) => y >= 2 && y <= 15 && inBasin(x, z) ? plan().cells.get(worldKey(x, y, z)) : undefined,
    waterState(x, y, z) {
      const key = worldKey(x, y, z);
      if (y >= 2 && y <= 14 && inBasin(x, z) &&
          !world.edits.has(key) && plan().cells.get(key) === stillWater.id) return stillWater;
      return null;
    },
    waterEntries(cx, cz) {
      if (cx * 16 > maxX || cx * 16 + 15 < minX || cz * 16 > maxZ || cz * 16 + 15 < minZ) return [];
      return (plan().water.get(cx + ',' + cz) ?? []).filter(([key]) => !world.edits.has(key));
    }
  });
}
