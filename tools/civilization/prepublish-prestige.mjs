import {checkGeneratedTreeBearing} from './generated-tree-bearing-repair.mjs';
import {checkCaveBearing} from './cave-bearing-repair.mjs';
import {physicalRegionAt} from '../../src/world-height.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
// Read already sealed, per-original review handoffs. No grant, policy creation or production writer.
// See prepublish-prestige.md. A live decision still requires the independent owner's reviewed entries.
import {requirePrestigeHandback} from './prestige-site-handback.mjs';
export {assessPrestigeHandback} from './prestige-site-handback.mjs';
import {checkColdCustody} from '../../tests/helpers/civ-prestige-cold-custody.mjs';
import {checkTurnedStage,orientPrestigeOriginal,orientTwoDoorOriginal,selectNativeTurnProof} from './prestige-pose.mjs';
import {checkTwoDoorGround,circuitCovers,readTwoDoorPlan,throughRoute,twoDoorPlanKind} from './two-door-plan.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {readFileSync as read, mkdirSync, writeFileSync as write} from 'node:fs';
import {dirname, resolve, relative, isAbsolute} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {openProductionQualificationReceipt, assessOriginalProductionIntake} from './production-qualification-receipts.mjs';
import {openOriginalServiceProduction} from './write-original-service-production.mjs';
import {preparePrefabReviewPacket,prefabChecks} from './prepare-prefab-review-packet.mjs';
import {openPinnedBuilderSources,readPinnedHearthDoors} from './pinned-builder-sources.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {buildHearthsDoorSuccessor} from '../../assets/civilization/seed42/catalog-runtime.mjs';
import {continuationAuditSchema,inspectInstalledContinuation} from './inspect-installed-prestige-continuation.mjs';
import {requireNewAlphaBuilding} from '../../src/civilization/alpha-building-scope.mjs';
import {inspectOccupiedConnector,authenticateRunner,runnerAllowlistSchema} from './inspect-occupied-connector-evidence.mjs';
import {desertTownPassiveOriginals} from './desert-town-passive-receiver.mjs';
import {stockRunner,townRunnerBytes} from './town-first-road-runner.mjs';

// Pinned stock launcher before cold custody. Only historical continuation controls can use it.
const legacyLauncher='c6840949b73ae86337254abd00759f9e92ebb313b50f8c4fb43471f0e7ec3899';
const sha=b=>createHash('sha256').update(b).digest('hex'), hash=o=>sha(JSON.stringify(o));
const pin=s=>{assert.match(s,/^[0-9a-f]{64}$/);return s};
const area='assets/civilization/ordinary-desert-production';
const load=p=>import(pathToFileURL(resolve(p)));
const readPinned=(p,h)=>{const b=read(p);assert.equal(sha(b),pin(h),p);return b};
function child(root,p){
  const full=resolve(root,p),rel=relative(root,full);
  assert(!isAbsolute(rel)&&!rel.startsWith('..'),'path outside input');
  return full;
}
function rowDigest(rows){return {count:rows.length,sha256:hash(rows)}}
async function baseline(){
  const {pins}=await load(area+'/catalog-pins.mjs');
  const raw=gunzipSync(read(area+'/production-approvals.json.gz'));
  const packet=JSON.parse(raw);
  assert.equal(hash(packet),pins.expectedApprovalSha256);
  assert.equal(new Set(packet.admissions.map(r=>r.canonicalId)).size,packet.admissions.length);
  const index=JSON.parse(gunzipSync(read(area+'/catalog.json.gz')));
  await openOriginalServiceProduction(area,{builderHead:pins.expectedBuilderHead,builderTree:index.geometry.builderTree});
  assert(raw.includes(Buffer.from(JSON.stringify(packet.admissions))));
  return {rows:packet.admissions,approvals:sha(raw)};
}

