import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL_AW_120 } from '../src/aetherwilds/native-batch-ten.mjs';
import { gameplayTransition } from '../src/age-of-integration/gameplay-transactions.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { createAetherwildsWildlife, validAetherwildsWildlife } from '../src/world-ascension/aetherwilds-native-wildlife.mjs';
import { createAetherwildsPositionOwner } from '../src/world-ascension/aetherwilds-position.mjs';

function rendererFixture() {
  // Exercise the native actors here. The installed scenario owns the WebGL assertions.
  const handle = () => ({});
  const noop = () => {};
  return {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
    createShader: handle, shaderSource: noop, compileShader: noop, getShaderParameter: () => true,
    createProgram: handle, attachShader: noop, linkProgram: noop, getProgramParameter: () => true,
    getUniformLocation: handle, deleteShader: noop, deleteProgram: noop, drawArraysInstanced: noop,
    isContextLost: () => false,
  };
}

const evidence = name => JSON.parse(readFileSync(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-04/' + name + '.json', import.meta.url), 'utf8'));
const seed = 19;
const { canonical } = evidence('aetherwilds-batches-four-five-browser');
const prior = JSON.parse(canonical.state).aetherwildsPosition.wildlife;
assert.equal(prior.maxEntities, 58);
assert.ok(validAetherwildsWildlife(prior, seed));
const terrain = createAetherwildsArrival(seed);
const sites = evidence('aetherwilds-remaining-habitat-survey').sites.slice(24);
const flyers = new Set([
  'aw:dew-finch', 'aw:spore-ray', 'aw:sun-lark', 'aw:lumen-moth', 'aw:sun-vulture', 'aw:gale-harrier',
  'aw:elder-hookbeak', 'aw:marsh-midge', 'aw:sap-moth', 'aw:crystal-swift', 'aw:aurora-wyrm', 'aw:sand-grouse',
]);

let player = { x: 0, feet: 0, z: 0, onGround: true };
const view = { resident: (x, _y, z) => Math.hypot(x - player.x, z - player.z) < 48 };
const fauna = createAetherwildsWildlife(rendererFixture(), terrain, view, prior);
function observeFrom([x, y, z], ticks) {
  player = { x: x + .5, feet: y, z: z + .5, onGround: true };
  for (let tick = 0; tick < ticks; tick++) fauna.advance(player, 1 / 30);
}

const findCreature = id => fauna.snapshot().surveyedAnimals.find(actor => actor.species === id);
const result = [];
for (const { id, route, home, hostile } of sites) {
  const near = route[0], far = route.at(-1);
  const alreadyObserved = Boolean(findCreature(id));
  observeFrom(near, 3);
  if (!alreadyObserved) assert.equal(findCreature(id), undefined, id);

  observeFrom(far, 12);
  const spawned = findCreature(id);
  assert.ok(spawned, JSON.stringify({ id, home, far }));
  assert.equal(spawned.clearance, 'clear', id);
  assert.deepEqual(spawned.originalHome, home, id);
  assert.equal(spawned.motion, flyers.has(id) ? 'fly' : 'walk', id);
  assert.ok(spawned.modelVertices > 0, id);
  result.push({ spawned, alreadyObserved, hostile, near, far });
}

const priorSurveys = [
  'aetherwilds-batch-two-live-native', 'aetherwilds-batch-three-native', 'aetherwilds-batches-four-five-native',
];
for (const report of priorSurveys) {
  for (const { far } of evidence(report).result) observeFrom(far, 12);
}
const starterSites = [
  [-1960, 34, -2027], [-2221, 42, -1838], [-1961, 33, -2478],
  [-1964, 48, -1585], [-810, 39, -689], [-2286, 26, -2352],
];
for (const point of starterSites) observeFrom(point, 12);

const saved = fauna.checkpoint();
assert.equal(saved.entities.length, 124);
assert.equal(saved.maxEntities, 124);
assert.equal(saved.maxActive, 8);
assert.ok(saved.entities.filter(row => ['active', 'idle'].includes(row.state)).length <= 8);
assert.ok(validAetherwildsWildlife(saved, seed));
const originalSpecies = new Set(ALL_AW_120.map(creature => creature.id));
assert.deepEqual(saved.entities.map(row => row.species).filter(id => originalSpecies.has(id)).sort(),
  [...originalSpecies].sort());
const identities = ({ entities }) => entities.map(({ id, species }) => [id, species]);
assert.deepEqual(identities(saved).slice(0, prior.entities.length), identities(prior));

const pose = { x: player.x, feet: player.feet, z: player.z, yaw: 0, pitch: 0 };
const [worldId, profileId, generation] = JSON.parse(canonical.scope);
const scope = { worldId, profileId, generation };
const actorId = canonical.receipts.at(-1).request.actorId;
const owner = createAetherwildsPositionOwner(actorId, seed, () => pose, () => saved);
const host = {
  scope,
  readContext: () => ({ ...scope, actorId, mode: 'survival', writable: true, active: true }),
  validateState: state => owner.validate(JSON.parse(state).aetherwildsPosition),
  plan: (request, state) => owner.plan(request, JSON.parse(state)),
};
let raw = JSON.stringify(canonical);
const savedReceipt = await owner.save({
  read: async () => gameplayTransition(raw, { kind: 'read' }, host).result,
  commit: async request => {
    const transition = gameplayTransition(raw, { kind: 'commit', request }, host);
    if (transition.next) raw = transition.next;
    return transition.result;
  },
});
assert.equal(savedReceipt.ok, true, JSON.stringify(savedReceipt));
const restored = gameplayTransition(raw, { kind: 'read' }, host).result;
assert.equal(restored.revision, canonical.revision + 1);
const restoredWildlife = JSON.parse(restored.state).aetherwildsPosition.wildlife;
assert.deepEqual(restoredWildlife, saved);
const reopened = createAetherwildsWildlife(rendererFixture(), terrain, view, restoredWildlife);
assert.deepEqual(identities(reopened.checkpoint()), identities(saved));
reopened.close();
fauna.close();
console.log(JSON.stringify({
  result,
  persistence: { revision: restored.revision, entities: saved.entities.length,
    stateBytes: Buffer.byteLength(restored.state), evidenceBytes: Buffer.byteLength(savedReceipt.receipt.request.evidence),
    outcomeBytes: Buffer.byteLength(savedReceipt.receipt.outcome), aggregateBytes: Buffer.byteLength(raw) },
  capacity: { before: prior.maxEntities, installed: saved.maxEntities, active: saved.maxActive },
}, null, 2));
