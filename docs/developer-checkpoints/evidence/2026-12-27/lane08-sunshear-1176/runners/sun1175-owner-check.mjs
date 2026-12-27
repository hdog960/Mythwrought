// Read only. Decode the sealed consecutive stages, never construct or walk a world.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

assert.equal(process.argv.length,4,'usage: node sun1175-owner-check.mjs GAME_DIRECTORY NATIVE_DIRECTORY');
const [game,dir]=process.argv.slice(2).map(x=>resolve(x));
const eq=assert.deepEqual, sha=data=>createHash('sha256').update(data).digest('hex'), hash=x=>sha(JSON.stringify(x));
const commit='0d877b0578aabd1c469ed6a2ca013a1f2f1ad944';
const evidence='docs/developer-checkpoints/evidence/2026-12-27/sunshear-lossless-renderer/';
const git=(...args)=>execFileSync('git',['--no-replace-objects','-C',game,...args],
  {env:{...process.env,GIT_NO_LAZY_FETCH:'1',GIT_OPTIONAL_LOCKS:'0'},maxBuffer:8<<20});
eq(git('rev-parse','HEAD').toString().trim(),commit);
const blob=path=>git('show',commit+':'+path);
const committed=path=>{
  const file=join(game,path);
  eq(sha(readFileSync(file)),sha(blob(path)),path+' differs from the pinned commit');
  return import(pathToFileURL(file));
};
const pins={};
function native(name){
  const path=join(dir,name+'.json'),bytes=readFileSync(path);
  // Compare to the tree even in a partial clone with no local archived blobs.
  const entry=git('ls-tree',commit,'--',evidence+'business-native/native/'+name+'.json').toString();
  eq(git('hash-object','--no-filters',path).toString().trim(),entry.split(/\s+/)[2],name+' differs from committed evidence');
  pins[name]=sha(bytes);
  return JSON.parse(bytes);
}
function check1174(name,digest){
  const bytes=blob(evidence+name+'-1174.json');
  eq(sha(bytes),digest);
  pins[name+'-1174']=digest;
  return JSON.parse(bytes);
}
const proposal=check1174('reservation-proposal','3130fd1853395ad36d0182e93c1d22ab38b6f12f1691f6685257021d91872ef3');
const review=check1174('review','27c8ec38c36963554f1e43e8d08accef3ce5f80f5ea68708fa35a551ca876637');
const pair=native('pair'),report=native('native-report'),contract=native('contract'),summary=native('summary');
const role=native('role-source'),prior=native('historical-geometry');
eq(pins.pair,'f3a9a358769ef043b8191f1dbfdc9eba6aeaf91435753f24ecda3dedcf12646f');
const alpha=blob('assets/civilization/alpha-1515-scope.mjs');
eq(sha(alpha),summary.alphaSha256);
const {canonicalId,sourceVersion,dimensions}=contract, contractSha256=hash(contract);
eq(canonicalId,'r1:greenhouse:desert:small:004');
assert(alpha.includes(JSON.stringify([canonicalId,sourceVersion,'alpha',['regional-silhouette']])));
eq([role.source,role.version,role.contract,role.role],[canonicalId,sourceVersion,contractSha256,review.role]);
eq(summary.source,{canonicalId,sourceVersion,placementContractSha256:contractSha256});
const {openVillagePlacementStage,consecutiveVillageRoadStages}=await committed('src/civilization/placement-stage.mjs');
const {nativeOwnerGeometry}=await committed('tools/civilization/prestige-owner-claims.mjs');
const {placement,paving,scope}=pair;
eq(scope,{site:report.site.id,seed:report.seed,generator:report.generator});
eq([scope,report.site.classification,report.site.biome,report.saveUnchanged,report.productionQualified],
   [summary.scope,'town','desert',true,false]);
assert(consecutiveVillageRoadStages(placement,paving,scope));
const first=openVillagePlacementStage(placement,scope).stage,last=openVillagePlacementStage(paving,scope).stage;
eq([first.plots.length,first.plots,hash(last.before)],[1,last.plots,hash(first.staged)]);
const [plot]=last.plots, {origin,turns}=plot;
eq(plot,{canonicalId,sourceVersion,origin:[192355,10,-149455],turns:0});
eq(dimensions,[114,55,78]);
eq([pins.pair,pins['native-report'],sha(placement),sha(paving),hash(first.before)],
  [summary.pairSha256,summary.nativeReportSha256,summary.placementSha256,summary.pavingSha256,summary.beforeSha256]);
eq(review.rawPins,{native:pins['native-report'],pair:pins.pair,contract:contractSha256,placement:sha(placement),paving:sha(paving)});
eq(report.results.length,1);
const [result]=report.results,a=result.accepted,approach=a.publicApproachCourse,w=approach.winner;
eq([result.canonicalId,result.sourceVersion,result.state,a.origin,a.turns,a.stageSha256,a.pavedStageSha256],
  [canonicalId,sourceVersion,'native-placement',origin,turns,sha(placement),sha(paving)]);
eq([approach.scope,approach.plot,approach.contractSha256,approach.placementSha256,approach.companionPavingSha256,
  approach.walkedStage,approach.mountedImageSha256],[scope,plot,contractSha256,sha(placement),sha(paving),'placement',hash(first.staged)]);
