import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const docs = new URL('docs/building-pool/unified/', root);
const read = async name => JSON.parse(await readFile(new URL(name, docs)));
const ledger = await read('ownership-ledger.json');
const recovered = new Map((await read('recovered-state-knowledge.json')).rows
  .map(row => [row.canonicalId, row]));
const allocations = { '3a': 345, '4a': 315 };
const allocation = process.argv.find(argument => argument.startsWith('--allocation='))?.slice(13) ?? '4a';
if (!Object.hasOwn(allocations, allocation)) throw new Error(`Unsupported allocation ${allocation}`);
const lane = 'roadmap-' + allocation;
const target = new URL(`bound-${lane}.json`, docs);
const manifest = await read('inherited-source-manifest.json');
const imported = new Map(manifest.files.map(([path, blob, ref]) =>
  [path, { blob, ref: manifest.references[ref].head }]));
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
      .filter(key => /^(build|create)/.test(key) && typeof module[key] === 'function' && module[key].length > 0);
    if (builders.length !== 1) throw new Error(`No unique single-design producer at ${path}`);
    const [sourceExport] = builders;
    compilerCache.set(path, { sourceExport, build: module[sourceExport], sourceBlob: actualBlob });
  }
  const producer = compilerCache.get(path);
  if (blob && blob !== producer.sourceBlob) throw new Error(`Competing source versions at ${path}`);
  return producer;
}

for (const [slot, canonicalId, , disposition, , pointer] of ledger.rows) {
  if (!slot.startsWith(lane + '/')) continue;
  if (!pointer || !['source-reported', 'provisional'].includes(disposition)) {
    throw new Error(`Source binding requires resolved source evidence for ${canonicalId}`);
  }
  const [evidencePath, evidenceBlob, evidenceRef] = pointer;
  let sourcePath = evidencePath;
  let claimedBlob = evidenceBlob;
  let sourceRef = evidenceRef;
  if (evidencePath === 'src/building-pool/roadmap-3a/m1-coverage-specs.mjs') {
    const evidence = imported.get(evidencePath);
    if (!evidence || (evidenceBlob && evidence.blob !== evidenceBlob)) {
      throw new Error(`Coverage evidence version mismatch at ${evidencePath}`);
    }
    sourcePath = 'src/building-pool/roadmap-3a/m1-coverage-workshops.mjs';
    ({ blob: claimedBlob, ref: sourceRef } = imported.get(sourcePath));
  }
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
  if (allocation === '3a') {
    args = build.length === 3 ? [category, biome, size] :
      build.length === 2 ? [biome, size] : [category];
  } else if (sourceExport === 'buildM1') args = [category, biome, size];
  else if (sourceExport === 'buildM2Exemplar' || sourceExport === 'buildM2Additional') args = [category];
  const blueprint = build(...(args ?? [canonicalId]));
  const count = blueprint.cells?.length ??
    blueprint.modules?.reduce((total, module) => total + module.cells.length, 0);
  const dimensions = blueprint.bounds ?? [
    blueprint.envelope?.width, blueprint.envelope?.height, blueprint.envelope?.depth,
  ];
  const legacyAlias = allocation === '3a' &&
    blueprint.id?.replace(/^r3a?:/, 'r3:') === canonicalId.replace(/^r3a?:/, 'r3:');
  if ((blueprint.id !== canonicalId && !legacyAlias) ||
      !count || !dimensions.every(Number.isSafeInteger)) {
    throw new Error(`Incorrect compiled blueprint ${blueprint.id} for ${canonicalId} from ${sourcePath}`);
  }
  results.push({
    slot, canonicalId, sourcePath, sourceRef, sourceBlob, sourceExport,
    ...(blueprint.id !== canonicalId ? { producerId: blueprint.id } : {}),
    ...(sourcePath !== evidencePath ? { evidencePath, evidenceBlob } : {}),
    ...(args ? { sourceSelection: 'args', sourceArguments: args } : {}),
    title: blueprint.title ?? blueprint.name ?? blueprint.architecture?.name ?? null,
    dimensions,
    placements: count,
    navigation: blueprint.navigation?.length ?? blueprint.navigation?.nodes?.length ?? null,
    rooms: blueprint.spaces?.length ?? null,
    version: createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'),
  });
}

if (results.length !== allocations[allocation] ||
    new Set(results.map(row => row.canonicalId)).size !== results.length) {
  throw new Error(`Incomplete or overlapping ${lane} source bindings`);
}
const output = JSON.stringify({
  schema: `mythwrought.unified-${lane}-sources.v1`,
  scope: `Original ${allocation.toUpperCase()} geometry producers and versions for development retrieval.`,
  rows: results,
}, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (output !== await readFile(target, 'utf8')) throw new Error(`${lane} source bindings are stale`);
} else {
  await writeFile(target, output);
}
console.log(`Bound ${results.length} ${lane} source versions from ${compilerCache.size} pinned modules.`);
