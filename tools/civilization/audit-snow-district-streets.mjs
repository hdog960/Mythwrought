import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { prepareCityRoadExtension } from '../../src/civilization/road-placement.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from './village-plot-replay.mjs';

const [manorPath, winterglassPath, northglazePath, flag, ...extra] = process.argv.slice(2);
const output = flag?.startsWith('--stage=') ? flag.slice('--stage='.length) : null;
assert.ok(manorPath && winterglassPath && northglazePath && !extra.length && (!flag || output),
  'Pass Rimeglass, Winterglass, Northglaze, and optionally --stage=PATH.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ record }, winterglass, northglaze, winterProof, northProof, hospital, manor] = await Promise.all([
  read(manorPath), read(winterglassPath), read(northglazePath),
  read(new URL('v328-winterglass-linked-native.json', evidence)), read(new URL('v328-northglaze-linked-native.json', evidence)),
  read(new URL('v328-snow-district-infirmary-native.json', evidence)), read(new URL('v329-rimeglass-district-native.json', evidence)),
]);
const { scope } = manor, { seed } = scope;
assert.equal(sha(record), manor.replay.stage.sha256);
assert.equal(sha(winterglass.extension.record), winterProof.replay.stage.sha256);
assert.equal(sha(northglaze.extension.record), northProof.replay.stage.sha256);
const { stage: district } = openVillagePlacementStage(record, scope);
const naturalRoutes = [winterglass.approach, northglaze.approach, hospital.link, manor.link];

async function extendStreet(source, path, approach) {
  const { stage: before } = openVillagePlacementStage(source, scope);
  const next = await inspectSavedVillageStage(source, world => {
    const site = discoverSettlementSite(world, 3, 4);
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
  assert.deepEqual(stage.plots, district.plots);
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

// The hospital's last one-block rise needs a full-height natural step.
const hospitalStreet = await extendStreet(record, hospital.link.slice(0, -1), hospital.link.at(-1));
const manorStreet = await extendStreet(hospitalStreet.record, manor.link, manor.link.at(-1));
assert.deepEqual([hospitalStreet.count, manorStreet.count], [11, 105]);
const paths = await inspectSavedVillageStage(manorStreet.record, world => naturalRoutes.map(route => {
  const poses = route.map(([x, feet, z]) => world.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID ?
    pavedRoadPosition(world, x, feet, z) : { x, feet, z });
  const forward = traverseRetainedDescent(world, poses), reverse = traverseRetainedDescent(world, poses.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  return { length: route.length, forward, reverse };
}));
const streets = [hospitalStreet, manorStreet];
if (output) await writeFile(output, JSON.stringify({ scope, records: streets.map(street => street.record) }), { flag: 'wx' });
console.log(JSON.stringify({ scope, predecessorSha256: sha(record), streets: streets.map(({ record, ...proof }) => proof), paths,
  constructionSidecarsPreserved: true, productionAdmitted: false }, null, 2));
