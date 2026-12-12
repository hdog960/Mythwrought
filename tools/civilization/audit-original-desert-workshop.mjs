import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverProceduralSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareCityServicePlacement, surveyCityServicePlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { rankFoundationCenters } from './foundation-survey-centers.mjs';
import { prepareOriginalDesertWorkshop, verifyOriginalDesertWorkshop } from './original-workshop-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillagePlot } from './village-plot-replay.mjs';

const [builder, coordinates, id, stagePath, ...extra] = process.argv.slice(2);
assert.ok(builder && /^-?\d+,-?\d+,-?\d+$/.test(coordinates) &&
  /^(?:r3a:(?:stonemason|mining-workshop)|r3:(?:mill|lumberyard)):desert:(?:small|medium):\d+$/.test(id) && !extra.length,
  'Pass the pinned Builder, seed and region coordinates, an original Desert workshop ID and an optional stage output.');
const [seed, regionX, regionZ] = coordinates.split(',').map(Number);
assert.ok(seed === (seed | 0) && Math.max(Math.abs(regionX), Math.abs(regionZ)) <= 1000000);
const originalModule = path => import(pathToFileURL(resolve(builder, path)));
const legacy = id.startsWith('r3:');
const [{ builderHead, inherited }, { createPlacementContract, planBuildingPlacement }, { validateBlueprint }, { hearthsDoorCrossing }, assets] =
  await Promise.all([openPinnedBuilderSources(builder), originalModule('src/building-pool/unified/placement.mjs'),
    originalModule('src/building-pool/' + (legacy ? 'roadmap-3' : 'roadmap-3a') + '/contract.mjs'),
    originalModule('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
    legacy ? originalModule('src/building-pool/roadmap-3/assets.mjs') : null]);
const entry = inherited.get(id);
assert.ok(entry?.sourceVersion);
const { sourceVersion } = entry;
const blueprint = await inherited.inspectBlueprint(id, sourceVersion);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
validateBlueprint(blueprint, assets?.ASSET_CATALOG);
assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: sourceVersion }), null);
const workshop = prepareOriginalDesertWorkshop(blueprint, sourceVersion, createPlacementContract);
const { contract, overlay } = workshop;
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverProceduralSettlementSite(world, regionX, regionZ);
assert.ok(site?.classification === 'city' && site.biome === 'desert');
const before = world.save();
const isReserved = (x, z) => Math.floor(x / 768) !== regionX || Math.floor(z / 768) !== regionZ;
const centers = rankFoundationCenters(world, site, contract, new Map(), { reach: 224, separation: 32, limit: 16, isReserved });
const nativeRefusals = {};
function refuse(reason) {
  nativeRefusals[reason] = (nativeRefusals[reason] ?? 0) + 1;
  return false;
}
function accepts(candidate) {
  try {
    return probeNaturalHearthEntrance(world, overlay, candidate, hearthsDoorCrossing) || refuse('native-exterior');
  } catch (error) {
    if (error.message.startsWith('Blocked source walk cell')) return refuse('original-walk-cell');
    if (error.message.startsWith('Manual 1/4 pre-save GPU chunk vertex budget exceeded')) return refuse('manual14-chunk-budget');
    if (['Pack 3 physical chunk GPU budget exceeded', 'Invalid manual 1/4 blueprint batch', 'House approach is occupied',
      'House voxel is occupied', 'Occupied or player-edited voxel cannot be replaced'].includes(error.message))
      return refuse(error.message);
    throw error;
  }
}
let candidate, attempts = 0;
const refusals = {};
for (let offset = 0; offset < centers.length && !candidate; offset += 8) {
  const report = surveyCityServicePlot(world, site, contract, planBuildingPlacement, {
    centers: centers.slice(offset, offset + 8), radius: 16, stride: 2, isReserved, acceptPlacement: accepts });
  attempts += report.attempts;
  for (const [reason, count] of Object.entries(report.refusals)) refusals[reason] = (refusals[reason] ?? 0) + count;
  candidate = report.candidate;
}
const report = { builderHead, scope: { site: site.id, seed, generator }, id, sourceVersion, attempts, refusals, nativeRefusals,
  originalContactColumns: contract.foundations.length, originalMaterials: workshop.materials, productionAdmitted: false };
if (candidate) {
  const { plan, approaches, approachFill } = candidate;
  const placementPreflight = prepareCityServicePlacement(() => world, site, contract, planBuildingPlacement, candidate, { isReserved });
  let record;
  const replay = await replayVillagePlot({ world, overlay, plan, approach: approaches[0], approachFill,
    doorCrossing: hearthsDoorCrossing, site, placementPreflight, capture: value => { record = value; } });
  const readback = await inspectSavedVillageStage(record, reopened => verifyOriginalDesertWorkshop(reopened, blueprint, workshop, plan));
  Object.assign(report, { origin: plan.origin, turns: plan.turns, stockEntrance: { anchor: plan.entrances[0], from: replay.exteriorWalk.from },
    replay, ...readback, stageSha256: sha(record) });
  if (stagePath) await writeFile(stagePath, record, { flag: 'wx' });
}
assert.deepEqual(world.save(), before);
console.log(JSON.stringify(report, null, 2));
if (!candidate) process.exitCode = 1;
