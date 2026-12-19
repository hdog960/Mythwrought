import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
import {openRetainedStageForReview} from '../tools/civilization/pending-retained-road-qa.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
test('retained review handoff refuses unpinned records before artifact access',async()=>{
 const out=await openRetainedStageForReview({packetBytes:Buffer.from('{}'),expectedPacketSha256:'0'.repeat(64),
  readArtifact:()=>assert.fail('access under wrong owner pin')});
 assert.equal(out.state,'refused');assert.equal(out.reason,'wrong-owner-stage-review-pin');assert.equal(out.catalogAuthority,false);
});
const held=process.env.MYTHWROUGHT_RETAINED_STAGE_REVIEW_FIXTURE;
test('real retained stage arrives into shared review with separate missing qualification gates',{skip:!held},async()=>{
 const f=JSON.parse(await readFile(held));
 const archive=JSON.parse(await readFile(f.archive)), staged=JSON.parse(await readFile(f.staged));
 const files={prior:archive.placement,paving:archive.paving,next:staged.placement,plan:staged.planBytes,
  source:await readFile(f.source),intrinsic:await readFile(f.intrinsic)};
 const pins=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)]));
 const artifacts=new Map(Object.entries(files).map(([k,v])=>[pins[k],Buffer.from(v)]));
 const intrinsic=JSON.parse(files.intrinsic),q=intrinsic.result;
 const packet={schema:'mythwrought.pending-retained-stage-review.v1',scope:f.scope,pose:f.pose,
  candidate:{id:q.canonicalId,sourceVersion:q.sourceVersion,biome:q.biome,classification:f.classification,
    contractSha256:sha(JSON.stringify(q.placement))},pins};
 const run=(p=packet,artifactsForRequest=artifacts)=>{const packetBytes=Buffer.from(JSON.stringify(p));return openRetainedStageForReview({
  packetBytes,expectedPacketSha256:sha(packetBytes),readArtifact:pin=>artifactsForRequest.get(pin)});};
 const positive=await run();
 assert.equal(positive.state,'native-stage-ready-for-review');assert.equal(positive.retained.pavers,501);
 assert.equal(positive.retained.plots,7);assert.equal(positive.catalogAuthority,false);assert.equal(positive.verifiedSites,0);
 assert.deepEqual(positive.pending,['prefab-owner-review','installed-gameplay-save-cold-evidence','site-policy-review']);
 const noPlan=new Map(artifacts);noPlan.delete(pins.plan);
 assert.deepEqual((await run(packet,noPlan)).missing,['plan']);
 const reversed={...packet,pins:{...pins,prior:pins.paving,paving:pins.prior}};
 assert.equal((await run(reversed)).reason,'not-real-predecessor-pair');
 const otherArchive=JSON.parse(gunzipSync(await readFile(new URL(
   '../docs/developer-checkpoints/evidence/2026-12-18/frostmug-hearth-catalog/native-stage-pairs.json.gz',import.meta.url))));
 const other=JSON.parse(Object.values(otherArchive)[0]);
 const foreign=structuredClone(packet), actualForeign=new Map(artifacts);
 for(const [k,raw] of [['prior',other.placement],['paving',other.paving]]){
   foreign.pins[k]=sha(raw);actualForeign.set(sha(raw),Buffer.from(raw));
 }
 assert.equal((await run(foreign,actualForeign)).reason,'not-real-predecessor-pair');
 const wrong={...packet,pose:{...packet.pose,origin:[...packet.pose.origin.slice(0,2),packet.pose.origin[2]+1]}};
 assert.equal((await run(wrong)).reason,'different-stage-plan-original');
});
