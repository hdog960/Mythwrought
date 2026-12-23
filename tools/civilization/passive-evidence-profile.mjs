import {createHash} from 'node:crypto';
const sourceFingerprint=source=>createHash('sha256').update(JSON.stringify(source)).digest('hex');
import assert from 'node:assert/strict';
import {resolvePack2BuilderAsset} from '../../src/builder-assets/pack2.mjs';
import {BLOCK} from '../../src/voxel.mjs';
import {deepPairedRecess} from '../../src/civilization/deep-paired-recess.mjs';

/** Classifies only supported evidence shapes; this is never role or placement approval. */
export function passiveEvidenceProfile(source,producer){
 const direct=producer==='frozen-builder',canonicalId=source?.id;
 assert(typeof canonicalId==='string'&&Array.isArray(source.portals)&&Array.isArray(source.walkable));
 const sourceVersion=sourceFingerprint(source);
const historicLighthouse = canonicalId==='r1:lighthouse:temperate:small:003' &&
  sourceVersion==='6214b023dae640b7d180c1300e66307cad8ff65eb4db0c380792745d60938d99';
const currentLighthouse = direct && !historicLighthouse &&
  /^r1:lighthouse:[a-z-]+:(small|medium|large):\d+$/.test(canonicalId) && source.category==='lighthouse';
const lighthouse = historicLighthouse || currentLighthouse;
const winter = canonicalId==='r1:greenhouse:snow:small:001' &&
  sourceVersion==='8d236275eadd1806e2bf26b5ec3f353c0e900ebde3e54871329a5e0f2155c1cd';
const gallery = canonicalId==='r1:greenhouse:temperate:medium:001' &&
  sourceVersion==='e7b8a749e04d4b8344d59722b3dd0a03d3fc40ba5a746dcc585f4df7270251b8';
// Direct intake supplies bytes, never a passive role. The two-cell recess
// and original display fixtures require the same checks at both sites.
const nursery = canonicalId==='r1:greenhouse:temperate:small:001' &&
  sourceVersion==='eb32ec0b9551af608e0382010c1f87068ecdf63938fbce1c0965aa0f3dd9875d';
const alder = canonicalId==='r1:greenhouse:temperate:small:002' &&
  sourceVersion==='823b136d364c2e70677e727262ab9feeca70e4e43971ba9e07a0ee253a3bf756';
const keystone = canonicalId==='r1:greenhouse:mountain:small:001' &&
  sourceVersion==='1cc1a21af2b9ac7fef28f5cda5c8cc0027a92b284bb567b05204744989dade8b';
const talus = canonicalId==='r1:greenhouse:mountain:medium:001' &&
  sourceVersion==='0d065a4743ce0f9759fba298ddc35bbeea9b75fde6f438b46d86ca48c7ae969f';
const mountainDisplay = keystone || talus;
// Flat inactive direct greenhouse with exact reviewed archived pairs: six same-floor two-high openings,
// six inert wood exhibits and the original pack2 fern base. Its receipt room is the authored side study.
const wispglass = direct && canonicalId==='r1:greenhouse:enchanted-forest:medium:002' &&
  sourceVersion==='011f4ebe38b55c1ee786fa8f8d8120b1820657d3c2fd9e44fde5c5324afe9085';
const paired = direct && Boolean(deepPairedRecess(source));
// A single witness is archival only. A pair must go through both
// complete site checks, including their own session and photograph digests.
assert.equal(direct,lighthouse || nursery || alder || mountainDisplay || paired || wispglass,'No existing passive receipt profile for this frozen source');
const recessed = winter || gallery || nursery || alder || mountainDisplay;
 const doors=source.portals.filter(p=>p.from==='outside');
 assert.equal(doors.length,1,'Passive review needs exactly one authored outside portal');
 const roomId=paired ? doors[0].to : wispglass ? 'southeast-side-study' : talus ? 'descending-glazed-plant-wing' : keystone ? 'rear-left-coldframe-drying-turn' : alder ? 'low-west-shade-appendix' : nursery ? 'front-moss-glass-gallery' : gallery ? 'west-shaded-plant-wing' : winter ? 'rear-stem-winter-growing-nave' : 'potting-workroom';
 const authoredRoom=lighthouse?source.architecturalIdentity?.beaconRoom:source.rooms?.find(r=>r.id===roomId);
 assert(authoredRoom,'Passive receipt target room is missing from source');
 return {historicLighthouse,currentLighthouse,lighthouse,paired,winter,gallery,nursery,alder,keystone,talus,
   mountainDisplay,recessed,wispglass,roomId,authoredRoom,doors,sourceVersion};
}

/** Compile only the declaration/receipt obligations that can be known before terrain exists. */
export function compilePassiveAccess(source,profile){
 const {doors,paired,lighthouse,authoredRoom,recessed,alder,nursery,wispglass}=profile;
 const internal=source.portals.filter(p=>p.from!=='outside');
 const exhibits=wispglass?source.placements.filter(p=>p.role==='furnishing'):recessed&&!paired?source.placements.filter(p=>alder?p.asset==='pack4:059':
   p.purpose&&(p.role==='furnishing'||nursery&&p.purpose==='timber-trim-source-candidate')):[];
 return {browserPortals:paired?doors:source.portals,indoorBrowserPortals:paired?[]:internal,
   nativeInterior:paired?internal:[],declaredAdjacent:exhibits.map(p=>p.at), room:authoredRoom,
   defaultEnd:[doors[0].at[0]+.5,1,doors[0].at[2]+1.5],lighthouse};
}

