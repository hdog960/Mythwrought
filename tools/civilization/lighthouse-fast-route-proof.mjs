import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {assertNativeLighthouseBinding,compareArchivedLighthouseRoute} from './native-lighthouse-route-replay.mjs';
import {physicalRegionAt} from '../../src/world-height.mjs';
import {describeProceduralSettlement,settlementClassForSite} from '../../src/civilization/settlement-identity.mjs';
import {BLOCK} from '../../src/voxel.mjs';
import {resolvePack2BuilderAsset} from '../../src/builder-assets/pack2.mjs';
import {checkColdCustody} from '../../tests/helpers/civ-prestige-cold-custody.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),sha=b=>createHash('sha256').update(b).digest('hex'),pin=/^[a-f0-9]{64}$/;
export const lighthouseFastPlanSha256=plan=>{const known=verifiedPlans.get(plan);assert(known&&known.planSha256===hash(plan));return known.planSha256;};
const same=(a,b)=>hash(a)===hash(b),point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const verifiedPlans=new WeakMap();
/** Independent caller supplies the exact actual native run's raw bytes and source-bound
 * binding. Merely opening these facts cannot invent an installed witness or grant admission.
 * The existing full-browser stock writer remains unchanged until an explicit new policy is reviewed. */
export function compileLighthouseFastInstalledPlan({binding,nativeBytes,nativeSha256,currentBuild,archivedReportBytes,archivedReportSha256}){
 assertNativeLighthouseBinding(binding);
 assert(pin.test(nativeSha256)&&sha(nativeBytes)===nativeSha256);
 const n=JSON.parse(nativeBytes),b=binding;
 assert.deepEqual([n.state,n.ok,n.authority,n.installed,n.settingsSave,n.offlineRecovery,n.admitted,n.sixBanksUnchangedAfterStockReadback],
 ['native-stock-route-only',true,false,false,false,false,false,true]);
 assert.deepEqual([n.scope,n.sourceVersion,n.pairSha256,n.turns,n.intrinsicSha256],[b.pair.scope,b.sourceVersion,b.pairSha256,b.turns,b.intrinsicSha256]);
 assert(/^[a-f0-9]{40}$/.test(currentBuild?.commit)&&pin.test(currentBuild.seal)&&pin.test(currentBuild.approvals)&&n.runtimeHead===currentBuild.commit,'Native proof not on exact installed build');
 const classification=settlementClassForSite(n.scope.site),biome=b.original.biome;assert(['village','town','city'].includes(classification));
 // Historic first-family run predates explicit seal fields. Accept only its exact immutable known report/build for comparison.
 if(n.runtimeSeal===undefined){assert.equal(nativeSha256,'4efd95f03e6ffd4f5363d256acb83e87c2b0ef0549fd7b3efe481560c6208b67');assert.deepEqual(currentBuild,{commit:'bc0a3793a8573e49745ee71cece39905aeec75c0',seal:'a80ac9e0bf9ef8b188d195ce189a2ebc4641ee5d88cecd49d44c2a65cad26145',approvals:'c8bb4246c0cd39b05036f170d4c93417365c1b298261ebabf2882f0345a65310'});assert(archivedReportBytes,'First-family archived full route required');}
 else assert.deepEqual([n.runtimeSeal,n.runtimeApprovals],[currentBuild.seal,currentBuild.approvals]);
 const route=n.route,upper=b.original.architecturalIdentity.upperRoute;
 assert(route.length<=64&&route.every(point)&&hash(route)===n.routeSha256);
 assert.deepEqual(route.slice(-b.suffix.length),b.suffix);
 assert(n.dt===1/60&&Number.isSafeInteger(n.frames)&&n.frames>0&&n.elapsedMs>=0);
 let frames=0;
 for(const [run,points] of [[n.inward,route],[n.outward,route.toReversed()]]){
   assert(run?.ok===true&&run.completed.length===points.length&&!run.blocked);
   for(const [i,v] of run.completed.entries()){
     assert.deepEqual(v.point,points[i]);assert(point(v.reached)&&Number.isSafeInteger(v.frames)&&v.frames>=0);
     assert(Math.abs(v.reached[1]-v.point[1])<=.025&&Math.hypot(v.reached[0]-v.point[0],v.reached[2]-v.point[2])<=.12);
     frames+=v.frames;
   }
 }
 assert.equal(frames,n.frames);
 assert.deepEqual(n.anchors.doors,b.door.cells.map(b.pose.globalAt));
 assert.equal(n.anchors.stairs,upper.stairs.length);
 assert.deepEqual(n.anchors.stations,upper.stations.map(b.pose.globalAt));
 assert.deepEqual(n.anchors.deck,upper.upperWalk.map(b.pose.globalAt));
 const crystal=b.original.placements.find(p=>p.role==='lighting');
 assert.deepEqual(n.anchors.crystal,b.pose.globalAt(crystal.at));
 assert.equal(Object.keys(n.banks).length,6);
 // First-of-family comparison is deliberately optional for *planning*, never for enabling this unapproved policy.
 let historical;
 if(archivedReportBytes!==undefined){
   historical=compareArchivedLighthouseRoute(b,archivedReportBytes,archivedReportSha256);
   assert.equal(historical.routeSha256,n.routeSha256);assert.equal(n.archivedReportSha256,archivedReportSha256);
   assert.deepEqual(n.banks,JSON.parse(archivedReportBytes).expectedBanks);
 }
 const groundEnd=route.length-b.suffix.length-1;
 const lastStair=route.length-upper.upperWalk.length;
 const upperStart=lastStair-Math.min(2,upper.stairs.length-1);
 assert(groundEnd>=1&&upperStart>groundEnd&&upperStart<route.length-1);
 const ground=route.slice(Math.max(0,groundEnd-3),groundEnd+1),beacon=route.slice(upperStart,lastStair+1);
 assert(ground.length>=3&&beacon.length>=3);
 const doorCell=n.anchors.doors[0];const doorIndex=ground.findIndex(v=>same(v.map(Math.floor),doorCell));
 assert(doorIndex>0&&doorIndex<ground.length-1,'Short ground sample must cross the exact authored door');
 assert(beacon.some((v,i)=>i>0&&v[1]>beacon[i-1][1])&&same(beacon.at(-1).map(Math.floor),n.anchors.deck[0]),'Short upper sample must reach actual stair/deck');
 const plan={schema:'mythwrought.lighthouse-fast-representative-plan.v1',scope:n.scope,sourceVersion:n.sourceVersion,pairSha256:n.pairSha256,
  turns:n.turns,role:'passive-public-access',classification,biome,build:structuredClone(currentBuild),nativeSha256,routeSha256:n.routeSha256,
  frontStart:route[0],beaconView:route.at(-1),coverageCandidates:route,banks:structuredClone(n.banks),stairs:n.anchors.stairs,deck:n.anchors.deck,crystal:n.anchors.crystal,
  segments:[{kind:'road-and-authored-door',start:ground[0],points:ground},
    {kind:'upper-stair-landing-to-beacon',start:beacon[0],points:beacon}],
  relocateBetweenSegments:'test-only-separate-grounded-start-no-continuous-claim',
  representativeStopsPerDirection:ground.length+beacon.length,nativeStopsPerDirection:route.length,
  historicalFullBrowserReportSha256:historical?.reportSha256??null,
  requiresActualBrowser:['front-rendered','authored-door-grounded-in-and-out','representative-real-stair-ascent-and-descent','beacon-view','complete-authored-owner-coverage','normal-settings-save','independent-origin-stopped-cold'],
  catalogAuthority:false,installed:false};
 const result=Object.freeze(plan);verifiedPlans.set(result,{binding,native:n,planSha256:hash(plan)});return result;
}
function browserTrip(trip,points,seed){
 assert(trip?.completed?.length===points.length&&!trip.blocked);
 for(const [i,v] of trip.completed.entries()){
   assert.deepEqual(v.point,points[i]);const p=v.reached;assert(p.seed===seed&&p.onGround===true&&p.creative===false);
   assert(Math.abs(p.feet-v.point[1])<=.025&&Math.hypot(p.x-v.point[0],p.z-v.point[2])<=.18);
 }
}
/** Future dedicated representative receipt reader. Fail closed until actual new browser evidence exists.
 * This only checks complement completeness; the stock owner review still needs an explicit approved policy. */
