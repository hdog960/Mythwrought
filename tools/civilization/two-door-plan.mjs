// One original with two authored outside doors: its exact contract, its typed lot plan and the walk through both doors.
// Developer checks only. Nothing here picks a site, writes a world, signs a receipt or grants a catalog row.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {orientFoundationContact} from '../../src/civilization/settlement-foundation-centers.mjs';
import {settlementFootprintBounds} from '../../src/civilization/settlement-footprint-cuts.mjs';
import {inspectWalkableSettlementEntrance,verifyPavedVillageConnections} from '../../src/civilization/village-connection.mjs';
import {pavedRoadPosition,VILLAGE_ROAD_PAVING_ID} from '../../src/civilization/village-road.mjs';
import {traverseRetainedDescent} from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import {BLOCK} from '../../src/voxel.mjs';

export const twoDoorPlanKind='mythwrought.two-door-village.v1';
const sides=['north','east','south','west'], outward={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'), hash=value=>sha(JSON.stringify(value));
const column=([x,,z])=>x+','+z, near=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[2]-b[2])===1&&Math.abs(a[1]-b[1])<=1;
const outsideDoors=original=>(original.portals??[]).filter(p=>p.from==='outside');

/** A worker-free greenhouse whose own source names two outside doors. Every other source keeps its present receiver. */
export const isTwoDoorOriginal=original=>original?.category==='greenhouse'&&Array.isArray(original.walkable)&&
  Array.isArray(original.placements)&&original.placements.every(p=>!p.operational&&!p.workingMechanics)&&outsideDoors(original).length===2;

/** The contract from the same constructor that the native proof uses, so this can never accept a door that proof would refuse. */
export async function twoDoorContract(original,sourceVersion,load) {
  assert(isTwoDoorOriginal(original),'Expected two authored outside doors');
  const [{intrinsicHearthContract},{createHearthFixtureContract},{createPlacementContract}]=await Promise.all([
    import('./qualify-residential-building-family.mjs'),load('tools/building-pool/fixture-placement-contracts.mjs'),
    load('src/building-pool/unified/placement.mjs')]);
  const contract=intrinsicHearthContract(original,sourceVersion,0,createHearthFixtureContract,createPlacementContract);
  assert.deepEqual(contract.entrances.map(({at,road})=>({at,road})),outsideDoors(original).map(({at})=>({at,road:true})),'different authored doors');
  return contract;
}

/** Pinned Builder bytes, contract and native proof for one pending two-door original. The report must still be reusable today. */
export async function openPendingTwoDoor({root,production,builder,original,source,intrinsic,intrinsicPin}) {
  const [{openPinnedBuilderSources,readPinnedBlueprint},{assessIntrinsicReuse,builderIdentity},{buildReviewedHearthOverlay},{buildHearthsDoorSuccessor}]=
    await Promise.all([import('./pinned-builder-sources.mjs'),import('./prefab-intrinsic-reuse.mjs'),
      import('../../src/civilization/reviewed-hearth-overlay.mjs'),import('../../assets/civilization/seed42/catalog-runtime.mjs')]);
  const {canonicalId,sourceVersion}=source, registered=production.catalog.get(canonicalId);
  assert(registered&&!registered.sourceVersion&&!registered.placement&&registered.settlements.length===0,'not a pending original');
  const pinned=await openPinnedBuilderSources(builder), record=pinned.sources.get(canonicalId);
  assert.equal(record?.version,sourceVersion,'different pinned source');
  const {blueprint}=await readPinnedBlueprint(pinned.inherited,record);
  assert.equal(hash(original),sourceVersion);assert.deepEqual(original,blueprint,'different pinned source');
  assert.deepEqual([registered.category,registered.biome],[blueprint.category,blueprint.biome]);
  const payload=gunzipSync(await readFile(resolve(intrinsic+'.geometry',sourceVersion+'.json.gz')));
  assert.equal(sha(payload),sourceVersion);
  const contract=await twoDoorContract(blueprint,sourceVersion,name=>import(pathToFileURL(resolve(builder,name))));
  const proof=await assessIntrinsicReuse({root,builder:await builderIdentity(builder),approvedBuilderHead:pinned.builderHead,
    reportBytes:await readFile(intrinsic),reportSha256:intrinsicPin,
    request:{canonicalId,sourceVersion,placementContractSha256:hash(contract),turns:0,mode:'--selected-hearth-services'}});
  assert.equal(proof.decision,'reuse',JSON.stringify(proof.reasons));
  assert.deepEqual(proof.row.placement,contract);assert.deepEqual(proof.row.fixtureOverrides,[]);
  assert(proof.row.nativeAccess.exteriorWalks?.length===2&&proof.row.nativeAccess.exteriorWalks.every(w=>w.frames>0),'the native run did not walk both doors');
  return {contract,mounted:buildReviewedHearthOverlay(blueprint,sourceVersion,{},buildHearthsDoorSuccessor)};
}

