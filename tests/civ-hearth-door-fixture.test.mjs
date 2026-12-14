import assert from 'node:assert/strict';
import test from 'node:test';
import { prepareHearthDoorFixtureInput } from '../src/civilization/reviewed-hearth-overlay.mjs';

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