export function verifyLighthouseFastRepresentative({plan,reportBytes,reportSha256,launchBytes,launchSha256,visuals}){
 const trusted=verifiedPlans.get(plan);assert(trusted&&hash(plan)===trusted.planSha256,'Foreign or mutated fast route plan');
 assert(pin.test(reportSha256)&&sha(reportBytes)===reportSha256&&pin.test(launchSha256)&&sha(launchBytes)===launchSha256);
 const r=JSON.parse(reportBytes),launch=JSON.parse(launchBytes),n=trusted.native,b=trusted.binding;
 assert.equal(r.schema,'mythwrought.lighthouse-fast-representative-browser.v1','Not a dedicated representative browser report');
 assert.deepEqual([r.planSha256,r.nativeSha256,r.routeSha256,r.build,r.scope,r.pairSha256,r.sourceVersion,r.turns],
 [trusted.planSha256,plan.nativeSha256,plan.routeSha256,plan.build,plan.scope,plan.pairSha256,plan.sourceVersion,plan.turns]);
 assert.deepEqual([r.ok,r.settingsSave,r.originClosed,r.errors,r.admitted,r.placementAuthority],[true,'World edits verified and saved','ECONNREFUSED',[],false,false]);
 assert(r.segments.length===plan.segments.length);
 assert.deepEqual(r.beaconView.point,plan.beaconView);browserTrip({completed:[r.beaconView]},[plan.beaconView],plan.scope.seed);
 for(const [i,segment] of r.segments.entries()){
   const declared=plan.segments[i];assert.deepEqual([segment.kind,segment.start,segment.initialization],[declared.kind,declared.start,'test-only-separate-grounded-start']);
   browserTrip(segment.inward,declared.points,plan.scope.seed);browserTrip(segment.outward,declared.points.toReversed(),plan.scope.seed);
 }
 const name=describeProceduralSettlement({id:plan.scope.site,biome:plan.biome,classification:plan.classification})?.name;assert(name);
 const doors=resolvePack2BuilderAsset(b.door.asset,(b.door.yaw+b.turns)%4,{open:true});
 const readback={revisions:[1,2,2],expected:[b.checked.placementSha256,b.checked.pavingSha256],
  name,roads:b.plan.road.cells.map(c=>c.at.join(',')),blocks:b.plan.road.cells.map(()=>71),
  features:[...b.original.placements.filter(p=>p.purpose&&(p.operational===false||(p.role==='furnishing'&&p.workingMechanics===false&&p.operational===undefined))&&['live:dirt','live:wood'].includes(p.asset)).map(p=>({at:b.pose.globalAt(p.at),purpose:p.purpose,id:p.asset==='live:dirt'?BLOCK.DIRT:BLOCK.WOOD})),...n.anchors.doors.map(at=>({at,purpose:'authored-entrance',id:doors.blockId})),{at:n.anchors.crystal,purpose:'beacon',id:BLOCK.CRYSTAL}],faults:[],banks:n.banks};
 for(const state of [r.before,r.saved,r.cold])assert.deepEqual(state,readback);
 const allKeys=[...new Set(b.original.placements.map(p=>physicalRegionAt(...b.pose.globalAt(p.at)).key))].sort();
 assert.deepEqual(r.ownerCoverage.keys,allKeys);assert.deepEqual(r.ownerCoverage.hits.map(h=>h.key).sort(),allKeys);
 assert(Array.isArray(r.targetedCoverage)&&r.targetedCoverage.every(at=>plan.coverageCandidates.some(p=>same(p,at))));
 const viewpoints=[plan.frontStart,plan.beaconView,...plan.segments.flatMap(s=>[s.start,s.points.at(-1)]),...r.targetedCoverage];
 assert(r.ownerCoverage.hits.every(h=>viewpoints.some(([x,y,z])=>Math.hypot(h.x-x,h.z-z)<=.18&&Math.abs(h.feet-y)<=.025)));
 assert(r.ownerCoverage.hits.every(h=>[h.x,h.feet,h.z].every(Number.isFinite)&&Number.isSafeInteger(h.count)&&h.count>=4&&Number.isSafeInteger(h.frame)&&h.frame>=r.frontResidency.after.last.frame&&h.frame<=r.returnResidency.after.last.frame));
 const [rx,,rz]=plan.frontStart,viewKeys=[...new Set(b.original.placements.map(p=>physicalRegionAt(...b.pose.globalAt(p.at))).filter(k=>Math.abs(k.cx-Math.floor(rx/16))<=2&&Math.abs(k.cz-Math.floor(rz/16))<=2).map(k=>k.key))].sort();
 for(const v of [r.frontResidency,r.returnResidency]){assert.deepEqual(v.keys,viewKeys);for(const [sample,count] of [[v.before,4],[v.after,1]])assert(sample.ok&&sample.last.ready&&Number.isSafeInteger(sample.consecutive)&&sample.consecutive>=count&&Number.isSafeInteger(sample.last.frame)&&sample.last.frame>=sample.first.frame+count-1&&['missing','pending','faults'].every(f=>sample.last[f].length===0));}
 for(const name of ['front','inside','returned'])assert.equal(sha(visuals[name]),r.visuals[name]);
 assert.equal(launch.reportSha256,reportSha256);checkColdCustody(r.browserCustody,launch);
 return {state:'native-and-representative-installed-complement-verified',reportSha256,nativeSha256:plan.nativeSha256,admissionAuthority:false};
}
