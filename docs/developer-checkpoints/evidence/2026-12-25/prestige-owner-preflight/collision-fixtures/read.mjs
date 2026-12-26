// Run from the pinned game checkout. Read committed bytes only. No game, job, or site replay.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const revision='c024e1a15ee39fdbef1454ff962de21c993bd118';
const git=(...args)=>execFileSync('git',args,{maxBuffer:20*1024*1024});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const bytes=path=>git('show',revision+':'+path);
const json=path=>JSON.parse(bytes(path));
const check=(path,pin)=>{const raw=bytes(path); assert.equal(sha(raw),pin,path); return JSON.parse(raw);};
const ledger='docs/developer-checkpoints/evidence/2026-12-25/prestige-ranked-placement-seven-pairs/';
const firstPath=ledger+'first-proofs.json',secondPath=ledger+'second-proofs.json';
const approvalPath='assets/civilization/ordinary-desert-production/production-approvals.json.gz';
const approved=JSON.parse(gunzipSync(bytes(approvalPath))).admissions;
const {rows:first,builderHead,builderTree}=json(firstPath),second=json(secondPath);
const find=(rows,id)=>{const hits=rows.filter(r=>r.canonicalId===id);assert.equal(hits.length,1,id);return hits[0];};
const {openVillagePlacementStage:open,villagePlacementStageScope:scopeOf,consecutiveVillageRoadStages:consecutive}
  = await import(pathToFileURL(resolve('src/civilization/placement-stage.mjs')));
const sources={}, occupied={};
function stage(key,pairFile,nativeFile,receiptFile) {
  const pair=json(pairFile), report=json(nativeFile);
  const {placement,paving}=pair, scope=scopeOf(placement);
  assert(consecutive(placement,paving,scope));
  const p=open(placement,scope).stage, r=open(paving,scope).stage;
  assert.deepEqual(p.staged,r.before);assert.deepEqual(r.plots,p.plots);assert.equal(p.plots.length,1);
  const [plot]=p.plots, {canonicalId:id,sourceVersion:version}=plot;
  assert.equal(plot.turns,0);
  const placementSha256=sha(placement),pavingSha256=sha(paving);
  const pairSha256=sha(bytes(pairFile)), nativeSha256=sha(bytes(nativeFile));
  const source=receiptFile?find(approved.some(r=>r.canonicalId===id)?approved:first,id):find(first,id);
  assert.equal(source.sourceVersion,version);
  const dimensions=source.placement?.dimensions??source.dimensions;
  if(!receiptFile){
    const ref=find(second,id);
    assert.deepEqual([ref.site,ref.seed,ref.origin,ref.turns,ref.sourceVersion,ref.pairSha256,ref.reportSha256,ref.placementSha256,ref.pavingSha256],
      [scope.site,scope.seed,plot.origin,plot.turns,version,pairSha256,nativeSha256,placementSha256,pavingSha256]);
  }
  let roadCourse=null,approach,turnContractSha256;
  if(report.results){
    assert.equal(report.site.id,scope.site);
    const row=find(report.results,id);assert.equal(row.sourceVersion,version);
    const a=row.accepted;
    assert.deepEqual([a.origin,a.turns,a.stageSha256,a.pavedStageSha256],[plot.origin,plot.turns,placementSha256,pavingSha256]);
    roadCourse=a.institutionRoad?.course??null;
    approach=a.publicApproachCourse.winner.course.map(({x,feet,z})=>[x,feet,z]);
    turnContractSha256=a.publicApproachCourse.contractSha256;
  }else{
    assert.equal(report.pairSha256,pairSha256);
    assert.deepEqual(report.proposal.road.cells,r.road);
    roadCourse=report.proposal.road.route;approach=report.proposal.approach;
    turnContractSha256=report.source.placementContractSha256;
  }
  // The placement starts with no existing edits or overlay rows. Use only actual positive
  // base edits and explicit cell or anchor locations. Do not infer occupied air or a prop envelope.
  const cells=new Set(), include=at=>cells.add(at.slice(0,3).join(','));
  assert.deepEqual(JSON.parse(p.before.base[0]).edits,[]);
  for(const [x,y,z,id] of JSON.parse(p.staged.base[0]).edits)if(id>0)include([x,y,z]);
  for(const owner of ['pack2','manual14','pack3','pack5']){
    if(!p.staged[owner]?.[0])continue;
    assert.equal(p.before[owner]?.[0],null);
    const overlay=JSON.parse(p.staged[owner][0]);
    for(const v of overlay.entries??overlay.cells)include(v.at instanceof Array?v.at:v);
  }
  occupied[key]=cells;
  sources[key]={...scope,...plot,dimensions,road:r.road.map(c=>c.at),roadCourse,approach,
    turnContractSha256,pairFile,pairSha256,placementSha256,pavingSha256,nativeFile,nativeSha256,
    ...(receiptFile&&{receiptFile,receiptSha256:sha(bytes(receiptFile))})};
}
for(const [key,id] of Object.entries({moonmoss:'r1:inn:enchanted-forest:medium:003',
  forestSchool:'r4:schoolhouse:enchanted-forest:medium:02',snowSchool:'r4:schoolhouse:snow:large:01',snowHall:'r4:civic-hall:snow:large:05'})){
  const r=find(second,id); stage(key,ledger+r.pair,ledger+r.report);
}
for(const [key,id] of [['moonweave','r1:inn:enchanted-forest:medium:005'],['snowHallFirst','r4:civic-hall:snow:large:05']]){
  const {files}=find(first,id).first;
  for(const name of ['pair','native','receipt'])check(files[name].path,files[name].sha256);
  stage(key,files.pair.path,files.native.path,files.receipt.path);
}
const base='docs/developer-checkpoints/evidence/2026-12-';
for(const [key,dir,file] of [['forestCivic','24/pixel-forest-medium-civic03-job-ready/','job-ready-receipt.json'],
  ['snowForge','25/snow-small-town-forge-job-ready/','snow-small-forge-425-job-ready-receipt.json']]){
  const path=base+dir,receipt=json(path+file),pins=receipt.artifacts??receipt.evidence;
  check(path+'native.json',pins.native);const actual=check(path+'report.json',pins.report);
  stage(key,path+'pair.json',path+'native.json',path+file);
  assert.equal(sources[key].pairSha256,pins.pair??actual.pairSha256);
}
const frostDir=base+'25/frostharbor-catalog-495/artifacts/';
const installed='4d673c44b10569919e5a130be80602014c7032b74db9f4f4ffa7c1ff725f62d9';
const frost=check(frostDir+installed,installed);
const receipt='4e1c920b8da78a09050a5f38c6d80739a4b056cdc03e75a30e9014e4ee95c41f';
const {scope}=check(frostDir+receipt,receipt);
stage('frostharbor',frostDir+frost.pairSha256,frostDir+frost.nativeSha256,frostDir+receipt);
for(const field of ['origin','seed','site','turns','pavingSha256','placementSha256'])assert.deepEqual(sources.frostharbor[field],scope[field]);
assert.equal(sources.frostharbor.pairSha256,frost.pairSha256);
assert.equal(sources.frostharbor.nativeSha256,frost.nativeSha256);

