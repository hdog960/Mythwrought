import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { loadInheritedBuilding } from '../../src/building-pool/unified/source-loader.mjs';
import { validateBlueprint } from '../../src/building-pool/roadmap-1b/legacy-stable-schema.mjs';
import { gitBlob } from './compile-trade-bindings.mjs';

const root = new URL('../../', import.meta.url);
const docs = 'docs/building-pool/';
const read = async path => JSON.parse(await readFile(new URL(path, root)));
const archive = await read(docs + 'unified/bound-roadmap-1b.json');
const manifest = await read(docs + 'unified/inherited-source-manifest.json');
const pins = new Map(manifest.files.map(([path, blob, ref]) =>
  [path, { blob, ref: manifest.references[ref].head }]));

async function witness(file) {
  const path = docs + file;
  const bytes = await readFile(new URL(path, root));
  const blob = gitBlob(bytes);
  if (pins.get(path)?.blob !== blob) throw new Error(`Regional lineage evidence differs at ${path}`);
  return { path, blob, data: JSON.parse(bytes) };
}

const [b1, b2, earlier, bathhouses, builder7, builder7Auth, dunewell, bearing, saffronrein] = await Promise.all([
  witness('builder-d-enlightenment/EN50_1B_B_SOURCE_P1.json'),
  witness('builder-d-enlightenment/EN50_1B_B_SOURCE_P2.json'),
  witness('builder-d-enlightenment/EN50_1B_RECONCILIATION.json'),
  witness('builder-2/session03-physical-bathhouses.json'),
  witness('builder-7/session01-physical.json'), witness('builder-7/session02-physical.json'),
  witness('builder-8/S18_OWNERSHIP_FINAL.json'),
  witness('builder-b-hearths/HB6_SESSION52_OLDER_SERVICE_EVIDENCE.json'),
  witness('builder-3/S07_SAFFRONREIN_PROTECTED5_HISTORY.json'),
]);
const sourcePaths = {
  saffronrein: 'src/building-pool/builder-3/session01-saffronrein-bearing.mjs',
  bearing: 'src/building-pool/builder-b-hearths/session52-older-service-bearing.mjs',
  bathhouses: 'src/building-pool/builder-2/session02-bathhouses.mjs',
  builder7: 'src/building-pool/builder-7/session01-service-successors.mjs',
  dunewell: 'src/building-pool/builder-d-enlightenment/en51-service-furniture.mjs',
};
const checked = new Set();
const rows = [];