/** The shortest authored way from the first door to the second, through rooms and openings that the source itself connects.
 *  It enters and leaves straight through each doorway. */
export function throughRoute(original,contract) {
  const doors=outsideDoors(original), inner=original.portals.filter(p=>p.from!=='outside'&&p.passable===true);
  assert(doors.length===2&&contract.entrances.length===2);
  const floor=new Set(original.walkable.map(at=>at.join())), inside=contract.entrances.map(({at:[x,y,z],facing})=>[x-outward[facing][0],y,z-outward[facing][1]]);
  function leg(from,to) {
    const queue=[{at:from,prior:null}],seen=new Set([from.join()]);
    for(const here of queue){
      if(here.at.join()===to.join()){const path=[];for(let step=here;step.prior;step=step.prior)path.unshift(step.at);return path;}
      for(const [dx,dz] of Object.values(outward)){
        const next=[here.at[0]+dx,here.at[1],here.at[2]+dz],k=next.join();
        if(!seen.has(k)&&floor.has(k)){seen.add(k);queue.push({at:next,prior:here});}
      }
    }
    return null;
  }
  const ways=[{door:doors[0],room:doors[0].to,at:inside[0],openings:[doors[0].at],cells:[doors[0].at,inside[0]]}],done=new Set();
  while(ways.length){
    const here=ways.sort((a,b)=>a.cells.length-b.cells.length).shift();
    if(here.door===doors[1])return {openings:here.openings,cells:here.cells};
    if(done.has(here.door))continue;
    done.add(here.door);
    for(const door of inner.filter(p=>!done.has(p)&&[p.from,p.to].includes(here.room))){
      const cells=leg(here.at,door.at);
      if(cells)ways.push({door,room:door.from===here.room?door.to:door.from,at:door.at,openings:[...here.openings,door.at],cells:[...here.cells,...cells]});
    }
    const last=doors[1].to===here.room&&leg(here.at,inside[1]);
    if(last)ways.push({door:doors[1],openings:[...here.openings,doors[1].at],cells:[...here.cells,...last,doors[1].at]});
  }
  assert.fail('the two doors do not connect inside');
}

/** Checks a typed plan against the exact contract: both doors, a lane at each, a street at the first and a road on to the second.
 *  A missing, added, moved, turned or reordered door is refused, and so is a lane or road that does not meet it. */
