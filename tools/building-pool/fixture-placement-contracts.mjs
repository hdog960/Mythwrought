import assert from 'node:assert/strict';
import { createPlacementContract } from '../../src/building-pool/unified/placement.mjs';

function fixturePlacementContract(blueprint, { sourceVersion, turns, maxFoundationCells }, geometry) {
  const biome = blueprint.biome === 'enchanted-forest' ? 'enchanted' : blueprint.biome;
  return createPlacementContract({
    canonicalId: blueprint.id, sourceVersion, ...geometry,
    orientations: [turns], surfaceKinds: [biome], setbacks: 1,
    maxFoundationDepth: 4, maxFoundationCells, maxSurfaceRise: 4,
  });
}

export function createHearthFixtureContract(blueprint, options) {
  const portals = blueprint.portals.filter(portal => portal.from === 'outside');
  assert.equal(portals.length, 1);
  assert.equal(portals[0].at[2], 1);
  const { width, height, depth } = blueprint.footprint;
  return fixturePlacementContract(blueprint, options, {
    dimensions: [width, height, depth],
    foundations: blueprint.placements.filter(cell => cell.role === 'foundation').map(({ at: [x, , z] }) => [x, z]),
    entrances: [{ at: portals[0].at, facing: 'north', road: true }],
  });
}

export function createTradeFixtureContract(blueprint, options) {
  const { x, y, z } = blueprint.extents;
  return fixturePlacementContract(blueprint, options, {
    dimensions: [x, y, z],
    foundations: blueprint.voxels.filter(cell => cell.kind === 'foundation').map(({ x, z }) => [x, z]),
    entrances: blueprint.openings.filter(row => row.type === 'entrance')
      .map(({ x, y, z }) => ({ at: [x, y, z], facing: 'north', road: true })),
  });
}
