import { readdir, readFile, writeFile } from 'node:fs/promises';
import { validateBlueprint } from '../../src/building-pool/roadmap-2b/schema.mjs';
import { compileTradeBindings, gitBlob } from './compile-trade-bindings.mjs';

const root = new URL('../../', import.meta.url);
const docs = 'docs/building-pool/';
const json = async path => JSON.parse(await readFile(new URL(path, root)));
const protectedPath = docs + 'builder-5/session02-granitewind-history56.json';
const effectivePath = 'src/building-pool/builder-a/session23-support-successors.mjs';
const effectiveWitness = docs + 'builder-a/session49-effective-earlier-d4.json';
const repairedOriginal = 'src/building-pool/builder-a/session16-commerce.mjs';
const repairedPath = 'src/building-pool/builder-a/session17-support-successors.mjs';
const repairedWitness = docs + 'builder-a/session17-support-successors.json';
const recoveryRecords = (await readdir(new URL(docs + 'unified/', root)))
  .filter(name => name.startsWith('recovered-') && name.endsWith('.json'));
const [ledger, manifest, recoveries, history, effectiveHistory, repairs] = await Promise.all([
  json(docs + 'unified/ownership-ledger.json'), json(docs + 'unified/inherited-source-manifest.json'),
  Promise.all(recoveryRecords.map(name => json(docs + 'unified/' + name))),
  json(protectedPath), json(effectiveWitness), json(repairedWitness),
]);
const pins=new Map(manifest.files.map(([p,b,f])=>[p,{ blob:b, ref:manifest.references[f].head }]));
const witnessDocs = new Map([...pins].filter(([path]) => path.startsWith(docs)).map(([path, { blob }]) => [blob, path]));
const historyRefs=new Map(history.pairs.map(row=>[row.b,row.module]));
const historyPaths=new Map(Object.keys(history.sourceBlobs).map(p=>[p.split('/').at(-1).replace(/\.mjs$/u,''),p]));
const skip = new Set(recoveries.flatMap(({ rows }) => rows.map(row => row.canonicalId)));
const jobs = new Map();
const pending = [];
const retained = [];
const records = new Map();
const verifiedWitnesses = new Set();
for (const [slot, id, , status, evidence, pointer] of ledger.rows) {
  if (!slot.startsWith('roadmap-2b/')) continue;
  const disposition = evidence[0].startsWith('unified/authored-') ? 'unresolved' : status;
  if (skip.has(id) || !['source-reported', 'provisional'].includes(disposition)) {
    retained.push({ slot, id, disposition });
    continue;
  }
  const [file, collection, index] = evidence;
  if (!records.has(file)) records.set(file, await json(docs + file));
  const historical = records.get(file)[collection]?.[index];
  let discovered;
  let witness;
  if (historical?.sources?.length === 1) {
    const [{ path, blob }] = historical.sources;
    discovered = [path, blob];
    witness = docs + file;
  }
  if (historical?.historicalSources?.some(src => src.record === pins.get(protectedPath).blob)) {
    const path = historyPaths.get(historyRefs.get(id));
    if (path) {
      discovered = [path, history.sourceBlobs[path]];
      witness = protectedPath;
    }
  }
  if (!witness && historical?.historicalSources?.length === 1) {
    const [prior] = historical.historicalSources;
    const claims = Object.entries(prior.sourceBlobs ?? {});
    const priorWitness = witnessDocs.get(prior.record);
    if (claims.length === 1 && priorWitness) {
      [discovered] = claims;
      witness = priorWitness;
    }
  }
  let expectedCells;
  if (historical?.source?.evidence === pins.get(effectiveWitness).blob &&
      effectiveHistory.rows.some(row => row.b === id && row.bCells === historical.source.cells)) {
    expectedCells = historical.source.cells;
    discovered = [effectivePath, effectiveHistory.blobs[effectivePath]];
    witness = effectiveWitness;
  }
  if (pointer && (discovered?.[0] !== pointer[0] || (pointer[1] && discovered?.[1] !== pointer[1]))) {
    witness = undefined;
    expectedCells = undefined;
  }
  let [path, expectedBlob] = pointer ?? discovered ?? [];
  let predecessor;
  const repaired = path === repairedOriginal && repairs.results.find(row => row.id === id);
  if (repaired) {
    const originalBlob = pins.get(path)?.blob;
    if (expectedBlob && expectedBlob !== originalBlob) throw new Error(`Incorrect repair predecessor for ${id}`);
    predecessor = { evidencePath: path, evidenceBlob: originalBlob };
    path = repairedPath;
    expectedBlob = pins.get(path)?.blob;
    expectedCells = repaired.metrics.cells;
    witness = repairedWitness;
  }
  if (!pins.has(path) || (expectedBlob && pins.get(path).blob !== expectedBlob)) {
    pending.push({ slot, id, disposition });
    continue;
  }
  if (witness && !verifiedWitnesses.has(witness)) {
    if (gitBlob(await readFile(new URL(witness, root))) !== pins.get(witness)?.blob) {
      throw new Error(`Unverified trade and culture witness at ${witness}`);
    }
    verifiedWitnesses.add(witness);
  }
  if (!jobs.has(path)) jobs.set(path, []);
  jobs.get(path).push({ slot, id, disposition, witness, expectedCells, predecessor });
}
const { rows, pending: producerHolds, exceptions } = await compileTradeBindings(root, jobs, pins, validateBlueprint);
pending.push(...producerHolds);
const bySlot = (a, b) => a.slot < b.slot ? -1 : 1;
const classified = [...rows, ...pending, ...retained];
if (classified.length !== 420 || new Set(classified.map(row => row.slot)).size !== 420) {
  throw new Error('Roadmap 2B binding coverage is incomplete or overlapping');
}
const output = {
  schema: 'mythwrought.unified-roadmap-2b-sources.v1',
  scope: 'Pinned trade and culture geometry and source-schema holds for development retrieval.',
  rows: rows.sort(bySlot),
  pending: pending.map(({ slot, id, disposition, candidates }) => ({
    slot, canonicalId: id, disposition, ...(candidates?.length ? { candidates } : {}),
  })).sort(bySlot),
  retained: retained.map(({ slot, id, disposition }) => ({ slot, canonicalId: id, disposition })).sort(bySlot),
  producerChecks: exceptions,
};
const target = new URL(docs + 'unified/bound-roadmap-2b.json', root);
const contents = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (contents !== await readFile(target, 'utf8')) throw new Error('Roadmap 2B source index is stale');
} else await writeFile(target, contents);
console.log(`Bound ${rows.length} Roadmap 2B source versions with ${pending.length} remaining producer holds.`);