// Exact existing direct paired-door beacon lane; no role is inferred from the word lighthouse.
export function preflightLighthouseStops(source, profile, stops) {
 const {doors,authoredRoom}=profile,identity=source.architecturalIdentity;
 assert(profile.currentLighthouse && source.category==='lighthouse' && source.portals.length===1 &&
   doors[0].passable===true && doors[0].opening==='two-high-physical-opening' && doors[0].at[1]===1,
   'Stock beacon requires one physical authored entrance');
 assert(source.placements.every(p=>!p.operational&&!p.workingMechanics) &&
   identity.signalLightEnabled!==false && identity.upperTowerAccess!==false,
   'Source does not declare an accessible passive beacon');
 const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger);
 const inside=(p,room)=>point(p)&&p.every((v,i)=>v>=room.min[i]&&v<room.max[i]);
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const walk=new Set(source.walkable.map(p=>p.join()));
 const route=identity.upperRoute;
 assert(point(authoredRoom.min)&&point(authoredRoom.max)&&authoredRoom.use==='beacon-service' &&
   point(identity.beaconStation)&&inside(identity.beaconStation,authoredRoom),'Missing authored beacon room/station');
 assert(route&&point(route.approach)&&walk.has(route.approach.join())&&Array.isArray(route.stairs)&&route.stairs.length>0 &&
   Array.isArray(route.stations)&&route.stations.length>0&&Array.isArray(route.upperWalk)&&route.upperWalk.length>0,
   'Missing authored stock staircase or deck');
 const stairs=new Map(source.placements.filter(p=>p.asset==='pack2:017'&&p.role==='stair').map(p=>[p.at.join(),p]));
 assert.equal(stairs.size,route.stairs.length,'Native staircase declarations must cover actual authored stairs');
 const seen=new Set();
 for(const {at,yaw,landing} of route.stairs){
   assert(point(at)&&point(landing)&&Number.isInteger(yaw)&&yaw>=0&&yaw<4&&stairs.has(at.join())&&!seen.has(at.join()),
     'Missing/duplicate authored staircase step');
   seen.add(at.join());
   assert.equal(landing[1],at[1]+1);
 }
 assert(route.stations.every(point)&&route.stations.every(p=>route.stairs.some(s=>same(s.landing,p)))&&
   same(route.stairs.at(-1).landing,route.upperWalk[0])&&route.upperWalk.every(p=>inside(p,authoredRoom)) &&
   route.upperWalk.some(p=>same(p,identity.beaconStation)),'Authored stair/deck endpoints differ');
 const light=source.placements.filter(p=>p.role==='lighting');
 assert(light.length===1&&light[0].asset==='live:crystal'&&inside(light[0].at,authoredRoom),'Missing actual authored beacon crystal');
 assert(Array.isArray(stops)&&stops.length<=32&&stops.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&
   walk.has(p.map(Math.floor).join())),'Browser ground stops must be authored walkable floor');
 const center=([x,y,z])=>[x+.5,y,z+.5];
 assert.deepEqual(stops.at(-1),center(route.approach),'Ground route must end at exact stock stair approach');
 const upper=route.stairs.map(s=>s.landing).concat(route.upperWalk.slice(1));
 assert(stops.length+upper.length<=32,'Stock beacon ground+stairs exceeds launcher stop contract');
 return {receiptRoom:authoredRoom.use,browserInteriorPortals:[],requireSupplementalStockNativeInterior:[],browserStops:stops.length,
   lighthouseBeacon:{entrance:doors[0].at,approach:route.approach,stairs:route.stairs,stations:route.stations,
     upperWalk:route.upperWalk,crystal:light[0].at,station:identity.beaconStation,route:[route.approach,...upper]}};
}

