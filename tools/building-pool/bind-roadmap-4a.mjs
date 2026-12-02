import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const docs = new URL('docs/building-pool/unified/', root);
const read = async name => JSON.parse(await readFile(new URL(name, docs)));
const ledger = await read('ownership-ledger.json');
const recovered = new Map((await read('recovered-state-knowledge.json')).rows
  .map(row => [row.canonicalId, row]));
const target = new URL('bound-roadmap-4a.json', docs);
const compilerCache = new Map();
const results = [];

async function compiler(path, blob) {
  if (!compilerCache.has(path)) {
    const url = new URL(path, root);
    const source = await readFile(url);
    const actualBlob = createHash('sha1').update(`blob ${source.length}\0`).update(source).digest('hex');
    if (blob && blob !== actualBlob) throw new Error(`Historical source version differs at ${path}`);
    const module = await import(url);
    const builders = Object.keys(module)
      .filter(key => key.startsWith('build') && typeof module[key] === 'function');
    if (builders.length !== 1) throw new Error(`No unique single-design producer at ${path}`);
    const [sourceExport] = builders;
    compilerCache.set(path, { sourceExport, build: module[sourceExport], sourceBlob: actualBlob });
  }
  const producer = compilerCache.get(path);
  if (blob && blob !== producer.sourceBlob) throw new Error(`Competing source versions at ${path}`);
  return producer;
}

for (const [slot, canonicalId, , disposition, , pointer] of ledger.rows) {
  if (!slot.startsWith('roadmap-4a/')) continue;
  if (!pointer || !['source-reported', 'provisional'].includes(disposition)) {
    throw new Error(`Roadmap 4A binding requires resolved source evidence for ${canonicalId}`);
  }
  const [sourcePath, claimedBlob, sourceRef] = pointer;
  const { sourceExport, sourceBlob, build } = await compiler(sourcePath, claimedBlob);
  const previous = recovered.get(canonicalId);
  if (previous) {
    if (previous.sourceBlob !== sourceBlob || previous.sourceExport !== sourceExport) {
      throw new Error(`The recovered source changed for ${canonicalId}`);
    }
    results.push(previous);
    continue;
  }

  const [, category, biome, size] = slot.split('/');
  let args;
  if (sourceExport === 'buildM1') args = [category, biome, size];
  else if (sourceExport === 'buildM2Exemplar' || sourceExport === 'buildM2Additional') args = [category];
  const blueprint = build(...(args ?? [canonicalId]));
  if (blueprint.id !== canonicalId || !blueprint.cells?.length || blueprint.bounds?.length !== 3) {
    throw new Error(`Incorrect compiled blueprint for ${canonicalId} from ${sourcePath}`);
  }
  results.push({
    slot, canonicalId, sourcePath, sourceRef, sourceBlob, sourceExport,
    ...(args ? { sourceSelection: 'args', sourceArguments: args } : {}),
    title: blueprint.title ?? blueprint.name ?? null,
    dimensions: blueprint.bounds,
    placements: blueprint.cells.length,
    navigation: blueprint.navigation?.length ?? null,
    rooms: blueprint.spaces?.length ?? null,
    version: createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'),
  });
}

if (results.length !== 315 || new Set(results.map(row => row.canonicalId)).size !== 315) {
  throw new Error('Incomplete or overlapping 4A source bindings');
}
const output = JSON.stringify({
  schema: 'mythwrought.unified-roadmap-4a-sources.v1',
  scope: 'Original 4A geometry producers and versions for development retrieval.',
  rows: results,
}, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (output !== await readFile(target, 'utf8')) throw new Error('4A source bindings are stale');
} else {
  await writeFile(target, output);
}
console.log(`Bound ${results.length} Roadmap 4A source versions from ${compilerCache.size} pinned modules.`);
