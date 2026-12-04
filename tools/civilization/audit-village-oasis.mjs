import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_PEAKS_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { privateRedwashPlacement } from '../../src/civilization/redwash-counter.mjs';
import { findVillageOasisWalk, surveyVillageOases } from './village-oasis-survey.mjs';
import { replayVillageOasis, surveySavedVillageOases } from './village-plot-replay.mjs';

const [builder, extensionPath, ...extra] = process.argv.slice(2);
assert.ok(builder && extensionPath && !extra.length, 'Pass the detached Builder checkout and exact six-building fixture');
const sourceHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const extensionSha256 = 'c873dd1374f13e92429fb89f6dc70804b00cffafe63fc8b5b12f9ec445462673';
const canonicalId = 'r1:house:desert:small:015', sourceVersion = '691d7d7e1fe302524fa500d5f71c9a0a4f19af5bdeef15dfd86a7575ff1a8c78';
const git = (...args) => execFileSync('git', args, { cwd: builder, encoding: 'utf8' }).trim();
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const hash = value => createHash('sha256').update(value).digest('hex');
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const original = await json(extensionPath);
assert.equal(hash(original.record), extensionSha256);
const redwash = surveySavedVillageOases(original, privateRedwashPlacement.point);
assert.equal(redwash.oases.length, 0);
assert.ok(redwash.trials.some(trial => trial.state === 'source-refused'));

const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ openUnifiedBuildingCatalog }, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }] = await Promise.all([
  load('unified/catalog.mjs'), load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs'),
]);
const catalog = await openUnifiedBuildingCatalog({ readJson: json });
const { blueprint, fixture } = await catalog.inspectPlacementSource(canonicalId, sourceVersion);
assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
assert.equal(fixture.qualification, 'provisional');
assert.equal(await catalog.loadBlueprint(canonicalId, { settlement: 'village', version: sourceVersion }), null);
assert.equal(hash(await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence))),
  fixture.testedSite.evidenceSha256);
const contract = createPlacementContract(fixture.placement);

const seed = 42, world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, 2, -1);
assert.equal(site?.id, 'civ:surface-v1:42:2:-1');
const originalWorld = { base: world.save(), pack2: world.pack2Snapshot() };
const { candidate } = surveyHearthVillagePlot(world, site, contract, planBuildingPlacement, {
  radius: 32,
  acceptPlacement: ({ approaches: [lane] }) => lane.slice(0, 3).every(([, feet]) => feet === lane[0][1]),
});
assert.ok(candidate);
const { plan, approaches: [approach] } = candidate;
assert.deepEqual(plan.origin, [2026, 14, -468]);
assert.ok(prepareHearthVillagePlacement(() => world, site, contract, planBuildingPlacement, candidate).ok);
const start = approach.at(-1);
const { searchDistance, trials, oases: [oasis] } = surveyVillageOases(world, start);
assert.deepEqual(oasis?.center, [2002, 7, -527]);
const { min: [x0, , z0], max: [x1, , z1] } = plan.bounds;
const walk = findVillageOasisWalk(world, site, start, oasis, (x, z) => x >= x0 && x < x1 && z >= z0 && z < z1);
assert.ok(walk);
const water = new Set(oasis.water.map(({ at: [x, , z] }) => x + ',' + z));
assert.ok(walk.route.every(([x, , z]) => !water.has(x + ',' + z)));
const replay = await replayVillageOasis({ world, overlay: buildHearthsDoorSuccessor(blueprint), plan, approach,
  doorCrossing: hearthsDoorCrossing, route: walk.route, oasis });
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, originalWorld);
console.log(JSON.stringify({ sourceHead, generator, canonicalId, sourceVersion,
  sixBuildingVillage: { site: privateRedwashPlacement.scope.site, point: privateRedwashPlacement.point,
    extensionSha256, searchDistance: redwash.searchDistance, trials: redwash.trials, naturalOases: 0, saveBytesPreserved: true },
  candidate: { site, plot: plan.origin, foundationCells: plan.foundationCells, approach, searchDistance, trials, oasis: oasis.center,
    retainedWater: oasis.water.length, route: walk.route, replay }, productionAdmitted: false }, null, 2));
