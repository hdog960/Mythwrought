import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { replayCityStreetExtension } from './city-street-replay.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [innPath, ...flags] = process.argv.slice(2);
const option = name => flags.find(flag => flag.startsWith(name + '='))?.slice(name.length + 1);
const output = option('--stage'), barnPath = option('--after-barn');
assert.ok(innPath && flags.length === Number(Boolean(output)) + Number(Boolean(barnPath)),
  'Pass the signed Meltglass Inn stage and optionally --after-barn=PATH and --stage=PATH.');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [innStage, district, tavern, inn, barnStage, library, barn] = await Promise.all([read(innPath),
  read(new URL('v330-signed-snow-institutions-native.json', archive)),
  read(new URL('v330-signed-snow-tavern-native.json', archive)), read(new URL('v331-signed-snow-inn-native.json', archive)),
  barnPath ? read(barnPath) : null,
  barnPath ? read(new URL('v331-signed-snow-library-native.json', archive)) : null,
  barnPath ? read(new URL('v331-signed-snow-barn-native.json', archive)) : null,
]);
const { scope } = inn, { record } = barnStage ?? innStage, predecessorSha256 = hash(record);
assert.equal(hash(innStage.record), inn.native.stage.sha256);
assert.equal(predecessorSha256, (barn ?? inn).native.stage.sha256);
assert.deepEqual(district.scope, scope);
assert.deepEqual(tavern.scope, scope);
if (barn) {
  assert.deepEqual(library.scope, scope);
  assert.deepEqual(barn.scope, scope);
}
const [firstLink, secondLink] = barn ? [library.link, barn.link] : [tavern.link, inn.link];
const first = await replayCityStreetExtension(record, scope, firstLink);
const second = await replayCityStreetExtension(first.record, scope, secondLink);
assert.deepEqual([first.count, second.count], barn ? [191, 151] : [116, 148]);
assert.deepEqual([first.stageSha256, second.stageSha256], barn ? [
  '67b3ff29470865c835fc40cecce95bb85c855ab472c944d6618c96efe5a0ce90',
  'b26b6bc5337373a758995d3c4d5334f81da1afd03133b89d7f203060b264d630',
] : [
  '54590dd68913142f4ee42ed9b53510d4d277c76a40d1de3cf8c3c67341aa8ab3',
  '6124c5c589e92fed9018b5b6b18ae598f7bb231a8d82665ef44cbb047f9ed2fd',
]);
const routes = [district.link, tavern.link, inn.link, ...(barn ? [library.link, barn.link] : [])];
const paths = await inspectSavedVillageStage(second.record, world => routes.map(route => {
  const poses = route.map(([x, feet, z]) => world.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID ?
    pavedRoadPosition(world, x, feet, z) : { x, feet, z });
  const forward = traverseRetainedDescent(world, poses), reverse = traverseRetainedDescent(world, poses.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  return { length: route.length, forward, reverse };
}));
const streets = [first, second];
if (output) await writeFile(output, JSON.stringify({ scope, records: streets.map(street => street.record) }), { flag: 'wx' });
console.log(JSON.stringify({ scope, predecessorSha256, streets: streets.map(({ record, ...proof }) => proof), paths,
  constructionSidecarsPreserved: true, productionAdmitted: false }, null, 2));
