import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gameplayTransition } from '../src/age-of-integration/gameplay-transactions.mjs';
import { createComposedWorld } from '../src/aetherwilds/composed-world.mjs';
import { createAetherwildsProvider } from '../src/aetherwilds/provider.mjs';
import { stepPlayer } from '../src/physics.mjs';
import { collides } from '../src/voxel.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { AETHERWILDS_AERIAL_BUILDINGS, mountAetherwildsAerialBuilding } from '../src/world-ascension/aetherwilds-aerial-buildings.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { createAetherwildsPositionOwner } from '../src/world-ascension/aetherwilds-position.mjs';
import { AETHERWILDS_SKY_ROUTES, observeAetherwildsSkyRoute, supportedAetherwildsLanding } from '../src/world-ascension/aetherwilds-sky-access.mjs';

const evidence = name => JSON.parse(readFileSync(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-04/aetherwilds-' + name + '.json', import.meta.url), 'utf8'));
const { seed, sites } = evidence('aerial-catalog-survey');
const { canonical } = evidence('complete-surface-browser');
const { remainingAerial } = evidence('surface-catalog-reconciliation');
assert.deepEqual(AETHERWILDS_AERIAL_BUILDINGS.map(entry => entry[6][0]).sort(), [...remainingAerial].sort());
assert.equal(AETHERWILDS_SKY_ROUTES.length, 120);
assert.equal(new Set(AETHERWILDS_SKY_ROUTES.map(route => route.id)).size, 120);
const raw = createComposedWorld(createAetherwildsProvider({ worldSeed: seed, isolatedCandidate: true }),
  { expandedMorphology: true });
const terrain = createAetherwildsArrival(seed), { world } = terrain;
const symbolAt = (x, y, z) => terrain.material(terrain.getVisual(x, y, z))?.id ?? 'aw:air';

function walk([x, y, z], goalZ) {
  const direction = Math.sign(goalZ - z);
  const player = { x: x + .5, feet: y + .001, z: z + .5, yaw: direction > 0 ? 0 : Math.PI, pitch: 0,
    vX: 0, vY: 0, vZ: 0, onGround: true, coyote: .09, jumpBuffer: 0 };
  for (let tick = 0; tick < 1200; tick++) {
    const distance = (goalZ + .5 - player.z) * direction;
    if (distance < .12 && player.onGround) return tick;
    stepPlayer(world, player, { forward: Math.min(1, Math.max(0, distance * 6)), strafe: 0, jump: false }, 1 / 60);
    assert.equal(collides(world, player.x, player.feet, player.z), false);
  }
  assert.fail(JSON.stringify({ from: [x, y, z], goalZ, player }));
}

const previousState = JSON.parse(canonical.state);
let pose = previousState.aetherwildsPosition.pose, observedRoute = null, bytes = JSON.stringify(canonical);
const [worldId, profileId, generation] = JSON.parse(canonical.scope);
const scope = { worldId, profileId, generation }, actorId = canonical.receipts.at(-1).request.actorId;
const owner = createAetherwildsPositionOwner(actorId, seed, () => pose, () => previousState.aetherwildsPosition.wildlife,
  undefined, () => observedRoute);
const host = { scope, readContext: () => ({ ...scope, actorId, mode: 'survival', writable: true, active: true }),
  validateState: state => owner.validate(JSON.parse(state).aetherwildsPosition),
  plan: (request, state) => owner.plan(request, JSON.parse(state)) };
const transaction = kind => async request => {
  const outcome = gameplayTransition(bytes, { kind, request }, host);
  if (outcome.next) bytes = outcome.next;
  return outcome.result;
};
const store = { read: transaction('read'), commit: transaction('commit'), recover: transaction('recover') };
const routes = new Map(AETHERWILDS_SKY_ROUTES.map(route => [route.id, route]));
const mounted = [];
let peakResidentBuildings = 0;
for (const [index, entry] of AETHERWILDS_AERIAL_BUILDINGS.entries()) {
  const [build, biome, variant, grid, center] = entry, site = sites[index];
  const room = build(biome, variant), [x, y, z] = center;
  assert.equal(room.id, site.id);
  const cells = mountAetherwildsAerialBuilding(raw, room, grid, center);
  assert.ok(cells, room.id);
  assert.equal(cells.length, site.additions, room.id);
  for (const cell of cells) {
    assert.equal(raw.cell(cell.x, cell.y, cell.z), 'aw:air', room.id);
    assert.equal(symbolAt(cell.x, cell.y, cell.z), cell.material, room.id);
  }
  for (const cell of room.cells) assert.equal(symbolAt(x + cell.x, y + cell.y, z + cell.z), cell.material, room.id);
  const [first, second] = room.entrances.map(door => z + door.z + Math.sign(door.z));
  const forwardTicks = walk([x, y + 1, first], second), reverseTicks = walk([x, y + 1, second], first);
  assert.equal(terrain.nearbyLandmark({ x: x + .5, feet: y + 1, z: z + .5, onGround: true }), room.name);

  for (const direction of ['ascend', 'descend']) {
    const route = routes.get(room.id + ':' + direction);
    const marker = route.marker;
    pose = route.departure;
    const eye = [pose.x, pose.feet + 1.55, pose.z];
    const delta = [marker.x + .5 - eye[0], marker.y + .72 - eye[1], marker.z + .5 - eye[2]];
    const reach = Math.hypot(...delta), aim = delta.map(value => value / reach);
    observedRoute = observeAetherwildsSkyRoute(world, { ...pose, onGround: true }, eye, aim, () => true);
    assert.equal(observedRoute, route);
    assert.equal(observeAetherwildsSkyRoute(world, { ...pose, onGround: true }, eye, aim, () => false), null);
    assert.ok(supportedAetherwildsLanding(world, route.destination));
    const result = await owner.transfer(store);
    assert.equal(result.ok, true, JSON.stringify({ id: route.id, result }));
    assert.deepEqual(JSON.parse(result.receipt.outcome).pose, route.destination);
  }
  peakResidentBuildings = Math.max(peakResidentBuildings, terrain.civicResidentCount());
  mounted.push({ id: room.id, name: room.name, center, authored: room.cells.length, additions: cells.length,
    forwardTicks, reverseTicks });
}
assert.equal(peakResidentBuildings, 4);
const settled = JSON.parse(bytes);
assert.equal(settled.revision, canonical.revision + 96);
assert.deepEqual(settled.receipts.slice(0, canonical.revision), canonical.receipts);
assert.deepEqual(JSON.parse(settled.state).aetherwildsPosition.wildlife, previousState.aetherwildsPosition.wildlife);

const [x, y, z] = sites[0].center;
const chunk = [Math.floor(x / 16), Math.floor(z / 16), runtimeSectionForY(y + 1)];
const rebuilt = terrain.meshChunk(...chunk);
const cold = createAetherwildsArrival(seed);
assert.deepEqual(rebuilt, cold.meshChunk(...chunk));
console.log(JSON.stringify({ seed, mounted, peakResidentBuildings, reopenedMeshBytes: rebuilt.byteLength,
  canonicalRevision: settled.revision, earlierReceipts: canonical.revision }, null, 2));
