import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIMENSION } from '../src/aetherwilds/provider.mjs';
import { WORLD_ASCENSION_GENERATED_SPORE_GENERATOR } from '../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { createAetherwildsSporeTrialOwner } from '../src/world-ascension/aetherwilds-spore-trial-owner.mjs';

const evidence = name => JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-11/' + name, import.meta.url)));
const prior = evidence('v486-generated-mycelial-gallery-native.json');
const survey = evidence('v487-generated-bloom-sanctum-route.json');
const options = { generator: WORLD_ASCENSION_GENERATED_SPORE_GENERATOR };
const terrain = createAetherwildsArrival(prior.seed, options), { world, sporeTrial: trial } = terrain;
trial.openTrial();
assert.equal(trial.openGallery(prior.record.relays, prior.nextRevision).length, prior.galleryCells);
const { x, floor, z } = prior.center;
const player = { x: x + .5, feet: floor + 1, z: z + .5, onGround: true };
const observe = () => trial.observe(player, [player.x, player.feet + 1.55, player.z], [1, 0, 0], () => true, terrain);
const owner = createAetherwildsSporeTrialOwner('world:' + prior.seed, { observe, trial });
const crossing = 'native-bloom-sanctum-qualification';
const state = { crossing: { player: { dimension: DIMENSION }, pending: false, lastCrossingId: crossing }, sporeTrial: prior.record };
const target = observe();
assert.deepEqual(target, { kind: 'spore-sanctum', position: { x, y: player.feet, z } });
const nextRevision = prior.nextRevision + 1;
const request = { source: 'aetherwilds:spore-lantern', sourceRevision: crossing,
  attemptId: String(nextRevision), expectedRevision: prior.nextRevision, evidence: JSON.stringify(target) };
const [portalX, portalFloor, portalZ] = survey.start;
assert.notEqual(world.get(portalX, portalFloor + 1, portalZ), BLOCK.AIR);
const committed = owner.plan(request, state);
assert.ok(committed);
const record = JSON.parse(committed.state).sporeTrial;
assert.deepEqual(record, { ...prior.record, sanctum: 'gallery-verified' });
assert.equal(owner.validate(record), true);
const changes = trial.openSanctum(nextRevision);
assert.equal(world.get(portalX, portalFloor + 1, portalZ), BLOCK.AIR);

const walk = (x, floor, z) => ({ x, feet: floor + 1, z });
const route = [...Array.from({ length: portalX - x }, (_, offset) => walk(x + offset, floor, z)),
  ...survey.route.map(([x, floor, z]) => walk(x, floor, z)),
  ...Array.from({ length: survey.center.x - survey.end[0] }, (_, offset) =>
    walk(survey.end[0] + offset + 1, survey.center.floor, survey.center.z))];
const forward = traverseRetainedDescent(world, route), backward = traverseRetainedDescent(world, route.toReversed());
assert.equal(forward.ok, true, JSON.stringify(forward));
assert.equal(backward.ok, true, JSON.stringify(backward));
const room = route.at(-1);
assert.equal(terrain.nearbyLandmark({ x: room.x + .5, feet: room.feet, z: room.z + .5, onGround: true }), 'Bloom sanctum');
const reopened = createAetherwildsArrival(prior.seed, options);
reopened.sporeTrial.openTrial();
reopened.sporeTrial.openGallery(record.relays, prior.nextRevision);
assert.deepEqual(reopened.sporeTrial.openSanctum(nextRevision), changes);
for (const cell of changes) assert.equal(reopened.world.get(...cell), world.get(...cell));
console.log(JSON.stringify({ seed: prior.seed, target, nextRevision, record, routePositions: route.length, forward, backward,
  sanctumCells: changes.length, exactReconstruction: true, center: survey.center }, null, 2));
