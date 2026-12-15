import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { inspectMountainTownLodging } from '../src/civilization/regional-town-services.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

test('a Town-admitted Mountain inn requires the original reception and every original guest room', async () => {
  // This cold source is the historical ordinary Village. It exercises the same
  // exact Town-admitted original inn as a physical control, not a Town draw.
  const archived = await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-13/ordinary-mountain-ranked-regional-native-stages.json.gz', import.meta.url));
  assert.equal(createHash('sha256').update(archived).digest('hex'),
    '74443cd56fbd860bf78496b664448e5db097f40f4699e4bda0c014269af8e365');
  const { paving } = JSON.parse(gunzipSync(archived));
  const scope = villagePlacementStageScope(paving);
  const { stage } = openVillagePlacementStage(paving, scope);
  assert.equal(scope.site, 'civ:surface-v1:1518278573:-1:0');
  const storage = storageForVillageImage(scope.seed, stage.staged);
  const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  assert.equal(source, 'primary');
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  const assets = new URL('../assets/civilization/', import.meta.url);
  const url = new URL('http://localhost/assets/civilization/');
  const { catalog } = await openOrdinaryDesertProduction({ assets: url, async fetcher(asset) {
    const relative = new URL(asset).pathname.slice(url.pathname.length);
    return new Response(await readFile(new URL(relative, assets)));
  } });
  const original = stage.plots.find(plot => plot.canonicalId === 'r1:inn:mountain:medium:002');
  const accepted = inspectMountainTownLodging(world, stage.plots, catalog);
  assert.ok(accepted);
  assert.deepEqual(accepted.plot, original);
  assert.deepEqual(accepted.rooms.map(room => room.id), ['west-guest', 'middle-guest', 'east-guest']);
  const villageOnly = { get: id => id === original.canonicalId ? { ...catalog.get(id), settlements: ['village'] } : null };
  assert.equal(inspectMountainTownLodging(world, [original], villageOnly), null);
  assert.equal(inspectMountainTownLodging(world, [{ ...original, sourceVersion: '0'.repeat(64) }], catalog), null);
  assert.equal(inspectMountainTownLodging(world, [{ ...original, turns: 0 }], catalog), null);
  assert.equal(inspectMountainTownLodging(world, [original], catalog, []), null);
  const [room] = accepted.rooms;
  assert.equal(world.pack5Layer.remove(room.bed), true);
  assert.equal(inspectMountainTownLodging(world, [original], catalog), null);
});
