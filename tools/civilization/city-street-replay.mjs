import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { prepareCityRoadExtension } from '../../src/civilization/road-placement.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from './village-plot-replay.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

export async function replayCityStreetExtension(source, scope, path, approach = path.at(-1)) {
  const { seed, site: siteId } = scope;
  const region = siteId.split(':').slice(-2).map(Number);
  const { stage: before } = openVillagePlacementStage(source, scope);
  const next = await inspectSavedVillageStage(source, world => {
    const site = discoverSettlementSite(world, ...region);
    assert.equal(site.id, scope.site);
    const bearingBlocks = new Set([...world.save().edits, ...world.pack2Snapshot().cells].map(([x, , z]) => x + ',' + z));
    const storage = storageForVillageImage(seed, before.staged);
    const prepared = prepareCityRoadExtension({ getWorld: () => world, storage, site, route: path,
      reserved: (x, z) => bearingBlocks.has(x + ',' + z), plots: before.plots });
    assert.ok(prepared.ok, prepared.state);
    return prepared.record;
  });
  const { stage } = openVillagePlacementStage(next, scope);
  assert.deepEqual(stage.before, before.staged);
  assert.deepEqual(stage.plots, before.plots);
  for (const owner of ['manual14', 'pack5']) assert.deepEqual(stage.staged[owner], stage.before[owner]);
  const paving = await inspectSavedVillageStage(next, world => {
    const cells = path.slice(1, -1).map(([x, feet, z]) => [x, feet - 1, z]);
    assert.ok(cells.every(at => world.get(...at) === VILLAGE_ROAD_PAVING_ID));
    assert.equal(world.get(approach[0], approach[1] - 1, approach[2]) === VILLAGE_ROAD_PAVING_ID, false);
    const sample = path.slice(1).findIndex(([x, feet, z], index, rows) => index < rows.length - 2 &&
      feet === rows[index + 1][1] && world.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID);
    assert.ok(sample >= 0);
    return { count: cells.length, sample: { from: path[sample + 1], to: path[sample + 2] } };
  });
  return { record: next, extension: stage.extension, stageBytes: Buffer.byteLength(next), stageSha256: sha(next), ...paving };
}