function compare(candidate,reference){
  const a=sources[candidate],b=sources[reference];
  assert.equal(a.site,b.site);assert.equal(a.generator,b.generator);
  const start=a.origin.map((x,i)=>Math.max(x,b.origin[i]));
  const end=a.origin.map((x,i)=>Math.min(x+a.dimensions[i],b.origin[i]+b.dimensions[i]));
  const span=end.map((x,i)=>x-start[i]);
  const common=[...occupied[candidate]].filter(k=>occupied[reference].has(k)).sort();
  const body=common.map(k=>k.split(',').map(Number)).filter(at=>
    at.every((x,i)=>x>=start[i]&&x<end[i])&&at[1]>start[1]);
  const samePavers=a.road.filter(at=>b.road.some(other=>other.join()===at.join()));
  return {candidate,reference,site:a.site,overlapXZ:span[0]>0&&span[2]>0?[span[0],span[2]]:null,
    sharedRecordedCells:common.length,aboveFloorSharedCells:body.length,example:body[0]??null,samePavers};
}
const comparisons=[['moonmoss','moonweave'],['forestSchool','forestCivic'],['snowSchool','snowHallFirst'],
  ['snowHall','frostharbor'],['snowHall','snowForge']].map(([a,b])=>compare(a,b));
assert.deepEqual(comparisons.map(x=>x.aboveFloorSharedCells>0),[true,true,true,true,false]);
console.log(JSON.stringify({revision,builderHead,builderTree,provenance:[firstPath,secondPath,approvalPath].map(path=>({path,sha256:sha(bytes(path))})),sources,comparisons},null,2));
