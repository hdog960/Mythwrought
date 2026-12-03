import assert from 'node:assert/strict';
import { resolvePack2BuilderAsset } from '../../src/builder-assets/pack2.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';

const directions = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const treadProfile = [[-1, 0], [-0.81, 0], [-0.81, 0.5], [-0.31, 0.5], [-0.31, 1], [0.32, 1], [1, 1]];

export function auditLighthouseNavigation(blueprint, { world, playerAt, placeAt }, turns) {
  const { approach, stairs, stations, upperWalk } = blueprint.architecturalIdentity.upperRoute;
  const ground = blueprint.walkable.some(at => at.every((value, axis) => value === approach[axis]));
  assert.ok(ground, `${blueprint.id} missing ground access to the staircase`);
  let samples = 0;
  const center = ([x, y, z]) => [x + 0.5, y, z + 0.5];
  function clearance(a, b) {
    for (let step = 0; step <= 20; step++) {
      const point = a.map((value, axis) => value + (b[axis] - value) * step / 20);
      assert.equal(collides(world, ...playerAt(point)), false, `Blocked beacon route at ${point}`);
      samples++;
    }
  }
  let previous = center(approach);
  for (const { at: [x, y, z], yaw, landing } of stairs) {
    const [dx, dz] = directions[yaw];
    const rotation = (yaw + turns) % 4;
    const nativeStair = resolvePack2BuilderAsset('pack2:017', rotation);
    const stairAt = placeAt([x, y, z]);
    assert.equal(world.get(...stairAt), nativeStair.blockId);
    assert.equal(world.getPack2State(...stairAt).rotation, rotation);
    const path = treadProfile.map(([offset, elevation]) => [x + 0.5 + dx * offset, y + elevation, z + 0.5 + dz * offset]);
    const end = center(landing);
    assert.deepEqual(path[0], previous);
    assert.deepEqual(path.at(-1), end);
    for (let index = 1; index < path.length; index++) clearance(path[index - 1], path[index]);
    assert.equal(world.get(...placeAt([landing[0], landing[1] - 1, landing[2]])), BLOCK.WOOD);
    previous = end;
  }
  assert.deepEqual(previous, center(upperWalk[0]));
  for (const position of upperWalk.slice(1)) {
    const [x, y, z] = position;
    assert.equal(world.get(...placeAt([x, y - 1, z])), BLOCK.WOOD);
    const next = center(position);
    clearance(previous, next);
    previous = next;
  }
  const lens = blueprint.placements.find(cell => cell.role === 'lighting');
  assert.equal(world.get(...placeAt(lens.at)), BLOCK.CRYSTAL);
  return { stairs: stairs.length, stations, upperPositions: upperWalk.length, samples, beaconReached: true };
}
