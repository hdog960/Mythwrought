import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { orientedParts, rotateCellOffset } from '../../src/block-packs/pack-5/fixture.mjs';
import { villagePlacementSaveKeys } from '../../src/civilization/placement-save-repair.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { resolvePack5BuilderAsset } from '../../src/pack5-integration/catalog.mjs';
import { MAX_IMPORT_BYTES, readWorldJournalRaw, saveFingerprint } from '../../src/persistence.mjs';
import { expandTerrainDelta, expandTerrainStorage, MAX_TERRAIN_RUN_ROWS, packTerrainDelta, packTerrainRuns,
  packTerrainStorage } from '../../src/terrain-save-runs.mjs';

const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const projectionFile = 'manual14-city-town-storage-control.json.gz';
const projectionSha256 = 'aaca350c72ebc3b5c6ebb35809424b55e890905c6280f74af72925f404d53dd8';
const sha = value => createHash('sha256').update(value).digest('hex');
const hashJson = value => sha(JSON.stringify(value));
const seed = 1775983142;
const generator = 'mythwrought-world-ascension-v56';
const ownerKeys = { base: 'edits', pack2: 'cells', manual14: 'entries', pack3: 'entries', pack5: 'entries' };
const coords = row => Array.isArray(row) ? row.slice(0, 3) : row.at;
const key = row => coords(row).join(',');
const plus = (at, offset) => at.map((value, index) => value + offset[index]);

function rowsRead(image, owner) {
  if (!Object.hasOwn(image, owner)) return undefined;
  const raw = image[owner][0];
  if (raw === null) return [];
  const document = JSON.parse(raw);
  assert.equal(document.seed, seed);
  if (['base', 'pack2', 'pack5'].includes(owner)) assert.equal(readWorldJournalRaw(image[owner][1], seed), raw);
  const rows = document[ownerKeys[owner]];
  assert.ok(Array.isArray(rows));
  assert.equal(new Set(rows.map(key)).size, rows.length);
  return rows;
}

function diffRows(previous, next) {
  if (previous === undefined || next === undefined) {
    assert.strictEqual(previous, next, 'An unobserved owner cannot claim an authored empty image');
    return { observed: false };
  }
  const untouched = new Map(previous.map(row => [key(row), row]));
  const additions = [];
  const changes = [];
  for (const row of next) {
    const id = key(row);
    const before = untouched.get(id);
    if (before === undefined) additions.push(row);
    else if (JSON.stringify(before) !== JSON.stringify(row)) changes.push({ before, after: row });
    untouched.delete(id);
  }
  const removals = [...untouched.values()];
  return { observed: true, before: previous.length, after: next.length,
    added: additions.length, changed: changes.length, removed: removals.length,
    deltaSha256: hashJson({ additions, changes, removals }) };
}

function addFootprint(footprint, [x, , z]) {
  footprint.columns.add(x + ',' + z);
  footprint.bounds[0] = Math.min(footprint.bounds[0], x);
  footprint.bounds[1] = Math.min(footprint.bounds[1], z);
  footprint.bounds[2] = Math.max(footprint.bounds[2], x);
  footprint.bounds[3] = Math.max(footprint.bounds[3], z);
}

function measureFootprint(images) {
  const footprint = { columns: new Set(), bounds: [Infinity, Infinity, -Infinity, -Infinity] };
  const byOwner = {};
  for (const [owner, rows] of Object.entries(images)) {
    if (!rows) continue;
    const measured = { columns: new Set(), bounds: [Infinity, Infinity, -Infinity, -Infinity] };
    const include = at => {
      addFootprint(footprint, at);
      addFootprint(measured, at);
    };
    for (const row of rows) {
      const at = coords(row);
      include(at);
      if (owner === 'manual14') {
        const shape = resolveManualFivePackAsset(row.asset, row);
        for (const offset of shape.supportOffsets) include(plus(at, offset));
        if (row.supportAt) include(row.supportAt);
      } else if (owner === 'pack5') {
        const { descriptor } = resolvePack5BuilderAsset(row[3], row[5] ?? null);
        for (const part of orientedParts(descriptor, row[4])) include(plus(at, part.cell));
        if (descriptor.attachment === 'wall') include(plus(at, rotateCellOffset([0, 0, -1], row[4])));
      }
    }
    byOwner[owner] = { columns: measured.columns.size, bounds: measured.bounds };
  }
  return { ...footprint, byOwner };
}

