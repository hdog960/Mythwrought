import assert from 'node:assert/strict';

const nativeCellLimit = 3000;
const supportDepth = 4;

export function hasSingleTheaterEntrance(blueprint) {
  if (blueprint.category !== 'theater') return false;
  const doors = blueprint.openings.filter(o => o.type === 'entrance');
  return doors.length === 1 && doors[0].doorSymbol === 'pack2:020' && doors[0].y === 2 &&
    doors[0].z === 0 && doors[0].clearHeightCells >= 2;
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
