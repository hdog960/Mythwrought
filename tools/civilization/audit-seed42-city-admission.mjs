import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { settlementClassAtRegion } from '../../src/civilization/site-discovery.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, cityStage, schoolStageOrContinued, ...extra] = process.argv.slice(2);
const reportFlag = schoolStageOrContinued?.startsWith('--native-report=');
const nativeReport = reportFlag ? schoolStageOrContinued.slice('--native-report='.length) : null;
const stockReport = extra[0]?.startsWith('--stock-visual-report=') && extra[0].slice('--stock-visual-report='.length);
assert.ok(builder && cityStage && schoolStageOrContinued && (!reportFlag || nativeReport) &&
  extra.length === Number(Boolean(stockReport)) && (!stockReport || nativeReport),
  'Pass pinned Builder and a city stage. Use the legacy seed 42 schoolhouse stage or --continued-city, or provide its exact --native-report=PATH and optional --stock-visual-report=PATH.');
const continued = schoolStageOrContinued === '--continued-city' || Boolean(nativeReport);
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const builderDocs = 'docs/building-pool/unified';
const qualification = builderDocs + '/qualification';
const [{ builderHead, inherited, git }, { placement, paved }, schoolFixture, city, school, candidates] = await Promise.all([
  openPinnedBuilderSources(builder), read(cityStage), continued ? null : read(schoolStageOrContinued),
  read(nativeReport ?? new URL(continued ? 'v333-seed42-continued-city-native.json' : 'v323-seed42-twenty-building-city-native.json', archive)),
  continued ? null : read(new URL('v323-seed42-schoolhouse-native.json', archive)),
  read(resolve(builder, qualification, 'fixture-placement-candidates.json')),
]);
const { scope } = city;
if (nativeReport) {
  assert.equal(city.builderHead, builderHead);
  assert.equal(city.site?.id, scope.site);
  assert.equal(city.generator, scope.generator);
  const match = /^civ:surface-v1:(-?\d+):(-?\d+):(-?\d+)$/.exec(scope.site);
  assert.ok(match, 'Expected an original surface city site');
  const [seed, regionX, regionZ] = match.slice(1).map(Number);
  assert.equal(scope.site, 'civ:surface-v1:' + [seed, regionX, regionZ].join(':'));
  assert.ok(seed === (seed | 0) && seed === scope.seed && Math.max(Math.abs(regionX), Math.abs(regionZ)) <= 1000000);
  assert.equal(settlementClassAtRegion(seed, regionX, regionZ), 'city');
}
assert.equal(sha(placement), city.placementSha256);
assert.equal(sha(paved), city.native.paved.stageSha256);
const { stage: primary } = openVillagePlacementStage(placement, scope);
const { stage: road } = openVillagePlacementStage(paved, scope);
assert.deepEqual(primary.plots, city.selection);
assert.deepEqual(road.plots, primary.plots);
assert.deepEqual(road.before, primary.staged);
let plots = road.plots;
if (schoolFixture) {
  const { record } = schoolFixture;
  assert.deepEqual(school.scope, scope);
  assert.equal(sha(record), school.replay.stage.sha256);
  const { stage: extended } = openVillagePlacementStage(record, scope);
  assert.deepEqual(extended.plots.slice(0, -1), primary.plots);
  assert.deepEqual(extended.before, road.staged);
  assert.deepEqual(extended.plots.at(-1), { canonicalId: school.id, sourceVersion: school.sourceVersion,
    origin: school.origin, turns: school.turns });
  plots = extended.plots;
}

