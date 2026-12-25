import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {reviewedTheaterClosedPocket} from './reviewed-theater-circulation.mjs';
import {openPendingTheater,theaterInputs,theaterTurnBasisLabel,theaterClass} from './paired-theater-frontage.mjs';
import {exactCurrentBuild} from './compile-passive-admission-ticket.mjs';
import {verifyTheaterFastSourceBound,flatTheaterAudience,theaterFastSourceChoices} from './theater-fast-route-complement.mjs';
import {readPreparedInactiveTheaterFixtures} from '../../src/civilization/original-trade-shop-fixtures.mjs';
import {readOriginalTradeRouteTargets,tradePlacementTransform} from '../../src/civilization/trade-materializer.mjs';
import {physicalRegionAt} from '../../src/world-height.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
const hex=/^[a-f0-9]{64}$/;
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o));
const role={kind:'passive-public-access',priceCoins:null,worker:false};
export const ordinaryTheaterTicketSchema='mythwrought.ordinary-theater-admission-ticket.v1';
async function exactTheaterBuild(){
 const build=await exactCurrentBuild(),root=new URL('../../',import.meta.url);
 const manifest=JSON.parse(await readFile(new URL('nonblock-stage-assets.json',root)));
 const module='src/civilization/original-trade-shop-fixtures.mjs';
 assert.equal(sha(await readFile(new URL(module,root))),manifest.assets['./'+module],
  'Reseal the current runtime before issuing a theater ticket');
 return build;
}


// An original can name its one spectator target plainly. Only the exact sources listed here may, on the full route only.
const plainAudiences=new Map([['r2:theater:snow:small:01','d3ee9f1d063f0d960004cf1540cab8bef16cceee9c9aa6c9beca8e6fc30fffa2'],
 ['r2:theater:temperate:large:01','d577ac223b251b8aa2170cc0a68256b46244f929d34779e239eec95f33e1a7bd']]);
function plainTheaterAudience(blueprint){
 const version=plainAudiences.get(blueprint.id);if(!version)return null;
 assert.equal(hash(blueprint),version,'Changed authenticated theater source');
 const [audience,...others]=readOriginalTradeRouteTargets(blueprint).filter(t=>t.name==='audience');
 const rooms=blueprint.rooms.filter(r=>r.uses.includes('audience-area'));
 assert(audience&&!others.length&&rooms.length===1,'Expected one source-authored spectator area');
 const {x0,x1,z0,z1}=rooms[0].bounds;
 assert(audience.x>=x0&&audience.x<=x1&&audience.z>=z0&&audience.z<=z1,'Audience target is outside its real authored room');
 return audience;
}

export function theaterAudience(blueprint){
 assert(blueprint.category==='theater'&&blueprint.features.includes('audience-area'));
 const matches=readOriginalTradeRouteTargets(blueprint).filter(t=>/^(?:spectators|spectator seats|north-audience|audience-center)$/.test(t.name));
 if(!matches.length){
  const exact=flatTheaterAudience(blueprint)??plainTheaterAudience(blueprint);if(exact)return exact;
  // Authenticated original authors may name a public spectator point after the
  // setting, e.g. winter audience. Require one real public audience room and
  // one explicitly audience-named target inside it; never guess a lobby point.
  // Some exact originals describe the public spectator destination by the
  // room's authored name (auditorium, three-bay room, etc.), not a magic word.
  const namedRooms=(blueprint.rooms??[]).filter(r=>r.uses?.includes('audience-area'));
  if(namedRooms.length===1&&typeof namedRooms[0].name==='string'&&namedRooms[0].name.length){
   const room=namedRooms[0],b=room.bounds;
   const named=readOriginalTradeRouteTargets(blueprint).filter(t=>t.name===room.name&&t.x>=b.x0&&t.x<=b.x1&&t.z>=b.z0&&t.z<=b.z1);
   if(named.length===1)return named[0];
  }
  const rooms=(blueprint.rooms??[]).filter(r=>r.uses?.includes('audience-area')&&r.uses?.includes('public-circulation'));
  if(rooms.length===1){const b=rooms[0].bounds;
   const eligible=readOriginalTradeRouteTargets(blueprint).filter(t=>/^[a-z]+(?:[ -][a-z]+)*[ -]audience$/i.test(t.name)&&t.x>=b.x0&&t.x<=b.x1&&t.z>=b.z0&&t.z<=b.z1);
   if(eligible.length===1)return eligible[0];
  }
 }
 assert.equal(matches.length,1,'Expected one source-authored spectator area');
 return matches[0];
}

