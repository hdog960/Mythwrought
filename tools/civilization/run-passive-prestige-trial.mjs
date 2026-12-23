// One authorized disposable Village trial. No catalog writes or site grants.
// Run at the project root. The destination and its sibling timing record must be fresh.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, mkdir, open, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { passiveEvidenceProfile, preflightPassiveStops } from './passive-evidence-profile.mjs';
import { inspectPrestigeCandidatePair } from './prestige-candidate-pair.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';

const start=performance.now();
const [mode,input,inputPin,destination,geometry,version,seal,stops,...extra]=process.argv.slice(2);
const finishArgs=extra.at(-3)==='--auto-handoff'?extra.splice(-3):[];
const ticketArgs=extra.at(-4)==='--admission-ticket'?extra.splice(-4):[];
const boundMode=mode==='--bound';
const pin=x=>/^[a-f0-9]{64}$/.test(x??'');
assert((!finishArgs.length||boundMode&&pin(finishArgs[2])) && (mode==='--discover'&&!ticketArgs.length||boundMode&&ticketArgs.length===4&&pin(ticketArgs[2])&&['0','1'].includes(ticketArgs[3])) && destination && geometry && stops && [inputPin,version,seal].every(pin) &&
  (!extra.length || (extra.length===4 && extra[0]==='--pending-intrinsic' && pin(extra[3]))),
  '--discover|--bound REQUEST REQUEST_SHA NEW_TRIAL_DIR SOURCE_JSON_OR_GZ SOURCE_VERSION_SHA MANIFEST_SHA INTERIOR_STOPS_JSON [--pending-intrinsic BUILDER REPORT REPORT_SHA] [--admission-ticket TICKET TICKET_SHA SLOT] [--auto-handoff PLAN PLAN_SHA]');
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
  info.phase='receipt-preflight';
  const preflightStart=elapsed();
  let profile;
  try{profile=passiveEvidenceProfile(source,request.producer);}catch(e){if(boundMode)throw e;}
  const requestedStops=JSON.parse(stops);
  if(profile&&(!profile.lighthouse||boundMode))info.accessObligations=preflightPassiveStops(source,profile,requestedStops);
  else {
    assert(Array.isArray(requestedStops)&&requestedStops.length<=32&&requestedStops.every(point=>
      Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)&&
      source.walkable.some(at=>at.every((n,i)=>Math.floor(point[i])===n))));
    info.accessObligations={state:'legacy-trial-no-ticket-handoff'};
  }
  if(boundMode){
    assert(profile&&request.producer==='frozen-builder','Bound trial needs a supported frozen passive profile');
    if(profile.lighthouse)assert(extra.length===4,'Bound lighthouse requires exact stock intrinsic and Builder');
    const {checkPassiveTicketDispatch}=await import('./compile-passive-admission-ticket.mjs');
    const [,ticketFile,ticketSha256,slot]=ticketArgs;
    const binding=await checkPassiveTicketDispatch({ticketFile,ticketSha256,slot:Number(slot),requestFile:input,requestSha256:inputPin});
    const ticket=JSON.parse(await readFile(ticketFile));
    assert.equal(sha(JSON.stringify(ticket)+'\n'),binding.ticketSha256);
    assert.deepEqual(ticket.obligations,info.accessObligations);
    assert.equal(ticket.build.seal,seal);
    await mkdir(trial);
    await writeFile(join(trial,'request.json'),raw,{flag:'wx'});
  }
  const manifest=await readFile('nonblock-stage-assets.json'), worker=await readFile('sw-m5.js');
  assert.equal(sha(manifest),seal,'Wrong frozen cache manifest before native');
  assert.equal(sha(worker),JSON.parse(manifest).assets['./sw-m5.js'],'Wrong frozen shell before native');
  info.release=worker.toString().match(/const ASSET_RELEASE='([^']+)'/)[1];
  info.ms.receiptPreflight=elapsed()-preflightStart;
  info.seed=request.seed;
  info.canonicalId=source.id;
  run('native','tools/civilization/prepare-initial-prestige.mjs',boundMode?[input,inputPin,join(trial,'plan'),...extra,...ticketArgs]:[mode,input,inputPin,trial,...extra]);
  info.phase='pair';
  const native=JSON.parse(await readFile(join(trial,'plan/summary.json')));
  const bound=await readFile(join(trial,'request.json')), pair=await readFile(pairFile);
  const acquisition=boundMode?null:JSON.parse(await readFile(join(trial,'acquisition.json')));
  if(acquisition){assert.equal(acquisition.inputPin,inputPin);assert.equal(acquisition.request,sha(bound));}
  else assert.equal(sha(bound),inputPin);
  assert.equal(native.inputSha256,sha(bound));
  assert.deepEqual(native.source,request.source);
  assert(native.ok && native.sourceUnchanged && native.authority==='detached-only' && native.admitted===false);
  const {prestigePlanSha256}=inspectPrestigeCandidatePair(pair,native.pairSha256,request.source);
  const {scope,planBytes,placement,paving}=JSON.parse(pair), plan=JSON.parse(planBytes);
  assert.equal(prestigePlanSha256,native.planSha256);
  assert.deepEqual(plan.original,{canonicalId:source.id,sourceVersion:version});
  assert.deepEqual(scope,{seed:request.seed,generator:acquisition?.generator??'mythwrought-world-ascension-v120',site:(acquisition?.site??request.site).id});
  assert.deepEqual(scope,plan.scope);
  assert.deepEqual(openVillagePlacementStage(placement,scope).stage.before,request.before);
  assert(plan.road.cells.length && plan.beforeSha256===request.beforeSha256);
  Object.assign(info,{scope,pairPin:native.pairSha256,planSha256:native.planSha256,acquisitionMs:acquisition?.milliseconds});
  info.phase='shell';
  assert.equal(sha(await readFile('nonblock-stage-assets.json')),seal,'Frozen cache manifest changed during native');
  // The unchanged launcher regenerates and compares the entire manifest before starting Chromium.
  run('browser','tests/civ-prestige-initial-road-browser.mjs',[pairFile,info.pairPin,geometry,seal,live,stops,...(boundMode&&profile.lighthouse?['--lighthouse',...extra.slice(1)]:[])]);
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
  if(boundMode){
    const deposit=JSON.parse(await readFile(join(trial,'plan/admission-native-deposit.json')));
    assert.equal(deposit.nativePairSha256,native.pairSha256);
    await writeFile(join(live,'admission-browser-observation.json'),JSON.stringify({schema:'mythwrought.admission-browser-observation.v1',
      ticketSha256:deposit.ticketSha256,slotIndex:deposit.slotIndex,nativePairSha256:native.pairSha256,
      reportSha256:sha(bytes),launchSha256:sha(evidence),authority:false})+'\n',{flag:'wx'});
  }
  if(boundMode&&info.accessObligations.requireSupplementalStockNativeInterior.length){
    info.phase='supplemental-native-interior';
    const {observeDeepPassiveInterior}=await import('./observe-deep-passive-interior.mjs');
    const supplemental=await observeDeepPassiveInterior({source,pairBytes:pair,reportBytes:bytes});
    await writeFile(join(live,'supplemental-interior-native.json'),JSON.stringify(supplemental,null,2)+'\n',{flag:'wx'});
  }
  if(finishArgs.length){
    info.phase='admission-hardening';
    const {finishBoundPassiveTrials}=await import('./finish-bound-passive-trials.mjs');
    info.admissionHandoff=await finishBoundPassiveTrials({planFile:finishArgs[1],planSha256:finishArgs[2],ticketFile:ticketArgs[1],
      ticketSha256:ticketArgs[2],trial,slot:Number(ticketArgs[3])});
  }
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
