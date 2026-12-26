import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createManual14Layer } from '../src/builder-assets/manual14-layer.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { resolvePack2BuilderAsset } from '../src/builder-assets/pack2.mjs';
import { alphaBuildingDisposition } from '../src/civilization/alpha-building-scope.mjs';
import { arcaneShops } from '../src/civilization/original-arcane-retail.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { reviewedGeneralStoreSourceForPlot } from '../src/civilization/ordinary-reviewed-general-store.mjs';
import { generalStoreSources, prepareReviewedGeneralStore, readPreparedGeneralStore,
  reviewedGeneralStorePlacement } from '../src/civilization/original-general-store.mjs';
import { originalShopWares } from '../src/civilization/original-shop-wares.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR as generator } from '../src/environment-ground.mjs';
import { createPack5ConstructionLayer } from '../src/pack5-integration/construction-layer.mjs';
import { BLOCK, collides } from '../src/voxel.mjs';
import { originalTradeManual14Cells } from '../tools/civilization/audit-original-trade-section-phases.mjs';
import { openPinnedBuilderSources } from '../tools/civilization/pinned-builder-sources.mjs';

const arcaneFixtureSources=arcaneShops.filter(s=>['highrock','talus','moonfrost','willowmere','frostglass','whisperwood'].includes(s.key));
test('six exact Alpha shop fixtures bind to distinct staffed deliveries', () => {
  assert.deepEqual(arcaneFixtureSources.map(s => s.canonicalId).sort(), [
    'r2:magic-shop:enchanted-forest:medium:01', 'r2:magic-shop:snow:small:01', 'r2:magic-shop:temperate:small:01',
    'r2:potion-shop:mountain:medium:02', 'r2:potion-shop:mountain:small:01', 'r2:potion-shop:snow:medium:01',
  ]);
  for (const source of arcaneFixtureSources) {
    const { canonicalId, sourceVersion } = source;
    assert.equal(alphaBuildingDisposition(canonicalId, sourceVersion), 'alpha');
    assert.deepEqual(generalStoreSources.filter(s => s.canonicalId === canonicalId), [source]);
    const wares = originalShopWares.filter(s => s.canonicalId === canonicalId);
    assert.equal(wares.length,1);
    assert.equal(wares[0].policy,source.stockPolicyRevision);
    assert.equal(wares[0].item.id,source.itemId);
    assert.equal(reviewedGeneralStoreSourceForPlot({ canonicalId, sourceVersion, turns: 0 }), source);
    assert.ok(Object.isFrozen(source.arcaneFixtures[0].at));
  }
});

test('a crate placeholder on an unverified blueprint cannot acquire the numeric override', async () => {
  const originals = arcaneFixtureSources.filter(s => s.numericCrate);
  assert.deepEqual(originals.map(s => s.key).sort(), ['frostglass', 'whisperwood']);
  for (const { canonicalId: id, sourceVersion, category, biome, size, extents, numericCrate } of originals) {
    const [x, y, z] = numericCrate;
    const bp = { id, category, biome, size, extents, voxels: [
      { x, y, z, material: 'pack4:057', kind: 'fixture', orientation: 0, physicalVariant: 'unresolved', supportIntent: 'floor' },
    ] };
    assert.equal(await prepareReviewedGeneralStore(bp, sourceVersion), null);
    assert.equal(readPreparedGeneralStore(bp, sourceVersion), null);
    const [crate] = originalTradeManual14Cells(bp, sourceVersion);
    assert.equal(crate.numericId, undefined);
    assert.equal(crate.variant, 'unresolved');
    assert.throws(() => resolveManualFivePackAsset(crate.asset, { orientation: 0, variant: crate.variant }), /numericId/);
  }
});