export function theaterSpectatorRouteEndpoints(blueprint,doorIndex=0){
 const audience=theaterAudience(blueprint);
 const doors=blueprint.openings.filter(o=>o.type==='entrance');
 assert([1,2].includes(doors.length)&&Number.isSafeInteger(doorIndex)&&doorIndex>=0&&doorIndex<doors.length,'Expected exact theater entrance');
 const door=doors[doorIndex];
 const from=[door.x,door.y,door.z+1],goal=[audience.x,audience.y,audience.z];
 const cells=new Map(blueprint.voxels.map(v=>[[v.x,v.y,v.z].join(),v]));
 for(const [x,y,z] of [from,goal]){
  assert(cells.get([x,y-1,z].join())?.kind==='floor'&&!cells.has([x,y,z].join())&&!cells.has([x,y+1,z].join()),'No clear authored spectator route endpoint');
 }
 return {audience,from,goal};
}

export async function inspectOrdinaryPassiveTheaterSource(builder,request){
 const {source,site}=request;
 assert.equal(request.producer,'frozen-builder');
 const handle=await openPendingTheater(builder,source);
 const input=theaterInputs(handle,source,site),{blueprint,placement}=input;
 assert([1,2].includes(placement.entrances.length),'Expected authenticated single or adjacent paired theater doors');
 const {audience}=theaterSpectatorRouteEndpoints(blueprint);
 if(placement.entrances.length===2)theaterSpectatorRouteEndpoints(blueprint,1);
 const props=readPreparedInactiveTheaterFixtures(blueprint,source.sourceVersion)??[];
 assert(!blueprint.voxels.some(v=>v.operational||v.workingMechanics||v.commerce||v.job),
  'A functional authored fixture needs its role-specific receiver');
 for(const cell of blueprint.voxels.filter(v=>v.role==='tickets'||v.role==='puppet-billboard'))
  assert(props.some(p=>p.authoredUse===cell.role&&p.at.join()===[cell.x,cell.y,cell.z].join()),
   'No independent inactive-fixture proof for authored ticket or display cell');
 const turns=(input.placements??[placement]).map(c=>({turns:c.orientations[0],placementContractSha256:hash(c)}));
 if(input.placements)assert.deepEqual(turns,source.turnContracts);
 assert.equal(turns[0].placementContractSha256,source.placementContractSha256);
 const closedPocket=reviewedTheaterClosedPocket(blueprint);
 let fastStairs;if(blueprint.id==='r2:theater:enchanted-forest:medium:01'){const runtime=await import('../../src/civilization/authored-stage-stair-receiving.mjs').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return null;throw e;});fastStairs=runtime?.readPreparedAuthoredStageStairs(blueprint,source.sourceVersion)??undefined;}
 return {handle,blueprint,placement,turns,audience,props,...(fastStairs&&{fastStairs}),...(closedPocket&&{closedPocket})};
}

function bindSlot(bytes,pin){
 assert(hex.test(pin)&&sha(bytes)===pin,'Changed exact theater request bytes');
 const request=JSON.parse(bytes),{site,seed,before,beforeSha256,siteSha256}=request;
 // The exact source decides which of the two it needs. theaterInputs refuses the other one.
 assert(['village','town'].includes(site?.classification)&&site.id.startsWith('civ:surface-v1:'+seed+':')&&Number.isSafeInteger(seed));
 assert.equal(hash(site),siteSha256);assert.equal(hash(before),beforeSha256);
 assert.deepEqual(Object.keys(before).sort(),['base','manual14','pack2','pack3','pack5','profile']);
 assert.deepEqual(JSON.parse(before.base[0]),{schema:1,seed,edits:[]});
 assert(['manual14','pack2','pack3','pack5'].every(k=>before[k]?.length&&before[k].every(v=>v===null)));
 const generator=JSON.parse(JSON.parse(before.profile[0]).raw).generator;
 assert.equal(generator,'mythwrought-world-ascension-v120');
 return {request,slot:{site:site.id,seed,generator,beforeSha256,siteSha256,requestSha256:pin}};
}

