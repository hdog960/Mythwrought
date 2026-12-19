import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { reuseFrozenBuilderCohorts } from './frozen-builder-cohorts.mjs';

const [builder, output, producerExport, ...extra] = process.argv.slice(2);
assert.ok(builder && output && producerExport && !extra.length, 'Pass BUILDER OUTPUT PRODUCER_EXPORT');
const context = await openPinnedBuilderSources(builder);
const { builderHead, builderTree, inherited, sources } = context;
const candidates = inherited.query().filter(({ canonicalId }) => {
  const source = sources.get(canonicalId);
  return source.sourceExport === producerExport && ['cohort', 'effective'].includes(source.sourceSelection);
});
assert.ok(candidates.length > 1 && new Set(candidates.map(({ canonicalId }) => sources.get(canonicalId).sourcePath)).size === 1);
const source = sources.get(candidates[0].canonicalId);
authenticatePinnedBlueprint(await inherited.inspectBlueprint(source.canonicalId, source.version), source);
const runs = [];
for (const reuse of [false, true, true, false]) {
  const reader = reuse && reuseFrozenBuilderCohorts({ builder, ...context, candidates });
  const catalog = reader ? reader.catalog : inherited;
  const outputHashes = [];
  const began = performance.now(), cpu = process.cpuUsage();
  for (const { canonicalId, sourceVersion } of candidates) {
    const blueprint = await catalog.inspectBlueprint(canonicalId, sourceVersion);
    outputHashes.push(authenticatePinnedBlueprint(blueprint, sources.get(canonicalId)));
  }
  const elapsed = process.cpuUsage(cpu);
  const run = { reuse, authenticatedVersions: outputHashes.length, milliseconds: performance.now() - began,
    cpuMilliseconds: (elapsed.user + elapsed.system) / 1000,
    payloadSha256: createHash('sha256').update(JSON.stringify(outputHashes)).digest('hex'),
    ...(reader ? reader.stats() : { producerCalls: candidates.length, reusedPayloads: 0, peakRetainedCells: 0 }) };
  if (runs.length) assert.equal(run.payloadSha256, runs[0].payloadSha256);
  runs.push(run);
  console.log(JSON.stringify(run));
}
await writeFile(output, JSON.stringify({ builderHead, builderTree, producer: { path: source.sourcePath,
  blob: source.sourceBlob, export: producerExport }, candidates: candidates.map(({ canonicalId, sourceVersion }) =>
  ({ canonicalId, sourceVersion })), runs }, null, 2) + '\n', { flag: 'wx' });