export function readTwoDoorPlan(plan,contract) {
  const {origin,turns}=plan.pose, [width,,depth]=contract.dimensions, s=contract.setbacks;
  assert.equal(plan.kind,twoDoorPlanKind,'not a two-door plan');
  assert(contract.entrances.length===2&&contract.orientations.includes(turns),'unproven contract or turn');
  assert.deepEqual(plan.original,{canonicalId:contract.canonicalId,sourceVersion:contract.sourceVersion},'different original');
  assert.equal(plan.placementContractSha256,hash(contract),'different contract');
  const doors=contract.entrances.map(({at:[x,y,z],facing,road})=>{
    const [u,v]=orientFoundationContact(x,z,width,depth,turns);
    return {at:[origin[0]+u,origin[1]+y,origin[2]+v],facing:sides[(sides.indexOf(facing)+turns)%4],road};
  });
  assert.deepEqual(plan.entrances,doors,'different authored doors');
  const {min,max}=settlementFootprintBounds({width,depth},{origin,turns});
  const onLot=([x,,z])=>x>=min[0]-s&&x<max[0]+s&&z>=min[1]-s&&z<max[1]+s;
  assert.equal(plan.approaches.length,2,'a door has no lane');
  for(const [i,lane] of plan.approaches.entries()){
    const {at:[x,,z],facing}=doors[i],[dx,dz]=outward[facing];
    assert(lane.length===5&&lane[0][0]===x+2*dx&&lane[0][2]===z+2*dz&&!onLot(lane.at(-1))&&
      lane.every((at,n)=>at.every(Number.isSafeInteger)&&(!n||near(at,lane[n-1]))),'door '+(i+1)+' has no lane of its own');
  }
  const [first,second]=plan.approaches.map(lane=>lane.at(-1)), {routes,cells}=plan.road;
  assert.equal(routes.length,2,'a door has no road');
  const [street,link]=routes;
  assert(street.length===4&&link.length>=3,'incomplete road');
  assert.deepEqual([street.at(-1),link[0],link.at(-1)],[first,first,second],'the road does not reach both doors');
  for(const route of routes)assert(new Set(route.map(column)).size===route.length&&!route.some(onLot)&&
    route.every((at,n)=>at.every(Number.isSafeInteger)&&(!n||near(at,route[n-1]))),'disconnected road');
  const floors=new Set(routes.flat().map(([x,y,z])=>[x,y-1,z].join()));
  assert(cells.length&&cells.every(({at,state})=>floors.has(at.join())&&state.id===VILLAGE_ROAD_PAVING_ID),'paving outside the road');
  return {doors,lanes:plan.approaches,street,link};
}

/** Every lane and road column stands on untouched ground, except the exact stone, cuts and tree cells that the plan recorded.
 *  `image` is the placed stage before paving. */
export function checkTwoDoorGround(plan,image) {
  const {approachFill,entranceCuts,footingFills,footprintCuts,treeCells}=plan.terrain, actual=new Map(), recorded=new Map();
  const add=(rows,[x,y,z],id)=>{const k=x+','+z;if(!rows.has(k))rows.set(k,[]);rows.get(k).push([y,id]);};
  for(const [x,y,z,id] of JSON.parse(image.base[0]).edits)add(actual,[x,y,z],id);
  for(const {x,z,fromY,toYExclusive} of approachFill)for(let y=fromY;y<toYExclusive;y++)add(recorded,[x,y,z],BLOCK.STONE);
  for(const {at} of footingFills)add(recorded,at,BLOCK.STONE);
  for(const {at} of [...entranceCuts,...footprintCuts])add(recorded,at,BLOCK.AIR);
  for(const at of treeCells)add(recorded,at,BLOCK.AIR);
  const rows=(map,k)=>(map.get(k)??[]).toSorted((a,b)=>a[0]-b[0]);
  for(const at of [...plan.approaches.flat(),...plan.road.routes.flat()])
    assert.deepEqual(rows(actual,column(at)),rows(recorded,column(at)),'unrecorded ground change at '+at);
}

/** The stock player walk on the finished village: road to each door, both ways, and the authored rooms between them. */
export function walkTwoDoors(world,plan,original,contract) {
  const {origin,turns}=plan.pose, {width,depth}=original.footprint;
  const place=([x,y,z])=>{const [u,v]=orientFoundationContact(x,z,width,depth,turns);return [origin[0]+u,origin[1]+y,origin[2]+v];};
  for(const [x,y,z] of plan.entrances.map(d=>d.at))for(const h of [y,y+1])
    assert(world.get(x,h,z)===BLOCK.AIR&&world.getPack2State(x,h,z)===null,'something stands in the doorway at '+[x,h,z]);
  const roads=verifyPavedVillageConnections(world,plan.road.routes);
  assert(roads.ok,'road is not walkable both ways: '+JSON.stringify(roads));
  const walks=plan.entrances.map((door,i)=>{
    const walk=inspectWalkableSettlementEntrance(world,{plan:{entrances:[door]},approaches:[plan.approaches[i]]},door);
    assert(walk?.forward.ok&&walk.reverse.ok,'door '+(i+1)+' at '+door.at+' is not walkable both ways');
    return walk;
  });
  const {openings,cells}=throughRoute(original,contract), inside=cells.map(place);
  const poses=inside.map(([x,feet,z])=>({x,feet,z}));
  const forward=traverseRetainedDescent(world,poses), reverse=traverseRetainedDescent(world,poses.toReversed());
  assert(forward.ok&&reverse.ok,'the authored rooms do not connect both doors: '+JSON.stringify({forward,reverse}));
  return {walks,through:{openings:openings.map(place),cells:inside,forward,reverse}};
}

