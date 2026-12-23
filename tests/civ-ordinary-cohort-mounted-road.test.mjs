import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { inspectOrdinarySaffroncup } from '../src/civilization/ordinary-saffroncup-publican.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { verifyMountedCohortServices } from '../tools/civilization/mounted-cohort-services.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
test('audited Desert Town publican receives the genuine native paved stage', async () => {
  const bytes = await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-17/saffroncup-ordinary-town/native-stages.json.gz', import.meta.url));
  assert.equal(sha(bytes), 'df0c9d024ad75852448f30cee8da7f59e45166e8ecbe3b7c63dfab5307982942');
  const { scope, placement, paving, role } = JSON.parse(gunzipSync(bytes));
  assert.deepEqual(scope, { seed: 2131249359, generator: 'mythwrought-world-ascension-v120',
    site: 'civ:surface-v1:2131249359:-3:-2' });
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
  const { stage } = openVillagePlacementStage(paving, scope);
  assert.equal(stage.road.length, 874);
  const storage = storageForVillageImage(scope.seed, stage.staged);
  const { source, world } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  assert.equal(source, 'primary');
  assert.equal(world.base.generationProfile.generator, scope.generator);
  mountSettlementConstruction(world, storage, { includePack3:true, allowCompactPack1:true });
  const snapshot = () => JSON.stringify({ save: world.save(), paving: world.pack2Snapshot(),
    storage: Array.from({ length: storage.length }, (_, index) => storage.key(index)).map(key => [key,storage.getItem(key)]) });
  const before = snapshot();
  const production = await openOrdinaryDesertProduction({ assets: new URL('http://localhost/assets/civilization/'),
    async fetcher(url) {
      return new Response(await readFile(new URL('../' + new URL(url).pathname.slice(1), import.meta.url)));
    },
  });
  const site={id:scope.site, biome:'desert', classification:'town'};
  const old = await production.verifyServices(world,site,stage.plots,undefined,{includeHomes:true});
  assert.ok(old.missing.includes('saffroncup-publican-road'));
  let refusal;
  assert.equal(inspectOrdinarySaffroncup(world,scope,stage.plots,production.catalog,old.homes,undefined,
    detail=>{refusal=detail}),null);
  assert.equal(refusal.state,'no-native-road-cells');
  const audited = await verifyMountedCohortServices(production,world,site,stage,undefined);
  assert.deepEqual(audited.missing,old.missing.filter(reason=>reason!=='saffroncup-publican-road'));
  assert.equal(audited.beds,old.beds);
  const grounded = inspectOrdinarySaffroncup(world,scope,stage.plots,production.catalog,audited.homes,stage.road,detail=>{refusal=detail});
  assert.ok(grounded,JSON.stringify(refusal));
  assert.deepEqual(grounded.course, role.course);
  assert.equal(snapshot(),before);
});
