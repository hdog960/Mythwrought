import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { performance } from 'node:perf_hooks';

const checkout = process.argv[2];
const builderHead = process.argv[3];
const builderTree = process.argv[4];
const reports = process.argv.slice(5);
const canonicalId = 'r2:butcher:desert:large:03';
const load = path => import(new URL(path, 'file://' + checkout + '/').href);
const [
  { openVillagePlacementStage, villagePlacementStageScope },
  { inspectVillageWorkplaces },
  { storageForVillageImage },
  { openM2World, planM2WorldChoice },
  { mountSettlementConstruction },
  { tradePlacementTransform },
  { BLOCK },
] = await Promise.all([
  'src/civilization/placement-stage.mjs',
  'src/civilization/desert-village-workplaces.mjs',
  'tools/civilization/village-plot-replay.mjs',
  'src/manual-biomes/m2-runtime-bridge.mjs',
  'src/civilization/settlement-materializer.mjs',
  'src/civilization/trade-materializer.mjs',
  'src/voxel.mjs',
].map(load));

const [{ originalDesertShopWorkplaces },{ deliveryStockForPolicy, merchantRestockQuantity, allowsRegisteredMerchantWare },
  { privateInventoryItems }] = await Promise.all([
  'src/civilization/original-desert-shop-workplaces.mjs',
  'src/age-of-discovery/commerce-settlement.mjs',
  'src/age-of-integration/private-inventory-ports.mjs',
].map(load));
const contract = originalDesertShopWorkplaces.find(row=>row.canonicalId===canonicalId);
assert.equal(contract.floor,BLOCK.WOOD);
const { stockPolicyRevision } = contract;
const itemId = 'artifice:material:salted-provisions';
const terms = { stockPolicyRevision,itemId,stockCapacity:8 };
assert.deepEqual(deliveryStockForPolicy(stockPolicyRevision),{ canonicalId,itemId,capacity:8 });
assert.equal(privateInventoryItems.filter(item=>item.id===itemId).length,1);
assert.equal(allowsRegisteredMerchantWare(terms),true);
assert.equal(allowsRegisteredMerchantWare({...terms,itemId:'artifice:material:dry-twig'}),false);
assert.equal(merchantRestockQuantity(terms,0,0,0),0);
assert.equal(merchantRestockQuantity(terms,0,0,1),1);
assert.equal(merchantRestockQuantity(terms,1,1,1),0);
assert.equal(merchantRestockQuantity(terms,7,7,1000),1);
assert.equal(merchantRestockQuantity(terms,0,8,1000),0);
console.log(JSON.stringify({canonicalId,stockPolicyRevision,itemId,distinctFiniteWorkdayStock:true}));
const started = performance.now();
for (const report of reports) {
  const native = JSON.parse(await readFile(report));
  assert.deepEqual([native.builderHead, native.builderTree], [builderHead, builderTree]);
  const entry = native.results.find(row => row.canonicalId === canonicalId && row.state === 'native-placement');
  assert.deepEqual(entry.authoredTrade.turns, [1]);
  const recordPath = report + '.' + canonicalId.replaceAll(':', '-') + '.stage.json';
  const bytes = await readFile(recordPath).catch(async error => {
    if (error.code !== 'ENOENT') throw error;
    return gunzipSync(await readFile(recordPath + '.gz'));
  });
  assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.accepted.stageSha256);
  const record = bytes.toString();
  const scope = villagePlacementStageScope(record);
  assert.deepEqual([scope.seed, scope.site, scope.generator], [native.seed, native.site.id, native.generator]);
  const { stage } = openVillagePlacementStage(record, scope);
  const { origin, turns, interiors } = entry.accepted;
  const route = interiors.workday.route.map(point => point.map((value, axis) => origin[axis] + value));
  const fixtures = interiors.workday.fixtures;
  const [plot] = stage.plots;
  assert.deepEqual(stage.plots, [{ canonicalId, sourceVersion: entry.sourceVersion, origin, turns }]);
  const witness = entry.accepted.interiors.workday;
  const storage = storageForVillageImage(scope.seed, stage.staged);
  const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  assert.equal(source, 'primary');
  mountSettlementConstruction(world, storage, { allowCompactPack1: true, includePack3: Object.hasOwn(stage.staged, 'pack3') });
  const initialSave = world.save();
  assert.equal(contract.floor, witness.visitor.floor);
  assert.deepEqual(contract.route, witness.localRoute);
  const [service] = inspectVillageWorkplaces(world, [plot], [contract]);
  assert.equal(service?.contract, contract);
  assert.deepEqual(service.route, route);
  assert.deepEqual(service.publicCell, tradePlacementTransform(contract, plot)(witness.visitor.cell));
  assert.equal(inspectVillageWorkplaces(world, [{ ...plot, turns: 0 }], [contract]).length, 0);
  assert.equal(inspectVillageWorkplaces(world, [{ ...plot, sourceVersion: '0'.repeat(64) }], [contract]).length, 0);
  const at = tradePlacementTransform(contract, plot);
  const wrongCounter = { ...contract, fixtures: contract.fixtures.map((fixture, index) =>
    index === 0 ? { ...fixture, orientation: 1 } : fixture) };
  assert.deepEqual(inspectVillageWorkplaces(world, [plot], [wrongCounter]), []);
  const remaining = [[15, 2, 6], [36, 2, 24], [29, 2, 25]].map(local => {
    const cell = world.pack5Layer.cell(at(local));
    return { local, cell: cell && { anchor: cell.anchor, asset: cell.symbolicId, variant: cell.variant, rotation: cell.rotation } };
  });
  assert.deepEqual(world.save(), initialSave);
  console.log(JSON.stringify({ seed: scope.seed, site: scope.site, canonicalId, sourceVersion: entry.sourceVersion,
    stageSha256: entry.accepted.stageSha256, builderHead: native.builderHead,
    verifiedFixtureContracts: contract.fixtures, recordedNativeServiceFixtures: fixtures, additionalOriginalPack5: remaining, publicCell: service.publicCell, routeCells: route.length, saveUnchanged: true }));
}
console.log(JSON.stringify({ cases: reports.length, milliseconds: Math.round(performance.now() - started), nativeReceivingGeometry: true }));
