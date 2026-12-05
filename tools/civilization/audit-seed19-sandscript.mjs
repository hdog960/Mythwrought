import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthTownPlacement, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { PACK5_BUILDER_CATALOG } from '../../src/pack5-integration/catalog.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillage } from './village-plot-replay.mjs';

const [builder, provisionPath, townPath, ...extra] = process.argv.slice(2);
assert.ok(builder && provisionPath && townPath && !extra.length,
  'Pass the pinned Builder checkout, seed-19 provision bundle and twelve-building town stage');
const parse = async path => JSON.parse(await readFile(path, 'utf8'));
const evidence = name => new URL('../../docs/developer-checkpoints/evidence/2026-12-04/civ-v45-seed19-desert-town-' + name + '-native.json', import.meta.url);
const load = path => import(pathToFileURL(resolve(builder, path)));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ builderHead, inherited }, provision, town, provisionProof, townProof,
  { createTradeFixtureContract }, { planBuildingPlacement }] = await Promise.all([
  openPinnedBuilderSources(builder), parse(provisionPath), parse(townPath), parse(evidence('provision')),
  parse(evidence('east-residence')), load('tools/building-pool/fixture-placement-contracts.mjs'),
  load('src/building-pool/unified/placement.mjs'),
]);
assert.equal(hash(town.record), townProof.replay.stage.sha256);
assert.equal(hash(JSON.stringify(provision.road)), provisionProof.stageHashes.road);
const { site, connection: { route: road } } = provision.road;
assert.equal(site.id, townProof.site);

const canonicalId = 'r2:bank:desert:large:01';
const sourceVersion = '33c0ef960e1b78ef25f69a8d37daa6484ff2097bac199057b3034dab3bd8b80a';
const { blueprint, fixture } = await inherited.inspectPlacementSource(canonicalId, sourceVersion);
assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
assert.equal(fixture, null);
assert.equal(await inherited.loadBlueprint(canonicalId, { settlement: 'town', version: sourceVersion }), null);
const contactColumns = blueprint.voxels.filter(row => row.kind === 'foundation').length;
const contract = createTradeFixtureContract(blueprint, { sourceVersion, turns: 0, maxFoundationCells: contactColumns * 4 });
const options = { centers: [[2793, 10, 3388]], radius: 20, stride: 4, supportApproach: true, tradeApproach: true };
const terrain = inspectSavedVillage(town, world => {
  const { candidate, attempts, refusals } = surveyHearthTownPlot(world, site, contract, planBuildingPlacement, options);
  assert.deepEqual(candidate.plan.origin, [2777, 11, 3365]);
  assert.equal(prepareHearthTownPlacement(() => world, site, contract, planBuildingPlacement, candidate, options).ok, true);
  const reserved = hearthPlotReservation(candidate);
  const links = candidate.approaches.map(lane => {
    const { route, forward, reverse } = findVillageConnection(world, site, lane.at(-1), road[0], reserved);
    assert.ok(forward.ok && reverse.ok);
    assert.equal(forward.reached, route.length);
    assert.equal(reverse.reached, route.length);
    return { from: route[0], to: route.at(-1), stations: route.length, routeSha256: hash(JSON.stringify(route)), forward, reverse };
  });
  return { origin: candidate.plan.origin, turns: candidate.plan.turns, foundationCells: candidate.plan.foundationCells,
    approaches: candidate.approaches, approachFill: candidate.approachFill, attempts, refusals, links };
});

const cells = new Map(blueprint.voxels.map(row => [[row.x, row.y, row.z].join(','), row]));
assert.equal(cells.size, blueprint.voxels.length);
const originalPlaster = PACK5_BUILDER_CATALOG.find(row => row.symbolicId === 'pack5:079');
const requiredBacking = [0, 1, 2, 3].map(orientation => {
  const descriptors = originalPlaster.variants.map(variant =>
    resolveManualFivePackAsset(originalPlaster.symbolicId, { variant, orientation }));
  assert.equal(descriptors[0].supportPolicy, 'wall');
  assert.deepEqual(descriptors[0].supportOffsets, descriptors[1].supportOffsets);
  return descriptors[0].supportOffsets[0];
});
const missingByMaterial = {};
let plasterWithoutOtherBacking = 0;
for (const row of blueprint.voxels) {
  if (row.material.startsWith('pack5:') && !row.physicalVariant)
    missingByMaterial[row.material] = (missingByMaterial[row.material] ?? 0) + 1;
  if (row.material === originalPlaster.symbolicId) {
    const adjacent = requiredBacking.map(([x, y, z]) => cells.get([row.x + x, row.y + y, row.z + z].join(',')));
    if (!adjacent.some(neighbor => neighbor && neighbor.material !== originalPlaster.symbolicId))
      plasterWithoutOtherBacking++;
  }
}
assert.ok(plasterWithoutOtherBacking > 0);
console.log(JSON.stringify({ builderHead, site: site.id, seed: townProof.seed, generator: townProof.generator, canonicalId,
  sourceVersion, title: blueprint.title, extent: blueprint.extents, contactColumns, terrain, missingByMaterial,
  plasterWithoutOtherBacking, originalPlaster: { variants: originalPlaster.variants, requiredBacking },
  sourceSavePreserved: true, physicalPlacementApproved: false }, null, 2));
