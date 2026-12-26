// Verify the archived trial inputs and installed bytes without starting the game.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
const bundle=resolve(dirname(fileURLToPath(import.meta.url)),'..'), game=resolve(process.argv[2]);
const load=f=>import(pathToFileURL(join(game,f)));
const {deriveTownGrainRoles}=await load('tools/civilization/original-service-workday.mjs');
const {openVillagePlacementStage,consecutiveVillageRoadStages,villagePlacementStageScope}=await load('src/civilization/placement-stage.mjs');
const {isUntouchedTownSave}=await load('tools/civilization/desert-town-passive-receiver.mjs');
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=(...ps)=>readFileSync(join(...ps));
const json=(...ps)=>JSON.parse(read(...ps));
const inputs=join(bundle,'native-inputs');
const inputSets=new Map(),builds=new Map();
for(const subject of readdirSync(inputs).filter(k=>k!=='donors')){
 const dir=join(inputs,subject),bytes=read(dir,'intrinsic.json'),report=JSON.parse(bytes);
 const record=json(dir,'inputs.json');
 assert.equal(sha(bytes),record.intrinsicSha256);
 assert.equal(report.harness.files.length,record.filesVerified);
 for(const [name,h] of report.harness.files){
  const replacement=join(dir,'differences',name);
  const common=sha(read(game,name));
  if(existsSync(replacement)){
    assert.deepEqual(record.differences[name],{trial:h,patched:common});
    assert.equal(sha(read(replacement)),h,name);
  }else assert.equal(common,h,name);
 }
 inputSets.set(sha(bytes),{dir,report});
 console.log(subject,record.filesVerified,'pinned files verified',sha(bytes));
}
for(const k of readdirSync(join(bundle,'private-builds'))){
 const dir=join(bundle,'private-builds',k),overlay=join(dir,'overlay');
 const record=json(dir,'install.json'),manifest=read(overlay,'nonblock-stage-assets.json');
 assert.equal(sha(read(game,'nonblock-stage-assets.json')),record.basePatchedManifestSha256);
 assert.equal(sha(manifest),record.installedManifestSha256);
 const assets=JSON.parse(manifest).assets;
 assert.equal(Object.keys(assets).length,record.sourceVerified);
 for(const [asset,h] of Object.entries(assets)){
  assert(asset.startsWith('./')&&!asset.includes('..'));
  const file=asset.slice(2)||'index.html';
  const base=existsSync(join(overlay,file))?overlay:game;
  assert.equal(sha(read(base,file)),h,file);
 }
 const decision=json(overlay,'assets/civilization/ordinary-desert-production/decision.json');
 assert.equal(decision.status,'pending-canonical-review');
 builds.set(sha(manifest),decision.entries);
 console.log(k,record.sourceVerified,'private assets verified',sha(manifest));
}
for(const k of readdirSync(join(bundle,'sites'))){
 const site=join(bundle,'sites',k);
 const s=json(site,'summary.json'),req=json(site,'request.json'),r=json(site,'report.json');
 assert.equal(sha(read(site,'request.json')),s.requestSha256);
 assert.equal(json(site,'supervisor-timing.json').budgetMs,90000);
 assert(json(site,'supervisor-timing.json').elapsedMs<=90000);
 assert.deepEqual(s.source,req.source);
 assert.deepEqual(r.scope,req.scope);
 assert(builds.get(r.manifestSha256).some(e=>e.canonicalId===r.source && e.sourceVersion===r.sourceVersion));
 const {dir,report}=inputSets.get(s.intrinsicSha256);
 const raw=gunzipSync(read(dir,'intrinsic.json.geometry',r.sourceVersion+'.json.gz'));
 assert.equal(sha(raw),r.sourceVersion);
 const row=report.results.find(x=>x.sourceVersion===r.sourceVersion);
 const actual=deriveTownGrainRoles(JSON.parse(raw));
 assert.deepEqual(actual,{visitor:row.workday.visitor.room,staff:row.workday.staff.room,occupation:'barn-worker',activity:'grain handling'});
 const audit=read(game,s.audit.path).toString(),marker="ids[0]==='r1:farm-barn:snow:large:001'";
 assert.equal(sha(audit),s.audit.original);
 assert.equal(sha(audit.replace(marker,marker+'||ids[0]==='+JSON.stringify(r.source))),s.audit.candidate);
 if(req.bank){
  const bank=read(inputs,'donors',req.bank.sha256+'.json');
  assert.equal(sha(bank),req.bank.sha256);
  const b=JSON.parse(bank),scope=b.scope??villagePlacementStageScope(b.placement);
  assert.equal(scope.seed,r.scope.seed);
  assert(consecutiveVillageRoadStages(b.placement,b.paving,scope));
  const before=openVillagePlacementStage(b.placement,scope).stage.before;
  assert(isUntouchedTownSave(before,r.scope.seed));
  assert.equal(sha(JSON.stringify(before)),req.bank.beforeSha256);
  assert.equal(req.bank.beforeSha256,s.beforeSha256);
 }
 console.log(k,'verified original fixtures, room assignment, Town request, source bank and audit inputs');
}
