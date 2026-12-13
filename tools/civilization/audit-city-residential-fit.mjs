import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { rankFoundationCenters } from '../../src/civilization/settlement-foundation-centers.mjs';
import { discoverSettlementSite, readSettlementBearingColumn } from '../../src/civilization/site-discovery.mjs';
import { surveyHearthCityPlot, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { probeNaturalHearthEntrance } from './village-plot-replay.mjs';

const [builder, reportPath, ...flags] = process.argv.slice(2);
const siteFlag = flags.find(flag => flag.startsWith('--site='));
const siteId = siteFlag?.slice('--site='.length);
const village = flags.includes('--village');
const classification = village ? 'village' : 'city';
const homes = flags.filter(flag => flag !== siteFlag && flag !== '--village');
assert.ok(builder && reportPath && (!siteFlag || siteId) && homes.length && new Set(flags).size === flags.length,
  'Pass pinned Builder, a native settlement survey report and the exact original residence IDs. Use --village for a village and --site=SITE_ID for a distribution report.');
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ builderHead, inherited }, reportBytes, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }] = await Promise.all([
  openPinnedBuilderSources(builder), readFile(reportPath), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
]);
const report = JSON.parse(reportBytes);
const referenceSite = siteId ? Object.values(report.firstWitnesses).flat().find(({ id }) => id === siteId) : report.site;
assert.ok(/^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(referenceSite?.id ?? ''));
const [, , seed, regionX, regionZ] = referenceSite.id.split(':');
const [worldSeed, rx, rz] = [seed, regionX, regionZ].map(Number);
const world = new Pack2LiveWorld(new FourRegionWorld(worldSeed, fourRegionProfile(worldSeed, report.generator)));
const site = discoverSettlementSite(world, rx, rz);
assert.equal(site?.classification, classification);
if (siteId) {
  for (const [key, value] of Object.entries(referenceSite)) if (key !== 'count') assert.deepEqual(site[key], value);
} else {
  assert.equal(report.builderHead, builderHead);
  assert.deepEqual(site, referenceSite);
}
const before = world.save();
const [cx, cy, cz] = site.center;
const spacing = site.radius * 3;
const centers = [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1]]
  .map(([dx, dz]) => [cx + dx * spacing, cy, cz + dz * spacing]);
const reserved = (x, z) => Math.floor(x / 768) !== rx || Math.floor(z / 768) !== rz;
const columns = new Map();
function bearingColumnAt(x, z) {
  const key = x + ',' + z;
  if (!columns.has(key)) columns.set(key, readSettlementBearingColumn(world, x, z));
  return columns.get(key);
}

const screened = [];
const surveyPlot = village ? surveyHearthVillagePlot : surveyHearthCityPlot;
const foundationSamples = new Map();
for (const canonicalId of homes) {
  const entry = inherited.get(canonicalId);
  assert.ok(entry?.category === 'house' && entry.biome === site.biome && entry.size !== (village ? 'large' : 'small'));
  const { sourceVersion } = entry;
  const { blueprint, fixture } = await inherited.inspectPlacementSource(canonicalId, sourceVersion);
  assert.equal(createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'), sourceVersion);
  assert.equal(await inherited.loadBlueprint(canonicalId, { settlement: classification, version: sourceVersion }), null);
  const contract = createPlacementContract(fixture.placement);
  const overlay = buildHearthsDoorSuccessor(blueprint);
  const ranked = village ? rankFoundationCenters(world, site, contract, foundationSamples,
    { reach: 160, limit: 8, separation: 24, isReserved: reserved, rankClearanceSurfaces: true }) : centers;
  const { candidate, attempts, refusals } = surveyPlot(world, site, contract, planBuildingPlacement, {
    centers: ranked, radius: village ? 16 : 24, stride: village ? 2 : 4, isReserved: reserved,
    supportApproach: true, detourApproach: village, bearingColumnAt,
    acceptPlacement: plot => probeNaturalHearthEntrance(world, overlay, plot, hearthsDoorCrossing) === true,
  });
  screened.push({ canonicalId, sourceVersion, dimensions: contract.dimensions, attempts, refusals,
    ...(village ? { rankedCenters: ranked } : {}),
    candidate: candidate ? { origin: candidate.plan.origin, turns: candidate.plan.turns, foundations: candidate.plan.foundationCells } : null });
}
assert.deepEqual(world.save(), before);
console.log(JSON.stringify({ builderHead, site, generator: report.generator, ...(village ? {} : { centers }), screened, pristineRegion: true,
  productionAdmitted: false }, null, 2));