// Reconstruct the receiving expectation independently of the catalog reader.
// An unpaired exterior opening never authorizes inventing a door.
async function expectedMount(source,authored,native,loadArtifact){
  const id=source.id,version=hash(source),overrides=native.fixtureOverrides;
  assert(Array.isArray(overrides));
  const fixture={sourceVersion:version,overrides};
  const review={fixtureOverlays:{[id]:fixture}};
  const paired=authored.source.record?.pairedDoorOverlay;
  if(paired || native.pairedDoorSha256){
    assert.equal(paired?.version,native.pairedDoorSha256);
    let doors;
    if(process.env.BUILDER){
      const frozen=await openPinnedBuilderSources(process.env.BUILDER);
      const original=frozen.sources.get(id);
      assert.deepEqual(original,authored.source.record);
      doors=await readPinnedHearthDoors(original,source,name=>load(resolve(process.env.BUILDER,name)));
    }else doors=JSON.parse(loadArtifact(paired.version));
    assert.equal(hash(doors),pin(paired.version));
    assert.equal(doors.length,paired.doorCount);
    assert(!source.placements.some(c=>c.role==='door'));
    fixture.pairedDoors=doors;
    review.doorOverlays={[id]:doors};
  }
  const mounted=buildReviewedHearthOverlay(source,version,review,buildHearthsDoorSuccessor);
  assert.equal(mounted.doors.length,native.nativeAccess.doorPairsChecked);
  assert.equal(mounted.staticPlacements.length,authored.materials.native);
  for(const [i,patch] of overrides){
    assert.deepEqual(Object.keys(patch),['variant'],'unhandled fixture type requires its own reviewer');
    assert.equal(mounted.staticPlacements[i].variant,patch.variant);
  }
  return {fixture,mounted};
}
function inspectInstalledEvidence(receipt,artifact,entry,mounted,launch,seen,stockLauncher,control=false,custody=checkColdCustody){
  const {scope:s,evidence:e}=receipt, pair=JSON.parse(artifact(e.bearing.artifactSha256));
  const {scope,placement,paving,planBytes}=pair,plan=JSON.parse(planBytes);
  const r=JSON.parse(artifact(e.gameplay.artifactSha256)),origin=s.origin;
  const original={canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion};
  // The reviewed contract must allow this exact turn. prepare() also requires the native run to have proved it.
  const {turns}=s;
  assert(entry.placement.orientations.includes(turns),'site turn is not in the reviewed contract');
  // A two-door lot comes from the ordinary plot owner. Its receipt says so and carries no Prestige digest.
  const twoDoor=plan.kind===twoDoorPlanKind;
  if(!control)assert.equal(twoDoor,entry.placement.entrances.length===2,'the plan and the contract name different doors');
  assert.equal(s.placementAuthority,twoDoor?'ordinary':'prestige');assert.equal(s.servicePath,'ordinary');
  assert.deepEqual(scope,{site:s.site,seed:s.seed,generator:s.generator});
  assert.deepEqual(plan.scope,scope);assert.deepEqual(r.scope,scope);
  assert.deepEqual(plan.original,original);assert.deepEqual(plan.pose,{origin,turns});
  if(!twoDoor){
    assert.equal(s.prestigeBeforeSha256,s.baselineSha256);
    assert.equal(sha(planBytes),s.prestigePlanSha256);
  }
  assert.equal(plan.beforeSha256,s.baselineSha256);
  assert.equal(r.planSha256,sha(planBytes));assert.equal(r.beforeSha256,s.baselineSha256);
  assert.equal(r.pairPin,e.bearing.artifactSha256);assert.equal(r.manifestPin,s.runtimeDependenciesSha256);
  assert.equal(r.identity.biome,s.biome);assert.equal(r.identity.classification,s.classification);
  assert(consecutiveVillageRoadStages(placement,paving,scope));
  const a=openVillagePlacementStage(placement,scope).stage,b=openVillagePlacementStage(paving,scope).stage;
  assert(!a.extension&&!b.extension&&b.road.length);
  assert.equal(hash(a.before),s.baselineSha256);assert.deepEqual(a.staged,b.before);
  assert.deepEqual(a.plots,[{...original,...plan.pose}]);assert.deepEqual(b.plots,a.plots);
  assert.deepEqual(r.plot,a.plots[0]);assert.deepEqual(b.road,plan.road.cells);
  // Turn-zero runs recorded before the orientation field are checked exactly as before. Every other run must name the
  // authored door, its turned side, the footprint and the threshold that the contract and stock transform give here.
  const pose=twoDoor ? orientTwoDoorOriginal(mounted.original,a.plots[0],entry.placement) :
    turns===0&&r.orientation===undefined ? undefined : orientPrestigeOriginal(mounted.original,a.plots[0],entry.placement);
  if(twoDoor){readTwoDoorPlan(plan,entry.placement);checkTwoDoorGround(plan,a.staged);}
  if(pose)assert.deepEqual(r.orientation,{...pose.orientation,roadEndFacesDoor:pose.facesDoor(r.route[0])},'installed orientation');
  for(const stage of [a,b])checkTurnedStage(stage.staged,mounted,pose?.globalAt??(local=>local.map((n,i)=>n+origin[i])),turns);
  if(plan.caveBearing)checkCaveBearing(plan,a,b,entry.placement,s.biome);
  if(plan.forestTrees||plan.snowTrees||plan.mountainTrees)checkGeneratedTreeBearing(plan,pair.proposal,a,b,entry.placement,s.biome,mounted.original);
  assert.deepEqual(r.expected,[sha(placement),sha(paving)]);
  assert.deepEqual(r.expected,[s.placementSha256,s.pavingSha256]);
  const banks=Object.fromEntries(Object.entries(b.staged).map(([k,v])=>[k,hash(v)]));
  assert.equal(Object.keys(banks).length,6);
  assert.deepEqual(r.before,r.saved);assert.deepEqual(r.before,r.cold);
  assert.deepEqual(r.cold.banks,banks);assert.deepEqual(r.cold.revisions,[1,2,2]);
  assert.deepEqual(r.cold.expected,r.expected);assert.deepEqual(r.cold.faults,[]);
  assert.deepEqual(r.cold.roads,b.road.map(c=>c.at.join(',')));
  assert.deepEqual(r.cold.blocks,b.road.map(()=>71));
  assert(r.ok&&r.settingsSave==='World edits verified and saved'&&r.originClosed==='ECONNREFUSED');
  assert.deepEqual(r.errors,[]);
  const audit=JSON.parse(artifact(launch));
  let walk;
  if(audit.schema===continuationAuditSchema){
    assert(!twoDoor,'continuation does not prove a second door');
    assert.equal(entry.role,'passive-public-access','continuation does not prove specialized role');
    assert.deepEqual(mounted.doors,[],'continuation does not prove operable doors');
    const {walk:priorWalk}=inspectInstalledContinuation(audit,r,artifact,{
      stockLauncher:control && r.originalLauncherSha256===legacyLauncher ? legacyLauncher : stockLauncher,
      reportPin:e.gameplay.artifactSha256,sealPin:s.runtimeDependenciesSha256,overlayPin:hash(mounted),
    });
    walk=priorWalk;
    for(const key of ['originalReport','navigation','custody']){
      const digest=pin(audit[key]);assert(!seen.has(digest));seen.add(digest);
    }
  }else walk=r.mounted.walk;
  assert(walk.forward.ok&&walk.reverse.ok);
  if(pose)assert.deepEqual({at:walk.entrance.at,facing:walk.entrance.facing},pose.threshold,'walked a different doorway');
  if(twoDoor){
    // Both doors, the authored rooms between them and the whole road, on the installed walk itself.
    const {doors,through}=r.mounted, thresholds=pose.orientation.doors.map(d=>d.threshold);
    assert(doors.length===2&&doors.every(w=>w.forward.ok&&w.reverse.ok)&&through.forward.ok&&through.reverse.ok);
    assert.deepEqual(doors.map(({entrance:{at,facing}})=>({at,facing})),thresholds,'walked different doorways');
    assert.deepEqual(through.cells,throughRoute(mounted.original,entry.placement).cells.map(pose.globalAt),'walked different rooms');
    assert([...plan.road.routes.flat(),...plan.approaches.flat(),...through.cells].every(at=>circuitCovers(r.route,at)),'the walk skips a door, lane or road');
  }else{
    const covers=([x,y,z])=>r.route.some(([a,h,b])=>Math.floor(a)===x&&Math.floor(b)===z&&Math.abs(h-y)<.18);
    assert(plan.road.route.every(covers)&&plan.approaches.flat().every(covers)&&covers(walk.entrance.at));
  }
  for(const [trip,points] of [[r.inward,r.route],[r.outward,r.route.toReversed()]]){
    assert.deepEqual(trip.completed.map(c=>c.point),points);
    for(const {point:[x,y,z],reached:p} of trip.completed)assert(p.onGround&&p.creative===false&&p.seed===s.seed&&
      Math.abs(p.feet-y)<=.025&&Math.hypot(p.x-x,p.z-z)<=.18);
  }
  for(const key of ['front','inside','returnView',...(twoDoor?['secondView']:[])])artifact(r[key]);
  for(const view of [r.frontResidency,r.returnResidency,...(twoDoor?[r.secondResidency]:[])])for(const [sample,min] of [[view.before,4],[view.after,1]]){
    assert(sample.ok&&sample.consecutive>=min&&sample.last.ready);
    for(const k of ['missing','pending','faults'])assert.deepEqual(sample.last[k],[]);
  }
  const {keys,hits}=r.ownerCoverage;
  assert(keys.length&&hits.every(h=>h.count>=4));assert.deepEqual(hits.map(h=>h.key).sort(),keys);
  if(r.frontResidency.method==='stock-frustum-draw-witness-v1'){
    assert(pose,'selected visual requires authenticated orientation');
    const rows=mounted.original.placements.map(row=>({at:pose.globalAt(row.at)}));
    assert.deepEqual(keys,[...new Set(rows.map(row=>physicalRegionAt(...row.at).key))].sort(),'incomplete source owner coverage');
    const views=[r.frontResidency,r.returnResidency,...(twoDoor?[r.secondResidency]:[])];
    for(const [i,view] of views.entries()){
      assert.equal(view.method,'stock-frustum-draw-witness-v1');
      const threshold=i===2?pose.orientation.doors[1].threshold.at:pose.threshold.at;
      assert.deepEqual(view.target,[threshold[0]+.5,threshold[1]+1.8,threshold[2]+.5]);
      for(const sample of [view.before,view.after]){
        const f=sample.last,[dx,dy,dz]=f.camera.forward;
        const recomputed=visualFrameHandoff(rows,{...f,yaw:Math.atan2(dx,dz),pitch:Math.atan2(dy,Math.hypot(dx,dz)),graphics:{shaderReady:true,lost:false,faults:f.faults}},{target:view.target,priorFrame:0});
        assert(recomputed.legal&&recomputed.aimed&&recomputed.fresh&&recomputed.healthy&&recomputed.expected.length);
        assert.deepEqual(recomputed.expected,view.keys);assert.deepEqual(recomputed.ineligible,view.deferred);
        for(const k of ['missing','pending','notDrawn'])assert.deepEqual(recomputed[k],[]);
        assert(view.deferred.every(key=>keys.includes(key)),'deferred source owner absent from actual route');
      }
    }
  }
  if(audit.schema===continuationAuditSchema)return {report:r,launcher:r.originalLauncherSha256};
  assert.equal(audit.reportSha256,e.gameplay.artifactSha256);
  if(!control || audit.launcherSha256===stockLauncher || 'browserCustody' in r || 'documentHistory' in audit)
    custody(r.browserCustody,audit);
  const [warm,cold]=audit.sessions;
  assert.equal(audit.sessions.length,2);assert.match(warm.visits[0],/^http:\/\/127\.0\.0\.1:\d+\/preboot$/);
  const url=new URL('/?alpha-preview',warm.visits[0]).href;
  assert.deepEqual(warm.visits,[warm.visits[0],url]);assert.deepEqual(cold.visits,[url]);
  assert(audit.launcherModifiedMs<=warm.createdMs&&warm.createdMs<=audit.frontMs&&audit.frontMs<audit.returnMs&&
    audit.returnMs<cold.createdMs&&warm.modifiedMs<cold.createdMs&&cold.createdMs<=audit.reportMs);
  for(const session of audit.sessions){assert(session.bytes>0&&!seen.has(pin(session.sha256)));seen.add(session.sha256)}
  return {report:r,launcher:audit.launcherSha256};
}

