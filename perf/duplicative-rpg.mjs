import assert from 'node:assert/strict';
import {availableParallelism, cpus, platform, arch} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {ColumnIndex} from '../src/duplicative-rpg/columns.mjs';
import {EchoInstances} from '../src/duplicative-rpg/echo-instances.mjs';
import {LifetimeWriter} from '../src/duplicative-rpg/recording.mjs';
import {DuplicativeSession, MODE, SAVE_SCHEMA} from '../src/duplicative-rpg/session.mjs';
import {LEGACY_GENERATOR, CURRENT_GENERATOR, openCanonicalOverworld} from '../src/duplicative-rpg/voxel-adapter.mjs';

const sizes = [10,100,500,1000,5000,10000];
const scenario = process.argv[3] ?? 'shared';
if (!process.argv[2]) {
  const choice = process.env.DUPLICATIVE_BENCH_SCENARIOS?.split(',') ?? ['shared','dispersed','canonical'];
  const results = [];
  for (const kind of choice) for (const n of sizes) {
    const result = spawnSync(process.execPath,['--expose-gc',fileURLToPath(import.meta.url),String(n),kind],
      {encoding:'utf8'});
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(result.stderr);
    results.push(JSON.parse(result.stdout));
  }
  console.log(JSON.stringify({node:process.version,platform:platform(),arch:arch(),cpu:cpus()[0].model,
    availableCPUs:availableParallelism(), results},null,2));
  process.exit(0);
}
const n = Number(process.argv[2]);
assert.ok(Number.isSafeInteger(n) && n > 0);
const canonical = scenario==='canonical';
const history = new ColumnIndex();
const original = {seed:179,generator:canonical ? CURRENT_GENERATOR : LEGACY_GENERATOR,dimension:'overworld',
  startTime:0,spawn:{x:.5,y:12,z:.5,yaw:0,pitch:0}};
const recordings = [];
let bytes = 0, events = 0, actions = 0;
for (let id=1; id<=n; id++) {
  const writer = new LifetimeWriter(id);
  const lane = scenario==='dispersed' ? (id % 128)-64 : id%8-4;
  for (let step=1; step<=60; step++) {
    const at = step*20000+(id%41)*200;
    writer.append({at,kind:'move',pose:{x:.5+lane*step/60,y:12,z:.5+step/5,yaw:.1,pitch:0}});
    if (step%10===0) writer.append({at,kind:'action',receipt:{domain:'gather',operation:'qualified-receipt',
      inventory:[['bag:0',{item:'stone',count:step/10}]],outcome:{item:'stone',count:1}}});
  }
  writer.append({at:1300000+(id%41)*200,kind:'death',cause:'benchmark'});
  const rec = writer.snapshot();
  recordings.push(rec);
  bytes += rec.data.length;
  events += rec.count;
}
const baseline = () => ({
  seed:original.seed,natural(x,y,z) { return y>10+(Math.imul(x,31337)^z)%3 ? 0 : (y<-16?8:3); }
});
const fixture = {
  state:{mode:MODE,schema:SAVE_SCHEMA,identity:original,clock:0,lives:n,discovery:[...history.tiles()],
    active:new LifetimeWriter(n+1).snapshot()},
  recordings
};
const ports = {
  openSource:canonical ? openCanonicalOverworld : baseline,
  openProjection() { return {apply() { actions++; return true; }}; }
};
global.gc?.();
const start = performance.now();
const hydrateCpuStarted = process.cpuUsage();
const session = DuplicativeSession.restore(fixture,ports);
const hydrateMs = performance.now()-start;
const hydrateCpu = process.cpuUsage(hydrateCpuStarted);
global.gc?.();
const heapAfterHydrateMiB = process.memoryUsage().heapUsed/1048576;
const expectedActions = n*6;
const render = new EchoInstances();
const combined = [], replay = [], projection = [];
const budget = 1024;
let slices = 0, totalDraws = 0, checksum = 0;
const maxActive = session.statistics().activeHistoricalLives, replayStarted = performance.now();
const replayCpuStarted = process.cpuUsage();
for (let frame=0;frame<=84;frame++) {
  const tick = frame*16667;
  let slice;
  do {
    const t0 = performance.now();
    slice = session.advanceTo(tick,{eventBudget:budget});
    const t1 = performance.now();
    render.collect(session,{dimension:'overworld',x:.5,y:12,z:.5},(_lod,buffer,count) => {
      totalDraws++;
      checksum += buffer[2]*count;
    });
    const t2 = performance.now();
    combined.push(t2-t0);
    replay.push(t1-t0);
    projection.push(t2-t1);
    slices++;
  } while (!slice.reached);
}
const replayWallMs = performance.now() - replayStarted;
const replayCpu = process.cpuUsage(replayCpuStarted);
assert.equal(actions,expectedActions);
assert.equal(session.statistics().activeHistoricalLives,0);
assert.ok(checksum>=0);
const toPercentiles = data => {
  data.sort((a,b)=>a-b);
  return Object.fromEntries([.5,.95,1].map(p => [p===1?'max':p===.95?'p95':'p50',+data[Math.ceil(data.length*p)-1].toFixed(3)]));
};
const saveStarted = performance.now();
const delta = session.checkpoint({afterLifetime:n});
const incrementalSnapshotMs = performance.now()-saveStarted;
assert.equal(delta.recordings.length,0);
console.log(JSON.stringify({scenario,n,events,actions,encodedBytes:bytes,hydrateMs:+hydrateMs.toFixed(2),
  hydrateCpuMs:(hydrateCpu.user+hydrateCpu.system)/1000,
  heapAfterHydrateMiB:+heapAfterHydrateMiB.toFixed(2),peakRssMiB:+(process.resourceUsage().maxRSS/1024).toFixed(2),
  activeAtStart:maxActive, slices, replayWallMs:+replayWallMs.toFixed(2), replayCpuMs:(replayCpu.user+replayCpu.system)/1000,
  totalDrawBatches:totalDraws, replayMs:toPercentiles(replay),
  collectMs:toPercentiles(projection), combinedSliceMs:toPercentiles(combined),
  incrementalSnapshotMs:+incrementalSnapshotMs.toFixed(2), terrainCacheBytes:session.cacheBytes,
  materializedColumns:session.statistics().materializedColumns, result:'PASS'}));
