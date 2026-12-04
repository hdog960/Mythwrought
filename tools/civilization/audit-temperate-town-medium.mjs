import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareHearthTownPlacement, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillagePlot } from './village-plot-replay.mjs';

const [builder, mode, ...extra] = process.argv.slice(2);
assert.ok(builder && !extra.length && (mode === undefined || mode === '--bramblebend'),
  'Pass the pinned detached Builder checkout and optional --bramblebend to survey the north-facing medium house.');
const { builderHead, inherited } = await openPinnedBuilderSources(builder);
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ createPlacementContract, planBuildingPlacement }, { buildHearthsDoorSuccessor, hearthsDoorCrossing }] =
  await Promise.all([load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs')]);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const [id, version] = mode === '--bramblebend' ?
  ['r1:house:temperate:medium:016', 'd17ee7cac759a3bb70d804be80bb1895b0f729a4f382e59db56830cfd341f859'] :
  ['r1:house:temperate:medium:011', '841d225a4010f9808d7ffa0531e68ec1ada2a896fdf5978989a1d4350c4df125'];
const { blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
assert.equal(hash(JSON.stringify(blueprint)), version);
assert.equal(fixture.qualification, 'provisional');
assert.equal(await inherited.loadBlueprint(id, { settlement: 'town', version }), null);
const original = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
assert.equal(hash(original), fixture.testedSite.evidenceSha256);
assert.equal(JSON.parse(original).rows.find(row => row.canonicalId === id).replay.snapshotSha256, fixture.testedSite.snapshotSha256);
const contract = createPlacementContract(fixture.placement);

const distribution = JSON.parse(await readFile(
  new URL('../../docs/developer-checkpoints/evidence/2026-12-04/civ-site-distribution.json', import.meta.url), 'utf8'));
const shortlisted = distribution.firstWitnesses['temperate/town']
  .filter(row => row.id !== 'civ:surface-v1:180:4:0' && row.maxY - row.minY <= 5).slice(0, 3);
const surveys = [];
for (const source of shortlisted) {
  const [seed, rx, rz] = source.id.split(':').slice(2).map(Number);
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const site = discoverSettlementSite(world, rx, rz);
  assert.equal(site?.id, source.id);
  const before = { base: world.save(), pack2: world.pack2Snapshot() };
  const [x, y, z] = site.center;
  const centers = [site.center, [x - 32, y, z], [x + 32, y, z], [x, y, z + 32], [x, y, z - 32]];
  const { candidate, attempts, refusals } = surveyHearthTownPlot(world, site, contract,
    planBuildingPlacement, { radius: 24, centers });
  const evidence = { site: site.id, attempts, refusals };
  if (candidate) {
    assert.ok(prepareHearthTownPlacement(() => world, site, contract, planBuildingPlacement, candidate).ok);
    const { plan, approaches } = candidate;
    const overlay = buildHearthsDoorSuccessor(blueprint);
    evidence.placement = { origin: plan.origin, turns: plan.turns, foundationCells: plan.foundationCells, approaches };
    evidence.replay = await replayVillagePlot({ world, overlay, plan, approach: approaches[0], doorCrossing: hearthsDoorCrossing });
  }
  assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
  surveys.push(evidence);
  if (candidate) break;
}
console.log(JSON.stringify({ builderHead, generator, id, version, surveys, productionAdmitted: false }, null, 2));
