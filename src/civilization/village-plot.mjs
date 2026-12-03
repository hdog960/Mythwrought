import { STEP_HEIGHT } from '../physics.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import {
  readSettlementBearingColumn, settlementBiomeAt, settlementCellProtected,
} from './site-discovery.mjs';

const directions = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const approachLength = 5;
const searchStride = 4;

// Return a witnessed plot and its short natural approach for development only.
// The caller supplies the pinned Builder planner and an inspected fixture contract.
export function surveyHearthVillagePlot(world, site, contract, planBuildingPlacement) {
  const result = { attempts: 0, refusals: {}, candidate: null };
  if (site.classification !== 'village' || !contract.surfaceKinds.includes(site.biome)) return result;

  const surfaces = new Map();
  function surfaceAt(x, z) {
    const key = x + ',' + z;
    if (!surfaces.has(key)) {
      const column = readSettlementBearingColumn(world, x, z);
      surfaces.set(key, column && !column.water ? {
        topY: column.topY, bearing: true, kind: settlementBiomeAt(x, z, world.seed),
      } : null);
    }
    return surfaces.get(key);
  }

  function isClear({ min: [x0, y0, z0], max: [x1, y1, z1] }) {
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      for (let y = y0; y < y1; y++) {
        if (world.get(x, y, z) !== BLOCK.AIR || settlementCellProtected(world, x, y, z)) return false;
      }
    }
    return true;
  }

  function approach({ at: [x, y, z], facing }, length) {
    const [dx, dz] = directions[facing];
    const route = [];
    let previousY = y;
    // The qualified Hearth source has an exterior floor cell ahead of its portal.
    for (let offset = 2; offset < 2 + length; offset++) {
      const px = x + offset * dx, pz = z + offset * dz;
      const surface = surfaceAt(px, pz);
      if (surface?.kind !== site.biome) break;
      const feetY = surface.topY + 1;
      if (Math.abs(feetY - previousY) > STEP_HEIGHT ||
          !isClear({ min: [px, feetY, pz], max: [px + 1, feetY + 2, pz + 1] }) ||
          collides(world, px + .5, feetY, pz + .5)) break;
      route.push([px, feetY, pz]);
      previousY = feetY;
    }
    return route;
  }

  function tryPlot(x, z, width, depth, turns) {
    const setback = contract.setbacks;
    let highest = -Infinity;
    // The highest natural top inside the rotated clearance rectangle determines
    // the lowest no-cut elevation. Builder still checks every source contact.
    for (let pz = z - setback; pz < z + depth + setback; pz++) {
      for (let px = x - setback; px < x + width + setback; px++) {
        const surface = surfaceAt(px, pz);
        if (surface?.kind !== site.biome) return { ok: false, reason: 'plot-surface' };
        highest = Math.max(highest, surface.topY);
      }
    }
    return planBuildingPlacement(contract, { origin: [x, highest + 1, z], turns }, {
      isClear, surfaceAt,
      canUseEntrance: anchor => approach(anchor, 1).length === 1,
      canConnectRoad: anchor => approach(anchor, approachLength).length === approachLength,
    });
  }

  const offsets = [];
  for (let dz = -site.radius; dz <= site.radius; dz += searchStride) {
    for (let dx = -site.radius; dx <= site.radius; dx += searchStride) offsets.push([dx, dz]);
  }
  offsets.sort(([ax, az], [bx, bz]) => ax * ax + az * az - bx * bx - bz * bz || az - bz || ax - bx);
  const [centerX, , centerZ] = site.center;
  const [width, , depth] = contract.dimensions;
  for (const [dx, dz] of offsets) for (const turns of contract.orientations) {
    const [w, d] = turns % 2 === 0 ? [width, depth] : [depth, width];
    const x = centerX + dx - Math.floor(w / 2), z = centerZ + dz - Math.floor(d / 2);
    const plan = tryPlot(x, z, w, d, turns);
    result.attempts++;
    if (plan.ok) {
      result.candidate = { plan, approaches: plan.entrances.map(anchor => approach(anchor, approachLength)) };
      return result;
    }
    result.refusals[plan.reason] = (result.refusals[plan.reason] ?? 0) + 1;
  }
  return result;
}
