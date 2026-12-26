// From the development checkout, node PATH/verify.mjs PATH/second-proofs.json
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
const {openVillagePlacementStage:open,villagePlacementStageScope:scopeOf,consecutiveVillageRoadStages:consecutive}=
 await import(pathToFileURL(resolve('src/civilization/placement-stage.mjs')));
const base=dirname(process.argv[2]);
const json=p=>JSON.parse(read(p)), sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const first=json(resolve(base,'first-proofs.json')), ledger=json(process.argv[2]);
const found=new Set();
for (const item of ledger) {
 const {canonicalId:id,sourceVersion,turnContractSha256,seed}=item;
 const a=first.rows.find(x=>x.canonicalId===id);
 assert(a&&!found.has(id));found.add(id);
 assert.equal(sourceVersion,a.sourceVersion);assert.equal(turnContractSha256,a.turnContractSha256);
 assert.notEqual(seed,a.first.seed);
 assert(item.elapsedMs>0&&item.elapsedMs<=90000);
 const check=(path,pin)=>{const bytes=read(path);assert.equal(sha(bytes),pin,path);return JSON.parse(bytes)};
 const old=check(a.first.files.pair.path,a.first.files.pair.sha256);
 assert(consecutive(old.placement,old.paving??old.paved,scopeOf(old.placement)));
 assert.equal(scopeOf(old.placement).seed,a.first.seed);
 assert.equal(sha(read(a.first.files.receipt.path)),a.first.files.receipt.sha256);
 const pair=check(resolve(base,item.pair),item.pairSha256), report=check(resolve(base,item.report),item.reportSha256);
 const {placement,paving}=pair, scope=scopeOf(placement);
 assert.deepEqual(scope,{site:item.site,seed,generator:a.first.generator});
 assert(consecutive(placement,paving,scope));
 assert.equal(sha(placement),item.placementSha256);assert.equal(sha(paving),item.pavingSha256);
 const p=open(placement,scope).stage, r=open(paving,scope).stage;
 assert.deepEqual(p.plots,[{canonicalId:id,sourceVersion,origin:item.origin,turns:item.turns}]);
 assert.deepEqual(JSON.parse(p.before.base[0]).edits,[]);
 assert.equal(sha(JSON.stringify(p.before)),item.beforeSha256);
 assert.deepEqual(p.staged,r.before);
 assert(r.road.length>0&&r.road.length===item.roadCells);
 if(report.results){
  assert(report.saveUnchanged&&report.productionQualified===false);
  assert.equal(report.site.id,scope.site);
  const row=report.results.find(x=>x.canonicalId===id&&x.sourceVersion===sourceVersion);
  assert.equal(row.state,'native-placement');const win=row.accepted;
  assert.equal(win.stageSha256,item.placementSha256);assert.equal(win.pavedStageSha256,item.pavingSha256);
  assert.equal(win.publicApproachCourse.contractSha256,item.turnContractSha256);
  assert(win.publicApproachCourse.winner.forward.ok&&win.publicApproachCourse.winner.reverse.ok);
 }else{
  assert(report.ok&&report.sourceUnchanged&&report.admitted===false);
  assert.equal(report.pairSha256,item.pairSha256);
  assert.equal(report.source.placementContractSha256,turnContractSha256);
  assert.equal(sha(pair.planBytes),report.planSha256);
 }
 console.log(id,scope.site,item.elapsedMs,'ms',r.road.length,'road cells');
}
