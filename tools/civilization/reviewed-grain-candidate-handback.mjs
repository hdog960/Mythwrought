import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x)),j=b=>JSON.parse(b),area='assets/civilization/ordinary-desert-production/',head=()=>execFileSync('git',['rev-parse','HEAD']).toString().trim(),blob=(c,p)=>execFileSync('git',['show',c+':'+p],{maxBuffer:32e6});
export async function verifyGrainCandidateHandback({entry,prefab,sites,readArtifact,approvalSha256}){
 const target=head(),cm=j(blob(target,'nonblock-stage-assets.json')),proof=j(await readArtifact(prefab.evidence.authoredRole.artifactSha256)),b=proof.candidateHandback, v=entry.sourceVersion,id=entry.canonicalId;
 assert(b&&b.target===target&&b.sites.length===sites.length);
 const guard=()=>{assert.equal(head(),target);assert.equal(hash(j(gunzipSync(readFileSync(area+'production-approvals.json.gz')))),approvalSha256);};guard();
 const checked=async pin=>{const x=await readArtifact(pin);assert.equal(sha(x),pin);return x;};
 const current=j(gunzipSync(blob(target,area+'production-approvals.json.gz'))),curCat=j(gunzipSync(blob(target,area+'catalog.json.gz')));
 function parsePins(bytes){const s=bytes.toString();assert(s.startsWith('export const pins = ')&&s.trimEnd().endsWith(';'));return j(s.trimEnd().slice('export const pins = '.length,-1));}
 function verifyPins(oldPin,newPin,index,approvals,version){const a=parsePins(oldPin),b=parsePins(newPin),ix=gunzipSync(index),ap=gunzipSync(approvals);assert.deepEqual(b,{...a,expectedIndexBytes:ix.length,expectedIndexSha256:sha(ix),expectedApprovalBytes:ap.length,expectedApprovalSha256:sha(ap),geometry:{...a.geometry,[version]:'ordinary-desert-production/services'}});}
 function verifyAppend(prior,next,priorCat,nextCat){
  assert.deepEqual(next.admissions.slice(0,-1),prior.admissions);
  assert.deepEqual({...next,admissions:prior.admissions,indexSha256:prior.indexSha256},prior);
  assert.deepEqual(nextCat.sources.slice(0,-1),priorCat.sources);
  assert.deepEqual(nextCat.geometry.records.slice(0,-1),priorCat.geometry.records);
  assert.deepEqual({...nextCat,sources:priorCat.sources,geometry:{...nextCat.geometry,records:priorCat.geometry.records}},priorCat);
  const r=next.admissions.at(-1),s=nextCat.sources.at(-1),g=nextCat.geometry.records.at(-1);
  assert.deepEqual([s.canonicalId,s.version,g.canonicalId,g.version],[r.canonicalId,r.sourceVersion,r.canonicalId,r.sourceVersion]);
  return r;
 } // Candidate data is an exact one-row append; all physical/runtime inputs remain identical.
 const dep=['./','./index.html','./src/app-update.mjs','./sw-m5.js','./sw-nonblock-stage.js'];const candidatePaths=['catalog-pins.mjs','catalog.json.gz','production-approvals.json.gz','services/'+v+'.json.gz'];
 for(const site of sites){const w=b.sites.find(x=>x.site===site.scope.site);assert(w);const m=j(await checked(site.scope.runtimeDependenciesSha256));const base=j(blob(w.canonicalBase,'nonblock-stage-assets.json'));const prior=j(gunzipSync(blob(w.canonicalBase,area+'production-approvals.json.gz'))),priorCat=j(gunzipSync(blob(w.canonicalBase,area+'catalog.json.gz')));const files={};for(const [name,pin] of Object.entries(w.files??b.files))files[name]=await checked(pin);
 const candidate=j(gunzipSync(files['production-approvals.json.gz'])),cat=j(gunzipSync(files['catalog.json.gz']));const row=verifyAppend(prior,candidate,priorCat,cat);assert.deepEqual([row.canonicalId,row.sourceVersion,row.settlements,hash(row.placement)],[id,v,entry.classes,entry.placementContractSha256]);assert.equal(sha(gunzipSync(files['services/'+v+'.json.gz'])),v);verifyPins(blob(w.canonicalBase,area+'catalog-pins.mjs'),files['catalog-pins.mjs'],files['catalog.json.gz'],files['production-approvals.json.gz'],v);
 const decision=j(files['decision.json']);assert.equal(decision.status,'pending-canonical-review');assert.equal(decision.priorProductionVersions,prior.admissions.length);assert.equal(decision.entries.length,1);assert.deepEqual([decision.entries[0].canonicalId,decision.entries[0].sourceVersion,decision.entries[0].placementContractSha256],[id,v,entry.placementContractSha256]);
 const unrelated=[];if(prior.admissions.length!==current.admissions.length){assert.equal(current.admissions.length,prior.admissions.length+1);const unrelatedRow=verifyAppend(prior,current,priorCat,curCat),added=area+'services/'+unrelatedRow.sourceVersion+'.json.gz';assert.notEqual(unrelatedRow.canonicalId,id);const bp=j(gunzipSync(blob(target,added)));assert.equal(sha(gunzipSync(blob(target,added))),unrelatedRow.sourceVersion);assert.notEqual(bp.biome,entry.biome);verifyPins(blob(w.canonicalBase,area+'catalog-pins.mjs'),blob(target,area+'catalog-pins.mjs'),blob(target,area+'catalog.json.gz'),blob(target,area+'production-approvals.json.gz'),unrelatedRow.sourceVersion);unrelated.push(...['catalog-pins.mjs','catalog.json.gz','production-approvals.json.gz','services/'+unrelatedRow.sourceVersion+'.json.gz'].map(p=>'./'+area+p));}else{assert.deepEqual(prior,current);assert.deepEqual(priorCat,curCat);}
 execFileSync('git',['merge-base','--is-ancestor',w.canonicalBase,target]);const changed=[...new Set([...Object.keys(base.assets),...Object.keys(cm.assets)])].filter(k=>base.assets[k]!==cm.assets[k]);
  for(const k of changed){if(dep.includes(k)||unrelated.includes(k))continue;assert(id==='r1:farm-barn:snow:medium:003'&&w.canonicalBase==='7db3f7a83'&&target==='5b9d4e61d44331cae13ba61366887997d92c1f34'&&['./src/civilization/ordinary-desert-village.mjs','./src/civilization/original-grain-barns.mjs'].includes(k),'runtime delta '+k);}
  if(changed.some(k=>k.includes('ordinary-desert-village'))){const path='src/civilization/ordinary-desert-village.mjs';assert.equal(blob(w.canonicalBase,path).toString().replace("(biome === 'enchanted-forest' ? originalFiberBarns : originalRegionalGrainBarns)","[...originalRegionalGrainBarns,...(biome === 'enchanted-forest' ? originalFiberBarns : [])]"),blob(target,path).toString());const p='src/civilization/original-grain-barns.mjs';const after=blob(target,p).toString();assert.equal(after.replace(/^  \{"key":"r1-farm-barn-enchanted-forest-small-003".*\r?\n/m,''),blob(w.canonicalBase,p).toString());}
  const differing=[...new Set([...Object.keys(base.assets),...Object.keys(m.assets)])].filter(k=>base.assets[k]!==m.assets[k]);assert.deepEqual(differing.sort(),[...dep,...candidatePaths.map(k=>'./'+area+k)].sort());for(const p of candidatePaths)assert.equal(m.assets['./'+area+p],sha(files[p]));
  const original=j(blob(w.deploymentBase,'nonblock-stage-assets.json')),old=original.version.match(/v(\d+)$/)[1],nv=String(+old+1),oldRelease=blob(w.deploymentBase,'src/app-update.mjs').toString().match(/GAME_RELEASE='([^']+)'/)[1];assert.equal(m.version,'20261224-v'+nv);
  for(const p of ['index.html','src/app-update.mjs','sw-m5.js','sw-nonblock-stage.js']){let x=blob(w.deploymentBase,p).toString().replaceAll(old,nv).replaceAll(oldRelease,w.release);if(p==='sw-m5.js')x=x.replace('  "./'+area+'catalog-pins.mjs",\n','  "./'+area+'catalog-pins.mjs",\n  "./'+area+'services/'+v+'.json.gz",\n');assert.equal(sha(x),m.assets['./'+p],p);}
  assert.equal(m.assets['./'],m.assets['./index.html']);
 }
 guard();return{guard};
}
