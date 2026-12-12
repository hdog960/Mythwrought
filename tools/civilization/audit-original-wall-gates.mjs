import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, size = 'all', ...extra] = process.argv.slice(2);
const archive = extra[0]?.startsWith('--archive=') ? extra[0].slice('--archive='.length) : null;
assert.ok(builder && extra.length === Number(Boolean(archive)) && ['all', 'small', 'medium', 'large'].includes(size),
  'Pass the pinned Builder checkout and optionally a wall size. The default is all sizes. Add --archive=DIR to read verified source payloads.');

const { inherited, builderHead, builderTree, git, sources } = await openPinnedBuilderSources(builder);
const entries = inherited.query({ category: 'city-wall', ...(size === 'all' ? {} : { size }) });
assert.equal(entries.length, size === 'all' ? 45 : 15);
const batches = new Map(), sourceBlobs = new Map(), observations = new Map();
for (const entry of entries) {
  const { canonicalId, sourceVersion } = entry;
  const metadata = sources.get(canonicalId);
  const { sourcePath, sourceExport, sourceSelection, sourceBlob } = metadata;
  assert.equal(metadata.version, sourceVersion, canonicalId);
  if (!sourceBlobs.has(sourcePath)) sourceBlobs.set(sourcePath, git('rev-parse', builderHead + ':' + sourcePath));
  assert.equal(sourceBlob, sourceBlobs.get(sourcePath), canonicalId);
  const key = sourceSelection === 'cohort' ? sourcePath + '#' + sourceExport : canonicalId;
  if (!batches.has(key)) batches.set(key, []);
  batches.get(key).push({ entry, metadata });
}

for (const batch of batches.values()) {
  const { sourcePath, sourceExport } = batch[0].metadata;
  let currentCohort;
  if (!archive && batch.length > 1) {
    const module = await import(pathToFileURL(resolve(builder, sourcePath)));
    const sources = module[sourceExport]();
    assert.ok(Array.isArray(sources));
    currentCohort = new Map(sources.map(source => [source.id, source]));
    assert.equal(currentCohort.size, sources.length);
  }
  for (const { entry: { canonicalId, sourceVersion, biome, disposition, size }, metadata } of batch) {
    const producerId = metadata.producerId ?? canonicalId;
    const encoded = archive ? await readFile(resolve(archive, sourceVersion + '.json')) : null;
    const source = encoded ? JSON.parse(encoded) :
      currentCohort ? currentCohort.get(producerId) : await inherited.inspectBlueprint(canonicalId, sourceVersion);
    assert.equal(source?.id, producerId, canonicalId);
    assert.equal(createHash('sha256').update(encoded ?? JSON.stringify(source)).digest('hex'), sourceVersion, canonicalId);
    const { envelope, openings, gateAssemblies, modules } = source;
    const openingIds = openings.map(({ id }) => id);
    assert.equal(new Set(openingIds).size, openingIds.length, canonicalId);
    const assemblies = gateAssemblies?.map(({ openingId, cells }) => {
      assert.ok(openingIds.includes(openingId) && Array.isArray(cells) && cells.length > 0, canonicalId);
      return { openingId, occupiedCells: cells.length };
    }) ?? null;
    if (assemblies) assert.equal(new Set(assemblies.map(({ openingId }) => openingId)).size, assemblies.length, canonicalId);
    const foundations = modules.filter(({ role }) => role === 'foundation').flatMap(({ cells }) => cells);
    const foundationContactColumns = new Set(foundations.map(([x, , z]) => x + ',' + z)).size;
    observations.set(canonicalId, { canonicalId, sourceVersion, sourceBlob: metadata.sourceBlob, biome, size, disposition,
      envelope, openingIds, assemblies, foundationCells: foundations.length, foundationContactColumns });
  }
  console.error(`Authenticated ${observations.size} of ${entries.length} original wall sources`);
}
const originals = entries.map(({ canonicalId }) => observations.get(canonicalId));
console.log(JSON.stringify({ builderHead, builderTree, size, ...(archive ? { archivedPayloads: true } : {}), originals,
  declaredOpenings: originals.reduce((total, source) => total + source.openingIds.length, 0),
  serializedGateAssemblies: originals.reduce((total, source) => total + (source.assemblies?.length ?? 0), 0),
  sourcesWithAllOpeningsAssembled: originals.filter(source => source.assemblies?.length === source.openingIds.length).length,
  sourcesWithoutAssemblies: originals.filter(source => !source.assemblies?.length).length }, null, 2));
