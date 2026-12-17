import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const output = new URL('../../assets/civilization/alpha-1515-scope.mjs', import.meta.url);
const baseline = '5c18aba89172606a3d62d1087f4bfe3aa92bfc2b';
const censusPath = 'docs/developer-checkpoints/evidence/2026-12-14/original-building-architecture-3030-v1200-native.json.gz';
const approvalsPath = 'assets/civilization/ordinary-desert-production/production-approvals.json.gz';
const inventoryCount = 3030;
const alphaCount = 1515;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const order = rows => rows.sort((a, b) => compare(a.canonicalId, b.canonicalId));
const baselineBytes = path => execFileSync('git', ['show', `${baseline}:${path}`], { cwd: root });
const looseOriginal = /(?<![a-z0-9-])r\d+[ab]?:[a-z][a-z0-9-]*:[a-z][a-z0-9-]*:(?:small|medium|large):[0-9]+(?![0-9])/g;
const groupKey = row => [row.biome, row.category, row.size].join('/');

function silhouette(row) {
  const [width, height, depth] = row.dimensions;
  const proportion = width * 10 > depth * 13 ? 'wide' : depth * 10 > width * 13 ? 'deep' : 'balanced';
  return [row.biome, row.category, proportion, height >= 20 ? 'tall' : 'low',
    row.roofMaterials.length ? 'shaped-roof' : 'no-shaped-roof'].join('/');
}

// Read the actual sealed runtime by source revision, so later changes do not
// silently move the creator-approved baseline or its dependencies.
function readPinnedRuntime(paths) {
  const requests = paths.map(path => `${baseline}:${path}`).join('\n') + '\n';
  const raw = execFileSync('git', ['cat-file', '--batch'], { cwd: root, input: requests, maxBuffer: 64 * 1024 * 1024 });
  let offset = 0;
  return paths.map(path => {
    const end = raw.indexOf(10, offset);
    const header = /^([0-9a-f]{40}) blob (\d+)$/.exec(raw.toString('utf8', offset, end));
    assert.ok(header, 'Missing pinned runtime input ' + path);
    const next = end + 1 + Number(header[2]);
    const bytes = raw.subarray(end + 1, next);
    assert.equal(raw[next], 10);
    offset = next + 1;
    return bytes;
  });
}

const [mode, builder] = process.argv.slice(2);
assert.ok(mode === undefined || mode === '--check' || mode === '--verify-builder',
  'Use --check to verify the manifest or --verify-builder BUILDER_CHECKOUT to also verify all frozen versions');
const censusBytes = baselineBytes(censusPath);
assert.equal(sha(censusBytes), '465195d7e941df2568b04f7abc9cec391cdfc3ce2a31ca68eb1e383971da909d');
const census = JSON.parse(gunzipSync(censusBytes));
assert.equal(census.builderHead, 'adcdef7351e4c18a0129c50624cad4f7889e828b');
assert.equal(census.builderTree, '37724a4ae58188243c8482dc97f36ba1cdc39b37');
assert.equal(census.sourceExceptions.length, 0);
const originals = order([...census.rows]);
const byId = new Map(originals.map(row => [row.canonicalId, row]));
const byVersion = new Map(originals.map(row => [row.sourceVersion, row]));
assert.deepEqual([originals.length, byId.size, byVersion.size], [inventoryCount, inventoryCount, inventoryCount]);
assert.ok(originals.every(row => row.state === 'classified' && /^[0-9a-f]{64}$/.test(row.sourceVersion) &&
  row.dimensions.length === 3 && row.dimensions.every(Number.isSafeInteger) && row.family && row.category && row.biome && row.size));
if (mode === '--verify-builder') {
  assert.ok(builder, 'A frozen Builder checkout is required');
  const pinned = await openPinnedBuilderSources(builder);
  assert.deepEqual([pinned.builderHead, pinned.builderTree, pinned.sources.size], [census.builderHead, census.builderTree, inventoryCount]);
  for (const row of originals) assert.equal(pinned.sources.get(row.canonicalId)?.version, row.sourceVersion, row.canonicalId);
}

const baselineApprovals = JSON.parse(gunzipSync(baselineBytes(approvalsPath))).admissions;
const approvalsDigest = sha(JSON.stringify(baselineApprovals));
assert.deepEqual([baselineApprovals.length, approvalsDigest], [210, 'ce69af0fe871096b5f8eaf426ab4d60048b60f5098ae8c5d28a9b921c2038626']);
const seals = baselineBytes('nonblock-stage-assets.json');
assert.equal(sha(seals), 'b688ec5c0e74eaeaf9b43e81a47518352593c81891cdcbcab60324f500b8eded');
const { assets } = JSON.parse(seals);
const reasons = new Map();
function protect(id, reason, version) {
  const row = byId.get(id);
  assert.ok(row && (version === undefined || version === row.sourceVersion), 'Unresolved protected original ' + id);
  if (!reasons.has(id)) reasons.set(id, new Set());
  reasons.get(id).add(reason);
}
for (const approval of baselineApprovals) protect(approval.canonicalId, 'published-general-approval', approval.sourceVersion);
for (const path of Object.keys(assets)) {
  const version = /\/([0-9a-f]{64})\.json(?:\.gz)?$/.exec(path)?.[1];
  if (byVersion.has(version)) protect(byVersion.get(version).canonicalId, 'sealed-original-geometry', version);
}
// Full catalog indexes are archive metadata. Read the separate, actual
// approval and startup payloads alongside the executable source.
const sourcePaths = Object.keys(assets).filter(path => /\.(?:mjs|js|json)$/.test(path) ||
  (/\.json\.gz$/.test(path) && !/\/(?:catalog|[0-9a-f]{64})\.json\.gz$/.test(path))).sort(compare);
