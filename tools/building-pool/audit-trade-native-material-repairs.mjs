import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createPack3RuntimeStage, meshPack3PhysicalAsset, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT }
  from '../../src/builder-assets/pack3-runtime.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { createManual14Layer } from '../../src/builder-assets/manual14-layer.mjs';
import { createPack5ConstructionLayer } from '../../src/pack5-integration/construction-layer.mjs';
import { Pack2LiveWorld, validatePack2Snapshot } from '../../src/pack2-world.mjs';
import { BLOCK, CHUNK_SIZE, VoxelWorld, collides } from '../../src/voxel.mjs';
import { buildCragwickNativeRepair, buildFenwillowNativeRepair, buildRedwashNativeRepair }
  from '../../src/building-pool/unified/trade-native-material-repairs.mjs';
import { buildCragwickPlayhouse, buildFenwillowBookshop, buildRedwashProvisionHouse }
  from '../../src/building-pool/unified/trade-culture-originals.mjs';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const key = at => at.join(',');
function mount(host) {
  host.manual14Layer = createManual14Layer(host);
  host.pack5Layer = createPack5ConstructionLayer(host, { upperRebuild: () => {} });
  host.manual14Collision = box => host.manual14Layer.collision(box);
  host.pack5Collision = box => host.pack5Layer.collidesPack5(box);
}

function replay(blueprint, turns) {
  const world = new Pack2LiveWorld(new VoxelWorld(179));
  mount(world);
  const { x: width, z: depth } = blueprint.extents;
  function orient([x, y, z], cell = 1) {
    switch (turns) {
      case 1: return [210 + depth - cell - z, 26 + y, 210 + x];
      case 2: return [210 + width - cell - x, 26 + y, 210 + depth - cell - z];
      case 3: return [210 + z, 26 + y, 210 + width - cell - x];
      default: return [210 + x, 26 + y, 210 + z];
    }
  }
  const nativeFloor = new Map(blueprint.nativeMaterialOverrides.map(({ at, asset }) => [key(at), asset]));
  const cached = new Map();
  const grouped = new Map();
  for (const { x, y, z, material, orientation = 0, physicalVariant: variant } of blueprint.voxels) {
    const local = [x, y, z];
    const at = orient(local);
    if (nativeFloor.has(key(local))) {
      assert.equal(nativeFloor.get(key(local)), 'live:wood');
      assert.ok(world.set(...at, BLOCK.WOOD));
      continue;
    }
    const yaw = material === 'pack2:013' ? 0 : (turns + orientation) % 4;
    const signature = key([material, yaw, variant]);
    if (!cached.has(signature)) cached.set(signature, resolveManualFivePackAsset(material, { orientation: yaw, variant }));
    const shape = cached.get(signature);
    if (!grouped.has(shape.sourcePack)) grouped.set(shape.sourcePack, []);
    grouped.get(shape.sourcePack).push({
      at, asset: material, numericId: shape.numericId, orientation: shape.orientation, variant: shape.variant,
    });
  }
  for (const row of grouped.get(2)) assert.ok(world.placePack2(...row.at, row.numericId, { rotation: row.orientation }));
  const furnishings = grouped.get(4);
  assert.equal(world.manual14Layer.placeMany(furnishings), furnishings.length);
  for (const row of grouped.get(5)) {
    const placed = world.pack5Layer.place(row.asset, row.at, row.orientation, row.variant);
    assert.equal(placed.ok, true, placed.reason);
  }

  const openings = blueprint.openings.filter(row => row.type === 'entrance');
  const panel = resolveManualFivePackAsset('pack2:020', { orientation: turns, state: { open: true } });
  const doorCells = openings.flatMap(({ x, y, z }) => [[x, y, z], [x, y + 1, z]].map(at => orient(at)));
  for (const at of doorCells) assert.ok(world.placePack2(...at, panel.numericId, { rotation: turns, open: true }));
  const baseline = world.save();
  const pack2 = world.pack2Snapshot();
  const manual = world.manual14Layer.snapshot();
  const pack5 = world.pack5Layer.snapshot();
  const next = validatePack2Snapshot(structuredClone(pack2), VoxelWorld.restore(structuredClone(baseline)));
  mount(next);
  next.manual14Layer.restore(structuredClone(manual));
  next.pack5Layer.restore(structuredClone(pack5));
  assert.deepEqual(next.save(), baseline);
  assert.deepEqual(next.pack2Snapshot(), pack2);
  assert.deepEqual(next.manual14Layer.snapshot(), manual);
  assert.deepEqual(next.pack5Layer.snapshot(), pack5);

  const occupied = new Set(blueprint.voxels.map(({ x, y, z }) => key([x, y, z])));
  const entrance = new Set(openings.map(({ x, y, z }) => key([x, y, z])));
  let openPositionChecks = 0;
  for (const { x, y, z, kind } of blueprint.voxels) {
    if (kind !== 'floor' || occupied.has(key([x, y + 1, z])) || occupied.has(key([x, y + 2, z]))) continue;
    const lateral = entrance.has(key([x, y + 1, z])) ? .6 : .5;
    const test = orient([x + lateral, y + 1, z + .5], 0);
    assert.equal(collides(next, ...test), false, `Blocked native standing position at ${x},${y + 1},${z}`);
    openPositionChecks++;
  }
  for (const at of doorCells) assert.ok(next.updatePack2State(...at, { ...next.getPack2State(...at), open: false }));
  for (const { x, y, z } of openings) {
    assert.equal(collides(next, ...orient([x + .6, y, z + .5], 0)), true);
  }
  for (const at of doorCells) assert.ok(next.updatePack2State(...at, { ...next.getPack2State(...at), open: true }));
  assert.deepEqual(next.pack2Snapshot(), pack2);

  return { turns, nativeFootingCells: nativeFloor.size, pack2Cells: pack2.cells.length, manual14Cells: manual.entries.length,
    pack5Instances: pack5.entries.length, openPositionChecks, preservedDoorPairs: openings.length,
    snapshotDigest: digest({ baseline, pack2, manual, pack5 }) };
}

