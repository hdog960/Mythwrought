import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverProceduralSettlementSite, readSettlementBearingColumn, settlementBiomeAt } from '../../src/civilization/site-discovery.mjs';
import { prepareCityServicePlacement, prepareHearthTownPlacement, surveyCityServicePlot,
  surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { sectionForY } from '../../src/depth.mjs';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { rankFoundationCenters } from './foundation-survey-centers.mjs';
import { prepareOriginalWorkshop, verifyOriginalWorkshop } from './original-workshop-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillagePlot } from './village-plot-replay.mjs';

const [builder, coordinates, id, ...options] = process.argv.slice(2);
const budgetOption = options.find(option => option.startsWith('--budget='));
const budgetPath = budgetOption?.slice('--budget='.length);
const [stagePath, ...extra] = options.filter(option => option !== budgetOption);
assert.ok(builder && /^-?\d+,-?\d+,-?\d+$/.test(coordinates) &&
  /^(?:r3a:(?:stonemason|mining-workshop)|r3:(?:mill|lumberyard)):(?:desert|temperate|snow|mountain|enchanted-forest):(?:small|medium):\d+$/.test(id) &&
  !extra.length && (!stagePath || !stagePath.startsWith('--')) && (!budgetOption || budgetPath) && new Set(options).size === options.length,
  'Pass the pinned Builder, seed and region coordinates, an original workshop ID, optional stage output and optional --budget=REPORT.');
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
const workshop = prepareOriginalWorkshop(blueprint, sourceVersion, createPlacementContract);
const budget = budgetPath && JSON.parse(await readFile(budgetPath));
const budgetMatch = budget && budget.checked.find(row => row.canonicalId === id && row.sourceVersion === sourceVersion);
if (budget) {
  assert.equal(budget.builderHead, builderHead);
  assert.equal(budget.biome, blueprint.biome);
  assert.equal(budgetMatch?.state, 'owner-budgets-pass');
  assert.ok(Number.isSafeInteger(budget.baseY) && budgetMatch.sample.length && budget.horizontalChunkPhases === CHUNK_SIZE ** 2);
}
const chunkPhase = value => (value % CHUNK_SIZE + CHUNK_SIZE) % CHUNK_SIZE;
const { contract, overlay } = workshop;
const verticalSections = [[/^pack3:/, runtimeSectionForY], [/^pack[14]:/, sectionForY]].map(([owns, section]) =>
  ({ section, offsets: [...new Set(overlay.staticPlacements.filter(({ asset }) => owns.test(asset)).map(({ at }) => at[1]))] }));
function sameBudgetSections(y) {
  return verticalSections.every(({ section, offsets }) => offsets.every(offset => {
    const sampled = section(budget.baseY + offset);
    return sampled !== null && section(y + offset) === sampled;
  }));
}
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverProceduralSettlementSite(world, regionX, regionZ);
assert.ok(site && ['city', 'town'].includes(site.classification) && site.biome === blueprint.biome);
assert.equal(await inherited.loadBlueprint(id, { settlement: site.classification, version: sourceVersion }), null);
const town = site.classification === 'town';
const surveyPlot = town ? surveyHearthTownPlot : surveyCityServicePlot;
const preparePlot = town ? prepareHearthTownPlacement : prepareCityServicePlacement;
const before = world.save();
const isReserved = (x, z) => Math.floor(x / 768) !== regionX || Math.floor(z / 768) !== regionZ;
const reach = 224;
const columns = new Map();
function readBearing(x, z) {
  const key = x + ',' + z;
  if (!columns.has(key)) columns.set(key, !isReserved(x, z) && settlementBiomeAt(x, z, seed) === site.biome ?
    readSettlementBearingColumn(world, x, z) : null);
  return columns.get(key);
}

let screenedOrigins = 0, bearingFootprints = 0;
function phaseCenters() {
  const [width, , depth] = contract.dimensions;
  const [cx, , cz] = site.center;
  const halfWidth = Math.floor(width / 2), halfDepth = Math.floor(depth / 2);
  const minX = cx - reach - halfWidth, minZ = cz - reach - halfDepth;
  const maxX = cx + reach - halfWidth, maxZ = cz + reach - halfDepth;
  const setback = contract.setbacks;
  function bearingBase(x, z) {
    let top = -Infinity;
    for (let dz = -setback; dz < depth + setback; dz++) for (let dx = -setback; dx < width + setback; dx++) {
      const bearing = readBearing(x + dx, z + dz);
      if (!bearing || bearing.water) return null;
      top = Math.max(top, bearing.topY);
    }
    return top + 1;
  }
  const aligned = [];
  for (const { phase: [px, pz] } of budgetMatch.sample) {
    for (let z = minZ + chunkPhase(pz - minZ); z <= maxZ; z += CHUNK_SIZE) {
      for (let x = minX + chunkPhase(px - minX); x <= maxX; x += CHUNK_SIZE) {
        screenedOrigins++;
        const baseY = bearingBase(x, z);
        if (baseY === null) continue;
        bearingFootprints++;
        if (sameBudgetSections(baseY)) aligned.push([x + halfWidth, baseY, z + halfDepth]);
      }
    }
  }
  const distance = ([x, , z]) => Math.abs(x - cx) + Math.abs(z - cz);
  return aligned.sort((a, b) => distance(a) - distance(b));
}
const centers = budget ? phaseCenters() : rankFoundationCenters(world, site, contract, columns,
  { reach, separation: 32, limit: 16, isReserved });
const nativeRefusals = {};
function refuse(reason) {
  nativeRefusals[reason] = (nativeRefusals[reason] ?? 0) + 1;
  return false;
}
let outsideScreenedPhases = 0;
function accepts(candidate) {
  if (budget) {
    const [x, y, z] = candidate.plan.origin;
    if (!sameBudgetSections(y) || !budgetMatch.sample.some(({ phase }) => phase[0] === chunkPhase(x) && phase[1] === chunkPhase(z))) {
      outsideScreenedPhases++;
      return false;
    }
  }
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
  const report = surveyPlot(world, site, contract, planBuildingPlacement, {
    centers: centers.slice(offset, offset + 8), radius: budget ? 1 : 16, stride: budget ? 1 : 2, isReserved,
    tradeApproach: true, ...(budget ? { bearingColumnAt: readBearing } : {}), acceptPlacement: accepts });
  attempts += report.attempts;
  for (const [reason, count] of Object.entries(report.refusals)) refusals[reason] = (refusals[reason] ?? 0) + count;
  candidate = report.candidate;
}
const report = { builderHead, scope: { site: site.id, seed, generator }, id, sourceVersion, attempts, refusals, nativeRefusals,
  originalContactColumns: contract.foundations.length, originalMaterials: workshop.materials,
  ...(budget ? { budgetBaseY: budget.baseY, budgetPhaseSamples: budgetMatch.sample, screenedOrigins, bearingFootprints,
    phaseAlignedFootprints: centers.length, outsideScreenedPhases } : {}),
  productionAdmitted: false };
if (candidate) {
  const { plan, approaches, approachFill } = candidate;
  const placementPreflight = preparePlot(() => world, site, contract, planBuildingPlacement, candidate,
    { isReserved, tradeApproach: true });
  let record;
  const replay = await replayVillagePlot({ world, overlay, plan, approach: approaches[0], approachFill,
    doorCrossing: hearthsDoorCrossing, site, placementPreflight, capture: value => { record = value; } });
  const readback = await inspectSavedVillageStage(record, reopened => verifyOriginalWorkshop(reopened, blueprint, workshop, plan));
  Object.assign(report, { origin: plan.origin, turns: plan.turns, stockEntrance: { anchor: plan.entrances[0], from: replay.exteriorWalk.from },
    replay, ...readback, stageSha256: sha(record) });
  if (stagePath) await writeFile(stagePath, record, { flag: 'wx' });
}
assert.deepEqual(world.save(), before);
console.log(JSON.stringify(report, null, 2));
if (!candidate) process.exitCode = 1;
