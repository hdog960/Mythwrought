import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { groundCell } from '../src/block-packs/pack-2/ground.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { encodeVillagePlacementStage, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { readVillagePlacementSave } from '../src/civilization/placement-save-repair.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementCellProtected } from '../src/civilization/site-discovery.mjs';
import { paveVillageRoad, VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { rankRoadReadyParcels } from '../tools/civilization/rank-road-ready-parcels.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

const sha = value => createHash('sha256').update(value).digest('hex');
const absentSha = '0'.repeat(64);
const evidence = new URL('../docs/developer-checkpoints/evidence/', import.meta.url);
const repo = new URL('../', import.meta.url);
const catalogFiles = new URL('http://127.0.0.1/assets/civilization/');
const terrainOwners = world => sha(JSON.stringify([world.save(), world.pack2Snapshot(),
  world.manual14Layer.snapshot(), world.pack5Layer.snapshot(), world.pack3Runtime?.serialize()]));
async function loadCatalog() {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    try {
      const address = new URL(url);
      if (address.origin !== catalogFiles.origin || !address.pathname.startsWith('/assets/civilization/'))
        return new Response(null, { status: 404 });
      return new Response(await readFile(new URL(address.pathname.slice(1), repo)));
    } catch { return new Response(null, { status: 404 }); }
  };
  try {
    const { catalog } = await openOrdinaryDesertProduction({ assets: catalogFiles });
    // Blueprint loading is lazy: keep all fixture fetches on local stock files.
    return { catalog, restoreFetch: () => { globalThis.fetch = realFetch; } };
  } catch (error) {
    globalThis.fetch = realFetch;
    throw error;
  }
}

async function readArchive(path, archiveSha) {
  const bytes = await readFile(new URL(path, evidence));
  assert.equal(sha(bytes), archiveSha);
  const records = JSON.parse(gunzipSync(bytes));
  return { ...records, scope: villagePlacementStageScope(records.placement) };
}

