import assert from 'node:assert/strict';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { stepPlayer } from '../../src/physics.mjs';
import { collides } from '../../src/voxel.mjs';

export function walkExterior(world, approach, [doorX, doorY, doorZ], crossing) {
  const lane = approach[0][0] === doorX ? 0 : 2;
  const fixed = lane === 0 ? doorX : doorZ;
  const bend = approach.findIndex(cell => cell[lane] !== fixed);
  if (bend > 0) {
    const route = approach.slice(bend - 1).map(([x, feet, z]) => ({ x, feet, z }));
    const outbound = traverseRetainedDescent(world, route);
    const inbound = traverseRetainedDescent(world, [...route].reverse());
    assert.ok(outbound.ok && inbound.ok, 'Native approach detour refused: ' + JSON.stringify({ outbound, inbound }));
    const threshold = walkExterior(world, approach.slice(0, bend), [doorX, doorY, doorZ], crossing);
    return { ...threshold, detour: { route, outbound, inbound } };
  }
  const [x, feet, z] = approach.at(-1);
  const alongX = x !== doorX;
  assert.ok(approach.every(cell => cell[lane] === fixed));
  const direction = Math.sign(alongX ? doorX - x : doorZ - z);
  assert.notEqual(direction, 0);
  assert.equal(fixed, Math.floor(crossing));
  const yaw = alongX ? direction * Math.PI / 2 : direction === 1 ? 0 : Math.PI;
  const p = { x: alongX ? x + .5 : crossing, feet, z: alongX ? crossing : z + .5, yaw,
    vX: 0, vY: 0, vZ: 0, onGround: true, coyote: 0, jumpBuffer: 0 };
  assert.equal(collides(world, p.x, p.feet, p.z), false);
  const from = [p.x, feet, p.z];
  const inside = (alongX ? doorX : doorZ) + Number(direction > 0);
  const progress = () => direction * ((alongX ? p.x : p.z) - inside);
  let frames = 0, stepUps = 0;
  for (; frames < 180 && progress() < 0; frames++) {
    const action = stepPlayer(world, p, { forward: 1 }, 1 / 60);
    assert.equal(action.hitWall, false, 'Native approach blocked at ' + JSON.stringify(p));
    if (action.stepped) stepUps++;
  }
  assert.ok(progress() >= 0 && Math.abs(p.feet - doorY) < .01 && p.onGround, 'Native approach did not reach the entrance');
  assert.equal(collides(world, p.x, p.feet, p.z), false);
  return { frames, stepUps, from, to: [p.x, p.feet, p.z] };
}

export function walkHouse(loaded, { overlay, plan, approach, at, playerAt }, doorCrossing) {
  const doorsByCell = new Map(overlay.doors.map(door => [door.portalAt.join(','), door]));
  function center(door) {
    const [left, feet, front, right, , back] = doorCrossing(door);
    return playerAt([(left + right) / 2, feet, (front + back) / 2]);
  }
  for (const cell of overlay.original.walkable) {
    const door = doorsByCell.get(cell.join(','));
    const [a, b, c] = cell;
    const position = door ? center(door) : playerAt([a + .5, b, c + .5]);
    assert.equal(collides(loaded, ...position), false, 'Blocked source walk cell ' + cell);
  }
  const { at: entrance, facing } = plan.entrances[0];
  const atEntrance = local => at(local).every((value, axis) => value === entrance[axis]);
  const exterior = overlay.doors.find(door => door.from === 'outside' && atEntrance(door.portalAt));
  const cross = facing === 'east' || facing === 'west' ? 2 : 0;
  if (!exterior) {
    const opening = overlay.original.portals.find(portal => portal.from === 'outside' && portal.passable && atEntrance(portal.at));
    assert.ok(opening, 'Expected an original open exterior portal');
    assert.deepEqual(at(opening.at), entrance);
    assert.ok(!overlay.original.placements.some(cell => cell.role === 'door' &&
      cell.mount?.[0] === opening.at[0] && cell.mount[1] === opening.at[2]), 'Expected the original exterior door');
  }
  const walking = walkExterior(loaded, approach, entrance, exterior ? center(exterior)[cross] : entrance[cross] + .5);
  for (const door of overlay.doors) {
    const cells = door.cells.map(at);
    for (const position of cells) {
      const state = loaded.getPack2State(...position);
      assert.equal(state.open, true);
      assert.equal(loaded.updatePack2State(...position, { ...state, open: false }), true);
    }
    assert.equal(collides(loaded, ...center(door)), true);
    for (const position of cells) {
      assert.equal(loaded.updatePack2State(...position, { ...loaded.getPack2State(...position), open: true }), true);
    }
    assert.equal(collides(loaded, ...center(door)), false);
  }
  return { walkableCellsChecked: overlay.original.walkable.length,
    doorPairsChecked: overlay.doors.length, exteriorWalk: walking };
}

export function verifyOpenHearthAccess(world, blueprint, placement, exterior) {
  assert.ok(!blueprint.placements.some(cell => cell.role === 'door'), 'Expected open authored portals');
  const opening = blueprint.portals.find(portal => portal.from === 'outside' && portal.passable);
  assert.ok(opening);
  const entrance = { facing: ['north', 'east', 'south', 'west'][placement.turns] };
  const plan = { ...placement, entrances: [entrance] };
  const overlay = { original: blueprint, doors: [] };
  const positions = housePositions(overlay, plan);
  entrance.at = positions.at(opening.at);
  const approach = [exterior.map(Math.floor)];
  const result = walkHouse(world, { overlay, plan, approach, ...positions });
  assert.deepEqual(result.exteriorWalk.from, exterior);
  return result;
}

export function verifyMountedHearthAccess(world, overlay, plan, approach, doorCrossing) {
  return walkHouse(world, { overlay, plan, approach, ...housePositions(overlay, plan) }, doorCrossing);
}