const versions = new Set(plots.map(({ sourceVersion }) => sourceVersion));
const visualManifests = git('ls-files', '--', qualification).split('\n').filter(path => path.endsWith('/manifest.json'));
const visualReceipts = new Map();
for (const path of visualManifests) {
  const manifest = await readFile(resolve(builder, path));
  const { version, captures } = JSON.parse(manifest);
  if (!versions.has(version) || !Array.isArray(captures) || !captures.length) continue;
  for (const { file, bytes, sha256 } of captures) {
    const image = await readFile(resolve(builder, dirname(path), file));
    assert.equal(image.length, bytes);
    assert.equal(sha(image), sha256);
  }
  const verified = visualReceipts.get(version) ?? [];
  verified.push({ path, sha256: sha(manifest), captures: captures.length });
  visualReceipts.set(version, verified);
}
const stockVisuals = new Map();
if (continued) {
  const [olderCity, visualReport] = await Promise.all([
    read(new URL('v323-seed42-twenty-building-city-native.json', archive)),
    read(new URL('v323-seed42-city-entrance-browser.json', archive)),
  ]);
  for (const capture of visualReport.captures) {
    const { canonicalId, sourceVersion, origin, turns, file, bytes, sha256 } = capture;
    if (!versions.has(sourceVersion)) continue;
    assert.deepEqual(olderCity.selection.find(plan => plan.canonicalId === canonicalId),
      { canonicalId, sourceVersion, origin, turns });
    assert.ok(capture.enteredWithStockControls && capture.render.glError === 0 && !capture.render.contextLost);
    const path = 'v323-seed42-city-entrances/' + file;
    const image = await readFile(new URL(path, archive));
    assert.equal(image.length, bytes);
    assert.equal(sha(image), sha256);
    stockVisuals.set(sourceVersion, { path, sha256, origin, turns, release: visualReport.release });
  }
}
if (stockReport) {
  const { site, seed, generator, placementSha256, pavedStageSha256, release, captures } = await read(stockReport);
  assert.deepEqual({ site, seed, generator }, scope);
  assert.equal(placementSha256, city.placementSha256);
  assert.equal(pavedStageSha256, city.native.paved.stageSha256);
  assert.ok(Array.isArray(captures) && captures.length && new Set(captures.map(row => row.canonicalId)).size === captures.length);
  for (const capture of captures) {
    const { canonicalId, sourceVersion, origin, turns, file, bytes, sha256 } = capture;
    assert.deepEqual(primary.plots.find(plan => plan.canonicalId === canonicalId), { canonicalId, sourceVersion, origin, turns });
    assert.ok(capture.enteredWithStockControls && capture.render.glError === 0 && !capture.render.contextLost);
    assert.match(file, /^[a-z0-9-]+\.png$/);
    const absolute = resolve(dirname(stockReport), file);
    const image = await readFile(absolute);
    assert.equal(image.length, bytes);
    assert.equal(sha(image), sha256);
    stockVisuals.set(sourceVersion, { path: relative(process.cwd(), absolute), sha256, origin, turns, release });
  }
}

const nativeReceipts = new Map(candidates.rows.map(row => [row.canonicalId, row]));
const nativeFiles = new Map();
const buildings = [];
for (const plan of plots) {
  const { canonicalId, sourceVersion } = plan;
  const entry = inherited.get(canonicalId);
  assert.equal(entry.sourceVersion, sourceVersion);
  const candidate = nativeReceipts.get(canonicalId);
  let builderNative = null;
  if (candidate?.sourceVersion === sourceVersion) {
    const { testedSite } = candidate;
    const path = builderDocs + '/' + testedSite.evidence;
    if (!nativeFiles.has(path)) {
      const bytes = await readFile(resolve(builder, path));
      nativeFiles.set(path, { digest: sha(bytes), rows: JSON.parse(bytes).rows });
    }
    const { digest, rows } = nativeFiles.get(path);
    assert.equal(digest, testedSite.evidenceSha256);
    const { replay } = rows.find(row => row.canonicalId === canonicalId);
    assert.equal(replay.snapshotSha256 ?? replay.snapshotDigest, testedSite.snapshotSha256);
    builderNative = { path, sha256: digest, snapshot: testedSite.snapshotSha256 };
  }
  const stockVisual = stockVisuals.get(sourceVersion);
  buildings.push({ ...plan, size: entry.size, category: entry.category, builderNative,
    builderVisuals: visualReceipts.get(sourceVersion) ?? [], ...(stockVisual ? { stockVisual } : {}),
    approvedSettlementClasses: entry.settlements });
}

console.log(JSON.stringify({ builderHead, scope, cityStageSha256: sha(placement), pavedStageSha256: sha(paved),
  ...(schoolFixture ? { schoolhouseStageSha256: sha(schoolFixture.record) } : {}),
  exactBuilderNativeVersions: buildings.filter(row => row.builderNative).length,
  exactBuilderVisualVersions: buildings.filter(row => row.builderVisuals.length).length,
  ...(continued ? { versionsWithArchivedVisuals: buildings.filter(row => row.builderVisuals.length || row.stockVisual).length,
    additionalStockCaptures: stockVisuals.size } : {}),
  archivedCaptures: buildings.flatMap(row => row.builderVisuals).reduce((sum, row) => sum + row.captures, 0),
  cityAdmissions: buildings.filter(row => row.approvedSettlementClasses.includes('city')).length, buildings }, null, 2));