test('stock road ranker: archived ordinary no-fit and labeled synthetic good remain read-only', async t => {
  const { catalog, restoreFetch } = await loadCatalog();
  t.after(restoreFetch);

  await t.test('real packed v120 Desert stage pair, selected road ring has no qualifying pose', async () => {
    const { placement, paving, scope } = await readArchive(
      '2026-12-16/business-v1311-desert-village-1417612859-4-minus1-stage-pair.json.gz',
      '6b2592eb0e1ff0a7c7e6f5fb0ff7518fbdba4c427ab1fd23b75b7f508f7eb69a');
    const { stage } = openVillagePlacementStage(paving, scope);
    const boxes = stage.plots.map(({ canonicalId, sourceVersion, origin: [x,,z], turns }) => {
      const entry = catalog.get(canonicalId);
      assert.equal(entry.sourceVersion, sourceVersion);
      const { dimensions: [w,,d], setbacks: s } = entry.placement;
      const [fw,fd] = turns % 2 ? [d,w] : [w,d];
      return [x-s, x+fw+s, z-s, z+fd+s];
    });
    await inspectSavedVillageStage(paving, async world => {
      const before = terrainOwners(world);
      const site = discoverProceduralSettlementSite(world, 4, -1);
      const canonicalId = 'r1:house:desert:small:001';
      const args = { world, site, catalog, canonicalId, sourceVersion: catalog.get(canonicalId).sourceVersion,
        placement, paving, expectedPlacementSha256: '04f9d8127e379480011307ac511c18622de4a83b0e850ba60f4d37828cacd6c6',
        expectedPavingSha256: 'e0847f24c5c8279755de39ddb30a7c968d60092ccc76eb6a54236a67bb458e47',
        near: [3598,-333], maxSockets: 16, maxPoses: 48, maxResolved: 3, maxColumns: 4096,
        reservedAt: (x,y,z) => Boolean(settlementCellProtected(world,x,y,z) || world.getPack2State(x,y,z) ||
          boxes.some(([a,b,c,d]) => x>=a && x<b && z>=c && z<d)) };
      const result = await rankRoadReadyParcels(args);
      assert.equal(result.state, 'no-road-ready-pose-in-bound');
      assert.equal(result.grantsPlacementAuthority, false);
      assert.equal(result.counts.nativeResolved, 3);
      assert.equal(result.refusals['protected-fill'], 3);
      for (const key of ['expectedPlacementSha256', 'expectedPavingSha256'])
        assert.equal((await rankRoadReadyParcels({ ...args, [key]: absentSha })).state, 'invalid-road-scout-input');
      assert.equal((await rankRoadReadyParcels({ ...args, site: { ...site, id: site.id+'0' } })).state, 'unverified-road-stage');
      assert.equal((await rankRoadReadyParcels({ ...args, site: { ...site, classification: 'city' } })).state, 'unverified-native-site');
      assert.equal((await rankRoadReadyParcels({ ...args, site: { ...site, biome: 'snow' } })).state, 'unverified-native-site');
      assert.equal((await rankRoadReadyParcels({ ...args, sourceVersion: absentSha })).state, 'exact-catalog-entry-required');
      // Simulate one replaced paver owner without writing to the fixture.
      const [rx,ry,rz] = stage.road[0].at;
      const { getPack2State } = world;
      const wrongOwner = Object.create(world);
      wrongOwner.getPack2State = (x,y,z) => {
        const owner = getPack2State.call(world,x,y,z);
        return x===rx && y===ry && z===rz ? { ...owner, rotation: 1-owner.rotation } : owner;
      };
      assert.equal((await rankRoadReadyParcels({ ...args, world: wrongOwner })).state, 'unverified-live-road-owner');
      assert.equal(terrainOwners(world), before);
    }, { allowCompactPack1: true });
  });

  await t.test('SYNTHETIC positive: archived pristine terrain + isolated marker and one paver, not an ordinary placement', async () => {
    const { placement: archivePlacement, scope } = await readArchive(
      '2026-12-14/screeledge-craggrove-v120-native/native-stage-pair.json.gz',
      '485cded643a14ce5e4aad96ff00741a314cddc68e87ec7772d0591b1a22f3d00');
    const { stage } = openVillagePlacementStage(archivePlacement, scope);
    const storage = storageForVillageImage(scope.seed, stage.before);
    const options = { allowCompactPack1: true, includePack3: Object.hasOwn(stage.before, 'pack3') };
    const { world } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
    mountSettlementConstruction(world, storage, options);
    const site = discoverProceduralSettlementSite(world, 9, 8);
    const marker = [7469,2,6594];
    assert.ok(world.set(...marker, world.get(...marker)===1 ? 2 : 1));
    assert.ok(saveM2World(storage, world).ok);
    const storageImage = () => readVillagePlacementSave(storage, scope.seed, options);
    const staged = storageImage();
    const placement = encodeVillagePlacementStage({ ...scope, plans: stage.plots, before: stage.before, staged });
    const [x,z] = [7369,6494], bearing = readSettlementPlotBearing(world,x,z,site.biome);
    assert.equal(bearing.topY, 16);
    const road = [{ at: [x,16,z], prior: bearing.id, state: groundCell(VILLAGE_ROAD_PAVING_ID) }];
    assert.ok(paveVillageRoad(world, road));
    assert.ok(saveM2World(storage, world).ok);
    const paving = encodeVillagePlacementStage({ ...scope, plans: stage.plots, before: staged, staged: storageImage(), road });
    const before = [terrainOwners(world), sha(JSON.stringify(storageImage()))];
    const canonicalId = 'r1:house:mountain:small:001';
    const args = { world, site, catalog, canonicalId, sourceVersion: catalog.get(canonicalId).sourceVersion,
      placement, paving, expectedPlacementSha256: sha(placement), expectedPavingSha256: sha(paving),
      near: [x,z], maxSockets: 1, maxPoses: 3, reservedAt: (x,y,z) => Boolean(settlementCellProtected(world,x,y,z) ||
        world.getPack2State(x,y,z)) };
    const good = await rankRoadReadyParcels(args);
    assert.equal(good.state, 'road-and-footing-review-candidate');
    assert.equal(good.grantsPlacementAuthority, false);
    assert.deepEqual(good.candidates[0].pose, { origin: [7364,17,6497], turns: 0 });
    assert.deepEqual(good.candidates[0].footing, { ok: true, baseY: 17, fills: 0, contacts: 144 });
    assert.equal((await rankRoadReadyParcels({ ...args, reservedAt: () => true })).ok, false);
    for (const maxColumns of [1, good.counts.columnReads-1, good.counts.columnReads]) {
      const limited = await rankRoadReadyParcels({ ...args, maxColumns });
      assert.equal(limited.counts.columnReads, maxColumns);
      assert.equal(limited.counts.columnBudgetSpent, maxColumns < good.counts.columnReads);
      assert.deepEqual(await rankRoadReadyParcels({ ...args, maxColumns }), limited);
    }
    assert.deepEqual([terrainOwners(world), sha(JSON.stringify(storageImage()))], before);
  });
});
