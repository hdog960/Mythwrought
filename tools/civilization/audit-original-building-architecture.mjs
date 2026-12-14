import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { link, readFile, rm, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';

const [builder, output, offsetText = '0', limitText = '200', ...priorPaths] = process.argv.slice(2);
const offset = Number(offsetText), limit = Number(limitText);
assert.ok(builder && output && Number.isSafeInteger(offset) && offset >= 0 && Number.isSafeInteger(limit) && limit > 0 && limit <= 480,
  'Pass BUILDER OUTPUT OFFSET LIMIT and any prior architecture reports.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const fingerprintModules = [import.meta.url, new URL('./pinned-builder-sources.mjs', import.meta.url)];
const extractorSha256 = sha(JSON.stringify(await Promise.all(fingerprintModules.map(async url => sha(await readFile(new URL(url)))))));
const previous = new Map();
for (const path of priorPaths) {
  const bytes = await readFile(path);
  const report = JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
  if (report.schema !== 'mythwrought.original-building-architecture.v1' || report.builderHead !== builderHead ||
      report.builderTree !== builderTree || report.extractorSha256 !== extractorSha256) continue;
  for (const row of report.rows) {
    if (row.state !== 'classified') continue;
    if (previous.has(row.canonicalId)) assert.deepEqual(previous.get(row.canonicalId), row);
    previous.set(row.canonicalId, row);
  }
}

function* authoredCells(blueprint) {
  if (Array.isArray(blueprint.placements) || Array.isArray(blueprint.cells)) {
    for (const row of blueprint.placements ?? blueprint.cells)
      yield [row.at, row.asset, row.orientation ?? row.facing, row.role, row.variant ?? row.physicalVariant];
  } else if (Array.isArray(blueprint.voxels)) {
    for (const row of blueprint.voxels) yield [[row.x, row.y, row.z], row.material, row.orientation, row.kind, row.variant];
  } else if (Array.isArray(blueprint.modules)) {
    for (const module of blueprint.modules)
      for (const [x, y, z, material, authored] of module.cells) yield [[x, y, z], material, authored?.orientation, module.role, authored?.variant];
  } else throw Error('Unsupported original cell declaration');
}

const order = (a, b) => a < b ? -1 : Number(a > b);
const descriptors = (blueprint, keys) => Object.fromEntries(keys.filter(key => Array.isArray(blueprint[key]))
  .map(key => [key, blueprint[key].length]));
function classify(blueprint) {
  const materials = new Map(), roof = new Map(), classes = new Map(), footing = new Set(), fixtures = new Set();
  let authored = 0;
  for (const [at, material, orientation, role, variant] of authoredCells(blueprint)) {
    assert.ok(Array.isArray(at) && at.length === 3 && at.every(Number.isSafeInteger) && typeof material === 'string' && material.length,
      'Invalid original cell material or coordinate');
    authored++;
    materials.set(material, (materials.get(material) ?? 0) + 1);
    const pack = /^(pack[1-5]):/.exec(material)?.[1] ?? material.split(':')[0];
    classes.set(pack, (classes.get(pack) ?? 0) + 1);
    if (role === 'foundation') footing.add(at[0] + ',' + at[2]);
    if (pack === 'pack5' || role === 'furnishing' || role === 'fixture')
      fixtures.add(JSON.stringify([material, orientation ?? 'default', variant ?? null]));
    if (pack === 'pack3') {
      const asset = JSON.stringify([material, orientation ?? 'default']);
      roof.set(asset, (roof.get(asset) ?? 0) + 1);
    }
  }
  assert.ok(authored > 0, 'Original source has no authored cells');
  const portals = ['portals', 'openings'].flatMap(key => Array.isArray(blueprint[key]) ? blueprint[key] : []);
  const entrances = portals.filter(row => row.kind === 'entrance' || row.kind === 'door' || row.from === 'outside')
    .map(row => [row.kind ?? row.from, row.facing ?? row.orientation ?? null, row.width ?? null]);
  return { schema: blueprint.schema ?? 'original-modules', authoredCellRecords: authored,
    authoredFoundationColumns: footing.size, materials: [...materials].sort(([a], [b]) => order(a, b)),
    owners: [...classes].sort(([a], [b]) => order(a, b)), roofMaterials: [...roof].sort(([a], [b]) => order(a, b)),
    fixtures: [...fixtures].sort(order), entrances, anchors: descriptors(blueprint,
      ['rooms', 'spaces', 'routeTargets', 'walkable', 'navigation', 'features', 'portals', 'openings', 'dependencies']) };
}

const begun = performance.now(), cpu = process.cpuUsage();
const rows = [];
let geometryReads = 0, reused = 0;
const original = inherited.query();
for (const entry of original.slice(offset, offset + limit)) {
  const { canonicalId, category, biome, size, dimensions, sourceVersion } = entry;
  const source = sources.get(canonicalId);
  assert.equal(source.version, sourceVersion);
  const old = previous.get(canonicalId);
  if (old?.sourceVersion === sourceVersion && old.producer.blob === source.sourceBlob) {
    rows.push(old);
    reused++;
    continue;
  }
  const identity = { canonicalId, category, biome, size, dimensions, sourceVersion,
    producer: { path: source.sourcePath, blob: source.sourceBlob, export: source.sourceExport ?? null },
    inheritedCatalogClasses: entry.settlements ?? [] };
  try {
    geometryReads++;
    const { blueprint } = await readPinnedBlueprint(inherited, source);
    const architecture = classify(blueprint);
    const family = sha(JSON.stringify([architecture.schema, category, architecture.materials.map(([material]) => material),
      architecture.roofMaterials.map(([material]) => material), architecture.fixtures, architecture.entrances]));
    rows.push({ ...identity, state: 'classified', family, ...architecture });
  } catch (error) {
    rows.push({ ...identity, state: 'exception', reason: String(error.message).split('\n')[0] });
  }
}
const used = process.cpuUsage(cpu);
const report = { schema: 'mythwrought.original-building-architecture.v1', builderHead, builderTree, extractorSha256,
  originalVersions: original.length, nextOffset: offset + rows.length, inspected: rows.length, geometryReads, reused,
  families: new Set(rows.filter(row => row.state === 'classified').map(row => row.family)).size,
  authoredCellRecords: rows.reduce((total, row) => total + (row.authoredCellRecords ?? 0), 0),
  exceptions: rows.filter(row => row.state === 'exception').length, milliseconds: Math.round(performance.now() - begun),
  cpuMilliseconds: Math.round((used.user + used.system) / 1000), rows };
const temporary = output + '.' + process.pid + '.writing';
const body = JSON.stringify(report, null, 2) + '\n';
await writeFile(temporary, output.endsWith('.gz') ? gzipSync(body) : body, { flag: 'wx' });
try { await link(temporary, output); }
finally { await rm(temporary, { force: true }); }
console.log(JSON.stringify({ ...report, rows: undefined }));
