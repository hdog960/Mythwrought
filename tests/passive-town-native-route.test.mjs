import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildPassiveTownNativeRoute} from '../tools/civilization/passive-town-native-route.mjs';
const dir=new URL('../docs/developer-checkpoints/evidence/2026-12-23/thorncrown-two-towns-285/',import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex');
const get=p=>{const b=read(new URL('review/artifacts/'+p,dir));assert.equal(sha(b),p);return b;};
const index=JSON.parse(read(new URL('index.json',dir))),sourceVersion='d36d78145d8cd39c643e632da3e99e165907067da327ef6d41c5278682ad4799',sourceBytes=get(sourceVersion),intrinsicSha256='049354bfa6099f786f839af40de42d491086e641b67e53020db080379a1ed2cd',intrinsicBytes=get(intrinsicSha256);
function inputs(site){
 const receipt=JSON.parse(read(new URL('review/'+site.file,dir))),{bearing,gameplay}=receipt.evidence,pairSha256=bearing.artifactSha256,archivedReportSha256=gameplay.artifactSha256,archivedReportBytes=get(archivedReportSha256),r=JSON.parse(archivedReportBytes);
 assert.equal(r.plot.turns,0);const prefix=r.mounted.road.length+r.mounted.walk.course.length,interiorStops=r.route.slice(prefix).map(p=>p.map((v,i)=>v-r.plot.origin[i]));
 return {sourceBytes,sourceVersion,intrinsicBytes,intrinsicSha256,pairBytes:get(pairSha256),pairSha256,archivedReportBytes,archivedReportSha256,interiorStops};
}
test('native stock replay exactly reproduces both Thorncrown Town routes without issuing install or admission authority',async()=>{
 for(const site of index.sites){const args=inputs(site),proof=await buildPassiveTownNativeRoute(args);assert.equal(proof.authoredRooms.length,3);assert.equal(proof.native.inward.completed.length,23);assert.equal(proof.native.outward.completed.length,23);assert.equal(proof.authority,false);assert.equal(proof.installed,false);assert.equal(proof.admitted,false);}
});
test('passive Town native review refuses omitted rooms and mismatched source pins before mounting',async()=>{const args=inputs(index.sites[0]);await assert.rejects(buildPassiveTownNativeRoute({...args,interiorStops:args.interiorStops.slice(0,3)}),/Missing authored room/);await assert.rejects(buildPassiveTownNativeRoute({...args,sourceVersion:'0'.repeat(64)}));});
