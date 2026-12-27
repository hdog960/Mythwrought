// Stoneharrow. Read-only packet inputs. Only the two local owner receipts are emitted.
import {readFileSync as read,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {deepStrictEqual as eq} from 'node:assert';
const game=resolve(process.env.GAME||'st1269'), packet=resolve(process.env.ROOT_PACKET||'st1269-root'), bdir=resolve(process.env.B_INPUT||'fb1262-stoneharrow-3');
const head='5069d41257cd6225f89fba2c5820bc7ac64776c8', owner='r1:farm-barn:mountain:large:002', version='1fe5cd1093f5429a9c6569efc7e87517a38190fe494de2319306892fafb43ee8';
const prefix='docs/developer-checkpoints/evidence/2026-12-27/business-pool-08-grain-barns/stoneharrow/';
const git=(...args)=>execFileSync('git',['-C',game,...args],{maxBuffer:64<<20}), A=name=>git('show','HEAD:'+prefix+name+'.json'), B=name=>read(resolve(bdir,name+'.json'));
const sha=x=>createHash('sha256').update(x).digest('hex'), digest=x=>sha(JSON.stringify(x));
eq(git('rev-parse','HEAD').toString().trim(),head);
const moduleAt=path=>import(pathToFileURL(resolve(game,path)));
const {createPrestigeOwnerIndex,nativeOwnerGeometry}=await moduleAt('tools/civilization/prestige-owner-claims.mjs');
const {originalTownGrainBarns}=await moduleAt('src/civilization/original-grain-barns.mjs');
const get=(key,expected)=>{const bytes=read(resolve(packet,key+'.json'));eq(sha(bytes),expected,key);return JSON.parse(bytes)};
const snapshotSha256='502aa5a1292c2cada4ad8bfda756d29dbbafcd2eb53af62453a5f653b017825e',archiveSha256='3f2548159cc01fb580f3d4b3218a99132c50cfb5b867be6b7ae61b32f2580a0a',authoritySha256='f000fe27bd4843223c9067e1b9426ffe32f27fb4f79f480cbe6e8d477b44b486';
const snap=get('mythwrought-claims-rev1269',snapshotSha256),archive=get('owner-pairs-rev1269',archiveSha256),auth=get('root-stoneharrow-reservations-1269',authoritySha256);
eq([auth.head,snap.registry.commit,archive.commit,archive.snapshotSha256,auth.authorizedRevision,auth.reviewedRevision,snap.queueRevision,archive.queueRevision,archive.rows.length],[head,head,head,snapshotSha256,1269,1268,1269,1269,719]);
const raw=createPrestigeOwnerIndex({ownerSnapshot:snap,ownerPairs:archive.rows,queueRevision:1269,snapshotSha256,archiveSha256});
const proposals=['A-owner-1268','independent-owner-1268'].map((f,i)=>get(f,auth.proposals[i]));
const [pa,pb]=proposals,contract=JSON.parse(B('contract')),role=JSON.parse(B('role'));
eq(role,originalTownGrainBarns.find(v=>v.canonicalId===owner));
eq([role.sourceVersion,sha(B('original-source')),digest(contract),digest(role),role.placementContractSha256],[version,pb.sourceSha256,pb.contractSha256,pb.roleSha256,pb.contractSha256]);
eq([sha(A('job-ready-receipt')),sha(A('report'))],[pa.priorReceiptSha256,pa.priorReportSha256]);
eq([pb.priorA.receiptSha256,pb.priorA.reportSha256,pb.priorA.pairSha256,pb.priorA.currentArchive],[pa.priorReceiptSha256,pa.priorReportSha256,pa.pairSha256,pa.exactArchivedSelf]);
const results=proposals.map((p,i)=>{
  const label=i?'B':'A',g=p.geometry,{origin,seed,turns,dimensions,road}=g,region=g.site.split(':').slice(-2).map(Number);
  eq([p.head,p.queueRevision,p.queueSha256,p.claimSha256,p.ownerSha256],[auth.priorHead,1268,auth.sourceQueue,auth.sourceClaims,auth.sourceOwners]);
  eq(g,auth.checks[i].geometry);
  // B's prior review cites the archive file, Root's q1268 stock index cites the rows.
  // Verify those historical digests separately. Never substitute either in q1269.
  const {archiveSha256:priorArchive,...priorReview}=p.review;
  const {archiveSha256:rootArchive,...rootReview}=auth.checks[i].other;
  eq(priorReview,rootReview);
  if(i){
    eq(priorArchive,auth.sourceOwners);
    eq(rootArchive,'8ac064318e5507014331deae3d388c19ac89a58450414325412164bfb95b5009');
    eq(auth.checks[i].full,auth.checks[i].other);
  }else eq(priorArchive,rootArchive);
  const pairBytes=(i?B:A)('pair'),nativeBytes=i?B('native'):A('native-report'),pair=JSON.parse(pairBytes),a=JSON.parse(nativeBytes).results[0].accepted;
  eq([sha(pairBytes),sha(nativeBytes)],[p.pairSha256,p.nativeSha256]);
  const base=nativeOwnerGeometry(pair,contract),signed=nativeOwnerGeometry(pair,contract,a.institutionRoad.course);
  eq(signed,p.signed);eq([signed.owner,signed.version,signed.origin,signed.turns,signed.placementSha256,signed.pavingSha256,signed.road.length,base.road.length],[owner,version,a.origin,a.turns,a.stageSha256,a.pavedStageSha256,5,i?2:3]);
  const columns=new Map(),add=pt=>{const key=pt[0]+','+pt[2];if(!columns.has(key))columns.set(key,pt)},course=({x,feet,z})=>add([Math.floor(x+.5),feet,Math.floor(z+.5)]);
  signed.road.forEach(add);a.publicApproachCourse.winner.course.forEach(course);
  if(i){
    const bytes=B('access'),access=JSON.parse(bytes),input=JSON.parse(B('geometry')),world=pt=>pt.map((n,j)=>n+origin[j]);
    eq([input.geometry,input.signed,input.extraPavers,input.accessSha256],[p.originalAccess,signed,0,sha(bytes)]);
    eq(access.worker.route,role.routeOffset.map(world));eq(access.worker.publicCell,world(role.publicCell));
    access.customer.course.forEach(course);
    for(const v of [...access.customer.trace.forward,...access.customer.trace.reverse])add(v.column);
    access.worker.route.forEach(row=>add(row.map(Math.floor)));
  }
  eq({...signed,road:[...columns.values()]},i?p.originalAccess:p.retained);eq(columns.size,i?56:11);
  const cameraBytes=i?B('camera'):read(resolve(packet,'A-camera-1268.json')),cam=JSON.parse(cameraBytes),ident=i?cam:cam.identity;
  eq([sha(cameraBytes),ident.pairSha256,ident.nativeSha256,ident.plot],[p.cameraSha256,p.pairSha256,p.nativeSha256,{canonicalId:owner,sourceVersion:version,origin,turns}]);
  eq(cam.plan.views.map(v=>v.seat),p.extras);eq(p.extras.length,4);p.extras.forEach(add);
  eq({...signed,road:[...columns.values()]},g);eq(columns.size,i?60:15);
  const match=x=>x.owner===owner&&x.seed===seed,rs=snap.reservations.filter(match),cs=snap.claims.filter(match),ps=archive.rows.filter(match);
  const common={owner,version,origin,turns,seed,dimensions,region};
  eq(rs,[{...common,road,stage:'reserved'}]);eq(snap.unknown.filter(match),[]);
  eq(cs,i?[]:[{...common,stage:'job-ready',source:prefix+'job-ready-receipt.json',siteState:'actual-native-installed-grain-job-save-cold-pass'}]);
  eq(ps,i?[]:[pa.exactArchivedSelf]);
  if(!i)eq(ps[0],{...common,road:base.road,placementSha256:g.placementSha256,pavingSha256:g.pavingSha256,pairSha256:p.pairSha256,pairPath:prefix+'pair.json',kind:'active'});
  const full=raw.forSeed(seed).review(g);
  eq([full.state,full.geometrySha256,full.hints,full.unresolved,full.existing,full.grantsPlacementAuthority],['owner-overlap',p.review.geometrySha256,[],[],[],false]);
  eq(full.conflicts.map(c=>c.reason).sort(),['plot-plot','plot-road']);
  for(const c of full.conflicts)eq([c.owner,c.version,c.origin,c.turns,c.pairSha256],[owner,version,origin,turns,i?undefined:p.pairSha256]);
  const active=i?null:raw.forSeed(seed).review(g,{...p.review,pairSha256:p.pairSha256});
  if(active)eq([active.state,active.existing.length,active.conflicts,active.unresolved,active.hints],['pending-root-reservation',1,[],[],[]]);
  // Derive an in-memory foreign-only index after byte and field checks on every excluded row.
  const foreign=createPrestigeOwnerIndex({ownerSnapshot:{...snap,reservations:snap.reservations.filter(x=>x!==rs[0]),claims:snap.claims.filter(x=>x!==cs[0])},ownerPairs:archive.rows.filter(x=>x!==ps[0]),queueRevision:1269}).forSeed(seed).review(g,p.review);
  eq([foreign.state,foreign.advanced,foreign.conflicts,foreign.hints,foreign.unresolved,foreign.existing,foreign.geometrySha256,foreign.grantsPlacementAuthority],['pending-root-reservation',true,[],[],[],[],full.geometrySha256,false]);
  return {label,head,queueRevision:1269,attachedSnapshotOnly:true,liveQueueRead:false,grantsPlacementAuthority:false,poolCredit:false,scope:i?'B native ownership only':'A historical visual only',authoritySha256,proposalSha256:auth.proposals[i],snapshotSha256,archiveSha256,pairSha256:p.pairSha256,nativeSha256:p.nativeSha256,cameraSha256:p.cameraSha256,contractSha256:pb.contractSha256,sourceSha256:pb.sourceSha256,roleSha256:pb.roleSha256,geometry:g,pavers:base.road,signedRoad:signed.road,extraPavers:0,cameraSeats:p.extras,distinctColumns:columns.size,exactSelf:{reservation:rs[0],claim:cs[0],active:ps[0],reservationSha256:digest(rs[0])},full,active,foreign,exactSelfOnly:true};
});
for(const obj of results){
  const path='st1269-owner-'+obj.label+'.json',data=JSON.stringify(obj)+'\n';
  if(existsSync(path))eq(read(path,'utf8'),data);else writeFileSync(path,data,{flag:'wx'});
  console.log(path,sha(data),obj.full.geometrySha256,obj.distinctColumns);
}
