import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const [checkout, stagePath, reportPath, ...extra] = process.argv.slice(2);
assert.ok(checkout && stagePath && reportPath && !extra.length,
  'Pass exact v587, the compressed paved Eastern town stage and a report path.');
const head = '198166132aa4863b6c178f83994f4f00481fe534';
const git = (...args) => execFileSync('git', args, { cwd: checkout, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), head);
assert.equal(git('status', '--porcelain'), '');
const load = path => import(pathToFileURL(resolve(checkout, path)));
const assets = 'assets/civilization/negative1247-v55-eastern-desert-town/';
const [ { review }, { tavernWorkday }, { easternDesertTownHomes }, { openVillagePlacementStage },
  { createM7MobCollisionReader }, { createWorldQuery }, { ELDERWOOD_WORKERS }, { inspectSavedVillageStage },
  { walkResidentRoute }, { VILLAGE_ROAD_PAVING_ID } ] = await Promise.all([
  load(assets + 'review.mjs'), load(assets + 'saffroncup-workday.mjs'), load(assets + 'residents.mjs'),
  load('src/civilization/placement-stage.mjs'), load('src/mobs/ecosystem-world-geometry.mjs'), load('src/mobs/world-query.mjs'),
  load('src/world-ascension/aetherwilds-workplace-actors.mjs'), load('tools/civilization/village-plot-replay.mjs'),
  load('tools/civilization/resident-route-traversal.mjs'), load('src/civilization/village-road.mjs'),
]);

const bundle = JSON.parse(gunzipSync(await readFile(stagePath)));
const sha = value => createHash('sha256').update(value).digest('hex');
assert.equal(sha(bundle.placement), review.placementSha256);
assert.equal(sha(bundle.paved), review.pavedStageSha256);
const { stage } = openVillagePlacementStage(bundle.paved, review.scope);
const resident = easternDesertTownHomes.find(home => home.id.endsWith(':medium-010-bedroom-west'));
assert.ok(resident && resident.id !== tavernWorkday.residentId);
assert.deepEqual(stage.plots.find(plot => plot.canonicalId === resident.house),
  { canonicalId: resident.house, sourceVersion: resident.sourceVersion, origin: resident.origin, turns: resident.turns });
const same = (a, b) => a.every((value, index) => value === b[index]);
const homeExit = tavernWorkday.route.findIndex(point => same(point, resident.route[0]));
const station = [1971.5, 9.93017578125, 2673.5];
const stop = tavernWorkday.route.findIndex(point => same(point, station));
assert.ok(homeExit >= 0 && stop - homeExit > 8);
const walk = [...resident.route.toReversed(), ...tavernWorkday.route.slice(homeExit + 1, stop + 1)];
const pavement = tavernWorkday.route.slice(stop - 7, stop + 1).map(point => point.map(Math.floor));
const roadCells = new Set(stage.road.map(({ at }) => at.join(',')));
assert.ok(pavement.every(point => roadCells.has(point.join(','))));
const guard = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:leaf-weaver');
const species = { ...guard.species, id: resident.id, movement: { ...guard.species.movement, stepHeight: tavernWorkday.stepHeight } };

const proof = await inspectSavedVillageStage(bundle.paved, world => {
  const before = world.save();
  const bed = world.pack5Layer.cell(resident.bed);
  assert.equal(bed.symbolicId, 'pack5:082');
  assert.equal(bed.variant, resident.bedVariant);
  assert.equal(bed.rotation, resident.bedRotation);
  assert.ok(pavement.every(at => world.get(...at) === VILLAGE_ROAD_PAVING_ID));
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const outward = walkResidentRoute(query, walk, review.scope.seed, species);
  const returning = walkResidentRoute(query, walk.toReversed(), review.scope.seed, species);
  assert.deepEqual(world.save(), before);
  return { outward, returning, originalPavingObserved: true, sourceSavePreserved: true };
});
await writeFile(reportPath, JSON.stringify({ head, scope: review.scope, placementSha256: review.placementSha256,
  pavedStageSha256: review.pavedStageSha256, resident: { id: resident.id, house: resident.house, sourceVersion: resident.sourceVersion,
    origin: resident.origin, turns: resident.turns, bed: resident.bed, room: resident.room },
  species: guard.id, stepHeight: species.movement.stepHeight, station, pavement, waypoints: walk.length, route: walk, ...proof }, null, 2) + '\n');
if (!proof.outward.ok || !proof.returning.ok) process.exitCode = 1;
