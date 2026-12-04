import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareHearthTownPlacement, surveyHearthTownPlot, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { WORLD_ASCENSION_PEAKS_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillageCohort } from './village-plot-replay.mjs';

const [builder, ...extra] = process.argv.slice(2);
assert.ok(builder && extra.length === 0, 'Pass the original detached Builder checkout');
const { builderHead, builderTree, inherited } = await openPinnedBuilderSources(builder);
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ createPlacementContract, planBuildingPlacement }, { buildHearthsDoorSuccessor, hearthsDoorCrossing }] =
  await Promise.all([load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs')]);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

const seed = 180, world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, 4, 0);
assert.equal(site?.id, 'civ:surface-v1:180:4:0');
assert.equal(site.classification, 'town');
assert.equal(site.biome, 'temperate');
const before = { base: world.save(), pack2: world.pack2Snapshot() };
const specs = [
  ['r1:house:temperate:small:009', 'e4f0fa10104fe8f78bef2f4c31d0ddd94c8b8b95b4a3187f497e2ccbd201075d'],
  ['r1:house:temperate:small:016', 'f92764ab8b901e96edb7f0f5835e2566e8fa87118edab4213685e8762e982ac7'],
];
const sources = [];
for (const [id, version] of specs) {
  const { blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
  assert.equal(hash(JSON.stringify(blueprint)), version);
  assert.equal(fixture.qualification, 'provisional');
  const original = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
  assert.equal(hash(original), fixture.testedSite.evidenceSha256);
  assert.equal(await inherited.loadBlueprint(id, { settlement: 'town', version }), null);
  sources.push({ contract: createPlacementContract(fixture.placement), overlay: buildHearthsDoorSuccessor(blueprint) });
}

const stable = ({ approaches: [lane] }) => lane.slice(0, 3).every(([, y]) => y === lane[0][1]);
const [first, second] = sources;
assert.equal(surveyHearthVillagePlot(world, site, first.contract, planBuildingPlacement).attempts, 0);
const initial = surveyHearthTownPlot(world, site, first.contract, planBuildingPlacement, { radius: 32, acceptPlacement: stable });
assert.ok(initial.candidate, JSON.stringify(initial.refusals));
assert.deepEqual(initial.candidate.plan.origin, [3516, 9, 430]);
const lane = initial.candidate.approaches[0], start = lane.at(-1);
const covers = ({ min, max }, x, z) => x >= min[0] && x < max[0] && z >= min[2] && z < max[2];
const reserved = (x, z) => covers(initial.candidate.plan.bounds, x, z) || lane.some(([a, , b]) => a === x && b === z);
const [x, y, z] = site.center;
let road;
const added = surveyHearthTownPlot(world, site, second.contract, planBuildingPlacement, {
  radius: 32, centers: [site.center, [x + 44, y, z], [x - 44, y, z], [x, y, z - 44]],
  isReserved: reserved,
  acceptPlacement(candidate) {
    if (!stable(candidate)) return false;
    const link = findVillageConnection(world, site, start, candidate.approaches[0].at(-1),
      (x, z) => reserved(x, z) || covers(candidate.plan.bounds, x, z));
    if (!link?.forward.ok || !link.reverse.ok) return false;
    road = link.route;
    return true;
  },
});
assert.ok(added.candidate && road);
assert.deepEqual(added.candidate.plan.origin, [3555, 8, 415]);
assert.equal(road.length, 61);
assert.ok(prepareHearthTownPlacement(() => world, site, first.contract, planBuildingPlacement, initial.candidate).ok);
assert.ok(prepareHearthTownPlacement(() => world, site, second.contract, planBuildingPlacement, added.candidate,
  { isReserved: reserved }).ok);
const plots = [initial, added].map(({ candidate }, index) => ({ plan: candidate.plan, approach: candidate.approaches[0],
  overlay: sources[index].overlay }));
const replay = await replayVillageCohort({ world, site, plots, connection: road, doorCrossing: hearthsDoorCrossing });
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
console.log(JSON.stringify({ builderHead, builderTree, generator, site,
  plots: [initial, added].map(({ attempts, refusals, candidate }) => ({ attempts, refusals, orientation: candidate.plan.turns,
    origin: candidate.plan.origin, foundationCells: candidate.plan.foundationCells, approach: candidate.approaches[0],
    canonicalId: candidate.plan.canonicalId, sourceVersion: candidate.plan.sourceVersion })),
  connection: road, replay, productionAdmitted: false }, null, 2));
