// A continuous raised plinth on a released desert site. Sparse footings
// leave the original landscape and protected volumes under the monument.
import { BLOCK, baseBlock, VoxelWorld } from '../voxel.mjs';
import { FourRegionWorld, fourRegionProfile, M7_ENVIRONMENT_GENERATOR } from './profile-world.mjs';
import { defineP0Footprint, inspectP0GroundColumn } from './forgotten-sands-grounded-probe.mjs';
import { definePrototypePyramid, prototypePyramidBlock } from './forgotten-sands-monument-prototype.mjs';
import { mountP0LargeRelease } from './forgotten-sands-large-release-witness.mjs';
import { P0_SEED179_LARGE_SITE } from './forgotten-sands-seed179-large.mjs';

const site = defineP0Footprint({ ...P0_SEED179_LARGE_SITE, size: 111, height: 90 });
const floor = 20;
const pyramid = definePrototypePyramid({ ...site, baseY: floor });
const key = (x, z) => `${x},${z}`;
const rock = new Set([BLOCK.STONE, BLOCK.DIRT, 256, 257, 258, 259, 260, 261]);
const sandstone = 261, banded = 262, varnished = 263;

export function prepareP0ContinuousPyramid({ P, V, F, H, generator, reserved }) {
  if (typeof reserved !== 'function') throw Error('A detached reservation reader is required');
  const { seed, x: centerX, z: centerZ } = site;
  const baseline = new P.FourRegionWorld(seed, P.fourRegionProfile(seed, generator));
  const prior = new FourRegionWorld(seed, fourRegionProfile(seed, M7_ENVIRONMENT_GENERATOR));
  const original = new VoxelWorld(seed), immutable = JSON.stringify(baseline.save());
  const cells = [], supports = [], columns = new Map(), retained = Object.create(null);
  function put(x, y, z, id) {
    if (reserved(x, y, z) || baseline.get(x, y, z) !== BLOCK.AIR || baseline.environmentCaves.get(x, y, z) !== undefined ||
        original.naturalAndLandmarkBlock(x, y, z) !== baseBlock(x, y, z, seed)) {
      throw Error(`Continuous pyramid intersects protected source at ${x},${y},${z}`);
    }
    cells.push([x, y, z, id]);
  }
  for (let z = site.minZ; z <= site.maxZ; z++) for (let x = site.minX; x <= site.maxX; x++) {
    const column = inspectP0GroundColumn(prior, site, x, z, () => false);
    if (!column.ok) {
      if (!['legacy-landmark-or-carve', 'unverified-terrain-plan'].includes(column.reason))
        throw Error(`Continuous pyramid site guard ${column.reason} at ${x},${z}`);
      retained[column.reason] = (retained[column.reason] ?? 0) + 1;
    } else if (column.cap < floor && rock.has(baseline.get(x, column.cap, z)) &&
        baseline.get(x, column.cap, z) === column.id && baseline.environmentCaves.get(x, column.cap, z) === undefined) {
      columns.set(key(x, z), column.cap);
    }
    put(x, floor, z, sandstone);
    const side = Math.max(Math.abs(x - centerX), Math.abs(z - centerZ));
    for (let level = 1; level < site.height; level++) {
      const radius = pyramid.radius - Math.floor(level / 2);
      if (level !== site.height - 1 && (side > radius || side < radius - 2)) continue;
      const passage = level <= 4 && x < centerX && Math.abs(z - centerZ) <= 1;
      if (passage) continue;
      const id = prototypePyramidBlock(pyramid, centerX + z - centerZ, floor + level, centerZ + x - centerX);
      if (id !== null) put(x, floor + level, z, id === BLOCK.ORE ? banded : sandstone);
    }
  }
  // Root two-by-two piers in quiet terrain every eight blocks. Each lattice
  // station can shift locally to leave original cuts and monuments exposed.
  const shifts = [[0, 0], [-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2]];
  for (let z = site.minZ + 3; z <= site.maxZ - 3; z += 8) for (let x = site.minX + 3; x <= site.maxX - 3; x += 8) {
    const pier = shifts.map(([dx, dz]) => [[x + dx, z + dz], [x + dx + 1, z + dz],
      [x + dx, z + dz + 1], [x + dx + 1, z + dz + 1]])
      .find(rows => rows.every(([a, b]) => columns.has(key(a, b))));
    if (!pier) continue;
    for (const [a, b] of pier) {
      const cap = columns.get(key(a, b));
      for (let y = cap + 1; y < floor; y++) put(a, y, b, sandstone);
      supports.push([a, cap, b]);
    }
  }
  // Four lintels lead into a vaulted chamber kept clear on the walk axis.
  for (const dx of [-35, -27, -19, -11]) {
    for (const side of [-2, 2]) for (let rise = 1; rise <= 3; rise++) {
      put(centerX + dx, floor + rise, centerZ + side, rise === 1 ? varnished : sandstone);
    }
    for (let side = -2; side <= 2; side++) put(centerX + dx, floor + 4, centerZ + side, banded);
  }
  for (let dx = -6; dx <= 10; dx++) for (let side = -7; side <= 7; side++) {
    const roof = 8 - Math.floor(Math.abs(side) / 2);
    const boundary = dx === -6 || dx === 10 || Math.abs(side) === 7;
    const doorway = dx === -6 && Math.abs(side) <= 1;
    if (boundary) for (let rise = doorway ? 4 : 1; rise < roof; rise++) {
      put(centerX + dx, floor + rise, centerZ + side, rise === 1 ? varnished : sandstone);
    }
    put(centerX + dx, floor + roof, centerZ + side, roof === 8 ? banded : sandstone);
  }
  let approachStart, previousTop = floor;
  for (let x = site.minX - 1; x >= site.minX - 16; x--) {
    const apron = [centerZ - 1, centerZ, centerZ + 1].map(z =>
      inspectP0GroundColumn(prior, defineP0Footprint({ seed, x, z }), x, z, () => false));
    if (apron.some(column => !column.ok)) throw Error('Continuous pyramid approach crossed protected ground ' + JSON.stringify(apron));
    const top = Math.max(previousTop - 1, apron[1].cap);
    if (top > previousTop + 1) throw Error('Continuous pyramid approach exceeds a one-block step');
    for (const { z, cap } of apron) for (let y = cap + 1; y <= top; y++) put(x, y, z, sandstone);
    if (top === apron[1].cap) {
      approachStart = { x: x + .5, z: centerZ + .5, feet: top + 1 };
      break;
    }
    previousTop = top;
  }
  if (!approachStart) throw Error('Continuous pyramid approach has no naturally supported start');
  const world = mountP0LargeRelease(cells, { P, H, generator });
  const endpoint = { x: centerX + .5, feet: floor + 1, z: centerZ + .5 };
  function walk(from, to) {
    const actor = { ...from, yaw: Math.PI / 2, onGround: true, vX: 0, vY: 0, vZ: 0, coyote: .09, jumpBuffer: 0 };
    const direction = Math.sign(to.x - from.x);
    let frames = 0;
    while ((to.x - actor.x) * direction > .14 && frames++ < 1200) {
      F.stepPlayer(world, actor, { forward: direction }, 1 / 60);
      if (V.collides(world, actor.x, actor.feet, actor.z)) throw Error('Continuous pyramid route collided');
    }
    for (let frame = 0; frame < 25; frame++) F.stepPlayer(world, actor, {}, 1 / 60);
    if (!actor.onGround || Math.abs(actor.x - to.x) >= .5 || Math.abs(actor.feet - to.feet) >= .12)
      throw Error('Continuous pyramid missed supported endpoint ' + JSON.stringify({ to, actor }));
    return frames;
  }
  const movement = { forward: walk(approachStart, endpoint), reverse: walk(endpoint, approachStart) };
  if (JSON.stringify(baseline.save()) !== immutable) throw Error('Continuous pyramid changed the released save');
  return { site, floor, maxY: pyramid.maxY, world, cells, supports, retained, movement, approachStart, baseProfile: baseline.generationProfile };
}
