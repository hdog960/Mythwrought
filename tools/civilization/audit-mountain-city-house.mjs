import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_PEAKS_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { discoverSettlementSite, surveyMountainSettlementAlternate } from '../../src/civilization/site-discovery.mjs';
import { prepareHearthCityPlacement, surveyHearthCityPlot, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillagePlot } from './village-plot-replay.mjs';

const [builder, mode, stageFlag, ...extra] = process.argv.slice(2);
const foothill = mode === '--foothill';
const stagePath = stageFlag?.startsWith('--stage=') ? stageFlag.slice('--stage='.length) : null;
assert.ok(builder && !extra.length && [undefined, '--district', '--foothill'].includes(mode) &&
  (stageFlag === undefined || foothill && stagePath),
  'Pass the pinned Builder checkout and optional --district or --foothill. Use --stage=PATH with --foothill.');
const generator = foothill ? WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR : WORLD_ASCENSION_PEAKS_GENERATOR;
const { builderHead, builderTree, inherited: catalog } = await openPinnedBuilderSources(builder);
const { createPlacementContract, planBuildingPlacement } = await import(pathToFileURL(resolve(builder,
  'src/building-pool/unified/placement.mjs')));
const canonicalId = 'r1:house:mountain:medium:010';
const sourceVersion = 'bceb2a314b84ec634ca4f7444ae0fe7059e950ad52d1fef02fa6e12d5f626e1e';
const sha = value => createHash('sha256').update(value).digest('hex');
const { entry, blueprint, fixture } = await catalog.inspectPlacementSource(canonicalId, sourceVersion);
assert.equal(entry.size, 'medium');
assert.equal(fixture.qualification, 'provisional');
assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
const sourceReceipt = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
assert.equal(sha(sourceReceipt), fixture.testedSite.evidenceSha256);
assert.equal(await catalog.loadBlueprint(canonicalId, { settlement: 'city', version: sourceVersion }), null);

const contract = createPlacementContract(fixture.placement);
const seed = foothill ? 9502 : 10301;
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = foothill ? surveyMountainSettlementAlternate(world, -4, -10) : discoverSettlementSite(world, -4, 1);
assert.equal(site?.id, foothill ? 'civ:surface-v1:9502:-4:-10' : 'civ:surface-v1:10301:-4:1');
if (foothill) assert.deepEqual(site?.center, [-2688, 7, -7416]);
assert.equal(site.classification, 'city');
assert.equal(site.biome, 'mountain');
const original = { base: world.save(), pack2: world.pack2Snapshot() };
assert.equal(surveyHearthVillagePlot(world, site, contract, planBuildingPlacement).attempts, 0);
const [cx, cy, cz] = site.center;
const options = foothill ? { radius: 32, stride: 2, supportApproach: true } : mode === '--district' ? { radius: 24,
  centers: [[cx - 80, cy, cz], [cx + 80, cy, cz], [cx, cy, cz - 80], [cx, cy, cz + 80]] } : {};
const acceptPlacement = ({ approaches }) => approaches.every(approach => {
  const route = approach.map(([x, feet, z]) => ({ x, feet, z }));
  return traverseRetainedDescent(world, route).ok && traverseRetainedDescent(world, route.toReversed()).ok;
});
const shortlist = [];
const shortlistPlacement = candidate => {
  shortlist.push(candidate);
  return shortlist.length === 4;
};
const { candidate: surveyed, ...survey } = surveyHearthCityPlot(world, site, contract, planBuildingPlacement,
  { ...options, acceptPlacement: foothill ? shortlistPlacement : acceptPlacement });
let candidate = surveyed, replay, placement;
const nativeRefusals = [];
if (foothill) {
  const { buildHearthsDoorSuccessor, hearthsDoorCrossing } = await import(pathToFileURL(resolve(builder,
    'src/building-pool/builder-b-hearths/session08-door-successors.mjs')));
  const overlay = buildHearthsDoorSuccessor(blueprint);
  candidate = null;
  for (const plot of shortlist) {
    const checked = prepareHearthCityPlacement(() => world, site, contract, planBuildingPlacement, plot, options);
    assert.ok(checked.ok && checked.recheck().ok);
    try {
      replay = await replayVillagePlot({ world, overlay, plan: plot.plan, approach: plot.approaches[0],
        approachFill: plot.approachFill, doorCrossing: hearthsDoorCrossing, site,
        capture: record => { placement = record; } });
      candidate = plot;
      break;
    } catch (error) {
      if (error.code !== 'ERR_ASSERTION' || !error.message.startsWith('Native approach blocked')) throw error;
      nativeRefusals.push({ origin: plot.plan.origin, reason: error.message.split('\n')[0] });
    }
  }
}
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, original);
if (stagePath) {
  assert.ok(placement, 'No foothill entrance passed native movement');
  await writeFile(stagePath, JSON.stringify({ placement }) + '\n', { flag: 'wx' });
}
const accepted = candidate ? {
  origin: candidate.plan.origin, turns: candidate.plan.turns, approaches: candidate.approaches,
  ...(foothill ? { entrances: candidate.plan.entrances } : {}),
  foundationCells: candidate.plan.foundationCells, contactColumns: candidate.plan.foundation.length,
  footprint: candidate.plan.bounds,
} : null;
console.log(JSON.stringify({ builderHead, builderTree, generator, seed, site, canonicalId, sourceVersion, sourceDimensions: entry.dimensions,
  foundationLimits: { count: contract.maxFoundationCells, depth: contract.maxFoundationDepth, rise: contract.maxSurfaceRise },
  search: { radius: options.radius ?? site.radius, centers: options.centers ?? [site.center] },
  ...survey, accepted, ...(foothill ? { nativeRefusals } : {}),
  ...(replay ? { approachFill: candidate.approachFill, placementSha256: sha(placement), replay } : {}),
  productionAdmitted: false, savePreserved: true }, null, 2));