for (const { slot, canonicalId, candidates } of archive.unbound) {
  const byPath = path => candidates.find(row => row.sourcePath === path);
  const census = [b1, b2].find(entry => entry.data.rows.includes(canonicalId));
  let options = [];
  let proof;
  let alternateProof;
  let descriptor;
  let expectedCells;
  const supplemental = {};
  if (canonicalId === 'r1:stable:desert:small:005') {
    proof = saffronrein;
    const path = sourcePaths.saffronrein;
    if (saffronrein.data.blobs[path] !== pins.get(path)?.blob) throw new Error('Saffronrein repair pin differs');
    descriptor = { sourcePath: path, sourceExport: 'getBuilder3Session01Saffronrein', sourceSelection: 'effective' };
  } else if (bearing.data.rows.some(row => row.id === canonicalId)) {
    proof = bearing;
    alternateProof = census;
    const original = candidates.find(row => census?.data.auth[row.sourcePath] === row.sourceBlob);
    const result = bearing.data.rows.find(row => row.id === canonicalId);
    if (!original) throw new Error(`Missing older-service original ${canonicalId}`);
    expectedCells = original.placements + result.cells;
    descriptor = {
      sourcePath: sourcePaths.bearing, sourceExport: 'getHearthsSession52OlderServiceSuccessors', sourceSelection: 'effective',
    };
  } else if (census) {
    proof = census;
    options = candidates.filter(row => census.data.auth[row.sourcePath] === row.sourceBlob);
  } else if (earlier.data.oldB.includes(canonicalId)) {
    proof = earlier;
    options = candidates.filter(row => earlier.data.auth[`${earlier.data.sourceHeads.oldB}:${row.sourcePath}`] === row.sourceBlob);
  } else if (bathhouses.data.rows.some(row => row.id === canonicalId)) {
    proof = bathhouses;
    options = candidates.filter(row => row.sourcePath === sourcePaths.bathhouses &&
      bathhouses.data.blobs[row.sourcePath] === row.sourceBlob);
    expectedCells = bathhouses.data.rows.find(row => row.id === canonicalId).sourceCells;
  } else if (builder7.data.evidence.some(row => row.counts.id === canonicalId)) {
    proof = builder7;
    alternateProof = builder7Auth;
    options = candidates.filter(row => row.sourcePath === sourcePaths.builder7 &&
      builder7Auth.data.auth[row.sourcePath] === row.sourceBlob);
    expectedCells = builder7.data.evidence.find(row => row.counts.id === canonicalId).counts.placements;
  } else if (canonicalId === 'r1:bathhouse:desert:medium:002') {
    proof = dunewell;
    alternateProof = builder7Auth;
    const row = dunewell.data.rows.find(item => item.canonicalId === canonicalId);
    if (!row?.source?.endsWith('+ en51-service-furniture.mjs')) throw new Error('Dunewell source chain differs');
    supplemental.evidencePath = row.source;
    options = candidates.filter(row => row.sourcePath === sourcePaths.dunewell &&
      builder7Auth.data.auth[row.sourcePath] === row.sourceBlob);
  }
  if (!descriptor) {
    if (options.length !== 1) throw new Error(`Missing unique regional lineage at ${canonicalId}`);
    [descriptor] = options;
  }
  const pin = pins.get(descriptor.sourcePath);
  if (!pin) throw new Error(`Unverified service module for ${canonicalId}`);
  if (!checked.has(descriptor.sourcePath)) {
    if (gitBlob(await readFile(new URL(descriptor.sourcePath, root))) !== pin.blob) {
      throw new Error(`Regional producer differs at ${descriptor.sourcePath}`);
    }
    checked.add(descriptor.sourcePath);
  }
  const blueprint = await loadInheritedBuilding({ ...descriptor, canonicalId });
  validateBlueprint(blueprint);
  const version = createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
  if (blueprint.id !== canonicalId || (descriptor.version && descriptor.version !== version) ||
      (expectedCells !== undefined && expectedCells !== blueprint.placements.length)) {
    throw new Error(`Regional source replay differs for ${canonicalId}`);
  }
  const { width, height, depth } = blueprint.footprint;
  rows.push({
    slot, canonicalId, sourcePath: descriptor.sourcePath, sourceBlob: pin.blob, sourceRef: pin.ref,
    sourceExport: descriptor.sourceExport, sourceSelection: descriptor.sourceSelection,
    version, title: blueprint.title, dimensions: [width, height, depth], placements: blueprint.placements.length,
    rooms: blueprint.rooms.length, navigation: blueprint.walkable.length, ...supplemental,
    sourceWitness: { path: proof.path, blob: proof.blob },
    ...(alternateProof ? { corroboration: { path: alternateProof.path, blob: alternateProof.blob } } : {}),
  });
}
const output = {
  schema: 'mythwrought.unified-roadmap-1b-successors.v1',
  scope: 'Verified regional originals and scoped bearing or furniture successors. Prior candidate records remain in the original index.',
  rows,
};
const target = new URL(docs + 'unified/bound-roadmap-1b-successors.json', root);
const contents = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (contents !== await readFile(target, 'utf8')) throw new Error('Regional service lineage index is stale');
} else await writeFile(target, contents);
console.log(`Reconciled ${rows.length} previously held Roadmap 1B source lineages.`);