const fastPolicy='native-full-plus-installed-representative-v1';
function movementObligation(source,policy){if(policy===undefined)return {};assert.equal(policy,fastPolicy);assert.equal(source.placement.entrances.length,1);theaterFastSourceChoices(source.blueprint,source.fastStairs);return {movementPolicy:fastPolicy};}
export async function compileOrdinaryTheaterTicket({builder,requests,movementPolicy}){
 assert(requests?.length===2,'Two authentic bound Village requests required');
 const [a,b]=requests.map(({bytes,sha256})=>bindSlot(bytes,sha256));
 assert.notEqual(a.slot.seed,b.slot.seed,'Independent theater site seeds required');
 assert.deepEqual(a.request.source,b.request.source);
 const inspected=await inspectOrdinaryPassiveTheaterSource(builder,a.request);const {handle,turns,audience,props,closedPocket}=inspected;
 assert.deepEqual([b.request.site.biome,b.request.producer],[a.request.site.biome,a.request.producer]);
 const {canonicalId,sourceVersion,placementContractSha256,turnBasisSha256,sourceBlob,biome,evidenceSha256}=handle;
 return {schema:ordinaryTheaterTicketSchema,
  subject:{canonicalId,sourceVersion,placementContractSha256,...(sourceBlob?{sourceBlob,turnBasisSha256}:{evidenceSha256,...(turnBasisSha256&&{turnBasisSha256,turnBasis:theaterTurnBasisLabel(handle)})}),turnContracts:turns,
   classification:theaterClass(handle),biome,role},build:await exactTheaterBuild(),
  obligations:{audience,inactiveFixtures:props,...(closedPocket&&{closedPocket}),...movementObligation(inspected,movementPolicy),receiptAuthority:'ordinary',roadBothWays:true,settingsSave:true,offlineRecovery:true},
  siteSlots:[a.slot,b.slot]};
}

export async function verifyOrdinaryTheaterDispatch({builder,ticketBytes,ticketSha256,requestBytes,requestSha256,slotIndex}){
 assert(hex.test(ticketSha256)&&sha(ticketBytes)===ticketSha256&&[0,1].includes(slotIndex));
 const ticket=JSON.parse(ticketBytes),{request,slot}=bindSlot(requestBytes,requestSha256);
 assert.equal(ticket.schema,ordinaryTheaterTicketSchema);
 assert(ticket.siteSlots?.length===2&&ticket.siteSlots[0].seed!==ticket.siteSlots[1].seed);
 assert.deepEqual(ticket.siteSlots[slotIndex],slot);
 assert.deepEqual(ticket.build,await exactTheaterBuild());
 const source=await inspectOrdinaryPassiveTheaterSource(builder,request);
 const h=source.handle;
 assert.deepEqual(ticket.subject,{canonicalId:h.canonicalId,sourceVersion:h.sourceVersion,placementContractSha256:h.placementContractSha256,
  ...(h.sourceBlob?{sourceBlob:h.sourceBlob,turnBasisSha256:h.turnBasisSha256}:{evidenceSha256:h.evidenceSha256,...(h.turnBasisSha256&&{turnBasisSha256:h.turnBasisSha256,turnBasis:theaterTurnBasisLabel(h)})}),turnContracts:source.turns,classification:theaterClass(h),biome:h.biome,role});
 assert.deepEqual(ticket.obligations,{audience:source.audience,inactiveFixtures:source.props,...(source.closedPocket&&{closedPocket:source.closedPocket}),...movementObligation(source,ticket.obligations.movementPolicy),receiptAuthority:'ordinary',
  roadBothWays:true,settingsSave:true,offlineRecovery:true});
 return {ticket,slot,request,ticketSha256,slotIndex,source};
}

