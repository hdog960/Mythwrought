import assert from 'node:assert/strict';

const nativeCellLimit = 3000;
const supportDepth = 4;

// Public r2 originals that share one ordinary entrance receiver. Neither family needs a worker to be visited.
export const publicTradeCategories = Object.freeze(['theater', 'temple']);

export function hasSingleTheaterEntrance(blueprint) {
  return blueprint.category === 'theater' && hasSinglePublicEntrance(blueprint);
}

export function hasSinglePublicEntrance(blueprint) {
  if (!publicTradeCategories.includes(blueprint.category)) return false;
  const doors = blueprint.openings.filter(o => o.type === 'entrance');
  if (doors.length !== 1) return false;
  const [door] = doors;
  if (door.doorSymbol !== 'pack2:020' || door.y !== 2 || door.clearHeightCells < 2) return false;
  if (door.z === 0) return true;
  // A two-cell exterior forecourt, not an authored floor or a relocated door.
  if (door.z !== 2 || !Number.isSafeInteger(door.x) || door.x < 1 ||
      door.x + 1 >= blueprint.extents?.x || !Array.isArray(blueprint.voxels)) return false;
  const lane = v => v.x === door.x;
  return blueprint.voxels.some(v => lane(v) && v.z === door.z && v.y === door.y - 1 && v.kind === 'floor') &&
    !blueprint.voxels.some(v => lane(v) && v.z >= 0 && v.z < door.z);
}

// Only for sources without an archived fixture. The single-door road path must
// respect both the native trade ceiling and the Builder's per-contact depth.
export function createDerivedTradeContract(blueprint, sourceVersion, turns, createTradeFixtureContract) {
  if (!hasSingleTheaterEntrance(blueprint))
    return createTradeFixtureContract(blueprint, { sourceVersion, turns, maxFoundationCells: nativeCellLimit });

  const contacts = blueprint.voxels.filter(cell => cell.kind === 'foundation').length;
  const maxFoundationCells = Math.min(nativeCellLimit, contacts * supportDepth);
  const contract = createTradeFixtureContract(blueprint, { sourceVersion, turns, maxFoundationCells });
  assert.equal(contract.foundations.length, contacts, 'Changed theater contact count');
  assert.equal(contract.maxFoundationDepth, supportDepth, 'Changed theater support depth');
  assert.equal(contract.maxFoundationCells, maxFoundationCells, 'Changed theater foundation budget');
  return contract;
}
