import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {nativeJournalDatabases} from '../cloudwell-runner/tests/helpers/duplicative-rpg-native-journal-db.mjs';
import {openStockDuplicativeWorld} from '../cloudwell-stage/src/duplicative-rpg/stock-world.mjs';
import {FourRegionWorld, fourRegionProfile} from '../cloudwell-stage/src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../cloudwell-stage/src/pack2-world.mjs';
import {createLiveMobSession} from '../cloudwell-stage/src/mobs/live-game.mjs';
import {createM7MobCollisionReader} from '../cloudwell-stage/src/mobs/ecosystem-world-geometry.mjs';
import {createMobHostView} from '../cloudwell-stage/src/mobs/host-view.mjs';
import {createMobSourceRevision} from '../cloudwell-stage/src/mobs/source-edit-epoch.mjs';
import {sampleSkyAtmosphere} from '../cloudwell-stage/src/sky-atmosphere.mjs';
import {runtimeMeshKey, runtimeSectionForY} from '../cloudwell-stage/src/world-height.mjs';
import {surveyedFrontierFauna, WALLRUNNER_SPECIES} from '../cloudwell-stage/src/veilreach-expansion/mounted-surveyed-frontier-fauna.mjs';

const began = performance.now();
const sha = raw => createHash('sha256').update(raw).digest('hex');
const reportRaw = await readFile(new URL('../cloudwell-v1280-stock-retry.json', import.meta.url));
const report = JSON.parse(reportRaw);
const stageManifest = await readFile(new URL('../cloudwell-stage/nonblock-stage-assets.json', import.meta.url));
assert.equal(sha(stageManifest), '077789184ebea5ae16b31885ec5d5939793dec9090811fc687a45836bbe2532f');
assert.equal(sha(stageManifest), report.manifestSha256);
const moduleFiles = ['main.mjs', 'duplicative-rpg/stock-world.mjs', 'duplicative-rpg/columns.mjs',
  'manual-biomes/profile-world.mjs', 'pack2-world.mjs', 'mobs/live-game.mjs', 'mobs/world-query.mjs',
  'mobs/host-view.mjs', 'mobs/ecosystem-world-geometry.mjs', 'mobs/source-edit-epoch.mjs',
  'veilreach-expansion/mounted-surveyed-frontier-fauna.mjs'];
const {assets} = JSON.parse(stageManifest);
const verifiedAssets = Object.fromEntries(await Promise.all(moduleFiles.map(async file => {
  const hash = sha(await readFile(new URL('../cloudwell-stage/src/' + file, import.meta.url)));
  assert.equal(hash, assets['./src/' + file]);
  return [file, hash];
})));
const {seed, generator, sourceVersion, originalPerch: perch} = report;
const originalClock = report.admission.first.state.original.startTime;
const sky = (clock) => {
  const sunlight = sampleSkyAtmosphere((originalClock + clock) / 1000);
  return {daylight:sunlight.daylight, light:Math.max(.42,Math.min(1,sunlight.daylight)),
    dayPhase:sunlight.daylight>.8?'day':sunlight.daylight<.17?'night':sunlight.sunDirection[0]>0?'dawn':'dusk'};
};
const firstSky = sky(report.admission.first.state.statistics.currentTime);
const failedSky = sky(report.observed.state.statistics.currentTime);
assert.equal(firstSky.dayPhase, 'day');
assert.equal(failedSky.dayPhase, 'day');
const observed = ({x, feet, z}) => [x,feet,z];
const waitPoint = observed(report.admission.first.pose);
const route = report.route.local;
const waitIndex = route.findIndex(point => point.join() === '576.5,152,523.5');
const revealPoint = route[waitIndex+1];
assert.deepEqual(revealPoint, [577.5,151,522.5]);
const sectionKey = ([x,y,z]) => runtimeMeshKey(Math.floor(x/16), Math.floor(z/16), runtimeSectionForY(y));
const ownerKey = sectionKey(perch);
assert.equal(sectionKey(waitPoint), ownerKey);
const support = [577,151,521];
const {indexedDB} = nativeJournalDatabases();
const slot = await openStockDuplicativeWorld({indexedDB, seed, create:true,
  openNative: () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)))});
const {world} = slot;
const view = slot.session.view();
const position = () => {
  const {x,y,z} = slot.session.player.pose;
  return [x,y,z];
};
const [fauna] = surveyedFrontierFauna(world, {readTime:slot.readWorldTimeMs});
assert.equal(fauna.species.id, WALLRUNNER_SPECIES);
assert.deepEqual(fauna.perch, perch);
assert.equal(world.base.upperSourceProfile.sourceVersion, sourceVersion);
assert.equal(fauna.active(firstSky.dayPhase), true);
const originalWorldBytes = JSON.stringify([world.save(), world.pack2Snapshot()]);
const sourceRevision = createMobSourceRevision(world);
let ownerResident = true;
const resident = (cx,cz,section) => ownerResident || runtimeMeshKey(cx,cz,section) !== ownerKey;
const readSky = () => firstSky;
const query = createMobHostView(createM7MobCollisionReader(world), {
  sectionAt:runtimeSectionForY, resident, revision:sourceRevision,
  skyAt:readSky, biomeAt:() => ({id:'alpine',hazard:false}), caveAt:() => ({ready:true}),
});
const stores = new Map();
const storage = {getItem:key => stores.get(key) ?? null, setItem:(key,value) => stores.set(key,value)};
const mobs = createLiveMobSession({world, seed, storage, nativeFauna:[fauna], resident,
  physicalSections:true, sourceRevision, playerAt:position, playerGrounded:() => slot.movementState().onGround,
  skyAt:readSky, biomeAt:() => 'alpine', caveAt:() => ({underground:false}), allowWrites:() => !slot.inputBlocked});