/** Bind the source-derived obligation to the stock positive intrinsic row and exact pinned paired-door overlay. */
export function verifyLighthouseTicketIntrinsic(source,obligations,row,pairedDoors){
 const beacon=obligations.lighthouseBeacon, evidence=row?.nativeAccess?.beacon;
 assert(beacon&&row?.canonicalId===source.id&&row.sourceVersion===sourceFingerprint(source)&&row.turns===0&&
   row.state==='native-compatible'&&row.nativeAccess.doorPairsChecked===1&&row.fixtureOverrides?.length===0,
   'Missing exact turn-zero stock lighthouse native/door proof');
 assert(evidence?.beaconReached===true&&evidence.stairs===beacon.stairs.length&&
   evidence.upperPositions===beacon.upperWalk.length&&Number.isSafeInteger(evidence.samples)&&evidence.samples>0,
   'Missing actual grounded stock beacon ascent');
 assert.deepEqual(evidence.stations,beacon.stations);
 assert(Array.isArray(pairedDoors)&&pairedDoors.length===1);
 const [door]=pairedDoors,[x,y,z]=beacon.entrance;
 assert(door.from==='outside'&&door.asset==='pack2:020'&&door.initialOpen);
 assert.deepEqual(door.portalAt,beacon.entrance);
 assert.deepEqual(door.cells,[[x,y,z],[x,y+1,z]]);
 assert.equal(row.pairedDoorSha256,sourceFingerprint(pairedDoors));
 assert.deepEqual(row.placement?.entrances,[{at:beacon.entrance,facing:'north',road:true}]);
 return true;
}
/** This is a declaration check, never substitutes for the installed movement witness. */
export function preflightPassiveStops(source, profile, stops) {
 if(profile.lighthouse)return preflightLighthouseStops(source,profile,stops);
 assert(source.category==='greenhouse'&&source.portals.every(p=>p.passable===true&&p.at[1]===1),
   'Passive greenhouse requires its actual passable authored portals');
 assert(source.placements.every(p=>!p.operational&&!p.workingMechanics),'Functional source needs its own service receiver');
 const plan=compilePassiveAccess(source,profile), walkable=new Set(source.walkable.map(p=>p.join()));
 assert(Array.isArray(stops)&&stops.length<=32&&stops.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&
   walkable.has(p.map(Math.floor).join())),'Browser stops must be authored walkable floor');
 const points=new Set(stops.map(p=>p.map(Math.floor).join()));
 const anchor=plan.defaultEnd.map(Math.floor);
 if(walkable.has(anchor.join()))points.add(anchor.join());
 const missing=plan.indoorBrowserPortals.filter(p=>!points.has(p.at.join()));
 assert(!missing.length,'Missing planned browser stop at authored portal '+missing.map(p=>p.at.join()).join(';'));
 for(const [x,y,z] of plan.declaredAdjacent)assert(stops.some(([a,b,c])=>
   Math.abs(Math.floor(a)-x)+Math.abs(Math.floor(c)-z)===1&&b===y),
   'Missing planned browser approach to authored display '+[x,y,z].join());
 const end=stops.at(-1)??plan.defaultEnd;
 assert([plan.room.min,plan.room.max].every(a=>a?.length===3)&&
  end.every((v,i)=>v>=plan.room.min[i]&&v<plan.room.max[i]),'Planned browser path does not end inside the authored receipt room');
 return {receiptRoom:profile.roomId,browserInteriorPortals:plan.indoorBrowserPortals.map(p=>p.at),
   requireSupplementalStockNativeInterior:plan.nativeInterior.map(p=>({from:p.from,to:p.to,at:p.at})),
   browserStops:stops.length};
}

// Compare the real browser tape against the complete compiled beacon route; not a replacement for the stock final review.
export function verifyLighthouseTicketSite({source,profile,obligations,report,beaconEvidence,door,intrinsicPin,contractPin}){
 const b=obligations.lighthouseBeacon, origin=report.plot.origin;
 assert(b&&report.ok&&report.plot.turns===0&&report.originClosed==='ECONNREFUSED'&&
   report.settingsSave==='World edits verified and saved'&&report.errors.length===0);
 const world=p=>p.map((v,i)=>v+origin[i]), local=p=>p.map((v,i)=>v-origin[i]);
 const point=p=>{const [x,y,z]=world(p);return [x+.5,y,z+.5]};
 const upper=b.route.slice(1),prefix=report.mounted.road.length+report.mounted.walk.course.length;
 const ground=report.route.slice(prefix,report.route.length-upper.length).map(local);
 assert.deepEqual(preflightLighthouseStops(source,profile,ground),obligations,'Installed lighthouse stops differ from compiled ticket');
 assert.deepEqual(report.route.slice(-b.route.length),b.route.map(point),'Installed lighthouse ascent/deck differs');
 assert.deepEqual(report.mounted.beacon,beaconEvidence,'Installed native beacon proof differs');
 const {state,blockId}=resolvePack2BuilderAsset(door.asset,door.yaw,{open:door.initialOpen});
 const cells=door.cells.map(world),crystal=world(b.crystal),deck=point(b.route.at(-1));
 assert.deepEqual(report.beacon,{intrinsicPin,contractPin,doorPin:sourceFingerprint([door]),cells,state,crystal,deck});
 const features=[...cells.map(at=>({at,purpose:'authored-entrance',id:blockId})),{at:crystal,purpose:'beacon',id:BLOCK.CRYSTAL}];
 for(const stage of [report.before,report.saved,report.cold])assert.deepEqual(stage.features,features);
 assert.deepEqual(report.before,report.saved);assert.deepEqual(report.saved,report.cold);
 for(const [trip,route] of [[report.inward,report.route],[report.outward,report.route.toReversed()]]){
  assert.deepEqual(trip.completed.map(c=>c.point),route);
  for(const {point:[x,y,z],reached:p} of trip.completed)
   assert(p.onGround&&p.creative===false&&p.seed===report.scope.seed&&Math.abs(p.feet-y)<=.025&&Math.hypot(p.x-x,p.z-z)<=.18);
 }
 return true;
}