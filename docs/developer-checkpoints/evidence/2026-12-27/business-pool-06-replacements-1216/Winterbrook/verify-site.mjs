// Read-only q1205 replacement audit. Works on the unpacked evidence or in this isolated workspace.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const sha=b=>createHash('sha256').update(typeof b==='string'||Buffer.isBuffer(b)?b:JSON.stringify(b)).digest('hex');
const json=f=>JSON.parse(read(f)),pin=f=>sha(read(f));
const name=process.argv[2];assert(['carp01','mine02'].includes(name));
const base=name+'-actual/',stage='stage-'+name+'/',auth=json('grants.json'),report=json(base+'report.json'),p=json(base+'witness.json');
assert.equal(pin('grants.json'),'463295978fc1fdcc12dadcbf8ee9e35aad93e9e724eb8c07dbb9ae7695b22ddb');
const g=auth.grants.find(x=>x.folder===name),site='approved/'+g.folder+'/',w=json(site+'worker.json'),r=json(site+'reservation.json'),n=json(site+'native.json');
const pair=json(site+'pair.json'),{placement,paving}=pair,expected=[sha(placement),sha(paving)];
const [file1,file2]=['tests/helpers/civ-prestige-cold-custody-observed.mjs','tests/civ-prestige-initial-road-browser.mjs'];
const stock=path=>import(pathToFileURL(resolve(stage+path)));
const {checkColdCustody}=await stock(file1);
checkColdCustody(report.custody,json(base+'cold-audit.json'));
assert.equal(report.custody.launcherSha256,pin(stage+file2));
assert.deepEqual([report.installed,report.verified,report.admitted,report.errors,report.originClosed,report.settingsSave,report.cold.exactLedger,report.cold.exactWorkday,report.cold.fromServiceWorker,report.cold.glError,report.cold.contextLost],[true,true,false,[],'ECONNREFUSED','World edits verified and saved',true,true,true,0,false]);
const proposal=json(stage+'stage.json'),plan=json(name+'-plan.json'),probe=json(name+'-probe.json'),decision=json(stage+'candidate/decision.json');
assert.equal(probe.ready,true);assert.equal(probe.runnerSha256,pin(stage+plan.runner));
for(const [f,h] of Object.entries(probe.pins))assert.equal(pin(stage+f),h,f);
assert.deepEqual([pin(stage+'nonblock-stage-assets.json'),pin(stage+'candidate/decision.json'),report.runnerSha256],[report.manifestSha256,proposal.decisionSha256,probe.runnerSha256]);
assert.deepEqual([proposal.manifestSha256,proposal.admitted,proposal.candidateVersions,proposal.ids,decision.status,decision.priorProductionVersions],[report.manifestSha256,false,1,[g.id],'pending-canonical-review',622]);
assert.deepEqual([decision.entries[0].sourceVersion,decision.entries[0].placementContractSha256,decision.entries[0].native],[g.version,g.contractSha256,'sha256:'+g.nativeSha256+'#'+g.id]);
assert.equal(pin(site+'native.json'),g.nativeSha256);assert.equal(pin(site+'pair.json'),g.pairSha256);
assert.equal(pin(site+'reservation.json'),g.reservationSha256);assert.equal(pin(site+'worker.json'),g.workerSha256);
assert.equal(pin(site+'original-source.json'),g.version);assert.equal(pin(site+'contract.json'),g.contractSha256);
assert.deepEqual(gunzipSync(read(stage+'candidate/services/'+g.version+'.json.gz')),read(site+'original-source.json'));
assert.deepEqual([report.grant,p.grant],[g,g]);
assert.deepEqual([report.pairSha256,report.nativeSha256,report.expected,report.plot,report.scope],[g.pairSha256,g.nativeSha256,expected,w.plot,w.scope]);
const {verifyMaterialWorkshopNative}=await stock('tools/civilization/material-workshop-native.mjs');
const {openVillagePlacementStage}=await stock('src/civilization/placement-stage.mjs');
assert.deepEqual(verifyMaterialWorkshopNative(read(site+'native.json'),read(site+'pair.json')),w.stockVerification);
const {stage:live}=openVillagePlacementStage(paving,w.scope);
assert.deepEqual(live.road.map(t=>t.at),g.pavers);assert.equal(g.pavers.length,3);
assert.deepEqual(g.street,r.geometry.road);assert.equal(g.street.length,5);
assert.deepEqual(p.street.orderedCourse,n.results[0].accepted.institutionRoad.course);
const a=r.expandedAccess;
assert.equal(sha([JSON.stringify([a.owner,a.version,a.seed,a.origin]),a.site,a.dimensions,a.turns,a.road,a.placementSha256,a.pavingSha256]),g.expandedGeometrySha256);
assert.equal(a.road.length,g.accessColumns);
assert.deepEqual(report.warmOwners,{receipt:{placementSha256:expected[0],pavedStageSha256:expected[1],plots:live.plots},banks:Object.fromEntries(Object.entries(live.staged).map(([k,v])=>[k,sha(v)])),road:[71,71,71]});
assert.deepEqual(report.coldOwners,report.warmOwners);
assert.deepEqual([p.scope,p.plot,p.route.route,p.route.publicCell,p.customerWalk],[w.scope,w.plot,w.worker.route,w.worker.publicCell,w.customer.stockVisits.walk]);
assert.deepEqual([report.workerId,report.fixtures,report.role,report.supply],[w.worker.id,w.worker.fixtures,w.worker.occupation,w.worker.supply]);
assert.equal(report.walkedIn,3);
for (const [walk,points] of [[report.customerWalk,p.customerWalk],[report.away,p.customerWalk.slice(0,-1).reverse()],[report.returnWalk,p.customerWalk.slice(1)]]){
 assert(!walk.blocked);assert.deepEqual(walk.completed.map(s=>s.point),points);
 for(const {point:[x,y,z],reached:f} of walk.completed)assert.ok(f.onGround&&!f.creative&&f.seed===w.scope.seed&&Math.abs(y-f.feet)<.025&&Math.hypot(x-f.x,z-f.z)<.14);
}
assert.equal(report.prestigeQualification.length,2);assert.equal(report.clerkImages.length,2);
for(const [i,phase] of ['warm','cold'].entries()){
 const snapshots=report.health.filter(t=>t.phase===phase),q=report.prestigeQualification[i];
 assert.equal(snapshots[0].check,'boot');assert.equal(snapshots.at(-1).check,'before-close');
 let lastSample=0;for (const h of snapshots){
   assert.deepEqual([h.phase,h.first,h.min,h.max,h.last,h.fault,h.lease,h.pose.seed,h.pose.creative],[phase,100,100,100,100,null,true,w.scope.seed,false]);
   assert(h.samples>lastSample);lastSample=h.samples;
 }
 assert.deepEqual([q.phase,q.active,q.naturalBirthAllowed,q.seed,q.site,q.generator,q.placementSha256,q.pavedStageSha256],[phase,true,false,w.scope.seed,w.scope.site,w.scope.generator,...expected]);
 const iCamera=name==='mine02'?2:1;
 const f=report[i?'coldFrontage':'frontage'],v=f.witness;
 assert.deepEqual(f.regions,w.camera.sourceFrontRegionKeys);assert.deepEqual(f.point,w.camera.views[iCamera].at);assert.deepEqual(f.target,w.camera.views[iCamera].target);
 assert.deepEqual([f.live.missing,f.live.pending,f.live.faults],[[],[],[]]);
 assert(v.ready&&f.consecutive>=4&&v.healthy&&v.legal&&v.aimed&&v.expected.length>0&&!v.missing.length&&!v.pending.length&&!v.notDrawn.length);
 const clerk=report.clerkImages[i];assert.equal(pin(base+clerk.file),clerk.sha256);
 for(const obs of [clerk.before,clerk.after]){
   const {w:agent,p:person}=obs;
   assert(obs.available&&person.onGround&&!person.creative&&agent.actor.grounded&&agent.completedCycles>=1);
   assert.deepEqual([agent.id,agent.intent,agent.registrationRevision,agent.placementRevision],[w.worker.id,w.worker.intents.rest[0],report.warm.serving.w.registrationRevision,report.warm.serving.w.placementRevision]);
   assert.deepEqual([Math.floor(person.x),Math.floor(person.z)],[w.worker.publicCell[0],w.worker.publicCell[2]]);assert(Math.abs(person.feet-w.worker.publicCell[1])<=.025);
   assert(Math.hypot(...agent.actor.position.map((x,j)=>x-w.worker.route.at(-1)[j]))<=.19);
   if(i)assert(agent.restored&&agent.completedCycles>=report.saved.cycle);
 }
}
if(name==='mine02'){
 const {projectSourceEnvelopeBounds,fullSourceEnvelope}=await stock('tools/civilization/source-composition-screen.mjs');
 const {originalModuleStaticPlacements}=await stock('src/civilization/settlement-materializer.mjs');
 const {visualFrameHandoff}=await stock('tests/helpers/civ-prestige-visual-handoff.mjs');
 const rows=originalModuleStaticPlacements(json(site+'original-source.json'),g.version).map(c=>({at:c.at.map((n,j)=>n+g.origin[j])}));
 for(const f of [report.frontage,report.coldFrontage]){
   const bounds=projectSourceEnvelopeBounds(rows,f.actualFrame.camera);
   assert.deepEqual(bounds,f.envelope);assert.equal(fullSourceEnvelope(bounds),f.fullEnvelope);
   assert.deepEqual(visualFrameHandoff(rows,f.actualFrame,{target:f.target}),f.allSourceWitness);
 }
 assert.deepEqual(report.coldSourceReady.ready,w.camera.sourceFrontRegionKeys);
}
for(const [file,s] of Object.entries({'worker':report.workerSha256,'cold-worker':report.coldWorkerSha256,'front':report.frontage.sha256,'cold-front':report.coldFrontage.sha256,'settings-save':report.saveSha256,'quote':report.quoteSha256,'sell-quote':report.sellQuoteSha256,'trade':report.tradeSha256,'last-quote':report.lastQuoteSha256,'last-trade':report.finalTradeSha256,'refill':report.refill.sha256})){
 const b=read(base+file+'.png');assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(sha(b),s);
}
console.log(JSON.stringify({verified:true,scope:w.scope,origin:g.origin,reportSha256:pin(base+'report.json'),pavers:g.pavers,accessColumns:r.accessColumns,installedWalk:report.walkedIn,nativeStreetWalk:w.customer.fullStreetWalk.points.length,health:report.health.filter(m=>m.check==='before-close'),qualification:report.prestigeQualification,coldCustodyVerified:true,renderedFrontRegions:report.coldFrontage.witness.expected,admitted:false},null,2));
