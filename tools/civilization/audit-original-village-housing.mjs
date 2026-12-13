import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, output, biome, ...extra] = process.argv.slice(2);
assert.ok(builder && output && ['temperate', 'mountain', 'desert', 'snow', 'enchanted-forest'].includes(biome) && !extra.length,
  'Pass the pinned Builder checkout, a new report path and one original biome.');
const { inherited, builderHead, builderTree, sources, git } = await openPinnedBuilderSources(builder);
const candidates = inherited.query({ biome, category: 'house' }).filter(entry => ['small', 'medium'].includes(entry.size));
assert.ok(candidates.length > 0);
const started = performance.now();
const producerBlobs = new Map();
const rows = [];
for (const { canonicalId, sourceVersion, name, size, dimensions } of candidates) {
  const { sourcePath, sourceBlob } = sources.get(canonicalId);
  if (!producerBlobs.has(sourcePath)) producerBlobs.set(sourcePath, git('rev-parse', builderHead + ':' + sourcePath));
  assert.equal(producerBlobs.get(sourcePath), sourceBlob);
  const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
  assert.equal(createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'), sourceVersion);
  const beds = (blueprint.footprintReservations ?? []).filter(reservation => reservation.asset === 'pack5:082');
  const authoredBeds = new Set((blueprint.placements ?? []).filter(part => part.asset === 'pack5:082')
    .map(part => part.at.join(',')));
  assert.ok(beds.every(bed => authoredBeds.has(bed.anchor.join(','))));
  rows.push({ canonicalId, sourceVersion, name, size, dimensions, beds: beds.map(bed => bed.anchor), sourceBlob, sourcePath });
}
const area = ({ dimensions: [width, , depth] }) => width * depth;
rows.sort((first, second) => second.beds.length - first.beds.length || area(first) - area(second) ||
  first.canonicalId.localeCompare(second.canonicalId, 'en'));
const report = { builderHead, builderTree, biome, geometryReads: rows.length, authenticatedProducerBlobs: producerBlobs.size,
  milliseconds: Math.round(performance.now() - started),
  evidenceKind: 'Original reserved bed anchors before placement, route and installed qualification', rows };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ biome, geometryReads: rows.length, candidatesForThreeBedCapacity: rows.filter(row => row.beds.length >= 3).length }));