/** Raw stock ordinary pair and actual selected constructor turn; never a receipt or approval. */
export function verifyOrdinaryTheaterNative(binding,pairBytes,summaryBytes){
 const {ticket,slot,request,source,slotIndex,ticketSha256}=binding;
 const pair=JSON.parse(pairBytes),summary=JSON.parse(summaryBytes);
 const {scope,placement,paving,...extra}=pair;
 assert.deepEqual(extra,{},'Theater deposit requires plain ordinary stages, not a fabricated Prestige plan');
 assert.deepEqual(scope,{site:slot.site,seed:slot.seed,generator:slot.generator});
 assert(consecutiveVillageRoadStages(placement,paving,scope));
 const before=openVillagePlacementStage(placement,scope).stage,paved=openVillagePlacementStage(paving,scope).stage;
 const [plot]=before.plots,selected=source.turns.find(c=>c.turns===plot.turns);
 assert(selected&&plot.canonicalId===ticket.subject.canonicalId&&plot.sourceVersion===ticket.subject.sourceVersion);
 assert.deepEqual(before.before,request.before);assert.deepEqual(before.plots,[plot]);assert.deepEqual(paved.plots,[plot]);
 assert(summary.ok&&summary.state==='detached-ordinary-theater'&&summary.authority==='detached-only'&&summary.sourceUnchanged===true&&!summary.admitted);
 assert.deepEqual([summary.inputSha256,summary.ordinarySha256,summary.siteSha256,summary.beforeSha256],
  [slot.requestSha256,sha(pairBytes),slot.siteSha256,slot.beforeSha256]);
 assert.deepEqual(summary.source,request.source);
 assert.deepEqual(summary.pose,{origin:plot.origin,turns:plot.turns});
 if(ticket.subject.turnBasisSha256)assert.deepEqual(summary.selectedContract,{basis:ticket.subject.turnBasis??'single-trade-constructor',
  turns:plot.turns,turnBasisSha256:ticket.subject.turnBasisSha256,placementContractSha256:selected.placementContractSha256});
 assert(paved.road.length&&summary.entrances?.length===source.placement.entrances.length&&summary.entrances.every(e=>e.forward&&e.reverse));
 return {schema:'mythwrought.ordinary-theater-native-deposit.v1',ticketSha256,slotIndex,requestSha256:slot.requestSha256,
  ordinarySha256:sha(pairBytes),summarySha256:sha(summaryBytes),stages:[sha(placement),sha(paving)],scope,plot,selected,
  roads:paved.road.map(c=>c.at.join(',')),banks:Object.fromEntries(Object.entries(paved.staged).map(([k,v])=>[k,hash(v)])),authority:false};
}

