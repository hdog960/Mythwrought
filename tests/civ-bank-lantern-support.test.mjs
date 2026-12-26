import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createManual14Layer } from '../src/builder-assets/manual14-layer.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { bankLanternSupport, bankStructuralChoices, requiresBankLanternSupport } from '../src/civilization/bank-lantern-support.mjs';
import { bankSource, prepareBankDoors, readBankFixtures } from '../src/civilization/bank-source.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { placeVillageTrade, tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { createPack5ConstructionLayer } from '../src/pack5-integration/construction-layer.mjs';
import { BLOCK, VoxelWorld } from '../src/voxel.mjs';

const lantern = resolveManualFivePackAsset('pack4:035', { orientation: 0 });
const sha = raw => createHash('sha256').update(raw).digest('hex');
const read = (directory, file) => JSON.parse(readFileSync(resolve(directory, file)));
const inventory = process.env.BANK_LANTERN_ORIGINALS;
const proof = process.env.BANK_PROOF;

function verifyPhysicalSupport([x, y, z], [sx, sy, sz]) {
  assert.deepEqual([sx, sy, sz], [x, y - 1, z]);
  // Isolate the mount in natural air. Use real voxel and Manual 1/4 owners.
  const world = new VoxelWorld(10), layer = createManual14Layer(world);
  const offset = 17 - y, lamp = [x, y + offset, z], support = [sx, sy + offset, sz];
  const row = { asset: 'pack4:035', numericId: lantern.numericId, at: lamp, orientation: 0 };
  assert.equal(world.get(...lamp), BLOCK.AIR);
  assert.equal(world.get(...support), BLOCK.AIR);
  assert.throws(() => layer.placeMany([row]), /Missing certified structural mount/);
  assert.equal(layer.size(), 0);
  assert(world.set(...support, BLOCK.WOOD));
  assert.equal(layer.placeMany([row]), 1);
  assert.deepEqual(layer.get(lamp).supports, [support]);
  assert.equal(layer.supportsLegacyCell(support), true);
  const saved = world.save(), entries = layer.snapshot();
  assert.deepEqual(saved.edits, [[...support, BLOCK.WOOD]]);
  const reopened = VoxelWorld.restore(saved), cold = createManual14Layer(reopened);
  assert.equal(cold.restore(entries), 1);
  assert.deepEqual(cold.snapshot(), entries);
  assert.equal(reopened.get(...support), BLOCK.WOOD);
  assert.throws(() => createManual14Layer(new VoxelWorld(10)).restore(entries), /Missing certified structural mount/);
}

test('original bank lantern requires exactly the floor contact owned by the stock mount', () => {
  assert.equal(lantern.supportPolicy, 'floor');
  assert.deepEqual(lantern.supportOffsets, [[0, -1, 0]]);
  verifyPhysicalSupport([9, 7, 3], [9, 6, 3]);
});

test('no bank, altered version or unrelated trade source can request generic lantern backing', () => {
  const id = 'r2:bank:mountain:small:01';
  assert(requiresBankLanternSupport(id));
  for (const other of ['r2:bank:mountain:small:02', 'r2:bank:snow:small:02',
    'r2:bank:enchanted-forest:large:02', 'r2:general-store:mountain:small:01', undefined]) {
    assert.equal(requiresBankLanternSupport(other), false);
    assert.equal(bankLanternSupport({ id: other }, { canonicalId: other }), null);
  }
  const plan = { canonicalId: id, sourceVersion: '0'.repeat(64), turns: 0, foundation: [] };
  const blueprint = { id, category: 'bank' };
  assert.equal(bankLanternSupport(blueprint, plan), null);
  assert.throws(() => placeVillageTrade({}, {}, blueprint, { plan }), /Unverified bank lantern source/);
});