// A layer test on a level Pack 2 floor, independent of the pinned Builder checkout.
// Only the fixture anchors and route segments are under test here.
for (const source of arcaneFixtureSources) {
  test(source.building + ' requires mounted fixtures and an unobstructed two-way work route', () => {
    const { state } = resolvePack2BuilderAsset(source.floorSymbol, 0);
    assert.equal(state.id, source.floor);
    let floor = false, obstacle;
    const world = {
      seed: 42, generationProfile: { generator },
      get(x, y, z) {
        if (obstacle && obstacle[0] === x && obstacle[1] === y && obstacle[2] === z) return BLOCK.STONE;
        return floor && y === 1 ? state.id : BLOCK.AIR;
      },
      getPack2State: (x, y, z) => floor && y === 1 ? state : null,
    };
    const pack = createPack5ConstructionLayer(world), manual = createManual14Layer(world);
    Object.assign(world, { pack5Layer: pack, pack5Collision: box => pack.collidesPack5(box),
      manual14Layer: manual, manual14Collision: box => manual.collision(box) });
    const [x, y, z] = source.publicCell;
    const furnishings = [...source.arcaneFixtures,
      { at: [x, y, z + 1], asset: 'pack5:086', variant: source.counterVariant, orientation: 2 }];
    const physical = [...source.workstations, ...source.lanternMoves.map(([a, , b]) =>
      ({ at: [a, 2, b], asset: source.lanternAsset }))].map(({ at, asset }) =>
      ({ at, asset, orientation: 0, numericId: resolveManualFivePackAsset(asset, { orientation: 0 }).numericId }));
    const [crate] = physical;
    assert.equal(crate.numericId, 170);
    assert.deepEqual(crate.at, [source.route[0][0], 2, source.route[0][2] + 1]);
    assert.deepEqual(source.route.at(-1), [x, y, z + 2]);
    for (const f of furnishings) assert.equal(pack.place(f.asset, f.at, f.orientation, f.variant).ok, false);
    assert.throws(() => manual.placeMany([crate]), /Missing certified structural mount/);
    floor = true;
    for (const f of furnishings) assert.ok(pack.place(f.asset, f.at, f.orientation, f.variant).ok);
    assert.equal(manual.placeMany(physical), physical.length);
    const courses = source.paired?.publicCourses ?? [{ entry: source.entrance, route: [source.entrance, ...source.customerCourse] }];
    if (source.paired) assert.deepEqual(courses.map(c => c.entry), source.paired.doors.map(d => d.at));
    for (const { entry, route } of courses) {
      assert.deepEqual(route[0], entry);
      assert.deepEqual(route.at(-1), source.publicCell);
      route.forEach(([a, b, c], i) => {
        if (i) assert.equal(Math.abs(a - route[i - 1][0]) + Math.abs(c - route[i - 1][2]), 1);
        assert.ok(!collides(world, a + .5, b, c + .5) && collides(world, a + .5, b - .002, c + .5));
      });
    }
    const contract = { ...source, turns: 0, fixtures: [...furnishings, ...physical] };
    const inspect = () => inspectVillageWorkplaces(world, [{ ...contract, origin: [0, 0, 0] }], [contract]);
    assert.equal(inspect().length, 1);
    obstacle = source.route[1];
    assert.deepEqual(inspect(), []);
    obstacle = undefined;
    pack.remove(source.arcaneFixtures.at(-1).at);
    assert.deepEqual(inspect(), []);
  });
}

const builder = process.env.MYTHWROUGHT_PINNED_BUILDER_DIR;
test('pinned originals retain the exact placement, inert variants and only the two authorized crate resolutions',
  { skip: builder ? false : 'Set MYTHWROUGHT_PINNED_BUILDER_DIR to the pinned Builder checkout' }, async () => {
    const { inherited } = await openPinnedBuilderSources(builder);
    const load = path => import(pathToFileURL(resolve(builder, path)));
    const { createTradeFixtureContract } = await load('tools/building-pool/fixture-placement-contracts.mjs');
    const { createPlacementContract } = await load('src/building-pool/unified/placement.mjs');
    for (const source of arcaneShops) {
      const { canonicalId, sourceVersion } = source;
      const bp = await inherited.inspectBlueprint(canonicalId, sourceVersion);
      const prepared = await prepareReviewedGeneralStore(bp, sourceVersion);
      assert.equal(prepared?.authority, false, canonicalId);
      for (const f of source.arcaneFixtures ?? []) assert.ok(prepared.role.fixtures.some(row =>
        row.at.join() === f.at.join() && row.asset === f.asset && row.variant === f.variant && row.authoredUse === f.authoredUse));
      const stock = createTradeFixtureContract(bp, { sourceVersion, turns: 0,
        maxFoundationCells: bp.voxels.filter(v => v.kind === 'foundation').length * 4 });
      assert.ok(await reviewedGeneralStorePlacement(bp, sourceVersion, stock, createPlacementContract));
      assert.equal(await reviewedGeneralStorePlacement(bp, sourceVersion, { ...stock, setbacks: 2 }, createPlacementContract), null);
      const [crate] = originalTradeManual14Cells(bp, sourceVersion).filter(c => c.asset === 'pack4:057');
      assert.equal(crate.numericId, source.numericCrate ? 170 : undefined);
      if (source.numericCrate) assert.deepEqual(crate.at, source.numericCrate);
      const changed = structuredClone(bp);
      changed.voxels.find(v => v.material === 'pack4:057').x++;
      assert.equal(await prepareReviewedGeneralStore(changed, sourceVersion), null);
    }
  });
