import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { validateBlueprint } from '../../src/building-pool/roadmap-1a/legacy-schema.mjs';

const root = new URL('../../', import.meta.url);
const docs = new URL('docs/building-pool/unified/', root);
const read = async url => JSON.parse(await readFile(url));
const unified = name => read(new URL(name, docs));
const [ledger, manifest, history, authored, recovered] = await Promise.all([
  unified('ownership-ledger.json'), unified('inherited-source-manifest.json'),
  unified('qualification/sunreed-history.json'), unified('authored-sunreed.json'),
  unified('recovered-published-sources.json'),
]);
const pins = new Map(manifest.files.map(([path, blob, ref]) =>
  [path, { blob, ref: manifest.references[ref].head }]));
const existing = new Map([...authored.rows, ...recovered.rows].map(row => [row.canonicalId, row]));
const freezePath = 'tests/building-pool/roadmap-1a/m3-hospitality-baseline260.json';
const frostwillowPath = 'docs/building-pool/builder-1/session14-master-1a.json';
const frostwillowId = 'r1:house:snow:small:018';
const gitBlob = source => createHash('sha1').update(`blob ${source.length}\0`).update(source).digest('hex');
const version = text => createHash('sha256').update(text).digest('hex');

async function pinned(path, expected = pins.get(path)?.blob) {
  const url = new URL(path, root);
  if (!expected || gitBlob(await readFile(url)) !== expected) throw new Error(`Source pin differs at ${path}`);
  return url;
}

const frozen = new Map((await read(await pinned(freezePath))).records.map(row => [row.id, row]));
const frostwillow = await read(await pinned(frostwillowPath));
const sourcesById = new Map();
for (const row of history.rows) {
  if (!sourcesById.has(row.id)) sourcesById.set(row.id, []);
  sourcesById.get(row.id).push(row);
}

function matchesFrozen(text, witness) {
  if (!witness || text.length !== witness.chars) return false;
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16).padStart(8, '0') === witness.fnv;
}

const jobs = new Map();
const unchanged = [];
for (const [slot, canonicalId, , status, evidence, pointer] of ledger.rows) {
  if (!slot.startsWith('roadmap-1a/')) continue;
  const disposition = evidence[0].startsWith('unified/authored-') && !existing.has(canonicalId)
    ? 'unresolved' : status;
  if (existing.has(canonicalId)) {
    unchanged.push({ slot, canonicalId, disposition, reason: 'existing-binding' });
    continue;
  }
  if (disposition !== 'source-reported' && disposition !== 'provisional' && canonicalId !== frostwillowId) {
    unchanged.push({ slot, canonicalId, disposition, reason: 'open-slot' });
    continue;
  }
  const candidates = sourcesById.get(canonicalId) ?? [];
  const path = pointer?.[0] ?? (candidates.length === 1 ? candidates[0].source : null);
  const pin = pins.get(path);
  if (!pin || (pointer?.[1] && pin.blob !== pointer[1])) throw new Error(`No matching pin for ${canonicalId}`);
  if (!jobs.has(path)) jobs.set(path, []);
  jobs.get(path).push({ slot, canonicalId, witnessed: candidates.find(candidate => candidate.source === path),
    sourceReportedWithoutPointer: !pointer, disposition });
}

const rows = [];
for (const [sourcePath, targets] of jobs) {
  const pin = pins.get(sourcePath);
  const producers = await import(await pinned(sourcePath));
  const blueprints = new Map();
  const targetsById = new Map(targets.map(row => [row.canonicalId, row]));
  for (const [sourceExport, producer] of Object.entries(producers)) {
    const array = Array.isArray(producer);
    if (array && !producer[0]?.placements) continue;
    if (!array && (typeof producer !== 'function' || producer.length !== 0 ||
        !/^(get|all|build|create)/.test(sourceExport) ||
        /(preview|history|physical|repair|successor|audit|overlay)/i.test(sourceExport))) continue;
    const result = array ? producer : producer();
    for (const blueprint of Array.isArray(result) ? result : [result]) {
      const target = targetsById.get(blueprint?.id);
      if (!target || !blueprint.placements?.length) continue;
      const text = JSON.stringify(blueprint);
      const digest = version(text);
      const previous = blueprints.get(blueprint.id);
      if (previous?.version === digest) continue;
      if (previous) throw new Error(`Multiple same-ID source versions at ${sourcePath}: ${blueprint.id}`);
      validateBlueprint(blueprint);
      if (target.witnessed && (target.witnessed.blob !== pin.blob ||
          target.witnessed.digest !== version(JSON.stringify(blueprint.placements)))) {
        throw new Error(`Geometry differs from the historical audit for ${blueprint.id}`);
      }
      const frozenWitness = frozen.get(blueprint.id);
      if (frozenWitness && target.sourceReportedWithoutPointer && !matchesFrozen(text, frozenWitness)) {
        throw new Error(`Frozen published blueprint differs for ${blueprint.id}`);
      }
      const { width, height, depth } = blueprint.footprint;
      const record = {
        slot: target.slot, canonicalId: blueprint.id, sourcePath, sourceBlob: pin.blob, sourceRef: pin.ref,
        sourceExport, sourceSelection: array ? 'array' : 'cohort',
        title: blueprint.title, dimensions: [width, height, depth], placements: blueprint.placements.length,
        rooms: blueprint.rooms.length, navigation: blueprint.walkable.length, version: digest,
        ...(matchesFrozen(text, frozenWitness) ? { frozenPublication: freezePath } : {}),
      };
      if (blueprint.id === frostwillowId) {
        const witness = frostwillow.screen.find(row => row.path === sourcePath)?.rows
          .find(row => row.id === blueprint.id);
        if (frostwillow.pins?.[sourcePath] !== pin.blob || witness?.cells !== record.placements ||
            witness.title !== record.title) throw new Error('Frostwillow differs from the Master Builder witness');
        record.historicalRecovery = { path: frostwillowPath, ...pins.get(frostwillowPath) };
      }
      blueprints.set(blueprint.id, record);
    }
  }
  for (const { slot, canonicalId, disposition } of targets) {
    const blueprint = blueprints.get(canonicalId);
    if (!blueprint) {
      unchanged.push({ slot, canonicalId, disposition, reason: 'producer-output-unverified' });
      continue;
    }
    rows.push(blueprint);
  }
}

const bySlot = (a, b) => a.slot < b.slot ? -1 : 1;
if (rows.length + unchanged.length !== 450 || new Set([...rows, ...unchanged].map(row => row.slot)).size !== 450) {
  throw new Error('Roadmap 1A binding coverage is incomplete or overlapping');
}
const output = JSON.stringify({
  schema: 'mythwrought.unified-roadmap-1a-sources.v1',
  scope: 'Pinned domestic and hospitality geometry for development retrieval.',
  rows: rows.sort(bySlot), unchanged: unchanged.sort(bySlot),
}, null, 2) + '\n';
const target = new URL('bound-roadmap-1a.json', docs);
if (process.argv.includes('--check')) {
  if (output !== await readFile(target, 'utf8')) throw new Error('Roadmap 1A source index is stale');
} else {
  await writeFile(target, output);
}
console.log(`Bound ${rows.length} Roadmap 1A source versions across ${jobs.size} producer modules.`);
