import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, category, output, ...files] = process.argv.slice(2);
assert.ok(builder && category && output && files.length, 'Pass the frozen Builder checkout, building type, output path and native batch reports');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const { inherited, sources, builderHead, builderTree } = await openPinnedBuilderSources(builder);
const indexPath = resolve(builder, 'docs/building-pool/unified/qualification/fixture-placement-candidates.json');
const originalIndexSha256 = sha256(await readFile(indexPath));
const originals = new Map(inherited.query({ category }).map(row => [row.canonicalId, row]));
assert.ok(originals.size, 'Unknown original building type');

const verified = new Map(), batches = [];
for (const file of files) {
  const bytes = await readFile(file), digest = sha256(bytes);
  const report = JSON.parse(file.endsWith('.gz') ? gunzipSync(bytes) : bytes);
  assert.deepEqual([report.builderHead, report.builderTree, report.originalIndexSha256, report.workdayRole],
    [builderHead, builderTree, originalIndexSha256, category], 'Scope differs from the pinned Builder family');
  assert.equal(report.checked, report.results.length);
  assert.equal(report.geometryReads, report.results.length);
  assert.ok(Number.isSafeInteger(report.milliseconds) && report.milliseconds >= 0);
  const label = basename(file);
  batches.push({ file: label, sha256: digest, geometryReads: report.geometryReads, milliseconds: report.milliseconds });
  for (const row of report.results) {
    const { canonicalId, sourceVersion, payloadSha256, producer, state } = row;
    const original = originals.get(canonicalId), source = sources.get(canonicalId);
    assert.ok(original && source && !verified.has(canonicalId), 'Unexpected or repeated original ' + canonicalId);
    assert.deepEqual([row.category, sourceVersion, producer.path, producer.blob],
      [category, original.sourceVersion, source.sourcePath, source.sourceBlob]);
    assert.match(payloadSha256, /^[a-f0-9]{64}$/);
    if (source.versionBasis !== 'compiled-cells-and-source') assert.equal(payloadSha256, sourceVersion);
    assert.ok(state === 'native-compatible' || state === 'exception');
    const stalls = (row.marketStalls ?? []).map(stall => {
      assert.ok(stall.visitor.name && stall.sourceAnchors.counter && stall.sourceAnchors.stock);
      assert.equal(stall.verifiedMovementTicks.length, 2);
      assert.ok(stall.verifiedMovementTicks.every(ticks => Number.isSafeInteger(ticks) && ticks > 0));
      return stall.visitor.name;
    });
    assert.equal(new Set(stalls).size, stalls.length);
    if (state === 'native-compatible') assert.ok(row.nativeSnapshot && row.intrinsic);
    else assert.ok(row.failedCheck && row.reason);
    verified.set(canonicalId, { canonicalId, sourceVersion, state, hasWorkday: Boolean(row.workday), stalls,
      ...(state === 'exception' && { failedCheck: row.failedCheck, reason: row.reason }),
      ...(row.workdayRefusal && { workdayRefusal: row.workdayRefusal }), evidence: label });
  }
}

const results = [...verified.values()];
const compatible = results.filter(row => row.state === 'native-compatible');
const failures = results.filter(row => row.state === 'exception');
const report = { scope: 'Native building evidence from authenticated batches', builderHead, builderTree,
  originalIndexSha256, category, originals: originals.size, checked: results.length, geometryReads: 0,
  nativeCompatible: compatible.length, workdays: compatible.filter(row => row.hasWorkday).length,
  namedStalls: compatible.reduce((total, row) => total + row.stalls.length, 0),
  unchecked: [...originals.keys()].filter(id => !verified.has(id)),
  failures: Object.fromEntries(Object.entries(Object.groupBy(failures, row => row.failedCheck))
    .map(([check, rows]) => [check, rows.length])), batches, results };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ ...report, results: undefined }));