async function readSite(saved) {
  const archive = await readFile(new URL(saved.archive, evidence));
  assert.equal(sha(archive), saved.archiveSha256);
  const { placement, paving } = JSON.parse(gunzipSync(archive));
  const scope = villagePlacementStageScope(paving);
  assert.deepEqual([scope, sha(placement), sha(paving)], [saved.scope, saved.placementSha256, saved.pavingSha256]);
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
  const built = openVillagePlacementStage(placement, scope).stage;
  const roads = openVillagePlacementStage(paving, scope).stage;
  assert.deepEqual(built.staged, roads.before);
  assert.deepEqual([scope.seed, scope.generator, roads.plots.length, hashJson(built.staged)],
    [seed, generator, saved.plots, saved.separateEntryHistorySha256]);
  assert.deepEqual([hashJson(roads.before.base), hashJson(roads.staged.base), hashJson(roads.staged.pack2),
    sha(roads.staged.manual14[0]), sha(roads.staged.manual14[1])],
  [saved.separateTerrainHistory.beforeBaseSha256, saved.separateTerrainHistory.afterBaseSha256, saved.separateTerrainHistory.afterPack2Sha256,
    saved.primarySha256, saved.previousGoodSha256]);
  assert.deepEqual([built.before.profile, built.staged.profile], [roads.staged.profile, roads.staged.profile]);
  const [profile] = roads.staged.profile.map(value => JSON.parse(value));
  assert.equal(saveFingerprint(profile.raw), profile.checksum);
  assert.deepEqual(JSON.parse(profile.raw), { kind: 'mythwrought-generation-profile', version: 1, generator, seed });

  const snapshots = [built.before, built.staged, roads.staged];
  const images = snapshots.map(image => Object.fromEntries(Object.keys(ownerKeys).map(owner => [owner, rowsRead(image, owner)])));
  const [before, placed, paved] = images;
  assert.ok(Object.values(before).every(rows => rows === undefined || rows.length === 0));
  assert.deepEqual(paved.manual14, saved.entries);
  const owners = Object.fromEntries(Object.keys(ownerKeys).map(owner => [owner, {
    placement: diffRows(before[owner], placed[owner]), paving: diffRows(placed[owner], paved[owner]),
    full: diffRows(before[owner], paved[owner]), primaryHashes: snapshots.map(image => {
      const raw = image[owner]?.[0];
      return raw ? sha(raw) : null;
    }), historyHashes: snapshots.map(image => image[owner] ? hashJson(image[owner]) : null),
  }]));
  for (const phases of Object.values(owners)) for (const name of ['placement', 'paving']) {
    const delta = phases[name];
    if (delta.observed) assert.deepEqual([delta.changed, delta.removed], [0, 0]);
  }
  const signedRoad = new Map(roads.road.map(({ at, state }) => [at.join(','), state]));
  assert.deepEqual([signedRoad.size, owners.base.paving.added, owners.pack2.paving.added],
    [roads.road.length, roads.road.length, roads.road.length]);
  assert.equal(paved.pack2.filter(row => JSON.stringify(signedRoad.get(key(row))) === JSON.stringify(row[4])).length, signedRoad.size);
  assert.ok(placed.pack2.every(row => !signedRoad.has(key(row))));
  const terrain = {};
  for (const [phase, from, to] of [['placement', 0, 1], ['paving', 1, 2], ['full', 0, 2]]) {
    const fromRaw = snapshots[from].base[0];
    const toRaw = snapshots[to].base[0];
    const runs = packTerrainRuns(toRaw);
    const delta = packTerrainDelta(fromRaw, toRaw, runs);
    assert.equal(expandTerrainDelta(fromRaw, delta), toRaw);
    if (phase === 'paving') {
      assert.equal(delta.delta.length, signedRoad.size);
      assert.ok(delta.delta.every(row => row[3] === 0 && signedRoad.has(key(row))));
    }
    terrain[phase] = { rows: delta.delta.length, deltaSha256: hashJson(delta), runs: runs.runs.length,
      packedRunsSha256: hashJson(runs), rawBytes: Buffer.byteLength(toRaw) };
  }
  const physical = measureFootprint(paved);
  return { before: built.before, footprints: physical, rows: paved, placementTerrain: placed.base,
    report: { name: saved.name, scope, archive: saved.archive, archiveSha256: saved.archiveSha256,
      placementSha256: saved.placementSha256, pavedSha256: saved.pavingSha256, plots: roads.plots, roadCells: roads.road.length,
      exactBeforeImageSha256: hashJson(built.before), exactPlacementAfterImageSha256: hashJson(built.staged),
      exactRoadAfterImageSha256: hashJson(roads.staged), owners, terrain, exactRoadPack2StatesAndBaseAir: true,
      footprint: { bounds: physical.bounds, columns: physical.columns.size, byOwner: physical.byOwner } },
    source: { site: scope.site, placement, placementSha256: saved.placementSha256, paved: paving,
      roadSha256: saved.pavingSha256, record: paving, sha256: saved.pavingSha256 } };
}

