import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { isMainThread, parentPort, workerData, Worker } from 'node:worker_threads';

const root = new URL('../../', import.meta.url);
const docs = new URL('docs/building-pool/', root);
const read = async path => JSON.parse(await readFile(new URL(path, docs)));
const slots = 'roadmap-3b/';
const legacyPath = 'src/building-pool/roadmap-3b/legacy-watchtowers.mjs';
const legacyEvidence = 'roadmap-3b/M0_WATCHTOWER_IMPORT.json';
const industryCensus = 'builder-a/session44-3b-m2-industry-census.json';
const correctedIndustryId = 'r3:lumberyard:snow:large:3';

async function bindProducer({ sourcePath, sourceBlob, sourceRef, entries }) {
  const url = new URL(sourcePath, root);
  const source = await readFile(url);
  const actualBlob = createHash('sha1').update(`blob ${source.length}\0`).update(source).digest('hex');
  if (actualBlob !== sourceBlob) throw new Error(`Source pin differs at ${sourcePath}`);
  const module = await import(url);
  const factory = Object.keys(module).find(name => /^create.*Blueprint$/.test(name));
  const idFactory = Object.keys(module).find(name => /^getBuilder3Session13CityWall$/.test(name));
  const cohort = Object.keys(module).filter(name => /^get/.test(name) && typeof module[name] === 'function' &&
    module[name].length === 0);
  if (!factory && !idFactory && cohort.length !== 1) {
    throw new Error(`No unique fortification producer at ${sourcePath}`);
  }

  const sourceExport = factory ?? idFactory ?? cohort[0];
  const produce = module[sourceExport];
  const compiled = factory || idFactory ? null : new Map(produce().map(blueprint => [blueprint.id, blueprint]));
  return entries.map(({ slot, canonicalId, expectedCells, predecessor }) => {
    const [, type, biome, size, variant] = slot.split('/');
    const sourceArguments = factory ?
      (sourcePath === legacyPath ? [biome, size] : [type, biome, size, Number(variant)]) : undefined;
    const blueprint = compiled?.get(canonicalId) ?? (factory ? produce(...sourceArguments) :
      idFactory ? produce(canonicalId) : null);
    const envelope = blueprint?.envelope;
    const dimensions = [envelope?.width, envelope?.height, envelope?.depth];
    const placements = blueprint?.modules.reduce((total, group) => total + group.cells.length, 0);
    if (blueprint?.id !== canonicalId || !dimensions.every(n => Number.isSafeInteger(n) && n > 0) ||
        !placements || (expectedCells !== undefined && placements !== expectedCells)) {
      throw new Error(`Compiled ${canonicalId} differs from its source record at ${sourcePath}`);
    }
    return {
      slot, canonicalId, sourcePath, sourceBlob, sourceRef, sourceExport,
      ...predecessor,
      sourceSelection: factory ? 'args' : idFactory ? 'id' : 'cohort',
      ...(sourceArguments ? { sourceArguments } : {}),
      title: blueprint.title ?? blueprint.architecture?.name ?? blueprint.architecture?.kind ?? null,
      dimensions, placements, rooms: blueprint.spaces.length, navigation: blueprint.navigation.nodes.length,
      version: createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'),
    };
  });
}

