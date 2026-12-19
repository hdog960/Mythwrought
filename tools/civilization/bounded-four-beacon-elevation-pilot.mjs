import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { maxSettlementFootingFills, planBoundedFootingFill, settlementFootingContacts } from '../../src/civilization/settlement-footing-fills.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementBiomeAt, settlementRegionContains } from '../../src/civilization/site-discovery.mjs';
import { surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { originalTradeManual14Cells } from './audit-original-trade-section-phases.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [builder, geometryDirectory, output, ...extra] = process.argv.slice(2);
assert.ok(builder && geometryDirectory && output && !extra.length, 'Pass BUILDER TRANSFER_DIRECTORY FRESH_REPORT');
const started = performance.now();
const canonicalId = 'r2:temple:mountain:medium:02', targetY = 13;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
async function readArchive(file, digest) {
  const raw = await readFile(new URL(file, evidence));
  assert.equal(sha(raw), digest);
  return JSON.parse(gunzipSync(raw));
}

const load = path => import(pathToFileURL(resolve(builder, path)));
const [history, sourceArchive, pinned, placement, fixtures] = await Promise.all([
  readArchive('original-four-beacon-v1255-town-physical-native.json.gz',
    '6af0561aa8522218712e42bd16d4ae600c5a74d381549b488634b2f0eedc838d'),
  readArchive('original-cragpost-v1208-natural-stage-pair.json.gz',
    'ac1826239fed7f23f5a02a49fa2f5009f379bd96b8dcc30c0f7e58e0dbd6134e'),
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('tools/building-pool/fixture-placement-contracts.mjs'),
]);
const [earlier] = history.baseline.results;
const original = pinned.sources.get(canonicalId);
assert.equal(original.version, earlier.sourceVersion);
const { blueprint, archiveRead } = await readOriginalGeometryTransfer(pinned.inherited, original, geometryDirectory);
const { createPlacementContract, planBuildingPlacement } = placement;
const contract = createPlacementContract(fixtures.createTradeFixtureContract(blueprint,
  { sourceVersion: original.version, turns: 0, maxFoundationCells: 3000 }));
assert.deepEqual([contract.dimensions, contract.orientations, contract.foundations.length], [[29, 14, 31], [0], 899]);
const manual = originalTradeManual14Cells(blueprint);
assert.equal(manual.length, 1900);

const openingStarted = performance.now();
const sourceScope = history.baseline.sourcePlacementStage.scope;
const { stage: sourceStage } = openVillagePlacementStage(sourceArchive.placement, sourceScope);
const { seed, generator } = sourceScope;
const storage = storageForVillageImage(seed, sourceStage.before);
const opened = openM2World(storage, planM2WorldChoice(String(seed)));
assert.equal(opened.source, 'primary');
const { world } = opened;
assert.equal(world.base.generationProfile.generator, generator);
const region = [0, -4], site = discoverProceduralSettlementSite(world, ...region);
assert.deepEqual(site, history.baseline.site);
mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
const worldMilliseconds = Math.round(performance.now() - openingStarted);
const snapshot = () => [world.save(), world.pack2Snapshot(), readVillagePlacementSave(storage, seed, { includePack3: true })];
const before = snapshot();

const [centerX, centerZ] = history.baseline.terrainCenter, reach = history.baseline.terrainReach;
const reserved = (x, z) => !settlementRegionContains(...region, x, z) ||
  Math.abs(x - centerX) > reach || Math.abs(z - centerZ) > reach;
const observations = new Map();
const bearing = (x, z) => {
  const key = x + ',' + z;
  if (!observations.has(key)) observations.set(key, settlementBiomeAt(x, z, seed) === site.biome
    ? readSettlementPlotBearing(world, x, z, site.biome) : null);
  return observations.get(key);
};

function exactSurvey(origin, proposedY, fills = []) {
  const [x, , z] = origin, [width, , depth] = contract.dimensions;
  const fillHeights = new Map(fills.map(({ at: [px, y, pz] }) => [[px, pz].join(','), y]));
  let stockOrigin;
  const check = (_contract, pose, queries) => {
    stockOrigin = pose.origin;
    const requested = proposedY === undefined ? pose : { ...pose, origin: [x, proposedY, z] };
    return planBuildingPlacement(contract, requested, { ...queries, surfaceAt(px, pz) {
      const originalSurface = queries.surfaceAt(px, pz), topY = fillHeights.get([px, pz].join(','));
      return topY === undefined || !originalSurface ? originalSurface : { ...originalSurface, topY };
    } });
  };
  const result = surveyHearthTownPlot(world, site, contract, check, {
    centers: [[x + Math.floor(width / 2), targetY, z + Math.floor(depth / 2)]],
    radius: 1, stride: 1, tradeApproach: true, bearingColumnAt: bearing, isReserved: reserved,
    screenFoundation: (px, pz) => px === x && pz === z ? undefined : 'other-anchor',
  });
  return { stockOrigin, candidate: result.candidate,
    refusal: Object.keys(result.refusals).find(reason => reason !== 'other-anchor') };
}

const naturalControls = earlier.mountedRefusals.map(({ origin, turns }) => {
  assert.equal(turns, 0);
  const checked = exactSurvey(origin);
  assert.deepEqual(checked.candidate?.plan.origin, origin);
  return { origin, foundationCells: checked.candidate.plan.foundationCells, nativeApproach: checked.candidate.approaches[0] };
});

const anchors = new Map();
for (const { origin } of naturalControls) anchors.set([origin[0], origin[2]].join(','), origin);
for (const { origin: [x, y, z] } of naturalControls) {
  for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
    const coordinate = [x + dx, z + dz].join(',');
    if (!anchors.has(coordinate)) anchors.set(coordinate, [x + dx, y, z + dz]);
  }
}
const probes = [];
for (const origin of anchors.values()) {
  const pose = { origin: [origin[0], targetY, origin[2]], turns: 0 };
  const contacts = settlementFootingContacts(contract, pose);
  const heights = contacts.map(([x, z]) => reserved(x, z) ? null : bearing(x, z)?.topY ?? null);
  const missing = heights.filter(height => height === null).length;
  const record = { origin: pose.origin, missing };
  probes.push(record);
  if (missing) {
    record.refusal = 'unverified-natural-bearing';
    continue;
  }
  const total = heights.reduce((sum, height) => sum + targetY - 1 - height, 0);
  const high = Math.max(...heights), low = Math.min(...heights);
  const requiredBearing = Math.max(targetY - 1 - contract.maxFoundationDepth, high - contract.maxSurfaceRise);
  record.naturalMin = low;
  record.naturalMax = high;
  record.totalFoundationCells = total;
  record.depthOrRiseBelow = heights.filter(height => height < requiredBearing).length;
  record.withinOneFill = heights.filter(height => height === requiredBearing - 1).length;
  if (high >= targetY || total > contract.maxFoundationCells || low < requiredBearing - 1 ||
      record.depthOrRiseBelow > maxSettlementFootingFills) {
    record.refusal = high >= targetY ? 'cut-required' : total > contract.maxFoundationCells ? 'foundation-budget' :
      low < requiredBearing - 1 ? 'grade-depth' : 'grade-budget';
    if (naturalControls.some(({ origin: [x, , z] }) => x === pose.origin[0] && z === pose.origin[2]))
      record.ungradedRaisedPlanner = exactSurvey(origin, targetY).refusal;
    continue;
  }
  const grade = planBoundedFootingFill(world, site, contract, contacts, targetY, { reservedAt: (x, _y, z) => reserved(x, z) });
  record.grade = grade;
  if (!grade.ok) {
    record.refusal = grade.reason;
    continue;
  }
  const checked = exactSurvey(origin, targetY, grade.fills);
  if (!checked.candidate) {
    record.refusal = checked.refusal;
    continue;
  }
  const { candidate } = checked;
  assert.equal(candidate.plan.foundationCells, grade.remainingFoundationCells);
  assert.deepEqual(candidate.plan.origin, pose.origin);
  record.plannedSupportAndApproach = { foundationCells: candidate.plan.foundationCells, approaches: candidate.approaches };
  record.pending = 'complete section validation and native mounting';
}

assert.deepEqual(snapshot(), before);
const result = { scope: 'Controlled original north-footprint rise against existing natural Mountain settlement owners',
  canonicalId, sourceVersion: original.version, sourceStage: sourceScope, site, targetY, naturalControls,
  geometryReads: Number(archiveRead), transferReads: Number(!archiveRead), worldMilliseconds, observedColumns: observations.size,
  probes, mounted: 0, sourceSaveUnchanged: true, productionQualified: false,
  milliseconds: Math.round(performance.now() - started) };
await writeFile(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(result));
