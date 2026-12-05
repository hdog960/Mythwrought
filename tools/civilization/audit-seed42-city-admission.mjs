import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, cityStage, schoolStage, ...extra] = process.argv.slice(2);
assert.ok(builder && cityStage && schoolStage && !extra.length, 'Pass the pinned Builder checkout and both exact seed 42 records.');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const builderDocs = 'docs/building-pool/unified';
const qualification = builderDocs + '/qualification';
const [{ builderHead, inherited, git }, { placement, paved }, { record }, city, school, candidates] = await Promise.all([
  openPinnedBuilderSources(builder), read(cityStage), read(schoolStage),
  read(new URL('v323-seed42-twenty-building-city-native.json', archive)),
  read(new URL('v323-seed42-schoolhouse-native.json', archive)),
  read(resolve(builder, qualification, 'fixture-placement-candidates.json')),
]);
const { scope } = city;
assert.deepEqual(school.scope, scope);
assert.equal(sha(placement), city.placementSha256);
assert.equal(sha(paved), city.native.paved.stageSha256);
assert.equal(sha(record), school.replay.stage.sha256);
const { stage: primary } = openVillagePlacementStage(placement, scope);
const { stage: road } = openVillagePlacementStage(paved, scope);
const { stage: extended } = openVillagePlacementStage(record, scope);
assert.deepEqual(road.plots, primary.plots);
assert.deepEqual(extended.plots.slice(0, -1), primary.plots);
assert.deepEqual(extended.before, road.staged);
assert.deepEqual(extended.plots.at(-1), { canonicalId: school.id, sourceVersion: school.sourceVersion,
  origin: school.origin, turns: school.turns });

const versions = new Set(extended.plots.map(({ sourceVersion }) => sourceVersion));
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

const nativeReceipts = new Map(candidates.rows.map(row => [row.canonicalId, row]));
const nativeFiles = new Map();
const buildings = [];
for (const plan of extended.plots) {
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
  buildings.push({ ...plan, size: entry.size, category: entry.category, builderNative,
    builderVisuals: visualReceipts.get(sourceVersion) ?? [], approvedSettlementClasses: entry.settlements });
}

console.log(JSON.stringify({ builderHead, scope, cityStageSha256: sha(placement), pavedStageSha256: sha(paved),
  schoolhouseStageSha256: sha(record), exactBuilderNativeVersions: buildings.filter(row => row.builderNative).length,
  exactBuilderVisualVersions: buildings.filter(row => row.builderVisuals.length).length,
  archivedCaptures: buildings.flatMap(row => row.builderVisuals).reduce((sum, row) => sum + row.captures, 0),
  cityAdmissions: buildings.filter(row => row.approvedSettlementClasses.includes('city')).length, buildings }, null, 2));
