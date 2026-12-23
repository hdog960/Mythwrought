import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';
import {consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
export function verifyAvalancheInstalledEvidence(raw){
assert.equal(typeof raw,'function');
const read=p=>JSON.parse(raw(p));
const fixedSetup='b3994688763106d8acd3dc29c2458de2a8ec423513cf6f5e7898d979aab77edd',manifest='e646a66571d7855c7a932c76b638f5a37123ba58c2db1c5e6c19eedd57a070ef';
assert.equal(hash(raw('avalanche-installed-setup.json')),fixedSetup);assert.equal(hash(raw('nonblock-stage-assets.json')),manifest);
const s=read('avalanche-installed-setup.json'), assets=read('nonblock-stage-assets.json').assets;
assert.equal(s.version,'20261222-v1527099');const refs=[
 ['avalanche-first-browser-a','b95dd60bab78c0e2716cadd57f9d83dc3e7099b485229d2f746405d6eb7ee996'],
 ['avalanche-south5-browser-a','e6ba21feeb6a46a95c1ae06b5b07dabc855edf1eb9ff1e15cb2150e170cf6436']
];
const [plot]=s.authorized.map(x=>x.plot), legacy='../Mythwrought-Avalanche-1527-Hill2-DOT/';
const sourcePath='docs/developer-checkpoints/evidence/2026-12-22/avalanche-hospital-'+plot.sourceVersion+'.json.gz';
assert.equal(hash(gunzipSync(raw(sourcePath))),plot.sourceVersion);
const visualPath=refs[0][0]+'/avalanche-exterior.png',visualHash='b3f2619d5064389339df593ad7d46858d8584a87bbaadf6939f8136dbfa4bde4';
assert.equal(hash(raw(visualPath)),visualHash);
const sites=s.authorized.map((x,i)=>{
 const [path,h]=refs[i], file=path+'/report.json';assert.equal(hash(raw(file)),h);
 const r=read(file);assert.ok(r.ok&&r.installedCandidateQA&&r.approval===false);assert.equal(r.errors.length,0);
 assert.deepEqual([r.scope,r.plot,r.pin,r.workerNativeSha,r.placementSha256,r.pavingSha256,r.version,r.manifest,r.officialBase],[x.scope,x.plot,x.nativeProof,x.workerProof,x.placementSha256,x.pavingSha256,s.version,manifest,s.base]);
 assert.equal(hash(raw(x.file)),x.nativeProof);const n=read(x.file),a=n.accepted??n;assert.ok(consecutiveVillageRoadStages(a.placement,a.paving,x.scope));
 assert.deepEqual([hash(a.placement),hash(a.paving)],[x.placementSha256,x.pavingSha256]);
 assert.deepEqual(r.saved,r.cold);assert.equal(r.originClosed,'ECONNREFUSED');
 assert.deepEqual(r.coldByteExact,{owners:true,health:true,workerWorkday:true});
 assert.deepEqual([r.aid.damageEvent.kind,r.aid.damageEvent.healthBefore,r.aid.damageEvent.healthAfter,r.aid.healedEvent.kind,r.aid.healedEvent.healthBefore,r.aid.healedEvent.healthAfter],['damage',100,93,'heal',93,100]);
 const npc=r.coldWorker;assert.deepEqual([npc.id,npc.intent,npc.actor.grounded], [x.scope.site+':avalanche-field-hospital:healer','staff-treatment',true]);
 assert(r.roadStart.onGround&&r.room.onGround&&r.workday.bytes);
 return {scope:x.scope,plot:x.plot,native:{file:x.file,sha256:x.nativeProof,workdaySha256:x.workerProof},placementSha256:x.placementSha256,pavingSha256:x.pavingSha256,
   installed:{file,sha256:h,journalSha256:r.aid.journalSha,workdaySha256:hash(r.workday.bytes),warmWorkerId:r.workerOpened.id,coldWorkerId:npc.id,normalSave:true,originStopped:true,freshBrowser:true,declaredPlayerWalk:false},aid:{healthBefore:100,healthAfterCombat:93,healthAfterAid:100}};
});
assert.notEqual(sites[0].scope.seed,sites[1].scope.seed);
const closure={};
for(const f of ['src/civilization/avalanche-hospital.mjs','src/civilization/city-capability.mjs','src/civilization/garden-court-health.mjs','src/civilization/workplace-citizen.mjs','src/civilization/service-placement.mjs','src/civilization/snow-city-service-bearing.mjs','src/civilization/snow-city-hill-preview.mjs','src/mobs/live-game.mjs','src/mobs/engine.mjs','src/age-of-integration/world-health-owner.mjs']){
 const p=hash(raw(f));assert.equal(p,hash(raw(legacy+f)));assert.equal(p,assets['./'+f]);closure[f]=p;
}
assert.equal(read(refs[0][0]+'/report.json').visual.sha256,visualHash);
const record={schema:'mythwrought.avalanche-ordinary-city-installed-evidence.v1',status:'unsigned-qualified-evidence-for-owner-review',scopeOnly:'exact optional staffed Snow City healer source; never a replacement for mandatory City roles',canonicalId:plot.canonicalId,sourceVersion:plot.sourceVersion,sourcePath,sourceArchiveSha256:hash(raw(sourcePath)),base:s.base,stage:s.version,manifest,setupSha256:fixedSetup,sites,visual:{path:visualPath,sha256:visualHash,ownerReviewed:false},intakeReviewRequired:true,officialClosureFiles:closure,admitted:false,published:false};
return Buffer.from(JSON.stringify(record,null,2)+'\n');
}
