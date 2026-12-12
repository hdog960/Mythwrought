import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage, replayVillagePlot } from './village-plot-replay.mjs';

const [builder, ...flags] = process.argv.slice(2);
const stagePath = flags.find(flag => flag.startsWith('--stage='))?.slice('--stage='.length);
const townPath = flags.find(flag => flag.startsWith('--after-duneflute-road='))?.slice('--after-duneflute-road='.length);
assert.ok(builder && flags.length === Number(Boolean(stagePath)) + Number(Boolean(townPath)),
  'Pass pinned Builder and optionally --stage=PATH and --after-duneflute-road=PATH');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const load = path => import(pathToFileURL(resolve(builder, 'src/building-pool', path)));
const [{ builderHead, inherited }, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }] = await Promise.all([
  openPinnedBuilderSources(builder), load('unified/placement.mjs'),
  load('builder-b-hearths/session08-door-successors.mjs'),
]);
const canonicalId = 'r1:house:enchanted-forest:small:020';
const sourceVersion = '79133b436b479f1b5b7c7da18fa8ffcd0c4d50b289fe2a0028084cbaa54c6b92';
const { blueprint, fixture } = await inherited.inspectPlacementSource(canonicalId, sourceVersion);
assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
assert.equal(fixture.qualification, 'provisional');
assert.equal(await inherited.loadBlueprint(canonicalId, { settlement: 'village', version: sourceVersion }), null);
const builderProof = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
assert.equal(hash(builderProof), fixture.testedSite.evidenceSha256);
const { replay: original } = JSON.parse(builderProof).rows.find(row => row.canonicalId === canonicalId);
assert.equal(original.snapshotSha256, fixture.testedSite.snapshotSha256);

const seed = 180;
if (townPath) {
  const town = await readFile(townPath, 'utf8');
  const priorSha256 = 'e92d90ba6a673ad03d3da06e08b0a16805bc4952834b70baa45d1abe00d72e27';
  assert.equal(hash(town), priorSha256);
  await inspectSavedVillageStage(town, (world, priorSave) => audit(world, priorSave, priorSha256));
} else {
  await audit(new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator))));
}

async function audit(world, priorSave, priorSha256) {
  const site = discoverSettlementSite(world, -1, 3);
  assert.equal(site.classification, 'village');
  assert.equal(site.biome, 'enchanted-forest');
  const contract = createPlacementContract(fixture.placement);
  const [x, y, z] = site.center;
  const options = { radius: 24, stride: 4, supportApproach: true,
    centers: [[x, y, z], [x - 50, y, z], [x + 50, y, z], [x, y, z - 50]] };
  const { candidate, attempts, refusals } = surveyHearthVillagePlot(world, site, contract, planBuildingPlacement, options);
  assert.deepEqual(candidate.plan.origin, [-323, 9, 2655]);
  assert.equal(prepareHearthVillagePlacement(() => world, site, contract, planBuildingPlacement, candidate, options).ok, true);

  const before = { base: world.save(), pack2: world.pack2Snapshot() };
  let placement;
  const replay = await replayVillagePlot({ world, overlay: buildHearthsDoorSuccessor(blueprint), plan: candidate.plan,
    approach: candidate.approaches[0], approachFill: candidate.approachFill, doorCrossing: hearthsDoorCrossing, site,
    measureUpper: true, priorSave, capture: record => { placement = record; } });
  assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
  assert.equal(replay.walkableCellsChecked, blueprint.walkable.length);
  assert.equal(replay.doorPairsChecked, 8);
  const { origin, turns, entrances, foundationCells } = candidate.plan;
  if (stagePath) await writeFile(stagePath, JSON.stringify({ placement }), { flag: 'wx' });
  console.log(JSON.stringify({ builderHead, generator, seed, site, canonicalId, sourceVersion, title: blueprint.title,
    accepted: { origin, turns, entrances, foundationCells }, attempts, refusals, approach: candidate.approaches[0],
    approachFill: candidate.approachFill, replay, placementSha256: hash(placement),
    sourceSavePreserved: true, productionAdmitted: false,
    ...(priorSave ? { priorSha256, priorConstructionRetained: true, placementBytes: Buffer.byteLength(placement) } : {}) }, null, 2));
}
