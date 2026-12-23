import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { PACK3_RUNTIME_FORMAT, PACK3_RUNTIME_LIMIT, createPack3RuntimeStage } from '../../src/builder-assets/pack3-runtime.mjs';
import { resolveAuthoredPack3Asset } from '../../src/builder-assets/pack3.mjs';
import { createManual14Layer, MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { CHUNK_SIZE, VoxelWorld } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, ...extra] = process.argv.slice(2);
assert.ok(builder && !extra.length, 'Supply the exact pinned Builder checkout');
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
assert.equal(builderHead, 'adcdef7351e4c18a0129c50624cad4f7889e828b');

const sha = raw => createHash('sha256').update(raw).digest('hex');
const wire = raw => ({ utf8: Buffer.byteLength(raw), codeUnits: raw.length, gzip: gzipSync(raw).length, sha256: sha(raw) });
const seed = 1775983142, worldId = 'seed-' + seed;
const ordered = (first, second, third) => (a, b) =>
  a.at[first] - b.at[first] || a.at[second] - b.at[second] || a.at[third] - b.at[third];
const key = (x, z) => x + ',' + z;

function densestWindow(columns, width) {
  const starts = new Set();
  for (const column of columns.keys()) {
    const [cx, cz] = column.split(',').map(Number);
    for (let dx = 0; dx < width; dx++) for (let dz = 0; dz < width; dz++) starts.add(key(cx - dx, cz - dz));
  }
  let maximum = 0;
  for (const start of starts) {
    const [cx, cz] = start.split(',').map(Number);
    let count = 0;
    for (let dx = 0; dx < width; dx++) for (let dz = 0; dz < width; dz++) count += columns.get(key(cx + dx, cz + dz)) ?? 0;
    maximum = Math.max(maximum, count);
  }
  return maximum;
}

function spatial(rows, offsetX = 0, offsetZ = 0) {
  const columns = new Map(), sections = new Map();
  for (const { at: [x, y, z] } of rows) {
    const column = key(Math.floor((x + offsetX) / CHUNK_SIZE), Math.floor((z + offsetZ) / CHUNK_SIZE));
    const section = column + ',' + runtimeSectionForY(y);
    columns.set(column, (columns.get(column) ?? 0) + 1);
    sections.set(section, (sections.get(section) ?? 0) + 1);
  }
  return { columns: columns.size, sections: sections.size, maxSection: Math.max(...sections.values()),
    max3x3: densestWindow(columns, 3), max5x5: densestWindow(columns, 5) };
}

function pack3Projection(entries, offset) {
  return JSON.stringify({ format: PACK3_RUNTIME_FORMAT, seed, worldId,
    entries: entries.map(row => ({ ...row, at: row.at.map((n, index) => n + offset[index]) })) });
}

const roof = [];
for (const [id, cells] of [['r1:stable:enchanted-forest:medium:003', 4648], ['r1:house:temperate:large:020', 5080]]) {
  const source = sources.get(id), blueprint = await inherited.inspectBlueprint(id, source.version);
  assert.equal(sha(JSON.stringify(blueprint)), source.version);
  const entries = blueprint.placements.filter(row => row.asset.startsWith('pack3:')).map(row => {
    const source = resolveAuthoredPack3Asset(row.asset, row.orientation === 'none' ? 'north' : row.orientation);
    return { at: row.at, asset: row.asset, orientation: source.yaw, ...(source.kind === 'roof-surface' && { authoredRoof: true }) };
  }).sort(ordered(0, 1, 2));
  assert.equal(entries.length, cells);
  assert.equal(new Set(entries.map(row => row.at.join(','))).size, cells);
  const local = pack3Projection(entries, [0, 0, 0]);
  const fourDigit = pack3Projection(entries, [1000, 10, -1000]);
  const fiveDigit = pack3Projection(entries, [10000, 10, -10000]);
  const runtime = createPack3RuntimeStage(new VoxelWorld(seed), { worldId, allowIndexed: true });
  const nativeRefusals = [];
  for (const raw of [local, fourDigit, fiveDigit]) {
    const expect = raw.length > 400000 ? 'Invalid physical overlay JSON' : 'Foreign or invalid physical overlay';
    assert.throws(() => runtime.restore(raw), error => error.message === expect);
    assert.equal(runtime.size(), 0);
    nativeRefusals.push(expect);
  }
  // Translations mod one chunk enumerate distinct X/Z bucket alignments.
  const max3x3 = [], max5x5 = [];
  for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
    const sample = spatial(entries, x, z);
    max3x3.push(sample.max3x3);
    max5x5.push(sample.max5x5);
  }
  roof.push({ id, version: source.version, sourceBlob: source.sourceBlob, cells, local: wire(local),
    fourDigitOffset: wire(fourDigit), fiveDigitOffset: wire(fiveDigit), nativeRefusals,
    localSpatial: spatial(entries), acrossHorizontalAlignments: {
      count: max5x5.length, max3x3Range: [Math.min(...max3x3), Math.max(...max3x3)],
      max5x5Range: [Math.min(...max5x5), Math.max(...max5x5)],
    } });
}

const settlements = await Promise.all([
  ['ordinary-sunford-city-v1188-native-construction-and-paving.json.gz',
    '1c863e7252a15a6b12a6fbf79d53e5ac6b8936642387b0d4a0c2bd05c5519350'],
  ['ordinary-second-desert-town-v1108-native-stages.json.gz',
    '6dd11b16235c4e902f6bf45274f871afb1081cfce2f9ab077a2d469c6bcd5f9e'],
].map(async ([archive, pavingSha256]) => {
  const bytes = await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-14/' + archive, import.meta.url));
  const { paving } = JSON.parse(gunzipSync(bytes));
  assert.equal(sha(paving), pavingSha256);
  const scope = villagePlacementStageScope(paving);
  assert.equal(scope.seed, seed);
  assert.equal(scope.generator, 'mythwrought-world-ascension-v56');
  const { stage } = openVillagePlacementStage(paving, scope), [primary, previousGood] = stage.staged.manual14;
  const document = JSON.parse(primary);
  return { archive, pavingSha256, scope, primary: wire(primary), previousGood: previousGood && wire(previousGood), document };
}));

const combined = settlements.flatMap(({ document }) => document.entries).sort(ordered(1, 2, 0));
assert.equal(combined.length, 2135);
assert.equal(new Set(combined.map(row => row.at.join(','))).size, combined.length);
const combinedDocument = { ...settlements[0].document, entries: combined };
const manual = createManual14Layer(new VoxelWorld(seed));
const manualRefusal = 'Foreign, damaged or oversized manual 1/4 sidecar';
assert.throws(() => manual.restore(combinedDocument), error => error.message === manualRefusal);
assert.equal(manual.size(), 0);

console.log(JSON.stringify({ builderHead, builderTree, roofProjectionSeed: seed,
  roofCoordinateOffsets: [[0, 0, 0], [1000, 10, -1000], [10000, 10, -10000]],
  limits: { pack3WholeSeedCells: PACK3_RUNTIME_LIMIT, pack3CodeUnits: 400000,
    manual14WholeSeedCells: MANUAL14_MAX_CELLS, manual14CodeUnits: 500000 },
  roof, manual14: {
    stages: settlements.map(({ document, ...stage }) => ({ ...stage, cells: document.entries.length, spatial: spatial(document.entries) })),
    combined: { cells: combined.length, wire: wire(JSON.stringify(combinedDocument)), spatial: spatial(combined), nativeRefusal: manualRefusal },
  },
}, null, 2));
