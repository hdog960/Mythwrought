import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createManual14Layer } from '../../src/builder-assets/manual14-layer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { reviewedAuthoredReceiptPins } from '../../src/civilization/reviewed-authored-source.mjs';
import { readReviewedAuthoredStage } from '../../src/civilization/reviewed-authored-terrain.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { createPack5ConstructionLayer } from '../../src/pack5-integration/construction-layer.mjs';
import { expandTerrainStorage, packTerrainStorage } from '../../src/terrain-save-runs.mjs';
import { worldKey } from '../../src/voxel.mjs';

const [wallPath, tradePath, ...extra] = process.argv.slice(2);
assert.ok(wallPath && !extra.length, 'Pass the regenerated Duneclasp wall and optionally the exact trade stage');
const compactWitness = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v319-duneclasp-compact-native.json', import.meta.url);
const readJSON = async path => JSON.parse(await readFile(path, 'utf8'));
const [wall, prior] = await Promise.all([readJSON(wallPath), readJSON(compactWitness)]);
const hash = raw => createHash('sha256').update(raw).digest('hex');
assert.deepEqual(wall.scope, prior.scope);
assert.equal(hash(wall.placement), prior.materialized.placementSha256);
const { stage: wallStage } = openVillagePlacementStage(wall.placement, prior.scope);
assert.deepEqual(wallStage.staged, wall.staged);

const { seed, generator } = prior.scope;
const assets = new URL('../../assets/civilization/negative88-authored/', import.meta.url);
const pins = reviewedAuthoredReceiptPins(seed, generator);
const cities = await Promise.all(['temperate', 'desert'].map(async (name, index) => {
  const { site, sha256 } = pins[index];
  const archive = await readFile(new URL(name + '.stage.json.gz', assets));
  const { paved: record } = JSON.parse(gunzipSync(archive));
  const stage = await readReviewedAuthoredStage({ seed, generator, site, record, sha256 });
  assert.ok(stage?.road?.length, 'The existing city must open through its original pinned road stage');
  return { site, sha256, stage };
}));

function ownerFootprint(stage) {
  const { base, pack2, manual14, pack5 } = stage.staged;
  const owners = {
    terrain: JSON.parse(base[0]).edits,
    pack2: pack2[0] === null ? [] : JSON.parse(pack2[0]).cells,
    manual14: manual14[0] === null ? [] : JSON.parse(manual14[0]).entries.map(({ at }) => at),
    pack5: pack5[0] === null ? [] : JSON.parse(pack5[0]).entries,
  };
  const bounds = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const rows of Object.values(owners)) for (const [x, , z] of rows) {
    bounds.minX = Math.min(bounds.minX, x);
    bounds.maxX = Math.max(bounds.maxX, x);
    bounds.minZ = Math.min(bounds.minZ, z);
    bounds.maxZ = Math.max(bounds.maxZ, z);
  }
  return { bounds, ownerCells: Object.fromEntries(Object.entries(owners).map(([owner, rows]) => [owner, rows.length])) };
}

function assertDisjoint(a, b) {
  assert.ok(a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ,
    'The original wall and an existing city share native owner space');
}
const wallFootprint = ownerFootprint(wallStage);
const cityFootprints = cities.map(({ site, sha256, stage }) => {
  assert.deepEqual(stage.staged.profile, wallStage.staged.profile);
  const footprint = ownerFootprint(stage);
  assertDisjoint(wallFootprint.bounds, footprint.bounds);
  return { site, sha256, ...footprint };
});
const baseAndJournal = wallStage.staged.base.slice(0, 2).map(raw => {
  const compressed = packTerrainStorage(raw);
  assert.equal(expandTerrainStorage(compressed), raw);
  return { logicalBytes: Buffer.byteLength(raw), storedBytes: Buffer.byteLength(compressed) };
});
assert.deepEqual(baseAndJournal, prior.baseAndJournal);

let tradeCompatibility;
if (tradePath) {
  const archived = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v321-duneclasp-trade-district-native.json', import.meta.url);
  const [trade, origin] = await Promise.all([readJSON(tradePath), readJSON(archived)]);
  const sha256 = origin.replay.stage.sha256;
  assert.deepEqual(trade.scope, prior.scope);
  const final = await readReviewedAuthoredStage({ ...prior.scope, record: trade.record, sha256 });
  assert.equal(final?.extension, 'duneclasp-trade-district');
  const tradeBuildings = origin.replay.buildings.map(({ id }) => id);
  assert.deepEqual(final.plots.slice(-tradeBuildings.length).map(({ canonicalId }) => canonicalId), tradeBuildings);
  const footprint = ownerFootprint(final);
  for (const city of cityFootprints) assertDisjoint(footprint.bounds, city.bounds);

  const terrain = new Map(), pack2 = [], manual = [], furniture = [];
  let manualFormat, furnitureFormat;
  for (const { staged } of [...cities.map(city => city.stage), final]) {
    assert.deepEqual(staged.profile, wallStage.staged.profile);
    for (const [x, y, z, id] of JSON.parse(staged.base[0]).edits) {
      const key = worldKey(x, y, z);
      assert.ok(!terrain.has(key), 'Two authored sources own the same terrain cell');
      terrain.set(key, id);
    }
    const details = JSON.parse(staged.manual14[0]), fixtures = JSON.parse(staged.pack5[0]);
    manualFormat ??= details.format;
    furnitureFormat ??= fixtures.format;
    assert.equal(details.format, manualFormat);
    assert.equal(fixtures.format, furnitureFormat);
    pack2.push(...JSON.parse(staged.pack2[0]).cells);
    manual.push(...details.entries);
    furniture.push(...fixtures.entries);
  }

  const authoredTerrain = Object.freeze({ seed, generator, get: (x, y, z) => terrain.get(worldKey(x, y, z)) });
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator), { authoredTerrain }), pack2);
  const manual14 = createManual14Layer(world);
  manual14.restore({ format: manualFormat, seed, entries: manual });
  world.manual14Layer = manual14;
  world.manual14Collision = manual14.collision;
  const pack5 = createPack5ConstructionLayer(world);
  pack5.restore({ format: furnitureFormat, seed, entries: furniture });
  assert.equal(world.pack2Snapshot().cells.length, pack2.length);
  assert.equal(manual14.snapshot().entries.length, manual.length);
  assert.equal(pack5.snapshot().entries.length, furniture.length);
  assert.deepEqual(world.save().edits, []);
  tradeCompatibility = { sha256, footprint, mergedNativeOwners: {
    terrain: terrain.size, pack2: pack2.length, manual14: manual.length, pack5: furniture.length,
  }, originalTerrainEditBudgetUnaffected: true };
}
console.log(JSON.stringify({ scope: prior.scope, placementSha256: hash(wall.placement),
  wallFootprint, cityFootprints, baseAndJournal, nonoverlappingNativeOwnerFootprints: true,
  ...(tradeCompatibility ? { tradeCompatibility } : {}) }, null, 2));
