import { BLOCK } from '../voxel.mjs';
import { readSettlementPlotBearing, settlementCellProtected } from './site-discovery.mjs';

// Read-only policy for Prestige parcels that share one or two blocks of plain-grass yard edge.
// Grass alone is never permission. A margin column is soft only when the parcel's own typed plan proves it serves no
// purpose (outside the door corridor around its threshold, lanes and road, no cut, fill, landing or paver)
// and the world shows untouched plain grass with nothing above it. Proofs come only from issued receiver candidates.
export const maxSharedYardDepth = 2;
const proofs = new WeakSet(), edges = new WeakSet();
const facings = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const key = (x, z) => x + ',' + z;
const headroom = 3;
export const doorCorridor = 2;

/** True when column (x, z) of a parcel's margin is not functional by the parcel's own geometry. */
export function softMarginGeometry({ bounds, footprint, facing, threshold, lip, lanes, writes = [] }, x, z) {
  const inBounds = x >= bounds.min[0] && x < bounds.max[0] && z >= bounds.min[2] && z < bounds.max[2];
  const inFootprint = x >= footprint.min[0] && x < footprint.max[0] && z >= footprint.min[1] && z < footprint.max[1];
  if (!inBounds || inFootprint || !facings[facing]) return false;
  // The door corridor stays protected: two columns either side of the threshold, porch lip and every lane or road cell.
  const near = ([ax, , az]) => Math.abs(ax - x) <= doorCorridor && Math.abs(az - z) <= doorCorridor;
  if ([threshold, lip].filter(Boolean).some(near) || lanes.some(near)) return false;
  return !writes.some(([wx, , wz]) => wx === x && wz === z);
}

function plainGrassColumn(world, site, x, z) {
  const bearing = readSettlementPlotBearing(world, x, z, site.biome);
  if (!bearing || bearing.water || world.get(x, bearing.topY, z) !== BLOCK.GRASS) return null;
  for (let y = bearing.topY; y <= bearing.topY + headroom; y++) {
    if (settlementCellProtected(world, x, y, z) || world.getPack2State?.(x, y, z)) return null;
    if (y > bearing.topY && world.get(x, y, z) !== BLOCK.AIR) return null;
  }
  return { topY: bearing.topY };
}

/** Prove the soft border of one parcel. Returns null (all hard) when its typed plan is incomplete or unusual. */
export function proveSoftYardBorder(world, site, parcel) {
  const { bounds, footprint, setback, facing, threshold, lanes, writes } = parcel ?? {};
  if (!Number.isSafeInteger(setback) || setback < 1 || setback > maxSharedYardDepth || !facings[facing] ||
      !Array.isArray(threshold) || !Array.isArray(lanes) || lanes.length === 0 || !Array.isArray(writes) ||
      !Array.isArray(bounds?.min) || !Array.isArray(footprint?.min) ||
      footprint.min[0] - bounds.min[0] !== setback || bounds.max[0] - footprint.max[0] !== setback ||
      footprint.min[1] - bounds.min[2] !== setback || bounds.max[2] - footprint.max[1] !== setback) return null;
  const columns = new Map();
  for (let z = bounds.min[2]; z < bounds.max[2]; z++) for (let x = bounds.min[0]; x < bounds.max[0]; x++) {
    if (!softMarginGeometry(parcel, x, z)) continue;
    const ground = plainGrassColumn(world, site, x, z);
    if (ground) columns.set(key(x, z), ground);
  }
  const proof = Object.freeze({ bounds: structuredClone(bounds), footprint: structuredClone(footprint), setback,
    columns: Object.freeze([...columns].map(([column, { topY }]) => Object.freeze([column, topY]))) });
  proofs.add(proof);
  return proof;
}

export const isSoftYardBorderProof = value => proofs.has(value);

/** An allowance over neighbor parcels' proven soft borders, rechecked against the world at every query. */
export function openSharedYardEdge(world, site, neighbors) {
  if (!Array.isArray(neighbors) || neighbors.length === 0 || !neighbors.every(isSoftYardBorderProof)) return null;
  const columns = new Map();
  for (const proof of neighbors) for (const [column, topY] of proof.columns) {
    // A column two neighbors both claim is not one parcel's edge: keep it hard.
    if (columns.has(column)) columns.set(column, null);
    else columns.set(column, { proof, topY });
  }
  const edge = Object.freeze({
    allows(x, z) {
      const claim = columns.get(key(x, z));
      if (!claim) return false;
      const { bounds } = claim.proof;
      const depth = Math.min(x - bounds.min[0], bounds.max[0] - 1 - x, z - bounds.min[2], bounds.max[2] - 1 - z) + 1;
      if (depth > maxSharedYardDepth) return false;
      return plainGrassColumn(world, site, x, z)?.topY === claim.topY;
    },
  });
  edges.add(edge);
  return edge;
}

export const isSharedYardEdge = value => edges.has(value);
