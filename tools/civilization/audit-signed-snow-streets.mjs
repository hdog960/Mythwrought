import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { replayCityStreetExtension } from './city-street-replay.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [innPath, flag, ...extra] = process.argv.slice(2);
const output = flag?.startsWith('--stage=') ? flag.slice('--stage='.length) : null;
assert.ok(innPath && !extra.length && (!flag || output), 'Pass the signed Meltglass Inn stage and optionally --stage=PATH.');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ record }, district, tavern, inn] = await Promise.all([read(innPath),
  read(new URL('v330-signed-snow-institutions-native.json', archive)),
  read(new URL('v330-signed-snow-tavern-native.json', archive)), read(new URL('v331-signed-snow-inn-native.json', archive)),
]);
const { scope } = inn, predecessorSha256 = hash(record);
assert.equal(predecessorSha256, inn.native.stage.sha256);
assert.deepEqual(district.scope, scope);
assert.deepEqual(tavern.scope, scope);
const tavernStreet = await replayCityStreetExtension(record, scope, tavern.link);
const innStreet = await replayCityStreetExtension(tavernStreet.record, scope, inn.link);
assert.deepEqual([tavernStreet.count, innStreet.count], [116, 148]);
assert.deepEqual([tavernStreet.stageSha256, innStreet.stageSha256], [
  '54590dd68913142f4ee42ed9b53510d4d277c76a40d1de3cf8c3c67341aa8ab3',
  '6124c5c589e92fed9018b5b6b18ae598f7bb231a8d82665ef44cbb047f9ed2fd',
]);
const paths = await inspectSavedVillageStage(innStreet.record, world => [district.link, tavern.link, inn.link].map(route => {
  const poses = route.map(([x, feet, z]) => world.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID ?
    pavedRoadPosition(world, x, feet, z) : { x, feet, z });
  const forward = traverseRetainedDescent(world, poses), reverse = traverseRetainedDescent(world, poses.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  return { length: route.length, forward, reverse };
}));
const streets = [tavernStreet, innStreet];
if (output) await writeFile(output, JSON.stringify({ scope, records: streets.map(street => street.record) }), { flag: 'wx' });
console.log(JSON.stringify({ scope, predecessorSha256, streets: streets.map(({ record, ...proof }) => proof), paths,
  constructionSidecarsPreserved: true, productionAdmitted: false }, null, 2));
