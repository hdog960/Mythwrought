// Private, read-only. Only stock queue exports can reach site planning.
// Guard the actual donor plot and its recorded road even if absent from a later queue.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {dirname,join} from 'node:path';
import {digest,nativeOwnerGeometry,ownerFileOptions,readPinnedOwnerFile} from './prestige-owner-claims.mjs';

const eq=assert.deepEqual;
const registry='assets/civilization/ordinary-desert-production/production-approvals.json.gz';
const git=(...args)=>execFileSync('git',args,{maxBuffer:16<<20});
const hash=v=>digest(JSON.stringify(v));
const readCommitted=file=>{
  assert(/^docs\/developer-checkpoints\/evidence\/[\w./-]+\.json$/.test(file)&&!file.includes('..'));
  const bytes=readFileSync(file);
  eq(bytes,git('show','HEAD:'+file));
  return JSON.parse(bytes);
};
export function readOwners(args) {
  const missing='Missing root rev1123 snapshot and matching owner pair export';
  const inputs=ownerFileOptions([...args]);
  assert(inputs,missing);
  eq(inputs.queueRevision,1123,'Wrong root revision');
  const path=args.find(a=>a.startsWith('--owner-snapshot=')).slice('--owner-snapshot='.length);
  const snapshot=readPinnedOwnerFile(path,inputs.stamp.snapshotSha256);
  const commit=snapshot.registry.commit;
  assert(/^[0-9a-f]{40}$/.test(commit));
  eq(snapshot.registry.approvedCount,591);
  // The historical export is only a spatial exclusion. Verify the separate
  // release and require root to recheck any resulting plot against the live queue.
  eq(commit,'348b75023338772f966d2d7913cb5c04b41cfeb3');
  eq(inputs.stamp.snapshotSha256,'d7fbf93d290cf34cea614e6651789b718400efa1d55300d099ce91f9e5722c24');
  eq(inputs.stamp.archiveSha256,'e61fd2d2f947e209c79d3858e2763742362990282e5760636ecec89694922b4f');
  const prior=gunzipSync(git('show',commit+':'+registry));
  eq(digest(prior),'da7127f6d500fd78f36be269fbae39c8b94a2d79eb36cffd9c83a936f6652b50');
  eq(git('rev-parse','HEAD').toString().trim(),'cf496082f029c3d971c16f3e41ee276f66542094');
  const current=gunzipSync(readFileSync(registry));
  eq(digest(current),'797f36b4f3331488bd93674cc07384ca53120c801bdbd94251d6bee0b0a5e855');
  const byID=new Map(JSON.parse(current).admissions.map(row=>[row.canonicalId,hash(row)]));
  eq(byID.size,595);
  for(const row of JSON.parse(prior).admissions)assert(byID.get(row.canonicalId)===hash(row)&&byID.delete(row.canonicalId),'Historical admission changed');
  eq([...byID.keys()].sort(),['r3a:carpenter:desert:medium:1','r3a:carpenter:snow:medium:2','r3a:mining-workshop:desert:medium:1','r3a:mining-workshop:snow:medium:1']);
  inputs.checkCurrent();
  return inputs;
}
export function guardDonor(subject){
  const {donorPair,donorReport,pristineDonor:d}=subject;
  const pair=readCommitted(donorPair),native=readCommitted(donorReport);
  eq(digest(readFileSync(donorPair)),d.sha256);eq(digest(readFileSync(donorReport)),d.reportSha256);
  const approvals=JSON.parse(gunzipSync(readFileSync(registry))).admissions;
  const plot=d.plotToAvoid;
  let entry=approvals.find(r=>r.canonicalId===plot.canonicalId&&r.sourceVersion===plot.sourceVersion);
  if(!entry){
    const receipt=readCommitted(join(dirname(donorReport),'job-ready-receipt.json').replaceAll('\\','/'));
    eq(receipt.sourcePin,plot.sourceVersion);assert(receipt.typedPins.includes(d.sha256));
    entry=receipt.entry;
  }
  const a=native.results.find(r=>r.canonicalId===plot.canonicalId&&r.sourceVersion===plot.sourceVersion&&r.state==='native-placement').accepted;
  eq(hash(entry.placement),a.publicApproachCourse.contractSha256);
  const owner=nativeOwnerGeometry(pair,entry.placement,a.institutionRoad?.network?.flat()??a.institutionRoad?.course);
  eq([owner.origin,owner.turns,owner.site,owner.placementSha256,owner.pavingSha256],
    [plot.origin,plot.turns,d.scope.site,a.stageSha256,a.pavedStageSha256]);
  const {origin:[x,,z],dimensions:[w,,l],turns:t}=owner;
  const approaches = new Map();
  for(const p of a.publicApproachCourse.winner.course){
    const u=Math.floor(p.x+.5),v=Math.floor(p.z+.5);
    assert(Number.isSafeInteger(u)&&Number.isSafeInteger(v));
    approaches.set([u,v].join(),{bounds:[u,v,u+1,v+1]});
  }
  return {owner,held:[{bounds:[x,z,x+(t%2?l:w),z+(t%2?w:l)]},
    ...owner.road.map(([u,,v])=>({bounds:[u,v,u+1,v+1]})),...approaches.values()]};
}
export function checkOwners(inputs,native,pair,contract,guard){
  inputs.checkCurrent();
  eq(native.ownerObservation,inputs.stamp);
  eq(native.reservedLotsEvidenceSha256,digest(JSON.stringify(guard)));
  const [result]=native.results;
  eq(result.state,'native-placement');
  const a=result.accepted;
  const geometry=nativeOwnerGeometry(pair,contract,a.institutionRoad?.course);
  eq([geometry.seed,geometry.site,geometry.origin,geometry.turns,geometry.placementSha256,geometry.pavingSha256],
    [native.seed,guard.owner.site,a.origin,a.turns,a.stageSha256,a.pavedStageSha256]);
  const review=inputs.forSeed(geometry.seed).review(geometry);
  eq(review,a.ownerReview);eq(review.state,'pending-root-reservation');
  eq(review.grantsPlacementAuthority,false);
  const {origin:[x,,z],dimensions:[w,,d]}=geometry;
  eq(geometry.turns,0);
  for(const {bounds:[l,t,r,b]} of guard.held){
    assert(x+w<=l||z+d<=t||x>=r||z>=b,'Overlaps donor');
    assert(!geometry.road.some(([u,,v])=>l<=u&&u<r&&t<=v&&v<b),'Road overlaps donor');
  }
  return {review,geometry};
}