if (!isMainThread) {
  parentPort.postMessage(await bindProducer(workerData));
} else {
  const ledger = await read('unified/ownership-ledger.json');
  const manifest = await read('unified/inherited-source-manifest.json');
  const imported = new Map(manifest.files.map(([path, blob, ref]) =>
    [path, { blob, ref: manifest.references[ref].head }]));
  const byBlob = new Map();
  for (const [path, { blob }] of imported) {
    if (!path.startsWith('src/building-pool/') || !path.endsWith('.mjs')) continue;
    if (byBlob.has(blob)) byBlob.set(blob, null);
    else byBlob.set(blob, path);
  }
  const originalEvidence = new Map();
  const jobs = new Map();
  const open = [];
  for (const [slot, canonicalId, , status, evidence, pointer] of ledger.rows) {
    if (!slot.startsWith(slots)) continue;
    const disposition = evidence[0].startsWith('unified/authored-') ? 'unresolved' : status;
    if (!['source-reported', 'provisional'].includes(disposition)) {
      open.push({ slot, canonicalId, disposition });
      continue;
    }
    const [evidenceFile, collection, index] = evidence;
    if (!originalEvidence.has(evidenceFile)) originalEvidence.set(evidenceFile, await read(evidenceFile));
    const historical = originalEvidence.get(evidenceFile)?.[collection]?.[index];
    const claimed = historical?.source;
    let expectedCells = claimed?.path || claimed?.module ? claimed.cells : undefined;
    let sourcePath = pointer?.[0] ?? byBlob.get(claimed?.blob);
    if (!sourcePath && canonicalId.startsWith('r3:watchtower:')) {
      if (!originalEvidence.has(legacyEvidence)) originalEvidence.set(legacyEvidence, await read(legacyEvidence));
      const witness = originalEvidence.get(legacyEvidence);
      if (historical?.evidence === imported.get('docs/building-pool/' + legacyEvidence)?.blob &&
          witness.designs.some(design => design.id === canonicalId)) {
        sourcePath = witness.module;
      }
    }
    const historicalPin = imported.get(sourcePath);
    if (!historicalPin || (pointer?.[1] && historicalPin.blob !== pointer[1])) {
      throw new Error(`No matching producer pin for ${canonicalId}`);
    }
    let predecessor;
    if (canonicalId === correctedIndustryId) {
      const census = await read(industryCensus);
      const witness = census.rows.find(item => item.id === canonicalId);
      const censusPath = 'docs/building-pool/' + industryCensus;
      const censusPin = imported.get(censusPath);
      const censusSource = await readFile(new URL(censusPath, root));
      const censusBlob = createHash('sha1').update(`blob ${censusSource.length}\0`).update(censusSource).digest('hex');
      if (sourcePath !== 'src/building-pool/roadmap-3b/m2-hinterland.mjs' ||
          witness?.source !== 'm2-variant3-second' || witness.cells !== 10406 || censusBlob !== censusPin?.blob ||
          census.blobs[witness.source] !== imported.get(`src/building-pool/roadmap-3b/${witness.source}.mjs`)?.blob) {
        throw new Error(`Incorrect published producer witness for ${canonicalId}`);
      }
      predecessor = { evidencePath: sourcePath, evidenceBlob: historicalPin.blob,
        sourceWitness: { path: censusPath, blob: censusBlob, ref: censusPin.ref } };
      sourcePath = `src/building-pool/roadmap-3b/${witness.source}.mjs`;
      expectedCells = witness.cells;
    }
    const pin = imported.get(sourcePath);
    if (!pin) throw new Error(`No producer pin for ${canonicalId}`);
    if (!jobs.has(sourcePath)) {
      jobs.set(sourcePath, { sourcePath, sourceBlob: pin.blob, sourceRef: pin.ref, entries: [] });
    }
    jobs.get(sourcePath).entries.push({ slot, canonicalId, expectedCells, predecessor });
  }

  const queue = [...jobs.values()].sort((a, b) =>
    Number(a.sourcePath.includes('city-wall')) - Number(b.sourcePath.includes('city-wall')));
  const rows = [];
  const errors = [];
  async function runJobs() {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const worker = new Worker(new URL(import.meta.url), { workerData: job });
      const results = await new Promise((resolve, reject) => {
        worker.once('message', resolve);
        worker.once('error', reject);
        worker.once('exit', status => {
          if (status) reject(new Error(`Producer worker exited ${status} for ${job.sourcePath}`));
        });
      }).catch(error => {
        errors.push(`${job.sourcePath}: ${error.message}`);
        process.stderr.write(errors.at(-1) + '\n');
        return [];
      });
      rows.push(...results);
      if (rows.length % 25 < results.length) process.stderr.write(`Bound ${rows.length} Roadmap 3B sources\n`);
    }
  }
  await Promise.all(Array.from({ length: 4 }, runJobs));
  if (errors.length) throw new Error(`${errors.length} Roadmap 3B producer checks failed`);

  const output = {
    schema: 'mythwrought.unified-roadmap-3b-sources.v1',
    scope: 'Pinned industry and fortification geometry for development retrieval.',
    rows: rows.sort((a, b) => a.slot < b.slot ? -1 : 1),
    open,
  };
  if (rows.length + open.length !== 360 || new Set(rows.map(row => row.canonicalId)).size !== rows.length) {
    throw new Error('Roadmap 3B binding coverage is incomplete or overlapping');
  }
  const target = new URL('unified/bound-roadmap-3b.json', docs);
  const contents = JSON.stringify(output, null, 2) + '\n';
  if (process.argv.includes('--check')) {
    if (contents !== await readFile(target, 'utf8')) throw new Error('Roadmap 3B source index is stale');
  } else {
    await writeFile(target, contents);
  }
  console.log(`Bound ${rows.length} of 360 Roadmap 3B slots across ${jobs.size} pinned producer modules.`);
}
