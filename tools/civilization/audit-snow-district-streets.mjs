import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { replayCityStreetExtension } from './city-street-replay.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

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
const { scope } = manor;
assert.equal(sha(record), manor.replay.stage.sha256);
assert.equal(sha(winterglass.extension.record), winterProof.replay.stage.sha256);
assert.equal(sha(northglaze.extension.record), northProof.replay.stage.sha256);
const naturalRoutes = [winterglass.approach, northglaze.approach, hospital.link, manor.link];

// The hospital's last one-block rise needs a full-height natural step.
const hospitalStreet = await replayCityStreetExtension(record, scope, hospital.link.slice(0, -1), hospital.link.at(-1));
const manorStreet = await replayCityStreetExtension(hospitalStreet.record, scope, manor.link, manor.link.at(-1));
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