function measureProjectedTerrainSlots(city, town) {
  // The positive X gap proves the original sorted Town rows all precede City rows.
  const final = JSON.stringify({ schema: 1, seed, edits: [...town.rows.base, ...city.rows.base] });
  const backup = JSON.stringify({ schema: 1, seed, edits: [...town.placementTerrain, ...city.placementTerrain] });
  const journal = JSON.stringify({ version: 1, seed, checksum: saveFingerprint(final), raw: final });
  assert.equal(readWorldJournalRaw(journal, seed), final);
  const logical = [final, journal, backup];
  const compact = logical.map(packTerrainStorage);
  assert.deepEqual(compact.map(expandTerrainStorage), logical);
  assert.ok(final.length <= MAX_IMPORT_BYTES);
  const keys = villagePlacementSaveKeys(seed).base;
  const bytes = values => values.reduce((total, raw, index) => total + 2 * (keys[index].length + raw.length), 0);
  const quota = 10 * 1024 * 1024;
  assert.equal(packTerrainRuns(final).runs.length,
    city.report.terrain.full.runs + town.report.terrain.full.runs);
  return { schema1Rows: city.rows.base.length + town.rows.base.length, schema1RowCap: MAX_TERRAIN_RUN_ROWS,
    logicalPrimaryCodeUnits: final.length, importCodeUnitCap: MAX_IMPORT_BYTES,
    logicalPrimarySha256: sha(final), logicalSlotCodeUnits: logical.map(raw => raw.length),
    compactSlotCodeUnits: compact.map(raw => raw.length),
    uncompressedChromiumChargeBytes: bytes(logical), compactChromiumChargeBytes: bytes(compact),
    chromiumPerStorageAreaLimitBytes: quota, compactTerrainOnlyHeadroomBytes: quota - bytes(compact),
    source: 'https://chromium.googlesource.com/chromium/src/+/HEAD/third_party/blink/public/mojom/dom_storage/storage_area.mojom',
    stringAccounting: 'https://chromium.googlesource.com/chromium/src/+/refs/heads/main/third_party/blink/renderer/modules/storage/storage_area_map.cc',
    scope: 'Analytical estimate for base primary, journal and previous-good only, including these keys and excluding all other origin storage',
    stagedOrSaved: false, browserQuotaMeasured: false };
}

export async function openManual14CityTownReceipts() {
  const raw = await readFile(new URL(projectionFile, evidence));
  assert.equal(sha(raw), projectionSha256);
  const projection = JSON.parse(gunzipSync(raw));
  assert.deepEqual([projection.sameSeed, projection.generator, projection.originalShapeCount, projection.disjointCoordinates],
    [seed, generator, 2135, true]);
  const [city, town] = await Promise.all(projection.sites.map(readSite));
  assert.notEqual(city.report.scope.site, town.report.scope.site);
  for (const owner of ['base', 'profile', 'pack2', 'manual14', 'pack5']) assert.deepEqual(city.before[owner], town.before[owner]);
  assert.deepEqual(city.before.pack3, [null, null]);
  assert.ok(!Object.hasOwn(town.before, 'pack3'));
  const sharedColumns = [...city.footprints.columns].filter(column => town.footprints.columns.has(column));
  assert.deepEqual(sharedColumns, []);
  const [cityMinX] = city.footprints.bounds;
  const [, , townMaxX] = town.footprints.bounds;
  const disjointXGap = cityMinX - townMaxX - 1;
  assert.ok(disjointXGap > 0, 'Unexpected physical owner overlap in the two historical sites');
  const total = Object.fromEntries(Object.keys(ownerKeys).map(owner => [owner,
    (city.rows[owner]?.length ?? 0) + (town.rows[owner]?.length ?? 0)]));
  assert.deepEqual(total, { base: 236850, pack2: 3881, manual14: 2135, pack3: 583, pack5: 1048 });
  const profileSha256 = hashJson(city.before.profile);
  return { sources: [city.source, town.source], before: [city.before, town.before], report: {
    scope: 'Read-only comparison of both exact placement and road chains on their untouched shared seed',
    seed, generator, projectionFile, projectionSha256, profileSha256, sharedObservedBeforeOwners: ['base', 'profile', 'pack2', 'manual14', 'pack5'],
    pack3Before: { city: 'explicit empty', town: 'unobserved in the signed receipt' }, physicalXGapColumns: disjointXGap,
    sharedPhysicalColumns: sharedColumns.length, totalFinalOwnerRows: total,
    terrainSlotProjection: measureProjectedTerrainSlots(city, town),
    originalReceiptsFlattened: false, combinedWorldMounted: false, productionQualified: false,
    cases: [city.report, town.report] } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [output, ...extra] = process.argv.slice(2);
  assert.ok(output && !extra.length, 'Pass one fresh output JSON path');
  const start = performance.now();
  const { report } = await openManual14CityTownReceipts();
  const text = JSON.stringify({ ...report, elapsedMilliseconds: Math.round(performance.now() - start) }, null, 2) + '\n';
  await writeFile(output, text, { flag: 'wx' });
  console.log(JSON.stringify({ sha256: sha(text), total: report.totalFinalOwnerRows, physicalXGapColumns: report.physicalXGapColumns }));
}
