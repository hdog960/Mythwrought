import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {verifyInstalledRetainedReview} from '../tools/civilization/installed-retained-road-review.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
test('unpinned installed input refuses before source or journal reads',async()=>{
 const r=await verifyInstalledRetainedReview({packetBytes:Buffer.from('{}'),expectedPacketSha256:'0'.repeat(64),readArtifact:()=>assert.fail()});
 assert.equal(r.reason,'wrong-installed-review-pin');
});
const dir=process.env.MYTHWROUGHT_INSTALLED_RETAINED_FIXTURE;
test('genuine installed retained rev1,2,3 checks exact saved owner transfer and grounded walk',{skip:!dir},async()=>{
 const f=JSON.parse(await readFile(dir));
 const all=Object.fromEntries(await Promise.all(Object.entries(f).map(async([k,p])=>[k,await readFile(p)])));
 const pins=Object.fromEntries(Object.entries(all).map(([k,v])=>[k,sha(v)]));
 const map=new Map(Object.values(all).map(v=>[sha(v),v]));
 const p={schema:'mythwrought.installed-retained-road-review.v1',evidenceKind:'role-neutral-dev-installed',pins:{...pins}};
 const run=async(changes={})=>{
   const req=structuredClone(p), b=new Map(map);
   for(const [k,op] of Object.entries(changes)){const x=JSON.parse(all[k]);op(x);const raw=Buffer.from(JSON.stringify(x));req.pins[k]=sha(raw);b.set(sha(raw),raw);}
   const packetBytes=Buffer.from(JSON.stringify(req));
   return verifyInstalledRetainedReview({packetBytes,expectedPacketSha256:sha(packetBytes),readArtifact:pin=>b.get(pin)});
 };
 const good=await run();
 assert.equal(good.state,'retained-installed-evidence-ready-for-review',good.reason);
 assert.deepEqual(good.revisions,[1,2,3]);assert.equal(good.pavers,501);assert.equal(good.ordinaryProof,false);
 assert.deepEqual(good.walk,{inbound:8,outbound:8});
 for(const [changes,reason] of [
  [{cold:x=>{x.originClosed='OK';}},'no-normal-save-or-origin-dead-reopen'],
  [{warm:x=>{x.inbound.completed[2].reached.onGround=false;}},'invalid-grounded-route'],
  [{cold:x=>{x.preSave.owners.pack5='0'.repeat(64);}},'different-installed-revision-or-owners'],
  [{warm:x=>{x.preSave.journalRevision=2;}},'different-installed-revision-or-owners'],
  [{cold:x=>{x.preSave.route=x.preSave.route.replace('mirage-revised','other-revised');}},'different-installed-revision-or-owners'],
  [{cold:x=>{x.roleGrants=true;}},'foreign-or-active-role-installed-report'],
 ]) assert.equal((await run(changes)).reason,reason);
});
test('stock observation explicitly rejects the stale profile and foreign typed reference before journal access',async()=>{
 const {observeInstalledRetainedRoad}=await import('../tools/civilization/observe-installed-retained-road.mjs');
 const identity={site:'civ:surface-v1:11:0:0',seed:11,generator:'mythwrought-world-ascension-v120'};
 const forbidden=new Proxy({}, {get(){assert.fail('stale or foreign observation must not open storage');}});
 const args={identity,reference:JSON.stringify({...identity,seed:12,kind:'extension'}),storage:forbidden,indexedDB:forbidden,
   readLiveBlock:()=>assert.fail('invalid observer must not read world')};
 assert.equal(await observeInstalledRetainedRoad({...args,isCurrent:()=>false}),null);
 assert.equal(await observeInstalledRetainedRoad({...args,isCurrent:()=>true}),null);
});
