// Read-only archived armorer regression. Run inside a private q1960 staged copy.
// Point it at the extracted portable archive. No installed proof or owner writes.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';
import {resolveOriginalManual14Construction} from '../../src/civilization/manual14-expanded-world.mjs';
import {originalModuleStaticPlacements} from '../../src/civilization/settlement-materializer.mjs';
import {createPrestigeOwnerIndex} from './prestige-owner-claims.mjs';
import {planWeatherFullViews,recheckWeatherRoofOptics} from './prestige-weather-optics.mjs';

const [dir]=process.argv.slice(2);
assert(dir,'Pass the unpacked portable q1960 root');
const digest=b=>createHash('sha256').update(b).digest('hex');
function read(name,pin){
 const bytes=readFileSync(join(dir,name));
 assert.equal(digest(bytes),pin,name);
 return JSON.parse(bytes);
}
const manifest=read('portable-stock-optics-manifest-q1960.json','58c40d4651925e4a532beb850abfb880bf8c30d5c30d5ecc032b838f970e70b4');
const source=read('inputs/source.json',manifest.version),contract=read('inputs/contract.json',manifest.contract);
const entry={canonicalId:manifest.source,sourceVersion:manifest.version,placement:contract,settlements:['town']};
const catalog={get:id=>id===entry.canonicalId?entry:null,
 loadBlueprint:(id,q)=>id===entry.canonicalId&&q.version===entry.sourceVersion?source:null};
for(const site of manifest.sites){
 const get=name=>read('inputs/'+site.label+'/'+name,site.files[name]);
 const pair=get('native-pair.json'),ready=get('native-ready.json'),native=get('native-report.json');
 assert.deepEqual([ready.version,ready.contract,ready.scope,ready.plot,native.saveUnchanged],
  [manifest.version,manifest.contract,site.scope,site.plot,true]);
 const prior=get('prior-route-nominations.json');
 const old={...get('prior-camera.json'),head:manifest.head,queueRevision:manifest.revision,
  scope:site.scope,plot:site.plot,sourceVersion:manifest.version,sourcePayloadSha256:manifest.version,
  manifestSha256:manifest.manifestSha256,pairSha256:site.files['native-pair.json'],nativeReportSha256:site.files['native-report.json']};
 const shift=cell=>cell.slice(0,3).map((n,i)=>n+site.plot.origin[i]);
 const rows=originalModuleStaticPlacements(source,manifest.version).map(row=>({...row,at:shift(row.at)}));
 const roof=source.modules.filter(m=>m.role==='roof').flatMap(m=>m.cells.map(shift));
 assert.deepEqual([rows.length,roof.length],[3453,709]);
 const owner=createPrestigeOwnerIndex({ownerSnapshot:get('self-excluded-claims.json'),
  ownerPairs:get('self-excluded-owner-pairs.json').rows,queueRevision:manifest.revision,
  snapshotSha256:site.files['self-excluded-claims.json'],archiveSha256:site.files['self-excluded-owner-pairs.json']}).forSeed(site.seed);
 const review=owner.review(site.newGeometry);
 assert(!review.conflicts.length&&!review.unresolved.length&&!review.hints.length);
 const scopeAllows=([x,,z])=>!owner.occupied(x,z);
 let diagnostics;
 const result=await inspectSavedVillageStage(pair.paving,world=>{
  const started=performance.now();
  const plan=planWeatherFullViews(world,rows,roof,{old,scopeAllows,groundSeats:prior.route.concat(prior.work.route),
   onDiagnostics:r=>{diagnostics=r;}});
  const elapsedMs=performance.now()-started;
  assert(!plan.reservationSha256&&!plan.authorizationSha256);
  assert(plan.owners.length===4&&plan.views.length>=2&&plan.views.every(v=>v.countable.length===4));
  const refused=plan.views[0].seat;
  assert.throws(()=>recheckWeatherRoofOptics(world,rows,roof,plan,s=>s.join()!==refused.join()));
  const changed=structuredClone(plan);
  changed.views[0].target[0]+=1;
  assert.throws(()=>recheckWeatherRoofOptics(world,rows,roof,changed,scopeAllows));
  if(site.label==='B')assert(diagnostics['route-column']>0);
  return {site:site.label,elapsedMs,diagnostics,owners:plan.owners,views:plan.views.map(v=>v.seat),
   roof:plan.weatherRoofOptic?.seat??plan.weatherRoofBroad.label,
   roofRays:(plan.weatherRoofOptic??plan.weatherRoofBroad).roofHits.length,
   archivedReplay:true,authority:false,installed:false};
 },{allowCompactPack1:true,resolveManual14Source:x=>resolveOriginalManual14Construction(catalog,x)});
 console.log(JSON.stringify(result));
}
