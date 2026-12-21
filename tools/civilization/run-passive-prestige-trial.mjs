// One authorized disposable Village trial. No catalog writes or site grants.
// Run at the project root. The destination and its sibling timing record must be fresh.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, open, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { inspectPrestigeCandidatePair } from './prestige-candidate-pair.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';

const start=performance.now();
const [mode,input,inputPin,destination,geometry,version,seal,stops,...extra]=process.argv.slice(2);
const pin=x=>/^[a-f0-9]{64}$/.test(x??'');
assert(mode==='--discover' && destination && geometry && stops && [inputPin,version,seal].every(pin) &&
  (!extra.length || (extra.length===4 && extra[0]==='--pending-intrinsic' && pin(extra[3]))),
  '--discover REQUEST REQUEST_SHA NEW_TRIAL_DIR SOURCE_JSON_OR_GZ SOURCE_VERSION_SHA MANIFEST_SHA INTERIOR_STOPS_JSON [--pending-intrinsic BUILDER REPORT REPORT_SHA]');
const trial=resolve(destination), live=join(trial,'live'), pairFile=join(trial,'plan/pair.json');
const sha=b=>createHash('sha256').update(b).digest('hex');
const timing=await open(trial+'.timing.json','wx');
const info={ok:false,started:new Date().toISOString(),inputPin,version,seal,phase:'inputs',ms:{},admitted:false};
const elapsed=()=>Math.round(performance.now()-start);
function run(phase,file,args,capture=false){
  info.phase=phase;
  const began=elapsed();
  const child=spawnSync(process.execPath,[file,...args],{encoding:'utf8',stdio:['ignore',capture?'pipe':'ignore','pipe']});
  info.ms[phase]=elapsed()-began;
  if(child.error)throw child.error;
  if(child.status!==0)throw Error(phase+' failed ('+(child.signal??child.status)+') '+child.stderr.slice(-1600));
  return child.stdout;
}
try {
  await assert.rejects(lstat(trial),{code:'ENOENT'});
  const raw=await readFile(input), payload=await readFile(geometry);
  assert.equal(sha(raw),inputPin);
  const request=JSON.parse(raw), source=JSON.parse(geometry.endsWith('.gz')?gunzipSync(payload):payload);
  assert.equal(sha(JSON.stringify(source)),version);
  assert.equal(request.source.sourceVersion,version);
  assert.equal(request.source.canonicalId,source.id);
  const interior=JSON.parse(stops);
  assert(Array.isArray(interior)&&interior.length<=32&&interior.every(point=>
    Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)&&
    source.walkable.some(at=>at.every((n,i)=>Math.floor(point[i])===n))));
  info.seed=request.seed;
  info.canonicalId=source.id;
  run('native','tools/civilization/prepare-initial-prestige.mjs',[mode,input,inputPin,trial,...extra]);
  info.phase='pair';
  const native=JSON.parse(await readFile(join(trial,'plan/summary.json')));
  const bound=await readFile(join(trial,'request.json')), pair=await readFile(pairFile);
  const acquisition=JSON.parse(await readFile(join(trial,'acquisition.json')));
  assert.equal(acquisition.inputPin,inputPin);
  assert.equal(acquisition.request,sha(bound));
  assert.equal(native.inputSha256,sha(bound));
  assert.deepEqual(native.source,request.source);
  assert(native.ok && native.sourceUnchanged && native.authority==='detached-only' && native.admitted===false);
  const {prestigePlanSha256}=inspectPrestigeCandidatePair(pair,native.pairSha256,request.source);
  const {scope,planBytes,placement,paving}=JSON.parse(pair), plan=JSON.parse(planBytes);
  assert.equal(prestigePlanSha256,native.planSha256);
  assert.deepEqual(plan.original,{canonicalId:source.id,sourceVersion:version});
  assert.deepEqual(scope,{seed:request.seed,generator:acquisition.generator,site:acquisition.site.id});
  assert.deepEqual(scope,plan.scope);
  assert.deepEqual(openVillagePlacementStage(placement,scope).stage.before,request.before);
  assert(plan.road.cells.length && plan.beforeSha256===request.beforeSha256);
  Object.assign(info,{scope,pairPin:native.pairSha256,planSha256:native.planSha256,acquisitionMs:acquisition.milliseconds});
  info.phase='shell';
  const manifest=await readFile('nonblock-stage-assets.json'), worker=await readFile('sw-m5.js');
  assert.equal(sha(manifest),seal);
  assert.equal(sha(worker),JSON.parse(manifest).assets['./sw-m5.js']);
  info.release=worker.toString().match(/const ASSET_RELEASE='([^']+)'/)[1];
  // The unchanged launcher regenerates and compares the entire manifest before starting Chromium.
  run('browser','tests/civ-prestige-initial-road-browser.mjs',[pairFile,info.pairPin,geometry,seal,live,stops]);
  info.phase='readback';
  const bytes=await readFile(join(live,'report.json')), report=JSON.parse(bytes);
  assert(report.ok && !report.errors.length && report.originClosed==='ECONNREFUSED' &&
    report.settingsSave==='World edits verified and saved' && report.release===info.release);
  assert.deepEqual([report.pairPin,report.manifestPin,report.scope],[info.pairPin,seal,scope]);
  assert.deepEqual(report.expected,[sha(placement),sha(paving)]);
  assert.deepEqual(report.before,report.saved);
  assert.deepEqual(report.saved,report.cold);
  for(const [trip,points] of [[report.inward,report.route],[report.outward,report.route.toReversed()]]){
    assert.deepEqual(trip.completed.map(c=>c.point),points);
    for(const {point:[x,y,z],reached:p} of trip.completed)assert(p.onGround && p.creative===false &&
      p.seed===scope.seed && Math.abs(p.feet-y)<=.025 && Math.hypot(p.x-x,p.z-z)<=.18);
  }
  info.browserElapsed=report.elapsed;
  const evidence=run('sessions','tests/helpers/civ-prestige-session-evidence.mjs',[live],true);
  assert.equal(JSON.parse(evidence).reportSha256,sha(bytes));
  await writeFile(join(live,'launch.json'),evidence,{flag:'wx'});
  info.phase='complete';
  info.ok=true;
} catch(error) {
  info.reason=String(error.message).slice(0,1800);
  if(info.phase==='native')try{
    const n=JSON.parse(await readFile(join(trial,'plan/summary.json')));
    info.nativeState=n.state;
    info.acquisitionMs=JSON.parse(await readFile(join(trial,'acquisition.json'))).milliseconds;
    info.refusal=n.metrics?.stockRefusals?.[0]??n.metrics?.firstRefusal??n.metrics?.brush?.attempts?.[0]??n.metrics?.refusals;
    if (n.state) info.reason=n.state;
  }
  catch{/* Discovery can refuse before producing any files. */}
  process.exitCode=1;
} finally {
  info.totalMs=elapsed();
  const data=JSON.stringify(info,null,2)+'\n';
  await timing.writeFile(data);
  await timing.close();
  process.stdout.write(data);
}