function originalPreflight(blueprint) {
  const host = new Pack2LiveWorld(new VoxelWorld(179));
  const roof = blueprint.voxels.filter(cell => cell.material === 'pack3:023');
  const stage = createPack3RuntimeStage(host, { worldId: 'original-trade-cover-check' });
  const records = roof.map(({ x, y, z, material }) => ({ at: [210 + x, 26 + y, 210 + z], asset: material, orientation: 0 }));
  const perSection = new Map();
  for (const row of records) {
    const [x, y, z] = row.at;
    const section = key([Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE), runtimeSectionForY(y)]);
    const vertices = meshPack3PhysicalAsset(row.asset, row.orientation).vertexCount;
    perSection.set(section, (perSection.get(section) ?? 0) + vertices);
  }
  assert.throws(() => stage.placeMany(records), /physical chunk GPU budget exceeded/);
  assert.throws(() => stage.placeMany(records.map(row => ({ ...row, orientation: 1 }))), /rotations.*not certified/);
  assert.equal(stage.size(), 0);
  const masonry = resolveManualFivePackAsset('pack1:002', { orientation: 0 });
  const foundations = blueprint.voxels.filter(cell => cell.kind === 'foundation')
    .map(({ x, y, z, material }) => ({
      at: [210 + x, 26 + y, 210 + z], asset: material, numericId: masonry.numericId, orientation: masonry.orientation,
      variant: masonry.variant,
    }));
  const baseStage = createManual14Layer(host);
  assert.throws(() => baseStage.placeMany(foundations), /pre-save GPU chunk vertex budget exceeded/);
  assert.equal(baseStage.snapshot().entries.length, 0);
  return { shingleCells: records.length, shingleVertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
    highestShingleVertexCount: Math.max(...perSection.values()),
    overBudgetRoofSections: [...perSection.values()].filter(count => count > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT).length,
    originalMasonryFootings: foundations.length, roofPlacementsAfterRefusal: stage.size(),
    basePlacementsAfterRefusal: baseStage.snapshot().entries.length };
}

const rows = [];
for (const [original, repaired, expectedWalk] of [
  [buildFenwillowBookshop(), buildFenwillowNativeRepair(), 697],
  [buildRedwashProvisionHouse(), buildRedwashNativeRepair(), 355],
  [buildCragwickPlayhouse(), buildCragwickNativeRepair(), 673],
]) {
  const coordinates = blueprint => blueprint.voxels.map(({ x, y, z, kind }) => [x, y, z, kind]);
  assert.deepEqual(coordinates(repaired), coordinates(original));
  const rotations = [0, 1, 2, 3].map(turns => replay(repaired, turns));
  assert.ok(rotations.every(result => result.openPositionChecks === expectedWalk));
  const version = digest(repaired);
  rows.push({
    canonicalId: repaired.id, version, predecessorVersion: digest(original),
    replay: { version, rotations }, originalPreflight: originalPreflight(original),
  });
}
const report = { scope: 'Exact authored geometry in isolated native Pack2, Manual14 and Pack5 worlds at four rotations. Synthetic elevation, preserved physical assets and save sidecar replay.',
  rows };
const target = new URL('../../docs/building-pool/unified/qualification/trade-native-material-repairs.json', import.meta.url);
const contents = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(contents, await readFile(target, 'utf8'));
else await writeFile(target, contents);
for (const row of rows) console.log(`${row.canonicalId}: all four native rotations passed`);