// For adjacent paired entrances require both actual grounded roundtrips, source
// identity, the shared road start and the authored audience endpoint. A report
// with two copies of the first door cannot qualify a source with two leaves.
export function verifyPairedTheaterDoorTrips(source,plot,report,seed,goal){
 const expected=source.placement.entrances.map(d=>tradePlacementTransform(source.blueprint,plot)(d.at));
 if(expected.length===1){assert(!report.extraDoorTrips?.length);return;}
 assert.equal(expected.length,2);assert.equal(report.extraDoorTrips?.length,1);
 const facing=['north','east','south','west'][plot.turns];
 const trips=[{doorIndex:0,door:{at:report.orientation.originalDoor,facing:report.orientation.facing},route:report.route,inward:report.inward,outward:report.outward},...report.extraDoorTrips];
 for(const [i,t] of trips.entries()){
  assert.equal(t.doorIndex,i);assert.deepEqual(t.door.at,expected[i]);assert.equal(t.door.facing,facing);
  assert.deepEqual(t.route[0],report.route[0]);assert.deepEqual(t.route.at(-1),goal);
  assert(t.route.some(([x,y,z])=>Math.floor(x)===expected[i][0]&&Math.floor(z)===expected[i][2]&&Math.abs(y-expected[i][1])<=.1),'Route never crossed exact authored door');
  for(const [trip,points] of [[t.inward,t.route],[t.outward,t.route.toReversed()]]){
   assert.deepEqual(trip.completed.map(s=>s.point),points);
   for(const {point:[x,y,z],reached:r} of trip.completed)assert(r.seed===seed&&r.onGround&&r.creative===false&&Math.abs(r.feet-y)<=.025&&Math.hypot(r.x-x,r.z-z)<=.18);
  }
 }
}
/** Verifies the actual browser result and its original audience target before an unsigned ordinary site handoff. */
export function verifyOrdinaryTheaterInstalled(binding,deposit,reportBytes,{front,inside,returned}){
 const report=JSON.parse(reportBytes),{ticket,source}=binding;
 assert.deepEqual([report.scope,report.plot,report.expected,report.pairPin,report.manifestPin,report.ordinarySummarySha256],
  [deposit.scope,deposit.plot,deposit.stages,deposit.ordinarySha256,ticket.build.seal,deposit.summarySha256]);
 assert(report.ok&&report.originClosed==='ECONNREFUSED'&&report.settingsSave==='World edits verified and saved'&&
  !report.settlementApproval&&!report.catalogApproval);assert.deepEqual(report.errors,[]);
 assert.deepEqual(report.before,report.saved);assert.deepEqual(report.saved,report.cold);
 assert.deepEqual([report.cold.banks,report.cold.revisions,report.cold.expected,report.cold.roads,report.cold.blocks,report.cold.faults],
  [deposit.banks,[1,2,2],deposit.stages,deposit.roads,deposit.roads.map(()=>71),[]]);
 const {x,y,z}=source.audience,goal=tradePlacementTransform(source.blueprint,deposit.plot)([x+.5,y,z+.5],0);
 assert.deepEqual(report.route.at(-1),goal);assert.deepEqual(report.mounted.audience,goal);
 const fast=ticket.obligations?.movementPolicy===fastPolicy;
 if(fast)verifyTheaterFastSourceBound({blueprint:source.blueprint,deposit,report,audience:source.audience,choices:source.fastStairs});
 else for(const [trip,points] of [[report.inward,report.route],[report.outward,report.route.toReversed()]]){
  assert.deepEqual(trip.completed.map(s=>s.point),points);
  for(const {point:[x,y,z],reached:r} of trip.completed)assert(r.seed===deposit.scope.seed&&r.onGround&&r.creative===false&&
   Math.abs(r.feet-y)<=.025&&Math.hypot(r.x-x,r.z-z)<=.18);
 }
 verifyPairedTheaterDoorTrips(source,deposit.plot,report,deposit.scope.seed,goal);
 const at=tradePlacementTransform(source.blueprint,deposit.plot);
 const sections=[...new Set(source.blueprint.voxels.map(v=>physicalRegionAt(...at([v.x,v.y,v.z])).key))].sort();
 assert.deepEqual(report.ownerCoverage.keys,sections);
 assert.deepEqual(report.ownerCoverage.hits.map(h=>h.key).sort(),sections);
 for(const h of report.ownerCoverage.hits)assert(Number.isSafeInteger(h.count)&&h.count>=4&&Number.isSafeInteger(h.frame)&&
   h.frame>=report.frontResidency.after.last.frame&&h.frame<=report.returnResidency.after.last.frame);
 for(const check of [report.frontResidency,report.returnResidency]){
  assert(check.before.ok&&check.before.consecutive>=4&&check.after.ok);
  for(const phase of ['before','after'])for(const key of ['missing','pending','faults'])assert.deepEqual(check[phase].last[key],[]);
 }
 assert.deepEqual([report.front,report.inside,report.returnView],[sha(front),sha(inside),sha(returned)]);
 return {schema:fast?'mythwrought.ordinary-theater-fast-installed-observation.v1':'mythwrought.ordinary-theater-installed-observation.v1',...(fast&&{movementPolicy:fastPolicy,nativeRouteSha256:report.nativeRouteSha256}),nativeDepositSha256:hash(deposit),
  ticketSha256:deposit.ticketSha256,slotIndex:deposit.slotIndex,reportSha256:sha(reportBytes),scope:deposit.scope,
  audience:goal,authority:false};
}
