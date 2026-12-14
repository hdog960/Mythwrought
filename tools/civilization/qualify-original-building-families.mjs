import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, output, mode, ...options] = process.argv.slice(2);
assert.ok(builder && output && ['--inventory', '--residential', '--derived-residential', '--hearth-services',
  '--selected-hearth-services', '--selected-houses'].includes(mode),
  'Pass the frozen Builder checkout, a new report path and a supported qualification mode.');
const began = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
const fixturePath = 'docs/building-pool/unified/qualification/fixture-placement-candidates.json';
const fixtureBytes = await readFile(resolve(builder, fixturePath));
const { rows: fixtures } = JSON.parse(fixtureBytes);
const originals = inherited.query();
const originalFixtures = new Map(fixtures.map(row => [row.canonicalId, row]));
assert.equal(originalFixtures.size, fixtures.length);
assert.equal(originals.length, 3030);
const approvalsPath = new URL('../../assets/civilization/ordinary-desert-production/production-approvals.json.gz', import.meta.url);
const packet = JSON.parse(gunzipSync(await readFile(approvalsPath)));
assert.equal(packet.builderHead, builderHead);
const admitted = new Map(packet.admissions.map(row => [row.canonicalId, row.sourceVersion]));
const producerGroups = new Map();
const familyGroups = new Map();
const members = [];
for (const entry of originals) {
  const { canonicalId, sourceVersion, category, biome, size, dimensions, predecessorBuilder } = entry;
  const source = sources.get(canonicalId), fixture = originalFixtures.get(canonicalId);
  assert.deepEqual([source.version, source.dimensions], [sourceVersion, dimensions]);
  if (fixture) assert.deepEqual([fixture.sourceVersion, fixture.placement.dimensions], [sourceVersion, dimensions]);
  if (admitted.has(canonicalId)) assert.equal(admitted.get(canonicalId), sourceVersion);
  const producer = [source.sourcePath, source.sourceBlob, source.sourceExport ?? null];
  const producerKey = JSON.stringify(producer);
  const familyKey = JSON.stringify([category, biome, size]);
  const state = admitted.has(canonicalId) ? 'already-admitted' : fixture ? 'original-placement-evidence' : 'needs-intrinsic-contract';
  const item = { canonicalId, sourceVersion, category, biome, size, dimensions, predecessorBuilder, producer,
    sourceSelection: source.sourceSelection, state, ...(fixture ? { originalFixture: fixture.testedSite.evidence } : {}) };
  members.push(item);
  producerGroups.set(producerKey, (producerGroups.get(producerKey) ?? 0) + 1);
  const family = familyGroups.get(familyKey) ?? { category, biome, size, versions: 0, originalPlacementEvidence: 0, admitted: 0 };
  family.versions++;
  family.originalPlacementEvidence += Number(Boolean(fixture));
  family.admitted += Number(admitted.has(canonicalId));
  familyGroups.set(familyKey, family);
}
const report = { builderHead, builderTree, originalFixtureBlob: git('rev-parse', builderHead + ':' + fixturePath),
  originalFixtureSha256: sha(fixtureBytes), originalVersions: members.length,
  originalBuildingTypes: new Set(members.map(row => row.category)).size, producerGroups: producerGroups.size,
  compatibleMetadataGroups: familyGroups.size, originalPlacementEvidence: fixtures.length, admitted: admitted.size };
if (mode === '--inventory') {
  assert.equal(options.length, 0);
  Object.assign(report, { geometryReads: 0, milliseconds: Math.round(performance.now() - began),
    groups: [...familyGroups.values()], members });
} else {
  const reuse = options.find(option => option.startsWith('--reuse='))?.slice('--reuse='.length);
  const transfers = options.find(option => option.startsWith('--transfers='))?.slice('--transfers='.length);
  const sourceList = options.find(option => option.startsWith('--sources='))?.slice('--sources='.length);
  const allowCompactPack1 = options.includes('--compact-pack1');
  const selection = new Set(sourceList?.split(','));
  const ranges = options.filter(option => !option.startsWith('--reuse=') && !option.startsWith('--transfers=') &&
    !option.startsWith('--sources=') && option !== '--compact-pack1');
  const [start = '0', limit = '24'] = ranges;
  const selected = mode === '--selected-hearth-services' || mode === '--selected-houses';
  assert.ok(options.length === ranges.length + Number(Boolean(reuse)) + Number(Boolean(transfers)) +
    Number(Boolean(sourceList)) + Number(allowCompactPack1) && ranges.length <= 2 &&
    Boolean(sourceList) === selected &&
    /^\d+$/.test(start) && /^\d+$/.test(limit) && Number(limit) > 0 && Number(limit) <= 30);
  const candidates = mode === '--derived-residential' ? members.filter(row => row.category === 'house' && !originalFixtures.has(row.canonicalId)) :
    selected ? members.filter(row => selection.has(row.canonicalId) && row.canonicalId.startsWith('r1:') &&
      (row.category === 'house') === (mode === '--selected-houses')).map(row => originalFixtures.get(row.canonicalId) ?? row) :
    fixtures.filter(({ canonicalId }) => {
      const entry = inherited.get(canonicalId);
      return mode === '--hearth-services' ? canonicalId.startsWith('r1:') && entry.category !== 'house' : entry.category === 'house';
    });
  if (sourceList) assert.equal(candidates.length, selection.size);
  const batch = candidates.slice(Number(start), Number(start) + Number(limit));
  assert.ok(batch.length > 0);
  const root = new URL('../../', import.meta.url).href;
  const modules = new Set([import.meta.url]);
  const hook = registerHooks({ load(url, context, next) {
    if (url.startsWith(root)) modules.add(url);
    return next(url, context);
  } });
  try {
    const { qualifyHearthBatch } = await import('./qualify-residential-building-family.mjs');
    const capture = async () => {
      const names = [...modules].sort();
      const files = await Promise.all(names.map(async name => [name.slice(root.length), sha(await readFile(new URL(name)))]));
      return { files, digest: sha(JSON.stringify(files)) };
    };
    const dependencies = await capture();
    const reusable = reuse ? JSON.parse(await readFile(reuse)) : null;
    const previous = reusable?.scopeMode === mode && reusable.builderTree === builderTree &&
      Boolean(reusable.allowCompactPack1) === allowCompactPack1 &&
      reusable.originalFixtureSha256 === report.originalFixtureSha256 && reusable.dependencies?.digest === dependencies.digest ?
      new Map(reusable.results.map(row => [row.canonicalId, row])) : null;
    Object.assign(report, await qualifyHearthBatch({ builder, builderHead, inherited, sources, git, batch,
      geometryDirectory: output + '.geometry', transfers, previous, previousGeometryDirectory: reuse && reuse + '.geometry', allowCompactPack1 }));
    report.dependencies = modules.size === dependencies.files.length ? dependencies : await capture();
    report.scopeMode = mode;
    if (allowCompactPack1) report.allowCompactPack1 = true;
  } finally { hook.deregister(); }
}
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ mode, originalVersions: report.originalVersions, originalBuildingTypes: report.originalBuildingTypes,
  geometryReads: report.geometryReads, reusedNative: report.reusedNative, transferReads: report.transferReads, passed: report.passed,
  milliseconds: report.milliseconds }));
