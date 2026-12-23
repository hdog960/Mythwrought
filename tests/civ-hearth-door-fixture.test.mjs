import assert from 'node:assert/strict';
import test from 'node:test';
import { buildReviewedHearthOverlay, prepareHearthDoorFixtureInput } from '../src/civilization/reviewed-hearth-overlay.mjs';

const lamp = { at: [3, 1, 3], room: 'hall', asset: 'pack4:064', orientation: 'north' };
const floor = { at: [3, 0, 3], role: 'foundation' };
const portal = { at: [3, 1, 4], from: 'hall', to: 'bedroom', opening: 'hinged-leaf', passable: true };
const source = {
  placements: [lamp, floor],
  rooms: [{ id: 'hall', min: [1, 1, 1], max: [5, 4, 4] }, { id: 'bedroom', min: [1, 1, 5], max: [5, 4, 8] }],
  portals: [portal],
  walkable: [[3, 1, 2], [3, 1, 4], [3, 1, 5]],
};
const raised = [[0, { at: [3, 3, 3], orientation: 'north' }]];

test('a reviewed mounted sconce can reopen an original grounded indoor portal in the overlay', () => {
  const received = prepareHearthDoorFixtureInput(source, raised);
  assert.deepEqual(received.walkable, [...source.walkable, lamp.at]);
  assert.deepEqual(received.placements, [{ ...lamp, ...raised[0][1] }, floor]);
  assert.equal(source.placements[0], lamp);
  assert.equal(source.walkable.length, 3);
});

test('the receiving overlay preserves missing support, an unmarked room approach, and blocked clearance', () => {
  const cases = [
    [{ ...source, placements: [lamp] }, raised],
    [{ ...source, walkable: source.walkable.slice(0, 2) }, raised],
    [{ ...source, portals: [{ ...portal, from: 'outside' }] }, raised],
    [{ ...source, placements: [...source.placements, { at: [3, 2, 3], role: 'ceiling' }] }, raised],
    [source, [[0, { at: [3, 2, 3], orientation: 'north' }]]],
  ];
  for (const [original, overrides] of cases) assert.equal(prepareHearthDoorFixtureInput(original, overrides), original);
});


test('reviewed stable dividers require exact paired original cells and never replace troughs or paths', () => {
  const anchor = [7, 1, 5], extension = [7, 1, 6], floor = [{ at: [7, 0, 5] }, { at: [7, 0, 6] }]
    .map(cell => ({ ...cell, role: 'foundation', occupancy: { kind: 'full-cell' } }));
  const partitions = [anchor, extension].map(at => ({ at, asset: 'pack5:096', role: 'partition',
    orientation: 'north', occupancy: { kind: 'unresolved' } }));
  const trough = { at: [9, 1, 5], asset: 'pack5:096', role: 'furnishing', variant: 'stone-feed-trough' };
  const blueprint = { id: 'r1:stable:enchanted-forest:medium:002', category: 'stable',
    schema: 'mythwrought.building-pool.roadmap-1.v1', architecturalIdentity: { plan: 'stable' },
    placements: [...floor, ...partitions, trough], walkable: [[8, 1, 5]], portals: [] };
  const version = 'a'.repeat(64), pairs = [[anchor, extension]];
  const overlay = (source, dividerPairs = pairs, sourceVersion = version) => buildReviewedHearthOverlay(source, version,
    { fixtureOverlays: { [source.id]: { sourceVersion, overrides: [], dividerPairs } } });
  const result = overlay(blueprint);
  assert.equal(result.original, blueprint);
  assert.deepEqual(result.staticPlacements, [...floor, { ...partitions[0], variant: 'oak-stall-divider' }, trough]);
  assert.deepEqual(blueprint.placements, [...floor, ...partitions, trough]);
  assert.throws(() => overlay(blueprint, pairs, 'b'.repeat(64)), /Reviewed hearth fixture source changed/);
  assert.throws(() => overlay(blueprint, [[extension, anchor]]), /Reviewed stable divider footprint changed/);
  assert.throws(() => overlay(blueprint, [pairs[0], pairs[0]]), /Reviewed stable divider footprint changed/);
  assert.throws(() => overlay({ ...blueprint, walkable: [extension] }), /Reviewed stable divider footprint changed/);
  assert.throws(() => overlay({ ...blueprint, placements: blueprint.placements.slice(1) }), /Reviewed stable divider footprint changed/);
});