// Private originals stay outside the runtime. The same checks work against a
// single source and native pair from the evidence directory.
async function verifyOriginal(blueprint) {
  const canonicalId = blueprint.id, raw = JSON.stringify(blueprint), sourceVersion = sha(raw);
  const plan = { canonicalId, sourceVersion, turns: 0, origin: [0, 9, 0], foundation: [] };
  assert(allowsNewAlphaBuilding(plan));
  const support = bankLanternSupport(blueprint, plan);
  assert.equal(support.asset, 'live:wood');
  const [x, y, z] = support.lantern;
  verifyPhysicalSupport(support.lantern, support.at);
  const actual = blueprint.voxels.find(v => v.x === x && v.z === z && v.y === y);
  assert.equal(actual.material, 'pack4:035');
  for (const delta of [{ canonicalId: canonicalId + '0' }, { sourceVersion: '0'.repeat(64) }, { turns: 1 }])
    assert.equal(bankLanternSupport(blueprint, { ...plan, ...delta }), null);
  const voxels = blueprint.voxels.slice();
  voxels[0] = { x, y: y - 1, z, kind: 'wall', material: 'pack2:013' };
  assert.equal(bankLanternSupport({ ...blueprint, voxels }, plan), null);
  const openings = blueprint.openings.slice();
  openings[0] = { x, y: y - 2, z, type: 'entrance', clearHeightCells: 3 };
  assert.equal(bankLanternSupport({ ...blueprint, openings }, plan), null);
  assert.equal(bankLanternSupport({ ...blueprint, extents: { ...blueprint.extents, x: 1 } }, plan), null);

  if (['r2:bank:enchanted-forest:medium:01','r2:bank:enchanted-forest:small:02'].includes(canonicalId)) {
    const walls = bankStructuralChoices(blueprint, plan);
    assert.equal(walls.length, canonicalId.endsWith(':small:02') ? 3156 : 507);
    const make = () => createPack5ConstructionLayer(new VoxelWorld(10), { upperRebuild: () => {} });
    const placed = make(), cold = make();
    // In the isolated stock owner control, use clear natural columns in
    // seed 10 at the tested wall heights. No edits or fills.
    const [dx,dy,dz] = canonicalId.endsWith(':small:02') ? [-180,6,40] : [-10,9,-9];
    for (const { at: [x, y, z], asset, orientation, variant } of walls) {
      assert.equal(asset, 'pack5:079');
      assert.equal(variant, 'chalk-lime-oak-backed');
      assert.deepEqual(resolveManualFivePackAsset(asset, { orientation, variant }).collisionBoxes, [[0, 0, 0, 1, 1, 1]]);
      const result = placed.place(asset, [x + dx, y + dy, z + dz], orientation, variant);
      assert(result.ok, result.reason);
    }
    cold.restore(placed.snapshot());
    assert.deepEqual(cold.snapshot(), placed.snapshot());
  } else assert.deepEqual(bankStructuralChoices(blueprint, plan), []);
  assert.equal(JSON.stringify(blueprint), raw);
  if (!bankSource(plan)) return;
  assert.equal(await prepareBankDoors(blueprint, plan), true);
  const orient = tradePlacementTransform(blueprint, plan);
  const at = orient(support.at);
  for (const obstacle of [{ get: () => BLOCK.STONE }, { manual14Layer: { get: () => ({}) } },
    { pack3Runtime: { get: () => ({}) } }, { pack5Layer: { cell: () => ({}) } }]) {
    const world = { get: () => BLOCK.AIR, ...obstacle, set: () => assert.fail('occupied cell written') };
    assert.throws(() => placeVillageTrade(world, {}, blueprint, { plan, approachFill: [] }, orient),
      /Original lantern support cell occupied/);
  }
  assert.equal(at[1], plan.origin[1] + y - 1);
  const writes = [];
  const refusingWorld = { get: () => BLOCK.AIR, set: (...args) => { writes.push(args); return false; } };
  assert.throws(() => placeVillageTrade(refusingWorld, {}, blueprint, { plan, approachFill: [] }, orient),
    /Original lantern wood support refused/);
  assert.deepEqual(writes, [[...at, BLOCK.WOOD]]);
  // Full hash authentication also protects unrelated doors and windows.
  const changed = structuredClone(blueprint);
  changed.openings[0].x++;
  assert.equal(await prepareBankDoors(changed, plan), false);
  const edited = blueprint.voxels.find(v => v.kind === 'window');
  const prior = edited.material;
  try {
    edited.material = 'pack4:035';
    assert.throws(() => readBankFixtures(blueprint, plan), /Unverified bank/);
  } finally {
    edited.material = prior;
  }
  assert.equal(JSON.stringify(blueprint), raw);
}

if (inventory) {
  const names = readdirSync(inventory).filter(name => name.endsWith('.json') &&
    requiresBankLanternSupport(name.slice(0, -5))).sort();
  assert.equal(names.length, 20);
  for (const name of names) test(name + ' exact lantern source and backing', () =>
    verifyOriginal(read(inventory, name)));
}

if (proof && requiresBankLanternSupport(read(proof, 'original.json').id)) {
  test('the delivered placement and cold paving retain the one exact bank lantern support', async () => {
    const blueprint = read(proof, 'original.json');
    const { placement, paving } = read(proof, 'native-pair.json'), scope = villagePlacementStageScope(placement);
    for (const bytes of [placement, paving]) {
      const { stage } = openVillagePlacementStage(bytes, scope), [plot] = stage.plots;
      assert.equal(plot.sourceVersion, sha(JSON.stringify(blueprint)));
      const support = bankLanternSupport(blueprint, plot), orient = tradePlacementTransform(blueprint, plot);
      const target = orient(support.at);
      const edits = JSON.parse(stage.staged.base[0]).edits.filter(row => target.every((n, i) => n === row[i]));
      assert.deepEqual(edits, [[...target, BLOCK.WOOD]]);
    }
    await verifyOriginal(blueprint);
  });
}