eq(a.mountedEntrances,contract.entrances.map(e=>({...e,at:e.at.map((n,i)=>n+origin[i])})));
eq(a.mountedEntrances,[{at:w.entrance.at,facing:w.entrance.facing,road:true}]);
for(const leg of [w.forward,w.reverse])eq([leg.ok,leg.reached,leg.reason],[true,w.course.length,null]);

// Slot zero is the actual saved primary. Paving must replace exactly three
// surface cells in the base and contain no additional Pack 2 pavement.
const actualPavers=last.road, pavers=actualPavers.map(c=>c.at);
eq(pavers,[[192411,9,-149459],[192410,9,-149459],[192409,10,-149459]]);
eq(actualPavers,pavers.map(at=>({at,prior:258,state:{id:71,rotation:1}})));
eq(last.before.pack2[0],null);
const overlay=JSON.parse(last.staged.pack2[0]);
eq(overlay,{kind:'mythwrought-pack2-overlay',version:1,seed:scope.seed,
  cells:actualPavers.map(({at,state})=>[...at,state.id,state]).reverse()});
const old=JSON.parse(last.before.base[0]).edits, next=JSON.parse(last.staged.base[0]).edits;
const edited=new Set(old.map(v=>v.join()));
eq(next.length,old.length+3);
const added=next.filter(v=>!edited.has(v.join()));
eq(added.length,3);
eq(added,pavers.map(at=>[...at,0]).reverse());

const course=a.institutionRoad.course,point=({x,feet,z})=>[Math.floor(x),Math.floor(feet),Math.floor(z)];
eq(course.slice(1,-1),pavers.map(([x,y,z])=>[x,y+1,z]));
eq([course[0],course.at(-1)],[point(w.roadStart),a.institutionRoad.end]);
const endpoints=[course[0],course.at(-1)];
const candidate=nativeOwnerGeometry(pair,contract,course);
eq(candidate.road,[...pavers,...endpoints]);
eq(candidate,prior.candidate); eq(candidate,review.geometry);
const geometryDigest=road=>hash([JSON.stringify([canonicalId,sourceVersion,scope.seed,origin]),
  scope.site,dimensions,turns,road,sha(placement),sha(paving)]);
eq(geometryDigest(candidate.road),review.review.geometrySha256);
eq([proposal.canonical,proposal.queueRevision,proposal.owner,proposal.row.ownerReviewSha256],
   [review.head,1174,review.review,pins['review-1174']]);
eq([proposal.owner.state,proposal.owner.grantsPlacementAuthority,proposal.rootReservationRequired],
   ['pending-root-reservation',false,true]);
const {candidate:id,region,stage,pairSha256,purpose,ownerReviewSha256,...fields}=proposal.row;
eq([{owner:id,...fields},region,stage,pairSha256],[candidate,[250,-195],'reserved',pins.pair]);

// Preserve actual block Y on paved columns, then feet Y for the endpoints and
// the additional distinct public approach columns. Never turn these into edits.
const column=([x,,z])=>x+','+z, occupied=new Set(candidate.road.map(column)),extra=[];
eq(occupied.size,5); eq(w.course.length,9);
for(const p of w.course){
  const cell=point(p), k=column(cell);
  assert(cell.every(Number.isSafeInteger));
  if(occupied.has(k)){eq(cell,endpoints[0]);continue;}
  occupied.add(k); extra.push(cell);
}
eq(extra,Array.from({length:7},(_,i)=>[192412,i<5?10:11,-149458+i]));
eq(occupied.size,12);
const road=[...candidate.road,...extra];
const geometrySha256=geometryDigest(road);
eq(geometrySha256,'66beb544d6959a4fd07d439290657ef544f37d73b234f2535df5c8e690d73242');
console.log(JSON.stringify({
  schema:'mythwrought.lane08.sunshear-reservation-geometry.v1',ok:true,commit,
  verifierSha256:sha(readFileSync(new URL(import.meta.url))),fileSha256:pins,
  alphaSha256:sha(alpha),contractSha256,scope,geometry:{...candidate,road},geometrySha256,
  actualPavers,roadCourse:course,endpoints,publicApproach:{stage:approach.walkedStage,
    mountedImageSha256:approach.mountedImageSha256,points:w.course.length,forward:w.forward,reverse:w.reverse,
    extraDistinctColumns:extra,additionalPavers:0},distinctOwnerColumns:occupied.size,
  historicalProposal:{head:review.head,revision:proposal.queueRevision,queueSha256:proposal.queueSha256,
    geometrySha256:review.review.geometrySha256,columns:candidate.road.length,grantsPlacementAuthority:false},
  rootReservation:{revision:1174,reservationSha256:'31acc859a44300b91e111086ace1a46780d038d9285d02a7e5a9ab292bab1507',
    source:'external, supplied by Root via user',reservationBytesAvailable:false,reservationDigestRecomputed:false,
    userReportedCoverageMatches:true,liveQueueCheckedHere:false},
  grantsPlacementAuthority:false,gameplayReplayed:false,poolCreditClaimed:false
},null,2));
