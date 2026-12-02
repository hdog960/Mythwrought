import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { validateBlueprint } from '../../src/building-pool/roadmap-1b/legacy-stable-schema.mjs';

const root = new URL('../../', import.meta.url);
const docs = 'docs/building-pool/';
const read = async path => JSON.parse(await readFile(new URL(path, root)));
const freezePath = docs + 'roadmap-b/BUILDER_BD_EXCLUSIVE_1B_FREEZE.json';
const [manifest, ledger, recovered, freeze] = await Promise.all([
  read(docs+'unified/inherited-source-manifest.json'), read(docs+'unified/ownership-ledger.json'),
  read(docs+'unified/recovered-regional-services.json'), read(freezePath),
]);
const laterLineage = await read(docs + 'unified/bound-roadmap-1b-successors.json').catch(error => {
  if (error.code === 'ENOENT') return { rows: [] };
  throw error;
});
const subsequentlyBound = new Map(laterLineage.rows.map(row => [row.canonicalId, row]));
const pins = new Map(manifest.files.map(([path, blob, ref]) => [path, {blob, ref: manifest.references[ref].head}]));
const frozen = new Map();
const gitBlob = body => createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
if (gitBlob(await readFile(new URL(freezePath, root))) !== pins.get(freezePath)?.blob) {
  throw new Error('Regional service freeze pin differs');
}
for (const evidence of freeze.evidence) {
  const bytes = await readFile(new URL(evidence.path, root));
  if (gitBlob(bytes) !== evidence.gitBlob) throw new Error(evidence.path);
  for (const { path, sourceBlob, ids } of JSON.parse(bytes).rows) {
    for (const id of ids) {
      if (frozen.has(id)) throw new Error(`Overlapping frozen service identity ${id}`);
      frozen.set(id, { path, sourceBlob, witness: evidence.path });
    }
  }
}
const bindings = [];
const archive = new Map();
const targets = new Map();
const errors = [];
const unchanged = [];
const skip = new Set(recovered.rows.map(row => row.canonicalId));
const lane = /^src\/building-pool\/(?:roadmap-1b\/|roadmap-b\/(?:builder-b-essentials|wave\d+-community)|builder-(?:[1-8b]|b-hearths|d-enlightenment)\/session\d+-[^/]*(?:bathhouse|farm-barn|husbandry|service|stable|harbor|lighthouse|greenhouse|origina|bearing)|builder-d-enlightenment\/en\d+-[^/]*(?:bathhouse|farm-barn|service))/i;
for (const [slot, id, , status, evidence, currentPointer] of ledger.rows) {
  if (!slot.startsWith('roadmap-1b/')) continue;
  const disposition = evidence[0].startsWith('unified/authored-') ? 'unresolved' : status;
  if (skip.has(id) || !['source-reported', 'provisional'].includes(disposition)) {
    unchanged.push({ slot, canonicalId: id, disposition, reason: skip.has(id) ? 'existing-binding' : 'open-slot' });
    continue;
  }
  // Reproduce the source audit before the separate companion lineage was applied.
  const later = subsequentlyBound.get(id);
  const pointer = later ? (later.evidencePath ? [later.evidencePath, later.evidenceBlob ?? null] : null) : currentPointer;
  const historical = frozen.get(id);
  const path = pointer?.[0] ?? historical?.path;
  targets.set(id, { slot, id, disposition, pointer, path, historical });
}
const requiredPaths = new Set([...targets.values()].flatMap(({path, historical}) => [path, historical?.path]).filter(Boolean));
for (const [sourcePath, {blob: sourceBlob, ref: sourceRef}] of pins) {
  if (!sourcePath.endsWith('.mjs') || (!requiredPaths.has(sourcePath) && !lane.test(sourcePath))) continue;
  const url = new URL(sourcePath, root);
  if (gitBlob(await readFile(url)) !== sourceBlob) throw new Error('Source pin differs '+sourcePath);
  let exports;
  try { exports = await import(url); }
  catch (error) { errors.push({sourcePath, error:error.message}); continue; }
  for (const [sourceExport, producer] of Object.entries(exports)) {
    const array = Array.isArray(producer);
    if (array && !producer[0]?.placements) continue;
    if (!array && (typeof producer !== 'function' || producer.length !== 0 ||
        !/^(get|all|build|create)/.test(sourceExport) ||
        /audit|evidence|acceptance|preview|signature|history|fixture|benchmark/i.test(sourceExport))) continue;
    let result;
    try { result = array ? producer : producer(); }
    catch (error) { errors.push({sourcePath, sourceExport, error:error.message}); continue; }
    for (const b of Array.isArray(result) ? result : [result]) {
      const target = targets.get(b?.id);
      if (!target || !b.placements?.length) continue;
      try { validateBlueprint(b); }
      catch (error) { errors.push({sourcePath, sourceExport, id:b.id, error:error.message}); continue; }
      const {width,height,depth}=b.footprint;
      const row={slot:target.slot,canonicalId:b.id,sourcePath,sourceBlob,sourceRef,sourceExport,
        sourceSelection:array?'array':'cohort',title:b.title,dimensions:[width,height,depth],
        placements:b.placements.length,rooms:b.rooms.length,navigation:b.walkable.length,version:digest(b)};
      if(!archive.has(b.id)) archive.set(b.id, []);
      const alternatives=archive.get(b.id);
      if(!alternatives.some(previous=>previous.sourcePath===sourcePath && previous.version===row.version)) alternatives.push(row);
    }
  }
}
const unbound = [];
for (const { slot, id, disposition, pointer, path, historical } of targets.values()) {
  const candidates = archive.get(id) ?? [];
  const expectedBlob = pointer ? pointer[1] : historical?.sourceBlob;
  const exact = candidates.filter(candidate => candidate.sourcePath === path &&
    (!expectedBlob || expectedBlob === candidate.sourceBlob));
  if (exact.length === 1) {
    const [source] = exact;
    const historicalEvidence = historical?.path === source.sourcePath && historical.sourceBlob === source.sourceBlob
      ? { path: historical.witness, blob: pins.get(historical.witness)?.blob } : null;
    bindings.push({ ...source, ...(historicalEvidence ? { historicalEvidence } : {}) });
    continue;
  }
  unbound.push({ slot, canonicalId: id, disposition, candidates });
}
if (errors.length) throw new Error(`Regional-service producer checks failed: ${JSON.stringify(errors)}`);
const bySlot = (a, b) => a.slot < b.slot ? -1 : 1;
const classified = [...bindings, ...unbound, ...unchanged];
if (classified.length !== 435 || new Set(classified.map(row => row.slot)).size !== 435) {
  throw new Error('Roadmap 1B binding coverage is incomplete or overlapping');
}
const output = {
  schema: 'mythwrought.unified-roadmap-1b-sources.v1',
  scope: 'Pinned regional services and preserved source candidates for development retrieval.',
  rows: bindings.sort(bySlot), unbound: unbound.sort(bySlot), unchanged: unchanged.sort(bySlot),
};
const target = new URL(docs + 'unified/bound-roadmap-1b.json', root);
const contents = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (contents !== await readFile(target, 'utf8')) throw new Error('Roadmap 1B source index is stale');
} else await writeFile(target, contents);
console.log(`Bound ${bindings.length} Roadmap 1B source versions and retained ${unbound.length} entries for lineage review.`);
