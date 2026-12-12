import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';

const [source, mode, stagePath, ...extra] = process.argv.slice(2);
assert.ok(source && !extra.length && [undefined, '--replay', '--stage'].includes(mode) && (mode === '--stage' ? stagePath : !stagePath),
  'Pass the pinned Builder checkout and optional --replay or --stage PATH');
if (mode) assert.ok(process.execArgv.some(arg => arg.startsWith('--localstorage-file=')), 'Pass the original disposable house store');
const sourceHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = name => import(pathToFileURL(resolve(source, 'src/building-pool/unified', name)));
const [{ openUnifiedBuildingCatalog }, { createPlacementContract, planBuildingPlacement }] =
  await Promise.all([load('catalog.mjs'), load('placement.mjs')]);
const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url, 'utf8')) });
const canonicalId = 'r2:butcher:desert:small:01';
const sourceVersion = 'dcd051ff6f13170ca43d229caecd41381a3ee0523fc66f7c98000eedd94f885b';
const { blueprint, fixture } = await catalog.inspectPlacementSource(canonicalId, sourceVersion);
const digest = value => createHash('sha256').update(value).digest('hex');
assert.equal(digest(JSON.stringify(blueprint)), sourceVersion);
assert.equal(fixture.qualification, 'provisional');
assert.equal(await catalog.loadBlueprint(canonicalId, { settlement: 'village', version: sourceVersion }), null);
const originalEvidence = await readFile(resolve(source, 'docs/building-pool/unified', fixture.testedSite.evidence));
assert.equal(digest(originalEvidence), fixture.testedSite.evidenceSha256);
const original = JSON.parse(originalEvidence).rows.find(row => row.canonicalId === canonicalId);
assert.equal(original.replay.snapshotDigest, fixture.testedSite.snapshotSha256);

const prior = JSON.parse(await readFile(new URL('../../docs/civilization/VILLAGE_COHORT_EVIDENCE.json', import.meta.url), 'utf8'));
assert.equal(prior.sourceHead, sourceHead);
const { seed, generator, witness: { site, buildings, connection } } = prior;
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const snapshot = JSON.stringify(world.save());
const key = (x, z) => x + ',' + z;
const contains = ({ min, max }, x, z) => x >= min[0] && x < max[0] && z >= min[2] && z < max[2];
const housePaths = new Set(buildings.flatMap(row => row.approaches.flat()).map(([x, , z]) => key(x, z)));
const existingRoad = new Set(connection.route.map(([x, , z]) => key(x, z)));
const houseReserved = (x, z) => housePaths.has(key(x, z)) || buildings.some(row => contains(row.plan.bounds, x, z));
const oldReserved = (x, z) => houseReserved(x, z) || existingRoad.has(key(x, z));
const contract = createPlacementContract(fixture.placement);
const survey = surveyHearthVillagePlot(world, site, contract, planBuildingPlacement,
  { radius: 48, isReserved: oldReserved, tradeApproach: true });
assert.ok(survey.candidate, JSON.stringify(survey.refusals));
const { plan, approaches, approachFill } = survey.candidate;
assert.deepEqual(plan.origin, [-2633, 11, -1911]);
assert.equal(plan.turns, 1);
assert.equal(plan.foundationCells, 1447);
const preflight = prepareHearthVillagePlacement(() => world, site, contract, planBuildingPlacement, survey.candidate,
  { isReserved: oldReserved, tradeApproach: true });
assert.ok(preflight.ok);

const outward = approaches.map(lane => lane.at(-1));
const servicePaths = new Set(approaches.flat().map(([x, , z]) => key(x, z)));
const reserved = (x, z) => oldReserved(x, z) || servicePaths.has(key(x, z)) || contains(plan.bounds, x, z);
const link = findVillageConnection(world, site, connection.route[0], outward[0], reserved);
assert.equal(link?.route.length, 77);
assert.ok(link.forward.ok && link.reverse.ok);
assert.equal(Math.abs(outward[0][0] - outward[1][0]) + Math.abs(outward[0][2] - outward[1][2]), 1);
assert.equal(outward[0][1], outward[1][1]);
assert.equal(JSON.stringify(world.save()), snapshot);

const cells = [];
const poses = lane => lane.map(([x, feet, z]) => ({ x, feet, z }));
for (const { x, z, fromY, toYExclusive } of approachFill) for (let y = fromY; y < toYExclusive; y++) {
  assert.equal(world.get(x, y, z), BLOCK.AIR);
  assert.equal(world.set(x, y, z, BLOCK.STONE), true);
  cells.push([x, y, z, BLOCK.STONE]);
}
assert.deepEqual(preflight.checkRevision(), { ok: false, reason: 'stale-world-revision' });
const entranceTravel = approaches.map(lane => {
  const route = poses(lane), forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
  assert.ok(forward.ok && reverse.ok);
  return { forward, reverse };
});
const crossing = poses(outward);
const toSecondEntrance = traverseRetainedDescent(world, crossing);
assert.ok(toSecondEntrance.ok);
assert.deepEqual(world.save().edits, cells.toSorted((a, b) => a[0]-b[0] || a[1]-b[1] || a[2]-b[2]));

let replay, fixtureStage;
if (mode) {
  const [{ replayVillageService }, { traceTradeNavigation }] = await Promise.all([
    import('./village-plot-replay.mjs'),
    import(pathToFileURL(resolve(source, 'tools/building-pool/trace-trade-navigation.mjs'))),
  ]);
  replay = replayVillageService({ blueprint, contract, candidate: survey.candidate, site, connection,
    houseReserved, reserved: oldReserved, planBuildingPlacement, traceTradeNavigation, serviceLink: link.route,
    priorPlans: buildings.map(building => building.plan), captureStage: stagePath ? stage => { fixtureStage = stage; } : null });
}
if (stagePath) await writeFile(stagePath, JSON.stringify(fixtureStage) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ sourceHead, canonicalId, sourceVersion, seed, generator, site: site.id,
  inheritedSnapshot: fixture.testedSite.snapshotSha256, origin: plan.origin, turns: plan.turns,
  approachFill: cells.length, foundationCells: plan.foundationCells, approaches, entranceTravel,
  roadLink: link, toSecondEntrance, refusals: survey.refusals, originalFootprintsReserved: true,
  sourceRevisionBound: true, productionAdmitted: false, ...(replay ? { replay } : {}),
  ...(fixtureStage ? { serviceStageSha256: digest(fixtureStage.record) } : {}) }, null, 2));
