import{verifiedMerchantInteriorAccess,verifiedLegacyMerchantPublicAccess,assertExactMerchantAccess}from './verified-merchant-interior-access.mjs';
import{resolve,isAbsolute}from'node:path';import{execFileSync}from'node:child_process';
import assert from'node:assert/strict';
import {createHash} from'node:crypto';
import {nativeOwnerGeometry,createPrestigeOwnerIndex} from './prestige-owner-claims.mjs';
import {verifyReviewedGeneralStoreJob} from './reviewed-general-store.mjs';
import {generalStoreSources} from '../../src/civilization/original-general-store.mjs';
import {openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
const sha=b=>createHash('sha256').update(Buffer.isBuffer(b)?b:JSON.stringify(b)).digest('hex'),hex=/^[a-f0-9]{64}$/;
const mandatory=['pair','native','manifest','report','ledger','workdays','coldAudit','front','counter','coldCounter','source','contract'];
// Paved cells and the authenticated traversable institution course are distinct custody fields.
export function assertRetainedNativeRoadBinding(row,pavedRoad,courseRoad,currentSingle){
 if(!currentSingle){assert.deepEqual(row.nativeRoad,courseRoad);return true;}
 assert.deepEqual(row.nativeRoad,pavedRoad);
 if(sha(pavedRoad)!==sha(courseRoad)||Object.hasOwn(row,'nativeCourseRoad'))assert.deepEqual(row.nativeCourseRoad,courseRoad,'Full signed native course mismatch');
 return true;
}
// Read-only permission to capture additional images of an independently verified historical role.
// This function cannot issue a job, change placement, or grant admission.
export async function prepareRetainedShopVisualOnly({authorization,scope,plot,classification,biome,occupation,ware,placed,pairBytes,nativeBytes,ownerSnapshotBytes,ownerArchiveBytes,readArtifact,visualReservation}) {
 assert.equal(authorization.schema,'mythwrought.retained-shop-visual-only.v1');
 assert.equal(authorization.operation,'visual-only');assert.equal(authorization.roleReplay,false);assert.equal(authorization.trade,false);assert.equal(authorization.save,false);
 assert.deepEqual(authorization.subject,{canonicalId:plot.canonicalId,sourceVersion:plot.sourceVersion,classification,biome,occupation,ware,scope,origin:plot.origin,turns:plot.turns});
 assert.equal(typeof readArtifact,'function');
 const {pins,ownership}=authorization;for(const k of mandatory)assert.match(pins[k],hex,'Missing archived '+k);
 assert.equal(pins.pair,sha(pairBytes));assert.equal(pins.native,sha(nativeBytes));const registered=generalStoreSources.find(x=>x.canonicalId===plot.canonicalId&&x.sourceVersion===plot.sourceVersion);assert(registered,'Exact registered original required');assert.equal(pins.source,registered.payloadSha256??registered.sourceVersion);
 assert.match(ownership.snapshotSha256,hex);assert.match(ownership.archiveSha256,hex);assert.match(ownership.claimSha256,hex);
 assert.equal(sha(ownerSnapshotBytes),ownership.snapshotSha256);assert.equal(sha(ownerArchiveBytes),ownership.archiveSha256);
 const snapshot=JSON.parse(ownerSnapshotBytes),archive=JSON.parse(ownerArchiveBytes);
 assert.equal(snapshot.registry.commit,ownership.head);assert.equal(snapshot.queueRevision??snapshot.revision,ownership.revision);
 const store=new Map();for(const k of mandatory){const bytes=await readArtifact(pins[k]);assert(Buffer.isBuffer(bytes)&&sha(bytes)===pins[k],'Missing or changed archived '+k);store.set(pins[k],bytes);}
 const contract=JSON.parse(store.get(pins.contract));assert.equal(contract.canonicalId,plot.canonicalId);assert.equal(contract.sourceVersion,plot.sourceVersion);
 assert.deepEqual(JSON.parse(store.get(pins.pair)),JSON.parse(pairBytes));assert.deepEqual(JSON.parse(store.get(pins.native)),JSON.parse(nativeBytes));
 const {placement,paving}=JSON.parse(pairBytes),priorScope={...scope,classification,biome,origin:plot.origin,turns:plot.turns,placementAuthority:'ordinary',servicePath:'ordinary',baselineSha256:sha(placed.before),placementSha256:sha(Buffer.from(placement)),pavingSha256:sha(Buffer.from(paving)),runtimeDependenciesSha256:pins.manifest},ev=artifactSha256=>({artifactSha256});
 const artifact={site:scope.site,pairSha256:pins.pair,ledgerSha256:pins.ledger,workdaysSha256:pins.workdays,coldAuditSha256:pins.coldAudit,frontSha256:pins.front,counterSha256:pins.counter,coldCounterSha256:pins.coldCounter};
 const rolePins=await verifyReviewedGeneralStoreJob({canonicalId:plot.canonicalId,sourceVersion:plot.sourceVersion,site:{scope:priorScope,evidence:{bearing:ev(pins.native),road:ev(pins.native),gameplay:ev(pins.report),settingsSave:ev(pins.report),offlineRecovery:ev(pins.report)}},artifact,readArtifact:k=>store.get(k)});
 assert.deepEqual(rolePins,[pins.report,pins.ledger,pins.workdays,pins.coldAudit]);
 let replaySnapshot=snapshot,replaySnapshotSha256=ownership.snapshotSha256,replayArchiveRows=archive.rows,replayArchiveSha256=ownership.archiveSha256,replayClaimSha256=ownership.claimSha256,reservedVisualProof;
 if(visualReservation){
  const {queueBytes,reservationBytes,cameraSeats:actualCameraSeats}=visualReservation;let cameraSeats=actualCameraSeats;
  assert.equal(sha(queueBytes),ownership.queueSha256);assert.equal(sha(reservationBytes),ownership.visualReservationSha256);
  const q=JSON.parse(queueBytes),root=JSON.parse(reservationBytes);assert.deepEqual([q.revision,q.registry.commit,root.revision,root.head,root.queueSha256??root.files?.queue],[ownership.revision,ownership.head,ownership.revision,ownership.head,ownership.queueSha256]);
  const pair=JSON.parse(pairBytes),native=JSON.parse(nativeBytes),accepted=native.results.find(r=>r.canonicalId===plot.canonicalId&&r.sourceVersion===plot.sourceVersion&&r.state==='native-placement').accepted,course=accepted.publicApproachCourse?.winner,base=nativeOwnerGeometry(pair,contract);
  assert((accepted.publicApproachCourse===undefined||course?.forward.ok&&course.reverse.ok)&&Array.isArray(cameraSeats)&&cameraSeats.length>=2&&cameraSeats.length<=6&&cameraSeats.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger)));
  let road=[...new Map([...base.road,...(course?.course??[]).map(p=>[Math.floor(p.x+.5),p.feet,Math.floor(p.z+.5)]),...cameraSeats].map(p=>[p.join(),p])).values()],geometry={...base,road};
  const same=x=>x.owner===plot.canonicalId&&x.version===plot.sourceVersion&&x.seed===scope.seed&&JSON.stringify(x.origin)===JSON.stringify(plot.origin);
  const claims=snapshot.claims.filter(same),res=snapshot.reservations.filter(same),arch=archive.rows.filter(same);
  assert.equal(claims.length,1);assert.equal(sha(claims[0]),ownership.claimSha256);assert.equal(res.length,1);assert.equal(arch.length,1);assert.equal(arch[0].pairSha256,pins.pair);
  const currentSingle=!!(root.reservation&&root.authority===true&&root.applied===true&&root.files?.queue===ownership.queueSha256&&root.files?.claims===ownership.snapshotSha256&&root.files?.owners===ownership.archiveSha256);const rootRows=Array.isArray(root.rows)?root.rows:currentSingle?[root.reservation,...(root.AReservation&&sha(root.AReservation)!==sha(root.reservation)?[root.AReservation]:[])]:[root.A,root.B,root.Embassy].filter(Boolean);assert(rootRows.length&&rootRows.every(r=>r.stage==='reserved'));const rows=rootRows.filter(x=>x.candidate===plot.canonicalId&&x.version===plot.sourceVersion&&x.seed===scope.seed&&x.site===scope.site),qr=q.activeReservations.rows.filter(x=>x.candidate===plot.canonicalId&&x.version===plot.sourceVersion&&x.seed===scope.seed&&x.site===scope.site&&x.stage==='reserved');assert.equal(rows.length,1);assert.equal(qr.length,1);assert.deepEqual(rows[0],qr[0]);const row=rows[0];if(currentSingle){assert.equal(row.cameraOnlyColumns.length,actualCameraSeats.length);if(sha(row.cameraOnlyColumns)!==sha(actualCameraSeats))assert.deepEqual(row.cameraOnlyColumns,actualCameraSeats.map(([x,y,z])=>[x,y-1,z]),"Signed support vs actual grounded camera feet mismatch");cameraSeats=row.cameraOnlyColumns;}if(Object.hasOwn(row,'terrainApproachColumns')||Object.hasOwn(row,'retainedApproachColumns')){const exactBase=nativeOwnerGeometry(pair,contract,accepted.institutionRoad?.course),R=openVillagePlacementStage(pair.paving,scope).stage,[ox,,oz]=plot.origin,[ww,,dd]=exactBase.dimensions,col=([x,,z])=>[x,z].join();const derive=(fullInterior=false,legacyPublic=false)=>{const cols=new Map(),add=p=>{if(!cols.has(col(p)))cols.set(col(p),p)};exactBase.road.forEach(add);for(const v of course?.course??[])add([Math.floor(v.x+.5),v.feet,Math.floor(v.z+.5)]);if(fullInterior)verifiedMerchantInteriorAccess(accepted,occupation).forEach(add);for(const key of ['base','manual14','pack3','pack5','pack2']){const x=JSON.parse(R.staged[key]?.[0]??'{}');for(const v of (x.edits??x.entries??x.cells??[])){const p=Array.isArray(v)?v:v.at;if(p?.length>=3&&(p[0]<ox||p[0]>=ox+ww||p[2]<oz||p[2]>=oz+dd))add(p.slice(0,3));}}if(currentSingle){const prior=JSON.parse(store.get(pins.report)),seat=prior.frontage?.candidate?.at;if(Array.isArray(seat)&&seat.length===3&&seat.every(Number.isSafeInteger)&&row.terrainApproachColumns?.some(v=>sha(v)===sha(seat))){const w=prior.frontage.witness;assert(w.ready&&w.pose?.onGround&&!w.pose.creative&&Math.floor(w.pose.x)===seat[0]&&Math.floor(w.pose.z)===seat[2]&&Math.abs(w.pose.feet-seat[1])<=.025);add(seat);}}if(legacyPublic)verifiedLegacyMerchantPublicAccess(accepted,occupation).forEach(add);cameraSeats.forEach(add);const road=[...cols.values()];for(const seat of cameraSeats)if(!road.some(x=>sha(x)===sha(seat)))road.push(seat);const remaining=road.filter(x=>!cameraSeats.some(y=>sha(x)===sha(y))&&!exactBase.road.some(y=>sha(x)===sha(y)));return {road,remaining};};const signed=row.terrainApproachColumns??row.retainedApproachColumns;let derived=derive();if(currentSingle&&sha(derived.remaining)!==sha(signed)){derived=accepted.publicApproachCourse===undefined&&accepted.shiftPlan===undefined?derive(false,true):derive(true);}assertRetainedNativeRoadBinding(row,base.road,exactBase.road,currentSingle);assertExactMerchantAccess(derived.remaining,signed);if(Object.hasOwn(row,'terrainApproachColumns')&&Object.hasOwn(row,'retainedApproachColumns'))assert.deepEqual(row.terrainApproachColumns,row.retainedApproachColumns);road=derived.road;geometry={...exactBase,road};}
  assert.deepEqual([row.site,row.origin,row.turns,row.dimensions,row.road,row.cameraOnlyColumns,row.pairSha256,row.placementSha256,row.pavingSha256,row.stage],[scope.site,plot.origin,plot.turns,contract.dimensions,road,cameraSeats,pins.pair,base.placementSha256,base.pavingSha256,'reserved']);
  assert.deepEqual([res[0].origin,res[0].turns,res[0].dimensions,res[0].road,res[0].stage],[plot.origin,plot.turns,contract.dimensions,road,'reserved']);
  const full=createPrestigeOwnerIndex({ownerSnapshot:snapshot,ownerPairs:archive.rows,queueRevision:ownership.revision,snapshotSha256:ownership.snapshotSha256,archiveSha256:ownership.archiveSha256}).forSeed(scope.seed).review(geometry);
  assert.equal(full.geometrySha256,row.reviewedGeometrySha256);assert(full.conflicts.length&&full.conflicts.every(x=>x.owner===plot.canonicalId&&x.version===plot.sourceVersion&&(currentSingle?x.pairSha256===pins.pair:!x.pairSha256||x.pairSha256===pins.pair))&&!full.hints.length&&!full.unresolved.length);
  const foreign=createPrestigeOwnerIndex({ownerSnapshot:{...snapshot,claims:snapshot.claims.filter(x=>x!==claims[0]),reservations:snapshot.reservations.filter(x=>x!==res[0])},ownerPairs:archive.rows.filter(x=>x!==arch[0]),queueRevision:ownership.revision}).forSeed(scope.seed).review(geometry);
  assert(foreign.state==='pending-root-reservation'&&!foreign.conflicts.length&&!foreign.hints.length&&!foreign.unresolved.length&&!foreign.existing.length);
  // Exactly the verified visual reservation is removed only for archived claim
  // custody recheck; original snapshot remains pinned and separately reviewed.
  replaySnapshot={...snapshot,reservations:snapshot.reservations.filter(x=>x!==res[0])};replaySnapshotSha256=sha(replaySnapshot);
  if(currentSingle){const nativeRoad=nativeOwnerGeometry(pair,contract).road;assert.deepEqual(row.nativeRoad,nativeRoad);assert.deepEqual(arch[0].road,row.road);if(arch[0].nativeRoad!==undefined)assert.deepEqual(arch[0].nativeRoad,nativeRoad);let historicalPairPath=arch[0].pairPath;if(isAbsolute(historicalPairPath)){const relativePath=claims[0].source.replace(/job-ready-receipt\.json$/,"native-pair.json");assert(/^docs\/developer-checkpoints\/evidence\/[\w.\/-]+\/native-pair\.json$/.test(relativePath)&&!relativePath.includes(".."));assert.equal(resolve(historicalPairPath),resolve(relativePath));assert.equal(sha(execFileSync("git",["cat-file","blob",ownership.head+":"+relativePath],{maxBuffer:16*1024*1024})),pins.pair);historicalPairPath=relativePath;}replayArchiveRows=archive.rows.map(x=>x===arch[0]?{...x,road:nativeRoad,pairPath:historicalPairPath}:x);replayArchiveSha256=sha(replayArchiveRows);const claimHasRoad=Object.hasOwn(claims[0],"road");if(claimHasRoad)assert.deepEqual(claims[0].road,row.road);const archivedCourseRoad=nativeOwnerGeometry(pair,contract,accepted.institutionRoad?.network?.flat()??accepted.institutionRoad?.course).road;const nativeClaim=claimHasRoad?{...claims[0],road:archivedCourseRoad}:claims[0];replaySnapshot={...replaySnapshot,claims:replaySnapshot.claims.map(x=>x===claims[0]?nativeClaim:x)};replayClaimSha256=sha(nativeClaim);replaySnapshotSha256=sha(replaySnapshot);}reservedVisualProof={originalSnapshotSha256:ownership.snapshotSha256,derivedSnapshotSha256:replaySnapshotSha256,originalArchiveSha256:ownership.archiveSha256,derivedArchiveSha256:replayArchiveSha256,originalClaimSha256:ownership.claimSha256,derivedClaimSha256:replayClaimSha256,reservationSha256:ownership.visualReservationSha256,geometry,full,foreign};
 }
 const idx=createPrestigeOwnerIndex({ownerSnapshot:replaySnapshot,ownerPairs:replayArchiveRows,queueRevision:ownership.revision,snapshotSha256:replaySnapshotSha256,archiveSha256:replayArchiveSha256});
 const owner=idx.recheck(pairBytes,contract,replayClaimSha256);
 assert.equal(owner.state,'pending-root-reservation');assert.deepEqual(owner.conflicts,[]);assert.deepEqual(owner.unresolved,[]);assert.equal(owner.existing.length,1);assert.equal(owner.existing[0].pairSha256,pins.pair);
 assert.deepEqual([owner.candidate.origin,owner.candidate.turns,owner.candidate.dimensions],[plot.origin,plot.turns,contract.dimensions]);assert.equal(owner.candidate.site,scope.site);
 return Object.freeze({visualOnly:true,roleReplay:false,trade:false,save:false,rolePins,priorScope,owner,...(reservedVisualProof&&{reservedVisualProof}),priorReportSha256:pins.report,contractSha256:pins.contract});
}







