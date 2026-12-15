import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { deliveryStockForPolicy } from '../src/age-of-discovery/commerce-settlement.mjs';
import { privateInventoryItems } from '../src/age-of-integration/private-inventory-ports.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { originalDesertShopWorkplaces } from '../src/civilization/original-desert-shop-workplaces.mjs';
import { originalShopWares } from '../src/civilization/original-shop-wares.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const rotatedShops = originalDesertShopWorkplaces.filter(contract => contract.turns !== 0);

for (const district of ['first', 'independent']) {
  test('original rotated shop service matches the frozen ' + district + ' City sightlines', () => {
    const name = 'original-desert-large-shops-v1237-' + district + '-authored-turns-native.json';
    const terrain = JSON.parse(readFileSync(new URL(name, evidence)));
    assert.equal(rotatedShops.length, terrain.results.length);
    for (const contract of rotatedShops) {
      const { canonicalId, sourceVersion, turns } = contract;
      const stored = gunzipSync(readFileSync(new URL(name + '.' + canonicalId.replaceAll(':', '-') + '.stage.json.gz', evidence)));
      const row = terrain.results.find(entry => entry.canonicalId === canonicalId);
      assert.equal(createHash('sha256').update(stored).digest('hex'), row.accepted.stageSha256);
      const record = stored.toString('utf8');
      const scope = villagePlacementStageScope(record);
      assert.equal(scope.site, terrain.site.id);
      const { stage } = openVillagePlacementStage(record, scope);
      const storage = storageForVillageImage(scope.seed, stage.staged);
      const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
      assert.equal(source, 'primary');
      mountSettlementConstruction(world, storage, { allowCompactPack1: true, includePack3: Object.hasOwn(stage.staged, 'pack3') });
      const before = world.save();
      const { origin, interiors: { workday } } = row.accepted;
      assert.deepEqual([row.sourceVersion, row.accepted.turns, workday.localRoute], [sourceVersion, turns, contract.route]);
      const plot = { canonicalId, sourceVersion, origin, turns };
      const [service] = inspectVillageWorkplaces(world, [plot], originalDesertShopWorkplaces);
      assert.equal(service?.contract, contract);
      assert.deepEqual(service.route, workday.route.map(point => point.map((value, axis) => origin[axis] + value)));
      assert.deepEqual(service.publicCell, tradePlacementTransform(contract, plot)(workday.visitor.cell));
      assert.deepEqual(inspectVillageWorkplaces(world, [{ ...plot, turns: 0 }], originalDesertShopWorkplaces), []);
      assert.deepEqual(world.save(), before);
    }
  });
}

test('original rotated storefronts keep separate stock and register each inventory item once', () => {
  for (const { canonicalId, stockPolicyRevision } of rotatedShops) {
    const { item, capacity, policy } = originalShopWares.find(ware => ware.canonicalId === canonicalId);
    assert.equal(policy, stockPolicyRevision);
    assert.deepEqual(deliveryStockForPolicy(policy), { canonicalId, itemId: item.id, capacity });
    assert.deepEqual(privateInventoryItems.filter(row => row.id === item.id), [item]);
  }
});
