import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIMENSION } from '../src/aetherwilds/provider.mjs';
import { WORLD_ASCENSION_GENERATED_SPORE_GENERATOR } from '../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { createAetherwildsSporeTrialOwner } from '../src/world-ascension/aetherwilds-spore-trial-owner.mjs';

const evidence = name => JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-11/' + name, import.meta.url)));
const prior = evidence('v485-generated-spore-trial-native.json');
const survey = evidence('v486-generated-mycelial-gallery-route.json');
const options = { generator: WORLD_ASCENSION_GENERATED_SPORE_GENERATOR };
const terrain = createAetherwildsArrival(prior.seed, options), { world, sporeTrial: trial } = terrain;
trial.openTrial();
const [x, feet, z] = survey.entrance.approach;
const body = { x: x + .5, feet, z: z + .5, onGround: true };
const eye = [body.x, feet + 1.55, body.z];
const facing = [0, -.05, 1].map(value => value / Math.hypot(.05, 1));
const observe = () => trial.observe(body, eye, facing, () => true, terrain);
const owner = createAetherwildsSporeTrialOwner('world:' + prior.seed, { observe, trial });
const crossing = 'native-mycelial-gallery-qualification';
const state = { crossing: { player: { dimension: DIMENSION }, pending: false, lastCrossingId: crossing }, sporeTrial: prior.record };
const nextRevision = prior.revision + 1;
const target = observe();
assert.deepEqual(target, { kind: 'spore-gallery', position: { x, y: feet, z }, cell: [x, feet + 1, z + 1] });
for (const blocked of survey.entrance.layers) assert.notEqual(world.get(x, feet, blocked), BLOCK.AIR);
const request = { source: 'aetherwilds:spore-lantern', sourceRevision: crossing,
  attemptId: String(nextRevision), expectedRevision: prior.revision, evidence: JSON.stringify(target) };
const committed = owner.plan(request, state);
assert.ok(committed);
const record = JSON.parse(committed.state).sporeTrial;
assert.deepEqual(record, { ...prior.record, gallery: 'trial-verified' });
assert.equal(owner.validate(record), true);
const changes = trial.openGallery(record.relays, nextRevision);
for (const opened of survey.entrance.layers) assert.equal(world.get(x, feet, opened), BLOCK.AIR);
const at = ([x, feet, z]) => ({ x, feet, z });
const route = [...Array.from({ length: survey.entrance.wallZ - 57 + 1 }, (_, offset) => at([x, feet, 57 + offset])),
  ...survey.route.map(([x, floor, z]) => at([x, floor + 1, z])),
  ...Array.from({ length: survey.center.x - survey.end[0] }, (_, offset) =>
    at([survey.end[0] + offset + 1, survey.center.floor + 1, survey.center.z]))];
const forward = traverseRetainedDescent(world, route), backward = traverseRetainedDescent(world, route.toReversed());
assert.equal(forward.ok, true, JSON.stringify(forward));
assert.equal(backward.ok, true, JSON.stringify(backward));
const room = route.at(-1);
assert.equal(terrain.nearbyLandmark({ x: room.x + .5, feet: room.feet, z: room.z + .5, onGround: true }), 'Mycelial gallery');
assert.equal(trial.prepareSanctum(nextRevision), false);
const reopened = createAetherwildsArrival(prior.seed, options);
reopened.sporeTrial.openTrial();
assert.deepEqual(reopened.sporeTrial.openGallery(record.relays, nextRevision), changes);
for (const cell of changes) assert.equal(reopened.world.get(...cell), world.get(...cell));
console.log(JSON.stringify({ seed: prior.seed, target, nextRevision, record, routePositions: route.length, forward, backward,
  galleryCells: changes.length, exactReconstruction: true, center: survey.center }, null, 2));