for (const [index, bytes] of readPinnedRuntime(sourcePaths.map(path => path.slice(2))).entries()) {
  const path = sourcePaths[index];
  assert.equal(sha(bytes), assets[path], 'Changed sealed dependency ' + path);
  const compressed = path.endsWith('.gz');
  const source = (compressed ? gunzipSync(bytes) : bytes).toString('utf8');
  const reason = compressed ? 'sealed-startup-reference' : 'sealed-runtime-reference';
  for (const [id] of source.matchAll(looseOriginal)) protect(id, reason);
  for (const [version] of source.matchAll(/(?<![0-9a-f])[0-9a-f]{64}(?![0-9a-f])/g)) {
    const original = byVersion.get(version);
    if (original) protect(original.canonicalId, reason, version);
  }
}
for (const id of ['r1:farm-barn:snow:small:003', 'r2:temple:desert:small:03', 'r2:temple:temperate:small:03'])
  protect(id, 'reviewed-site-original');
protect('r1:house:desert:small:005', 'active-mirage-qualification');

const protectedCount = reasons.size;
const groups = Map.groupBy(originals, groupKey);
const silhouettes = Map.groupBy(originals, silhouette);
const familiesUsed = new Set(originals.filter(row => reasons.has(row.canonicalId)).map(row => row.family));
const silhouettesUsed = new Set(originals.filter(row => reasons.has(row.canonicalId)).map(silhouette));
const groupedCounts = new Map([...groups].map(([key, rows]) => [key, rows.filter(row => reasons.has(row.canonicalId)).length]));
function keep(row, reason) {
  protect(row.canonicalId, reason);
  familiesUsed.add(row.family);
  silhouettesUsed.add(silhouette(row));
  const key = groupKey(row);
  groupedCounts.set(key, groupedCounts.get(key) + 1);
}
const isNew = row => !reasons.has(row.canonicalId);
const choose = (rows, score) => rows.filter(isNew).sort((a, b) => score(b) - score(a) || compare(a.canonicalId, b.canonicalId))[0];
// Cover each measured silhouette first. Prefer an original that also
// fills a biome/category/size slot. Then fill two versions per group.
const byScarcity = [...silhouettes].sort(([a, left], [b, right]) => left.length - right.length || compare(a, b));
for (const [key, rows] of byScarcity) {
  if (silhouettesUsed.has(key)) continue;
  keep(choose(rows, row => 4 * Math.max(0, 2 - groupedCounts.get(groupKey(row))) + Number(!familiesUsed.has(row.family))),
    'regional-silhouette');
}
for (const [key, rows] of [...groups].sort(([a], [b]) => compare(a, b))) {
  while (groupedCounts.get(key) < 2)
    keep(choose(rows, row => Number(!familiesUsed.has(row.family))), 'biome-category-size-coverage');
}
assert.ok(reasons.size <= alphaCount, 'Protected coverage does not fit the approved Alpha capacity');
while (reasons.size < alphaCount) {
  keep(choose(originals, row => 10 * Number(!familiesUsed.has(row.family)) - groupedCounts.get(groupKey(row))),
    'additional-architecture-diversity');
}
assert.equal(silhouettesUsed.size, silhouettes.size);
const retainedByGroup = new Map([...groups].map(([key, rows]) => [key, rows.filter(row => reasons.has(row.canonicalId))]));
const rows = originals.map(row => {
  const kept = reasons.get(row.canonicalId);
  const alternatives = retainedByGroup.get(groupKey(row));
  const familyRepresentative = alternatives.find(other => other.family === row.family);
  const deferred = familyRepresentative ? ['retained-family-in-same-group', familyRepresentative.canonicalId] :
    ['deferred-after-required-coverage', alternatives[0].canonicalId];
  return [row.canonicalId, row.sourceVersion, kept ? 'alpha' : 'beta',
    kept ? [...kept].sort(compare) : deferred];
});
const inventoryDigest = sha(JSON.stringify(originals.map(({ canonicalId, sourceVersion }) => [canonicalId, sourceVersion])));
const header = {
  schema: 'mythwrought.alpha-building-scope.v1', creatorDecision: '2026-12-16T22:39:00-06:00', baseline,
  builderHead: census.builderHead, builderTree: census.builderTree, inventoryDigest, approvalsDigest,
  censusSha256: sha(censusBytes), baselineSealSha256: sha(seals),
  counts: { originalVersions: inventoryCount, alphaVersions: alphaCount, betaDeferredVersions: inventoryCount - alphaCount,
    baselineGeneralApprovals: baselineApprovals.length, protectedVersions: protectedCount,
    biomeCategorySizeGroups: groups.size, regionalSilhouettes: silhouettes.size, retainedArchitectureFamilies: familiesUsed.size },
};
const manifest = 'export const alphaBuildingScope = ' + JSON.stringify(header, null, 2).slice(0, -2) + ',\n' +
  '  "originals": [\n' + rows.map(row => '    ' + JSON.stringify(row)).join(',\n') + '\n  ]\n};\n';
if (mode === '--check') assert.equal(await readFile(output, 'utf8'), manifest, 'Alpha roster drift');
else await writeFile(output, manifest);
console.log(JSON.stringify({ ...header.counts, inventoryDigest, manifestSha256: sha(manifest) }));