export function inspectInstalledPrestigeEvidence(receipt,artifact,entry,mounted,launch,seen,stockLauncher,control=false){
  return inspectInstalledEvidence(receipt,artifact,entry,mounted,launch,seen,stockLauncher,control);
}

// A patched historical test runner may only supply evidence if the owner pins
// its original bytes and exact sealed dependency closure. The stock first-road
// assertions still run verbatim, using its independently reconstructed custody helper.
export async function inspectReviewedFirstRoadPrestigeEvidence({receipt,receiptBytes,receiptPin,artifact,entry,mounted,launch,seen,review,root=process.cwd()}) {
  assert.equal(sha(receiptBytes),pin(receiptPin));assert.deepEqual(JSON.parse(receiptBytes),receipt);
  assert(review&&sha(review.allowlistBytes)===pin(review.expectedAllowlistSha256),'missing independently pinned runner allowlist');
  const allow=JSON.parse(review.allowlistBytes),r=JSON.parse(artifact(receipt.evidence.gameplay.artifactSha256)),l=JSON.parse(artifact(launch));
  assert.equal(allow.schema,runnerAllowlistSchema);
  const rows=allow.runners.filter(row=>row.runner===l.launcherSha256);assert.equal(rows.length,1,'launcher not independently reviewed');
  const [row]=rows;assert.equal(row.seal,receipt.scope.runtimeDependenciesSha256);assert.equal(row.seal,r.manifestPin);
  const {value}=await authenticateRunner({root,row,artifact,inspect:({release,checkColdCustody:custody})=>{
    assert.equal(release,r.release,'different capture release');
    return inspectInstalledEvidence(receipt,artifact,entry,mounted,launch,seen,row.runner,false,custody);
  }});
  return {...value,reviewedRunner:true};
}

