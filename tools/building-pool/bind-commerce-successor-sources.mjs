import { readFile, writeFile } from 'node:fs/promises';
import { validateBlueprint } from '../../src/building-pool/roadmap-2a/schema.mjs';
import { compileTradeBindings, gitBlob } from './compile-trade-bindings.mjs';

const root = new URL('../../', import.meta.url);
const docs = 'docs/building-pool/';
const json = async path => JSON.parse(await readFile(new URL(path, root)));
const whitewillowPath = 'src/building-pool/builder-4/session02-whitewillow.mjs';
const whitewillowWitness = docs + 'builder-4/SESSION02_EVIDENCE.json';
const bastionsOriginal = 'src/building-pool/builder-c-bastions/session36-commerce.mjs';
const bastionsRepair = 'src/building-pool/builder-c-bastions/session40-bearing-versions.mjs';
const bastionsWitness = docs + 'builder-c-bastions/session40-bearing-schema.json';
const [ledger, manifest, protectedCommerce, whitewillow, bastions]=await Promise.all([
  json(docs+'unified/ownership-ledger.json'),json(docs+'unified/inherited-source-manifest.json'),
  json(docs+'unified/bound-roadmap-2a.json'), json(whitewillowWitness), json(bastionsWitness),
]);
const pins=new Map(manifest.files.map(([p,b,f])=>[p,{ blob:b, ref:manifest.references[f].head }]));
const pathByBlob=new Map([...pins].map(([p,info])=>[info.blob,p]));
const targets = new Set(protectedCommerce.alternateSources.map(row=>row.canonicalId));
const jobs = new Map();
const pending = [];
const records = new Map();
const verifiedWitnesses = new Set();
for (const [slot,id,builder,disposition,evidence,pointer] of ledger.rows) {
  if (!targets.has(id)) continue;
  const [file,collection,index]=evidence;
  if(!records.has(file)) records.set(file,await json(docs+file));
  const historical=records.get(file)[collection]?.[index];
  let discovered, witness, expectedCells, title, sourceChoice, predecessor;
  let source=pathByBlob.get(historical?.source);
  if (source?.startsWith('src/building-pool/') && source.endsWith('.mjs')) {
    discovered = [source, historical.source];
    witness = docs + file;
  }
  const session = builder===4?file.match(/SESSION(\d+)/)?.[1]:null;
  if (!witness && session) {
    const provenance = 'builder-4/SESSION'+session+'_COMMERCE.json';
    if (pins.has(docs+provenance)) {
      if(!records.has(provenance)) records.set(provenance,await json(docs+provenance));
      const proof = records.get(provenance).rows.find(row => row.id === id && row.schema?.valid !== false);
      if (proof && (!historical.title || proof.title===historical.title)) {
        source=`src/building-pool/builder-4/session${session}-commerce.mjs`;
        discovered = [source, pins.get(source)?.blob];
        witness = docs + provenance;
        expectedCells=proof.cells; title=proof.title;
      }
    }
  }
  if (whitewillow.whitewillow?.id === id && whitewillow.whitewillow.after === 0) {
    discovered = [whitewillowPath, pins.get(whitewillowPath).blob];
    sourceChoice = 'getBuilder4WhitewillowSuccessor';
    witness = whitewillowWitness;
  }
  if (pointer && (discovered?.[0] !== pointer[0] || (pointer[1] && discovered?.[1] !== pointer[1]))) {
    witness = undefined;
    expectedCells = undefined;
    title = undefined;
    sourceChoice = undefined;
  }
  let [path, expectedBlob] = pointer ?? discovered ?? [];
  const repair = path === bastionsOriginal && bastions.results.find(row => row.id === id);
  if (repair) {
    const originalBlob = pins.get(path)?.blob;
    if (expectedBlob && originalBlob !== expectedBlob) throw new Error(`Incorrect Bastions predecessor for ${id}`);
    predecessor = { evidencePath: path, evidenceBlob: originalBlob };
    path = bastionsRepair;
    expectedBlob = pins.get(bastionsRepair)?.blob;
    expectedCells = repair.protectedSchema.voxels;
    witness = bastionsWitness;
  }
  if (!pins.has(path) || (expectedBlob && pins.get(path).blob !== expectedBlob)) {
    pending.push({ slot, id, disposition });
    continue;
  }
  if (witness && !verifiedWitnesses.has(witness)) {
    if (gitBlob(await readFile(new URL(witness, root))) !== pins.get(witness)?.blob) {
      throw new Error(`Unverified commerce witness at ${witness}`);
    }
    verifiedWitnesses.add(witness);
  }
  if (!jobs.has(path)) jobs.set(path, []);
  jobs.get(path).push({ slot, id, disposition, witness, expectedCells, title, sourceChoice, predecessor });
}
const { rows, pending: producerHolds, exceptions } = await compileTradeBindings(root, jobs, pins, validateBlueprint);
pending.push(...producerHolds);
const bySlot = (a, b) => a.slot < b.slot ? -1 : 1;
const classified = [...rows, ...pending];
if (classified.length !== targets.size || new Set(classified.map(row => row.slot)).size !== targets.size) {
  throw new Error('Roadmap 2A successor binding coverage is incomplete or overlapping');
}
const output = {
  schema: 'mythwrought.unified-roadmap-2a-successors.v1',
  scope: 'Effective authenticated successor producer bindings alongside the preserved protected commerce portfolio.',
  rows: rows.sort(bySlot),
  pending: pending.map(({ slot, id, disposition, candidates }) => ({
    slot, canonicalId: id, disposition, ...(candidates?.length ? { candidates } : {}),
  })).sort(bySlot),
  producerChecks: exceptions,
};
const target = new URL(docs + 'unified/bound-roadmap-2a-successors.json', root);
const contents = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (contents !== await readFile(target, 'utf8')) throw new Error('Roadmap 2A successor source index is stale');
} else await writeFile(target, contents);
console.log(`Bound ${rows.length} Roadmap 2A successor source versions with ${pending.length} remaining producer holds.`);
