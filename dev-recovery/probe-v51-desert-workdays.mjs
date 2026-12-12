import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { observeGroundedService } from '../src/civilization/grounded-service-visit.mjs';
import { villageCohortPlacementOutcome, villagePlacementReceiptReference, villagePlacementReceiptRoute, villagePlacementStageScope }
  from '../src/civilization/placement-stage.mjs';
import { readRedwashWorkday } from '../src/civilization/redwash-citizen.mjs';
import { openPrivateRedwashCounter } from '../src/civilization/redwash-counter.mjs';
import { readSunshaleWorkday } from '../src/civilization/sunshale-citizen.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';

const [stagePath, mode, ...extra] = process.argv.slice(2);
assert.ok(stagePath && !extra.length && [undefined, '--v52'].includes(mode),
  'Pass the decompressed village stage, with --v52 for the v52 village');
const parse = async path => JSON.parse(await readFile(path, 'utf8'));
const evidence = name => parse(new URL('../docs/developer-checkpoints/evidence/2026-12-11/' + name, import.meta.url));
const [{ placement, paved }, report, original] = await Promise.all([parse(stagePath),
  evidence(mode === '--v52' ? 'v491-v52-desert-village-native.json' : 'v487-v51-desert-village-native.json'),
  evidence('v464-generated-sunshale-workday-native.json')]);
const hash = raw => createHash('sha256').update(raw).digest('hex');
const digest = hash(placement);
assert.equal(digest, report.materialized.placementSha256);
assert.equal(hash(paved), report.materialized.paved.stageSha256);
const scope = villagePlacementStageScope(placement);
assert.deepEqual(scope, report.scope);
const reference = villagePlacementReceiptReference(scope, digest);
const { claim, source } = villagePlacementReceiptRoute(reference);
const outcome = villageCohortPlacementOutcome(reference, placement);
const receipt = { claim, request: { actorId: 'civ-builder', source, attemptId: claim, evidence: reference }, outcome };
const plan = JSON.parse(outcome).placements.find(plot => plot.canonicalId === original.canonicalId);
assert.equal(plan.sourceVersion, original.sourceVersion);
assert.equal(plan.turns, original.turns);
const offset = plan.origin.map((value, axis) => value - original.origin[axis]);
const sunshale = original.course.map(point => point.map((value, axis) => value + offset[axis]));
assert.deepEqual(readSunshaleWorkday(receipt)?.course, sunshale);
const redwash = readRedwashWorkday(receipt, { worldId: 'world:' + scope.seed, profileId: scope.generator });
assert.ok(redwash);

const pose = ([x, feet, z]) => ({ x, feet, z, onGround: true });
const result = await inspectSavedVillageStage(paved, world => {
  function walk(points) {
    const route = points.map(([x, feet, z]) => ({ x: Math.floor(x), feet, z: Math.floor(z) }));
    const proof = traverseRetainedDescent(world, route);
    assert.ok(proof.ok, JSON.stringify(proof));
    assert.equal(proof.reached, points.length);
    return proof;
  }

  let player = pose(sunshale.at(-1));
  const court = observeGroundedService({ getWorld: () => world, readPlayer: () => player, isCurrent: () => true,
    point: sunshale.at(-1).map(Math.floor), floor: BLOCK.WOOD,
    source: { id: 'sunshale-court', label: 'Sunshale Court of the Five Lamps' } });
  assert.ok(court.read());
  player = { ...player, x: player.x - 1 };
  assert.equal(court.read(), null);
  const courtWalk = walk(sunshale), returnWalk = walk(sunshale.toReversed());

  const [front, back] = redwash.shifts;
  const forward = walk([redwash.home, ...front]), reverse = walk([front.at(-1), ...back]);
  const [x, feet, z] = redwash.placement.point;
  player = pose([x + 1.5, feet, z + .5]);
  const counter = openPrivateRedwashCounter({ getWorld: () => world, readPlayer: () => player, verifyLease: () => true,
    placementReceipt: receipt });
  assert.ok(counter);
  assert.equal(counter.read(), null);
  player = pose([x + .5, feet, z + .5]);
  assert.deepEqual(counter.read().point, redwash.placement.point);
  return { sunshale: { origin: plan.origin, course: sunshale, courtWalk, returnWalk },
    redwash: { id: redwash.id, counter: redwash.placement.point, forward, reverse } };
});
console.log(JSON.stringify({ scope, digest, ...result, disposableStageOnly: true }, null, 2));