// A trusted owner remembers which pinned original report proves an occupied connector.
// Nothing from a candidate-selected index enables this alternate parser, and the
// ordinary first-road path, prefab rules, handback and writer remain unchanged.
export async function inspectReviewedOccupiedPrestigeEvidence({receipt,receiptBytes,receiptPin,artifact,entry,mounted,launch,seen,review,root=process.cwd(),readerCommit}) {
  assert(review&&sha(review.auditBytes)===pin(review.expectedAuditSha256),'missing independently pinned occupied audit');
  assert.equal(sha(review.allowlistBytes),pin(review.expectedAllowlistSha256));
  assert.equal(sha(receiptBytes),pin(receiptPin),'different occupied site receipt');assert.deepEqual(JSON.parse(receiptBytes),receipt);
  const a=JSON.parse(review.auditBytes),{scope:s,evidence:e}=receipt;
  assert.deepEqual(a.subject,{canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,placementContractSha256:hash(entry.placement)});
  assert.deepEqual(a.scope,{site:s.site,seed:s.seed,generator:s.generator,classification:s.classification,biome:s.biome});
  assert.equal(s.placementAuthority,'prestige');assert.equal(s.servicePath,'ordinary');
  assert.equal(a.pins.pair,e.bearing.artifactSha256);assert.equal(a.pins.pair,e.road.artifactSha256);
  for(const check of ['gameplay','settingsSave','offlineRecovery'])assert.equal(a.pins.report,e[check].artifactSha256);
  assert.equal(a.pins.launch,launch);
  const result=await inspectOccupiedConnector({root,readerCommit,auditBytes:review.auditBytes,expectedAuditSha256:review.expectedAuditSha256,
    allowlistBytes:review.allowlistBytes,expectedAllowlistSha256:review.expectedAllowlistSha256,readArtifact:artifact,mounted});
  assert.equal(result.state,'consistent-for-owner-review',result.reason);
  const p=result.supplement,r=JSON.parse(artifact(a.pins.report)),pair=JSON.parse(artifact(a.pins.pair)),plan=JSON.parse(pair.planBytes);
  assert.deepEqual(plan.pose,{origin:s.origin,turns:s.turns});
  assert.equal(p.baselineSha256,s.baselineSha256);assert.equal(p.baselineSha256,s.prestigeBeforeSha256);
  assert.equal(p.planSha256,s.prestigePlanSha256);assert.equal(p.placementSha256,s.placementSha256);assert.equal(p.pavingSha256,s.pavingSha256);
  assert.equal(result.compatibility.captured.seal,s.runtimeDependenciesSha256);
  for(const session of result.sessions){assert(!seen.has(pin(session)),'reused browser session');seen.add(session);}
  return {report:r,launcher:a.pins.runner,occupied:true,review:result};
}

