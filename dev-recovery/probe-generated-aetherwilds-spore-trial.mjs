import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIMENSION } from '../src/aetherwilds/provider.mjs';
import { puzzle22 } from '../src/aetherwilds/puzzles-twentytwo.mjs';
import { WORLD_ASCENSION_GENERATED_RELIQUARY_GENERATOR, WORLD_ASCENSION_GENERATED_SPORE_GENERATOR } from '../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { SPORE_TRIAL_SITE } from '../src/world-ascension/aetherwilds-spore-trial.mjs';
import { createAetherwildsSporeTrialOwner } from '../src/world-ascension/aetherwilds-spore-trial-owner.mjs';

const evidence = JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-11/v485-generated-spore-trial-route.json', import.meta.url)));
const { seed, site, anchor, gate, devices } = evidence;
const priorGenerator = WORLD_ASCENSION_GENERATED_RELIQUARY_GENERATOR, generator = WORLD_ASCENSION_GENERATED_SPORE_GENERATOR;
const prior = createAetherwildsArrival(seed, { generator: priorGenerator });
const terrain = createAetherwildsArrival(seed, { generator });
const trial = terrain.sporeTrial, { world } = terrain;
assert.equal(prior.sporeTrial, null);
assert.equal(terrain.trial.site, prior.trial.site);
assert.deepEqual(terrain.arrival, prior.arrival);
assert.equal(trial.site, site);
assert.equal(createAetherwildsArrival(19).sporeTrial.site, SPORE_TRIAL_SITE);
const priorBase = new FourRegionWorld(seed, fourRegionProfile(seed, priorGenerator));
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
assert.deepEqual(base.aetherwildsGatewaySite, priorBase.aetherwildsGatewaySite);
assert.deepEqual(base.generatedDungeonSite, priorBase.generatedDungeonSite);

function walk(route) {
  const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
  assert.equal(forward.ok, true, JSON.stringify(forward));
  assert.equal(reverse.ok, true, JSON.stringify(reverse));
  return { forward, reverse };
}
const route = evidence.route.map(([x, feet, z]) => ({ x, feet, z }));
const naturalApproach = walk(route);
const gateMark = { ...gate[0], x: gate[0].x - 1 };
const socket = Array.from({ length: gate[0].x - anchor.x }, (_, index) => ({ ...anchor, x: anchor.x + index }));
assert.equal(traverseRetainedDescent(world, [...socket, { ...anchor, x: gate[0].x }]).ok, false);
assert.notEqual(world.get(gate[0].x, gate[0].y, gate[0].z), BLOCK.AIR);

const crossing = 'native-spore-trial-qualification';
let state = { crossing: { player: { dimension: DIMENSION }, pending: false, lastCrossingId: crossing } };
let observation, revision = 0;
const owner = createAetherwildsSporeTrialOwner('world:' + seed, { observe: () => observation, trial });
function command(at, hit, kind) {
  const player = { x: at.x + .5, feet: at.y, z: at.z + .5, onGround: true };
  const eye = [player.x, player.feet + 1.55, player.z];
  const direction = [hit.x + .5, hit.y + .5, hit.z + .5].map((value, axis) => value - eye[axis]);
  observation = trial.observe(player, eye, direction.map(value => value / Math.hypot(...direction)), () => true, terrain);
  assert.equal(observation?.kind, kind);
  const plan = owner.plan({ source: 'aetherwilds:spore-lantern', sourceRevision: crossing,
    expectedRevision: revision, attemptId: String(revision + 1), evidence: JSON.stringify(observation) }, state);
  assert.ok(plan);
  state = JSON.parse(plan.state);
  revision++;
  assert.equal(owner.validate(state.sporeTrial), true);
  return plan;
}
command(gateMark, gate[1], 'spore-entry');
assert.deepEqual(trial.openTrial(), gate.map(({ x, y, z }) => [x, y, z]));
for (const [ordinal, expected] of [[0, [1, 1, 0]], [1, puzzle22(2).goal]]) {
  const device = devices[ordinal];
  command(device.approach, device.interaction, 'spore-toggle');
  assert.equal(observation.ordinal, ordinal);
  assert.deepEqual(state.sporeTrial.relays.values, expected);
}
const roomRoute = Array.from({ length: devices.at(-1).approach.x - anchor.x + 1 }, (_, index) => ({ ...anchor, x: anchor.x + index }));
const trialWalk = walk(roomRoute);
assert.equal(state.sporeTrial.relays.complete, true);
assert.equal(trial.prepareGallery(state.sporeTrial.relays, revision), false);
assert.equal(owner.validate({ ...state.sporeTrial, gallery: 'trial-verified' }), false);
const reopened = createAetherwildsArrival(seed, { generator });
for (const changed of reopened.sporeTrial.openTrial()) assert.equal(reopened.world.get(...changed), world.get(...changed));
console.log(JSON.stringify({ seed, site, naturalApproach, surfacePositions: evidence.surfacePositions,
  trialWalk, revision, record: state.sporeTrial, exactGateRecovery: true, v50TerrainPreserved: true }, null, 2));