/** One grounded circuit for the installed walk: street, first door, the authored rooms, second door and the road back. Straight
 *  level runs keep a stop at most eight cells apart. `inside` and `second` are the stops for the inside and second-door views. */
export function twoDoorCircuit(world,plan,{walks,through}) {
  const ground=([x,y,z])=>[x+.5,world.get(x,y-1,z)===VILLAGE_ROAD_PAVING_ID?pavedRoadPosition(world,x,y,z).feet:y,z+.5];
  const thin=cells=>cells.filter((at,i)=>{
    const a=cells[i-1],b=cells[i+1];
    return !a||!b||i%8===0||a[1]!==at[1]||b[1]!==at[1]||a[0]+b[0]!==2*at[0]||a[2]+b[2]!==2*at[2];
  }).map(ground);
  const [first,second]=walks.map(walk=>walk.course.map(({x,feet,z})=>[x+.5,feet,z+.5])), [street,link]=plan.road.routes;
  const {cells,openings}=through, turn=Math.max(2,cells.findIndex(at=>at.join()===openings[1].join()));
  const inner=openings.length>2?turn:2, rooms=thin(cells.slice(1,inner+1)).slice(1), rest=thin(cells.slice(inner,-1)).slice(1,-1);
  const route=[...street.slice(0,-1).map(ground),...first,...rooms];
  const inside=route.length-1;
  route.push(...rest,...second.toReversed());
  const view=route.length-1;
  route.push(...thin(link.toReversed()).slice(1));
  return {route,inside,second:view};
}

/** Whether the installed stops really pass over one cell, at a stop or on the straight level run between two stops. */
export const circuitCovers=(route,[x,y,z])=>route.some(([a,h,b],i)=>{
  if(Math.floor(a)===x&&Math.floor(b)===z)return Math.abs(h-y)<.18;
  const next=route[i+1];
  if(!next||Math.abs(h-y)>=.18||Math.abs(next[1]-y)>=.18)return false;
  const [u,,v]=next, along=(p,q,n)=>Math.min(p,q)<=n+.5&&n+.5<=Math.max(p,q);
  return Math.floor(a)===x&&Math.floor(u)===x&&along(b,v,z)||Math.floor(b)===z&&Math.floor(v)===z&&along(a,u,x);
});

/** Unsigned site receipt for one finished installed run. The stock opener, two-site rule and owner writer still decide. */
export function twoDoorSiteReceipt({subject,pair,pairSha256,report,reportSha256}) {
  const plan=JSON.parse(pair.planBytes), {identity,manifestPin}=report;
  assert(plan.kind===twoDoorPlanKind&&report.ok===true&&report.pairPin===pairSha256,'not a finished two-door run of this pair');
  assert.deepEqual([report.scope,report.beforeSha256,report.planSha256],[plan.scope,plan.beforeSha256,sha(pair.planBytes)],'different installed plan');
  assert.deepEqual([subject.canonicalId,subject.sourceVersion,subject.placementContractSha256],
    [plan.original.canonicalId,plan.original.sourceVersion,plan.placementContractSha256],'different original');
  const stages=[sha(pair.placement),sha(pair.paving)];
  assert.deepEqual(report.expected,stages,'different installed stages');
  const pins={bearing:pairSha256,road:pairSha256,gameplay:reportSha256,settingsSave:reportSha256,offlineRecovery:reportSha256};
  return {schema:'mythwrought.production-qualification-receipt.v1',kind:'site',subject,
    scope:{...plan.scope,biome:identity.biome,classification:identity.classification,...plan.pose,placementAuthority:'ordinary',servicePath:'ordinary',
      placementSha256:stages[0],pavingSha256:stages[1],baselineSha256:plan.beforeSha256,runtimeDependenciesSha256:manifestPin},
    evidence:Object.fromEntries(Object.entries(pins).map(([check,artifactSha256])=>[check,{artifactSha256,assertion:check}]))};
}