// This checks references for the owner. It never creates an opened single-site
// policy or treats a packet-selected digest as an independent approval.
function oneSiteReferences(policy,prefab,site,artifact){
  const p=JSON.parse(artifact(policy)), c=JSON.parse(artifact(p.compatibilitySha256));
  assert.deepEqual(c.flags,{ordinaryTerrain:true,standardFooting:true,standardAccess:true,noSpecialSupport:true,
    noNovelRole:true,productionFaithful:true,singleStandardEntrance:true,groundedRoadDoorInteriorBothWays:true,noNovelOrCustomDoorBehavior:true});
  assert.deepEqual(c.capabilities,{work:'absent',commerce:'absent',crops:'absent',tickets:'absent',verticalAbi:'absent'});
  assert.equal(p.schema,'mythwrought.alpha-single-site-policy.v1');
  assert.equal(c.schema,'mythwrought.alpha-single-site-compatibility.v1');
  assert.deepEqual(p.subject,prefab.subject);assert.deepEqual(p.siteScope,site.scope);
  for(const obj of [p,c]){
    assert.equal(obj.siteReceiptSha256,site.sha256);assert.equal(obj.prefabReceiptSha256,prefab.sha256);
  }
  for(const check of ['authoredRole','bearing','road','gameplay','settingsSave','offlineRecovery'])
    assert.equal(c.evidencePins[check],(check==='authoredRole'?prefab:site).evidence[check].artifactSha256);
  return {policy,compatibility:p.compatibilitySha256,requiresIndependentOwner:true};
}