function walk(target, tight = false) {
  const distanceGoal = tight ? .065 : .13;
  for (let count = 0; count < 280; count++) {
    const [x,y,z] = position();
    const dx = target[0]-x, dz = target[2]-z;
    const range = Math.hypot(dx,dz);
    if (range < distanceGoal && Math.abs(target[1]-y) < .055 && slot.movementState().onGround) return count;
    assert.ok(slot.step(range < .035 ? {} : {forward:1,yaw:Math.atan2(dx,dz)}));
  }
  assert.fail(JSON.stringify({target,pose:position()}));
}
function snapshot(label, advances = 20) {
  const pose = position();
  for (let tick = 0; tick < advances; tick++) mobs.advance(.03);
  return {label,pose, distance:Math.hypot(...pose.map((value,i)=>value-perch[i])),
    perchColumn:view.hasColumn(support[0],support[2]), knownGpuRegion:query.residentAt(perch),
    nativeSupport:world.base.naturalAndLandmarkBlock(...support), stockSupport:world.get(...support),
    volume:query.volume(perch,fauna.species.body), grounded:query.grounded(perch,fauna.species.body),
    ownerObservation:fauna.observe(query,pose,firstSky.dayPhase), sourceRevision:sourceRevision(),
    actors:mobs.nativeFaunaActors(WALLRUNNER_SPECIES).map(({id,position,origin})=>({id,position,origin})),
    ticks:advances, status:mobs.status()};
}

try {
  const [x,y,z] = observed(report.beforeGuard.pose);
  slot.session.arrive(10_000, 'overworld', {x,y,z,yaw:report.beforeGuard.pose.yaw,pitch:0});
  assert.ok(slot.step({}));
  const stepCounts = route.slice(1,waitIndex+1).map(point => walk(point));
  const before = snapshot('stock wait in annulus with same resident region');
  assert.ok(before.distance>=2 && before.distance<=19);
  assert.equal(before.knownGpuRegion,true);
  assert.equal(before.perchColumn,false);
  assert.ok(before.nativeSupport>0);
  assert.equal(before.stockSupport,0);
  assert.equal(before.grounded,false);
  assert.equal(before.ownerObservation,null);
  assert.equal(before.actors.length,0);
  const revealSteps = walk(revealPoint);
  const reveal = snapshot('next original grounded route point inside minimum spawn distance');
  assert.ok(reveal.distance<2);
  assert.equal(reveal.perchColumn,true);
  assert.equal(reveal.stockSupport,before.nativeSupport);
  assert.equal(reveal.grounded,true);
  assert.equal(reveal.ownerObservation,null);
  assert.equal(reveal.actors.length,0);
  const returnSteps = walk(route[waitIndex]);
  ownerResident = false;
  const noRegion = snapshot('return to annulus with physical column but no GPU region');
  assert.equal(noRegion.perchColumn,true);
  assert.equal(noRegion.knownGpuRegion,false);
  assert.equal(noRegion.grounded,false);
  assert.equal(noRegion.actors.length,0);
  ownerResident = true;
  const after = snapshot('same annulus with original stock column and resident GPU region');
  assert.equal(after.knownGpuRegion,true);
  assert.equal(after.perchColumn,true);
  assert.equal(after.grounded,true);
  assert.deepEqual(after.ownerObservation,perch);
  assert.equal(after.actors.length,1);
  assert.deepEqual(after.actors[0].origin,perch);
  assert.ok([reveal,noRegion,after].every(step=>step.sourceRevision===before.sourceRevision));
  assert.equal(JSON.stringify([world.save(), world.pack2Snapshot()]),originalWorldBytes);
  const result = {scope:'signed v1280 native rerun of original local stock route from observed beforeGuard pose with controlled GPU residency, exact browser capture not repeated',
    failedRunSha256:sha(reportRaw),version:report.version,manifestSha256:sha(stageManifest),verifiedAssets,seed,generator,sourceVersion,
    recordedWait:{position:waitPoint,distance:Math.hypot(...waitPoint.map((value,i)=>value-perch[i])),firstSky,failedSky},
    perch,support,ownerKey,body:fauna.species.body,stepCounts,revealSteps,returnSteps,
    observations:[before,reveal,noRegion,after],worldEditsUnchanged:true,browserStarts:0,elapsedMs:performance.now()-began};
  await writeFile(new URL('./native-result.json',import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(result,null,2));
} finally {mobs.dispose(); slot.close();}
