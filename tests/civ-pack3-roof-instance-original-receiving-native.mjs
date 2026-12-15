import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { openPinnedBuilderSources } from '../tools/civilization/pinned-builder-sources.mjs';
import { qualifyHearthBatch } from '../tools/civilization/qualify-residential-building-family.mjs';

const [builder, output, group] = process.argv.slice(2);
assert.ok(builder && output && ['forest-snow', 'desert'].includes(group), 'Pass pinned Builder, fresh file and forest-snow or desert');
const evidenceRoot = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const path = group === 'forest-snow' ? 'pack3-order-exact-instance-native.json' : 'pack3-order-exact-instance-desert-alignment-native.json';
const evidenceBytes = await readFile(new URL(path, evidenceRoot));
const report = JSON.parse(evidenceBytes);
const pinned = await openPinnedBuilderSources(builder);
assert.deepEqual([report.builderHead, report.builderTree], [pinned.builderHead, pinned.builderTree]);
const proven = group === 'forest-snow' ? report.cases.filter(row => !row.refusedBeforePublication) : report.results;
assert.ok(proven.length === (group === 'forest-snow' ? 2 : 3));
const witnesses = new Map(proven.map(row => [row.id, { ...row, sections: (row.newSections ?? row.results).map(result => result.section) }]));
const batch = proven.map(({ id, version }) => {
  assert.equal(pinned.sources.get(id).version, version);
  return { canonicalId: id, sourceVersion: version };
});
const result = await qualifyHearthBatch({ ...pinned, builder, batch, allowCompactPack1: true, roofInstanceWitnesses: witnesses });
await writeFile(output, JSON.stringify({ scope: 'Exact whole original detached Hearth receiving, original signed sources and fixed approved native alignment evidence. The synthetic native fixture is separate from ordinary procedural terrain and installed acceptance.',
  baseStage: 'f0a98a4faca0ad6baa50ccc8a142e94c47c982f8', builderHead: pinned.builderHead, builderTree: pinned.builderTree,
  inputs: { pack3Runtime: createHash('sha256').update(await readFile(new URL('../src/builder-assets/pack3-runtime.mjs', import.meta.url))).digest('hex'),
    hearthQualifier: createHash('sha256').update(await readFile(new URL('../tools/civilization/qualify-residential-building-family.mjs', import.meta.url))).digest('hex') },
  evidence: { path, sha256: createHash('sha256').update(evidenceBytes).digest('hex') }, group, result }, null, 2) + '\n', { flag: 'wx' });
for (const row of result.results) console.log(JSON.stringify({ id: row.canonicalId, state: row.state, failedCheck: row.failedCheck,
  reason: row.reason, parts: row.composedRoof?.map(({ key, bytes, instances }) => ({ key, bytes, instances })), nativeSnapshot: row.nativeSnapshot,
  rooms: row.rooms?.length, access: row.nativeAccess }));