// Run in the staged checkout after the owner decision, or in a separately
// labelled existing-row control. No loading JS from the handoff directory.
export async function checkReader(plan,control=false){
  const {rows,approvals}=await baseline(),{id,version,classes,prior,fixtures,doors,statics,subject}=plan;
  assert.deepEqual(rowDigest(control?rows:rows.slice(0,-1)),prior);
  if(control)assert.equal(approvals,plan.approvals);
  const row=control?rows.find(x=>x.canonicalId===id):rows.at(-1);
  assert.deepEqual([row.canonicalId,row.sourceVersion,row.settlements,hash(row.placement)],
    [id,version,classes,subject.placementContractSha256]);
  const ref=d=>'sha256:'+pin(d)+'#'+id;
  for(const [name,h] of Object.entries(plan.receipts))assert.equal(row.receipts[name],ref(h));
  if(!control){
    if(plan.sites.length===1)assert(plan.single,'reopen with separately pinned single-site policy first');
    const decision=read(area+'/decision.json'), body=JSON.parse(decision);
    assert.equal(row.receipts.approval,ref(sha(decision)));
    assert.equal(body.priorProductionVersions,prior.count);assert.equal(body.newlyAdmitted,1);
    assert.equal(body.entries.length,1);
    const [record]=body.entries;
    for(const [key,value] of Object.entries(subject))assert.equal(record[key],value);
    assert.equal(record.prefabQualificationReceiptSha256,plan.prefab);
    assert.deepEqual(record.siteQualificationReceiptsSha256,plan.sites);
    assert.equal(record.alphaSingleSitePolicySha256,plan.single?.policy);
  }
  const {openOrdinaryDesertProduction}=await load('src/civilization/ordinary-desert-production.mjs');
  const prod=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async url=>new Response(read(child('assets/civilization',new URL(url).pathname.slice(1))))});
  assert.equal(prod.qualifiedVersions,rows.length);
  for(const settlement of ['village','town','city']){
    const source=await prod.catalog.loadBlueprint(id,{settlement,version});
    if(!classes.includes(settlement)){assert.equal(source,null);continue}
    assert.equal(hash(source),version);
    const actual=prod.buildHearthsDoorSuccessor(source);
    assert.equal(hash(actual.doors),doors,'missing or changed paired door');
    assert.equal(hash(actual.staticPlacements),statics,'changed authored fixtures');
  }
  const {fixtureOverlays:services}=await load(area+'/service-receiving.mjs');
  const {fixtureOverlays:homes}=await load(area+'/residential-receiving.mjs');
  assert(!(services[id]&&homes[id]));
  const binding=services[id]??homes[id];
  if(binding||fixtures.count||fixtures.paired)assert.equal(hash(binding??null),fixtures.sha256,'receiving overlay');
  const { [id]:excluded,...other }=services;
  assert.equal(hash(other),plan.otherServices,'other service fixtures changed');
  const { [id]:home,...otherHomes }=homes;
  assert.equal(hash(otherHomes),plan.otherHomes,'other home fixtures changed');
  return {rows:rows.length,priorRows:prior.count,doors,statics,unchangedPrior:true};
}
export async function prepare({indexFile,indexPin,control=false,siteReviews,verifySite,occupiedReviews,firstRoadReviews}){
  const dir=dirname(resolve(indexFile));
  const spec=JSON.parse(readPinned(indexFile,indexPin));
  assert.equal(spec.schema,'prestige-sealed-review-v1');
  const {rows,approvals}=await baseline();
  assert.equal(approvals,spec.approvals,'changed approval baseline');
  const folder=child(dir,spec.directory), files=new Map();
  const data=({file,sha256})=>{const b=readPinned(child(folder,file),sha256);files.set(sha256,b);return b};
  const artifact=h=>{
    if(!files.has(pin(h)))files.set(h,readPinned(child(folder,'artifacts/'+h),h));
    return files.get(h);
  };
  const entry=JSON.parse(data(spec.entry));
  const {canonicalId:id,sourceVersion:version,classes,placement}=entry;
  // Only a reviewed passive Town original is offered to Towns, and only under its exact contract and role.
  const town=desertTownPassiveOriginals.find(o=>o.canonicalId===id&&o.sourceVersion===version); 
  const residentialTown=entry.role==='residence'&&id.startsWith('r1:house:')&&classes.length===1&&classes[0]==='town';
  assert.deepEqual(classes,[town||residentialTown?'town':'village']);
  if(town)assert.deepEqual([hash(placement),entry.role],[town.placementContractSha256,'passive-public-access'],'not the reviewed Town original');
  requireNewAlphaBuilding(entry);
  assert(['residence','passive-public-access','bath-attendant','barn-worker','healer'].includes(entry.role),'use the dedicated job verifier');
  const existing=rows.find(row=>row.canonicalId===id);
  assert.equal(Boolean(existing),control,'existing originals only in --existing mode');
  const source=JSON.parse(artifact(version));
  assert.deepEqual([source.id,source.biome,hash(source)],[id,entry.biome,version]);
  const prefabBytes=data(spec.prefab), proposed=JSON.parse(prefabBytes),subject=proposed.subject;
  assert.deepEqual(subject,{canonicalId:id,sourceVersion:version,role:entry.role,placementContractSha256:hash(placement),
    prefabDependenciesSha256:entry.prefabDependenciesSha256});
  const proof=proposed.evidence.structure.artifactSha256,authored=JSON.parse(artifact(proof));
  assert.deepEqual(authored.subject,subject);assert.equal(authored.source.payloadSha256,version);
  assert.equal(authored.contacts,placement.foundations.length);
  const closure=authored.closure??authored.currentDependencies;
  assert(closure?.length&&hash(closure)===subject.prefabDependenciesSha256);
  if(!control){
    const file=h=>child(folder,'artifacts/'+pin(h));
    const manifest={schema:'mythwrought.prefab-review-manifest.v1',candidates:[{...subject,placement,
      payload:file(version),artifact:file(proof),artifactSha256:proof,closure:closure.map(([p])=>p)}]};
    const {results:[review]}=await preparePrefabReviewPacket({root:process.cwd(),manifest,builderEvidence:child(folder,'artifacts')});
    assert.equal(review.status,'ready-for-owner-review',JSON.stringify(review.missing));
    assert.equal(review.unsignedReceiptSha256,spec.prefab.sha256);
  }
  const drift=closure.filter(([path,h])=>{try{return sha(read(child(process.cwd(),path)))!==h}catch{return true}}).map(([p])=>p);
  if(!control)assert.deepEqual(drift,[],'stale prefab dependencies');
  if(!control){
    const {buildStageCacheManifest}=await load('scripts/ci/build-stage-cache-manifest.mjs');
    assert.deepEqual(await buildStageCacheManifest(process.cwd(),{updatePins:false}),JSON.parse(read('nonblock-stage-assets.json')));
    for(const h of [authored.native,authored.builderVisuals,authored.installedPaintAndSilhouette,
      authored.exportedVisuals?.sha256,authored.archivedPhysicalSha256])if(typeof h==='string'&&/^[a-f0-9]{64}$/.test(h))artifact(h);
  }
  if(!control&&authored.source.record&&!authored.source.record.pairedDoorOverlay){
    assert(process.env.BUILDER,'current direct intake requires the frozen Builder');
    const frozen=await openPinnedBuilderSources(process.env.BUILDER);
    assert.deepEqual(frozen.sources.get(id),authored.source.record);
    assert.equal(authored.source.record.version,version);
  }
  const nativeReport=JSON.parse(artifact(authored.archivedPhysicalSha256??authored.pins['native.json']));
  const provedTurn=placement.orientations.length===1 ? placement.orientations[0] : (nativeReport.results?.[0]??nativeReport.result)?.turns;
  const mixed=entry.role==='residence'&&placement.orientations.length>1;
  const perTurn=turn=>mixed?{...placement,orientations:[turn]}:placement;
  if(mixed)for(const turn of placement.orientations)assert(selectNativeTurnProof(nativeReport,{canonicalId:id,sourceVersion:version,contract:perTurn(turn),turns:turn}),'uncertified residential turn');
  const native=selectNativeTurnProof(nativeReport,{canonicalId:id,sourceVersion:version,contract:perTurn(provedTurn),turns:provedTurn});
  assert(native,'no exact native proof for the reviewed contract and turn');
  if(!control&&native.pairedDoorSha256)assert(process.env.BUILDER,'external panels require their original frozen producer');
  const {mounted,fixture}=await expectedMount(source,authored,native,artifact);
  if(fixture.pairedDoors)files.set(hash(fixture.pairedDoors),Buffer.from(JSON.stringify(fixture.pairedDoors)));
  const prefab=await openProductionQualificationReceipt({bytes:prefabBytes,expectedSha256:spec.prefab.sha256,readArtifact:artifact,
    verifyAssertion:({check,reference})=>reference.artifactSha256===proof&&prefabChecks.includes(check)&&authored.isoClaims.includes(check)});
  const seal=sha(read('nonblock-stage-assets.json')),launcher=sha(read('tests/civ-prestige-initial-road-browser.mjs'));
  const seen=new Set(),sites=[];
  assert([1,2].includes(spec.sites.length));
  for(const row of spec.sites){
    const bytes=data(row),site=JSON.parse(bytes);
    assert.deepEqual(site.subject,subject);
    const occupiedReview=!control&&occupiedReviews?.get(row.sha256);
    const firstRoadReview=!control&&firstRoadReviews?.get(row.sha256);assert(!(occupiedReview&&firstRoadReview),'duplicate owner review types');
    const inspected=occupiedReview ? await inspectReviewedOccupiedPrestigeEvidence({receipt:site,receiptBytes:bytes,receiptPin:row.sha256,artifact,entry,mounted,launch:row.launch,seen,review:occupiedReview}) :
      firstRoadReview ? await inspectReviewedFirstRoadPrestigeEvidence({receipt:site,receiptBytes:bytes,receiptPin:row.sha256,artifact,entry,mounted,launch:row.launch,seen,review:firstRoadReview}) : inspectInstalledPrestigeEvidence(site,artifact,entry,mounted,row.launch,seen,launcher,control);
    const {report:r,launcher:tested}=inspected;
    if((town||residentialTown)&&!control)assert.equal(JSON.parse(artifact(row.launch)).executedLauncherSha256,sha(townRunnerBytes(read(stockRunner))),'a Town run needs the exact Town copy of the stock runner');
    assert.equal(site.scope.runtimeDependenciesSha256,row.seal);
    assert(mixed?selectNativeTurnProof(nativeReport,{canonicalId:id,sourceVersion:version,contract:perTurn(site.scope.turns),turns:site.scope.turns}):site.scope.turns===native.turns,'the native run proved a different turn');
    if(!control&&!occupiedReview&&!firstRoadReview)assert.equal(tested,launcher,'changed launcher');
    if(native.nativeAccess.beacon){
      assert.deepEqual(r.mounted.beacon,native.nativeAccess.beacon);
      assert.equal(r.beacon.doorPin,hash(mounted.doors));
      assert.deepEqual(r.route.at(-1),r.beacon.deck);
    }
    if(entry.role==='residence')assert(r.bed?.anchor&&r.bed.variant);
    sites.push(await openProductionQualificationReceipt({bytes,expectedSha256:row.sha256,readArtifact:artifact,
      verifyAssertion:({check,reference})=>reference.artifactSha256===(
        ['bearing','road'].includes(check)?r.pairPin:site.evidence.gameplay.artifactSha256)}));
  }
  if(placement.entrances.length!==1)assert.equal(spec.policy,undefined,'Two authored doors need two independent sites');
  for(const k of ['site','placementSha256','pavingSha256',...(sites.some(s=>s.scope.placementAuthority==='prestige')?['prestigePlanSha256']:[])])
    assert.equal(new Set(sites.map(s=>s.scope[k])).size,sites.length,'repeated '+k);
  if(entry.role==='bath-attendant'){const {verifyReviewedSnowBath}=await import('./reviewed-snow-bath-job.mjs');await verifyReviewedSnowBath({entry,prefab,sites,readArtifact:artifact});}
  if(entry.role==='barn-worker'){
    // A typed livestock-feed barn has its own receiver; every other Snow barn keeps the grain proof.
    const feed=await import('./reviewed-livestock-feed-barn-job.mjs');
    if(feed.livestockFeedBarnFor(entry))await feed.verifyReviewedLivestockFeedBarn({entry,prefab,sites,readArtifact:artifact});
    else{const {verifyReviewedSnowBarn}=await import('./reviewed-snow-barn-job.mjs');await verifyReviewedSnowBarn({entry,prefab,sites,readArtifact:artifact});}
  }
  if(entry.role==='healer'){const {verifyReviewedVillageHealer}=await import('./reviewed-village-healer-job.mjs');await verifyReviewedVillageHealer({entry,prefab,sites,readArtifact:artifact});}
  const assessment=assessOriginalProductionIntake({entry,prefab,sites,expectedScopes:sites.map(s=>s.scope)});
  const single=sites.length===1 && spec.policy ? oneSiteReferences(pin(spec.policy),prefab,sites[0],artifact):undefined;
  if(control&&sites.length===1)assert(single,'one-site historical control requires recorded policy');
  if(sites.length===2)assert.equal(spec.policy,undefined);
  assert.equal(assessment.state,sites.length===1?'needs-site-evidence':'ready-for-owner-write');
  const handback=control?null:requirePrestigeHandback({sites,prefab,approvals,siteReviews,verifySite});
  if(handback)assert(handback.decisions.every(d=>d.targetSeal===seal),'different checkout seal');
  const {fixtureOverlays:services}=await load(area+'/service-receiving.mjs');
  const {fixtureOverlays:homes}=await load(area+'/residential-receiving.mjs');
  const {[id]:current,...other}=services,{[id]:existingHome,...otherHomes}=homes;
  const paired=!!fixture.pairedDoors;
  if(current||existingHome)assert.deepEqual(current??existingHome,fixture);
  assert(!(current&&existingHome),'conflicting receiving registries');
  const plan={id,version,classes,subject,prior:rowDigest(rows),approvals,
    receipts:{structural:proof,visual:proof,placement:sites[0].sha256,functional:sites[0].evidence.gameplay.artifactSha256},
    prefab:prefab.sha256,sites:sites.map(s=>s.sha256),single,
    fixtures:{count:fixture.overrides.length,paired,sha256:hash(fixture)},doors:hash(mounted.doors),statics:hash(mounted.staticPlacements),
    otherServices:hash(other),otherHomes:hash(otherHomes)};
  const result={control,input:indexPin,prior:plan.prior,subject,doorPairs:mounted.doors.length,overrides:fixture.overrides.length,
    scopes:sites.map(s=>s.scope),dependencyDrift:drift,currentSeal:seal,approvalGranted:false,newlyAdmitted:0,
    status:control?'existing-history-only':sites.length===1?'needs-independent-policy-review':'needs-independent-owner-review'};
  if(control)result.readback=await checkReader(plan,true);
  if(!control&&entry.role==='residence'&&(paired||fixture.overrides.length))
    result.residentialReview='Use the separate residential fixture, template and bed review before staging.';
  handback?.guard();
  if(handback?.decisions.some(d=>d.state==='verified-unchanged')){
    result.handback=handback.decisions;
  }
  // The opened receipts go on to the writer, so the owner's script does not open or describe them again.
  return {plan,result,files,fixture,services,entry,prefab,sites};
}
// Encode data only. No imports from evidence and no changes to other rows.
export function serviceDraft(plan,fixture,services){
  assert.equal(plan.subject.role,'passive-public-access');
  assert.equal(plan.version,fixture.sourceVersion);
  assert.equal(plan.fixtures.sha256,hash(fixture));
  const {[plan.id]:previous,...others}=services;
  if(previous)assert.deepEqual(previous,fixture);
  assert.equal(hash(others),plan.otherServices);
  return 'export const fixtureOverlays = '+JSON.stringify({...services,[plan.id]:fixture},null,2)+';\n';
}
const tests=['tests/civ-alpha-single-site-intake.test.mjs','tests/civ-production-qualification-receipts.test.mjs','tests/civ-qualified-production-writer.test.mjs'];
function gates(){
  const start=performance.now();
  return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,['--test',...tests],{stdio:'inherit',windowsHide:true});
    child.once('error',reject);
    child.once('close',code=>code!==0?reject(Error('stock rejection tests failed')):resolve(performance.now()-start));
  });
}
async function cli(){
  const [indexFile,indexPin,out,flag,...extra]=process.argv.slice(2),start=performance.now();
  if(indexFile==='--readback'){
    assert(!flag);console.log(await checkReader(JSON.parse(readPinned(indexPin,out))));return;
  }
  assert(out&&!extra.length&&(!flag||flag==='--existing'),'INDEX SHA256 NEW_OUTPUT [--existing]');
  const control=flag==='--existing',check=async()=>{const v=await prepare({indexFile,indexPin,control});return {...v,ms:performance.now()-start}};
  const [{plan,result,files,fixture,services,ms,entry},testMs]=await Promise.all([check(),gates()]);
  mkdirSync(out);
  const put=(name,bytes)=>{write(resolve(out,name),bytes,{flag:'wx'});return sha(bytes)};
  mkdirSync(resolve(out,'artifacts'));
  for(const [h,bytes] of files)put('artifacts/'+h,bytes);
  put('entry.json',JSON.stringify(entry));
  put('prefab.unsigned.json',files.get(plan.prefab));
  plan.sites.forEach((h,i)=>put('site'+(i+1)+'.unsigned.json',files.get(h)));
  if(!control){
    result.readbackPlanSha256=put('readback.json',JSON.stringify(plan));
    if(plan.fixtures.paired||plan.fixtures.count)result.fixtureSha256=put('fixture.json',JSON.stringify(fixture));
    if(entry.role!=='residence'&&(plan.fixtures.count||plan.fixtures.paired)){
      result.receivingSha256=put('service-receiving.mjs',serviceDraft(plan,fixture,services));
    }
  }
  result.ms={inputAndReader:ms,tests:testMs,total:performance.now()-start};
  result.receipts={prefab:plan.prefab,sites:plan.sites,single:plan.single};
  put('review.json',JSON.stringify(result,null,2)+'\n');
  console.log(result.status,plan.id,result.ms,resolve(out,'review.json'));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await cli();
