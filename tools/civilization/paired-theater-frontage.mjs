import {traceReviewedTheaterCirculation} from './reviewed-theater-circulation.mjs';
import {SettlementLayoutRefusal, describeSettlementLayoutRefusal} from '../../src/civilization/settlement-fit.mjs';
import {checkStageStairRoute} from './authored-stage-stairs.mjs';
import {prepareAuthoredStageStairs,readPreparedAuthoredStageStairs,requiresAuthoredStageStairs} from '../../src/civilization/authored-stage-stair-receiving.mjs';
import {theaterPlacementChoices} from './nominate-temperate-theater-tree-contacts.mjs';
// Developer-only ordinary plot path. No hillside, cohort, worker, installer or admission authority.
import assert from 'node:assert/strict';
import {hasRegisteredNativePairedTemple} from './registered-native-paired-temple.mjs';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { settlementFootprintBounds } from '../../src/civilization/settlement-footprint-cuts.mjs';
import { BLOCK, BODY_RADIUS, collides } from '../../src/voxel.mjs';
import { surveyHearthVillagePlot, surveyHearthTownPlot, hearthPlotReservation } from '../../src/civilization/village-plot.mjs';
import { inspectActualTheaterPaving } from './theater-paving-owner.mjs';
import { chooseTheaterRoadOutlet } from './theater-road-outlet.mjs';
import { prepareVillageRoad, prepareTownRoad } from '../../src/civilization/village-road.mjs';
import { inspectTerrainPreparationCell } from '../../src/civilization/terrain-preparation-protection.mjs';
import { endpointConflict } from '../../src/civilization/prestige-road-detour.mjs';
import { readSettlementPlotBearing, settlementBiomeAt } from '../../src/civilization/site-discovery.mjs';
import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { prepareReviewedInactiveTheaterFixtures, readPreparedInactiveTheaterFixtures } from '../../src/civilization/original-trade-shop-fixtures.mjs';
import { orientedTradeShape, readOriginalTradeRouteTargets, stockTempleAltarVariant, tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { inspectWalkableSettlementEntrance, verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';
import { createDerivedTradeContract, hasSinglePublicEntrance, hasSingleTheaterEntrance, publicTradeCategories } from './derived-trade-contract.mjs';
import { openPinnedBuilderSources, authenticatePinnedBlueprint } from './pinned-builder-sources.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = obj => hash(JSON.stringify(obj));
const facing = ['north','east','south','west'];
const directions = [[0,-1],[1,0],[0,1],[-1,0]];
const sources = new WeakMap();
const surveyPlot = {village:surveyHearthVillagePlot,town:surveyHearthTownPlot};
const prepareRoad = {village:prepareVillageRoad,town:prepareTownRoad};

// The one ordinary class this receiver serves for a size. Small and Medium originals keep their Village.
// A Large original has no Village weight in the stock policy, so its first class is a Town.
export const theaterSettlementClass = size => ['village','town'].find(c=>isSettlementSizeEligible(c,size)) ?? null;
export const theaterClass = handle => handle?.classification ?? 'village';

// The stock materializer already attaches measured byte requirements and the
// actual section. Do not throw away that observation in paired-theater review.
// This is a diagnostic, not the sealed same-plan renderer witness or an allowance.
export function describePairedTheaterStageRefusal(error,plan) {
  const pose={origin:[...plan.origin],turns:plan.turns};
  if(!(error instanceof SettlementLayoutRefusal))return {reason:error.message,pose};
  const detail=describeSettlementLayoutRefusal(error),b=error.renderBudget;
  const measured=b&&['indexed-staging','section-resident'].includes(b.phase)&&
    Number.isSafeInteger(b.bytes)&&Number.isSafeInteger(b.cap)&&b.cap>0&&b.bytes>b.cap&&
    /^sky:-?\d+,-?\d+,\d+$/.test(detail.sectionKey??'')?
    {phase:b.phase,bytes:b.bytes,cap:b.cap,...(['global-hash','index-elements','dense-attributes','style-scratch','style-transfer-copy'].includes(b.subphase)&&{subphase:b.subphase})}:undefined;
  const q=error.indexBudget,unique=q?.phase==='global-exact-unique'&&q.cap===65535&&q.requiredAtLeast===65536?
    {phase:q.phase,requiredAtLeast:q.requiredAtLeast,cap:q.cap}:undefined;
  return {...detail,pose,...(measured&&{renderBudget:measured}),...(unique&&{indexBudget:unique})};
}

// Source trace starts at the authored sill, never at the unbuilt exterior apron.
// Use the pinned Builder edges and targets; require floor and two clear body cells.
// The real exterior bearing, open panels and two-way walk still require a mount.
function checkRecess(blueprint, targets, traceTradeNavigation) {
  assert.equal(typeof traceTradeNavigation, 'function', 'missing Builder theater navigation check');
  const cells = new Map(blueprint.voxels.map(v => [[v.x, v.y, v.z].join(), v.kind]));
  traceTradeNavigation({...blueprint, routeTargets: targets}, ([x, y, z]) => {
    for (let u = Math.floor(x - BODY_RADIUS); u <= Math.floor(x + BODY_RADIUS); u++)
      for (let v = Math.floor(z - BODY_RADIUS); v <= Math.floor(z + BODY_RADIUS); v++)
        if (cells.get([u, y - 1, v].join()) !== 'floor' ||
            cells.has([u, y, v].join()) || cells.has([u, y + 1, v].join())) return false;
    return true;
  });
}

// No archived fixture: derive each turn from the original door and native budget.
// Returns geometry, never a fixture, recovered site, or placement authority.
// Adjacent leaves are distinct doors in one north frontage. Keep their order
// and stock road participation; never turn the secondary leaf into a prop.
export function hasArchivedAdjacentTheaterLeaves(blueprint,placement) {
  const doors=publicTradeCategories.includes(blueprint?.category)&&blueprint.openings?.filter(o=>o.type==='entrance');
  return !!(doors?.length===2&&doors.every(d=>d.doorSymbol==='pack2:020'&&d.y===2&&d.z===1&&d.clearHeightCells>=2)&&
    Math.abs(doors[0].x-doors[1].x)===1&&placement?.entrances?.length===2&&
    placement.entrances.every((d,i)=>d.road===true&&d.facing==='north'&&
      JSON.stringify(d.at)===JSON.stringify([doors[i].x,doors[i].y,doors[i].z])));
}

export function hasDerivedRecessedTheaterPair(blueprint) {
  const doors=blueprint?.openings?.filter(o=>o.type==='entrance');
  return !!(blueprint?.category==='theater'&&doors?.length===2&&doors.every(d=>d.z===2&&d.clearHeightCells>=3)&&
    Math.abs(doors[0].x-doors[1].x)===1&&doors.every(d=>hasSingleTheaterEntrance({...blueprint,openings:[d]})));
}
export function singleTheaterContract(blueprint,original,createTradeFixtureContract,traceTradeNavigation) {
  return deriveTheaterContract(blueprint,original,createTradeFixtureContract,traceTradeNavigation,false);
}
export function nativeTheaterContract(blueprint,original,createTradeFixtureContract,traceTradeNavigation) {
  const registeredTemple=hasRegisteredNativePairedTemple(blueprint,original);
  const paired=registeredTemple||hasDerivedRecessedTheaterPair(blueprint)&&digest(blueprint)===original.version;
  return deriveTheaterContract(blueprint,original,createTradeFixtureContract,traceTradeNavigation,paired,registeredTemple);
}
function deriveTheaterContract(blueprint,original,createTradeFixtureContract,traceTradeNavigation,paired,registeredTemple=false) {
  assert(paired||hasSinglePublicEntrance(blueprint),'invalid or obstructed original Y2 north theater entrance');
  assert((registeredTemple||!blueprint.nativeMaterialOverrides?.length) && blueprint.voxels.length===original.placements);
  const placements=[],turnContracts=[],refusedTurns=[];
  assert(blueprint.routeTargets?.length,'missing original route targets');
  const targets=readOriginalTradeRouteTargets(blueprint);
  if(blueprint.openings.find(o=>o.type==='entrance').z>0)
    checkRecess(blueprint,targets,traceTradeNavigation);
  const assets=new Map();
  const stageStairs=readPreparedAuthoredStageStairs(blueprint,original.version);
  assert(!requiresAuthoredStageStairs(blueprint)||stageStairs,'Unverified authored stage stairs');
  const prepared=new Map([...(readPreparedInactiveTheaterFixtures(blueprint,original.version)??[]),...(stageStairs??[])].map(row=>[row.at.join(','),row]));
  for(const voxel of blueprint.voxels) {
    const {material,x,y,z}=voxel, reviewed=prepared.get([x,y,z].join(','));
    const orientation=reviewed?.orientation??voxel.orientation??0, physicalVariant=reviewed?.variant??voxel.physicalVariant??stockTempleAltarVariant(blueprint,voxel);
    if(material.startsWith('pack5:'))assert(physicalVariant,'missing physical variant');
    const k=JSON.stringify([material,orientation,physicalVariant]);
    const row=assets.get(k)??{material,orientation,physicalVariant,count:0};
    row.count++;
    assets.set(k,row);
  }
  for(const turns of [0,1,2,3]){
    const placement=createDerivedTradeContract(blueprint,original.version,turns,createTradeFixtureContract);
    if(paired)assert.deepEqual(placement.entrances,blueprint.openings.filter(o=>o.type==='entrance').map(d=>({at:[d.x,d.y,d.z],facing:'north',road:true})));
    assert.deepEqual(placement.dimensions,original.dimensions);
    assert.deepEqual(placement.orientations,[turns]);
    const failures=[];
    for(const cell of assets.values()){
      try { orientedTradeShape(cell.material,cell.orientation,turns,cell.physicalVariant); }
      catch(e){ failures.push({...cell,reason:e.message}); }
    }
    if(failures.length){ refusedTurns.push({turns,failures}); continue; }
    placements.push(placement);
    turnContracts.push({turns,placementContractSha256:digest(placement)});
  }
  assert(placements.length,JSON.stringify(refusedTurns));
  return {placement:placements[0],placements,targets,turnContracts,refusedTurns};
}

// The selected-turn label a stage summary and ticket must carry for a rotating basis.
export const theaterTurnBasisLabel=handle=>handle.archivedTurns!==undefined?'archived-paired-trade-constructor':'single-trade-constructor';

// Archived adjacent leaves. The Builder fixture receipt proves only its own tested
// orientation and site; it is never a placement for any new pose. Re-derive every
// candidate turn from the same frozen source with the archived foundation budget,
// keep both north leaves, and refuse any turn whose authored assets cannot rotate.
// Returns geometry only: no site, receipt, navigation or admission authority.
export function archivedTheaterTurnContracts(blueprint,fixture,createTradeFixtureContract){
  const {placement:archived,testedSite:prior,sourceVersion}=fixture;
  assert(hasArchivedAdjacentTheaterLeaves(blueprint,archived),'expected two adjacent original trade entrances');
  const assets=new Map();
  for(const {material,orientation=0,physicalVariant} of blueprint.voxels){
    assert(!material.startsWith('pack5:')||physicalVariant,'missing physical variant');
    assets.set(JSON.stringify([material,orientation,physicalVariant??null]),{material,orientation,physicalVariant});
  }
  const placements=[],turnContracts=[],refusedTurns=[];
  for(const turns of [prior.turns,...[0,1,2,3].filter(turn=>turn!==prior.turns)]){
    const p=createTradeFixtureContract(blueprint,{sourceVersion,turns,maxFoundationCells:archived.maxFoundationCells});
    assert.deepEqual(p.orientations,[turns]);
    for(const k of ['canonicalId','sourceVersion','dimensions','foundations','entrances','setbacks','surfaceKinds',
      'maxFoundationDepth','maxFoundationCells','maxSurfaceRise'])assert.deepEqual(p[k],archived[k],'changed archived theater '+k);
    assert(hasArchivedAdjacentTheaterLeaves(blueprint,p),'rotated archived theater lost an original leaf');
    if(turns===prior.turns)assert.deepEqual(p,archived,'changed archived theater contract');
    const failures=[];
    for(const c of assets.values()){
      try { orientedTradeShape(c.material,c.orientation,turns,c.physicalVariant); }
      catch(e){ failures.push({...c,reason:e.message}); }
    }
    if(failures.length){ refusedTurns.push({turns,failures}); continue; }
    placements.push(p);
    turnContracts.push({turns,placementContractSha256:digest(p)});
  }
  // The request pin stays the archived tested contract, first in the ordered basis.
  assert.equal(turnContracts[0]?.turns,prior.turns,'archived tested orientation refused');
  return {placements,turnContracts,refusedTurns};
}

// Read the fixture separately. A provisional original's production placement is deliberately null.
export async function openPendingTheater(builder, source) {
  const {canonicalId:id,sourceVersion:version,placementContractSha256} = source;
  requireNewAlphaBuilding(source);
  const frozen = await openPinnedBuilderSources(builder);
  assert.equal(frozen.builderHead,pins.expectedBuilderHead);
  const original = frozen.sources.get(id);
  assert.equal(original?.version,version);
  const {entry,fixture,blueprint} = await frozen.inherited.inspectPlacementSource(id,version);
  assert.equal(authenticatePinnedBlueprint(blueprint,original),version);
  assert(publicTradeCategories.includes(entry.category),'not a public theater or temple');
  assert.equal(blueprint.category,entry.category);
  assert.equal(blueprint.biome,entry.biome);
  assert.equal(entry.sourceVersion,version);
  const classification=theaterSettlementClass(entry.size);
  assert(classification,'no ordinary class for this theater size');
  // Named only for a Town, so every existing Village handle, ticket and summary keeps its exact bytes.
  const settlement={...(entry.category!=='theater'&&{category:entry.category}),...(classification!=='village'&&{classification})};
  const load = name => import(pathToFileURL(resolve(builder,name)));
  const {createTradeFixtureContract} = await load('tools/building-pool/fixture-placement-contracts.mjs');
  const {planBuildingPlacement} = await load('src/building-pool/unified/placement.mjs');
  const {traceTradeNavigation} = await load('tools/building-pool/trace-trade-navigation.mjs');
  if(!fixture) {
    if(requiresAuthoredStageStairs(blueprint))assert(await prepareAuthoredStageStairs(blueprint,version),'Unverified authored stage stairs');
    assert.equal(frozen.git('rev-parse',frozen.builderHead+':'+original.sourcePath),original.sourceBlob);
    if(blueprint.voxels.some(v=>v.material==='pack5:086'&&!v.physicalVariant)) await prepareReviewedInactiveTheaterFixtures(blueprint,version);
    const {placement,placements,targets,turnContracts}=nativeTheaterContract(blueprint,original,createTradeFixtureContract,traceTradeNavigation);
    assert.equal(digest(placement),placementContractSha256);
    // No widening of a prior fixed request. The precursor supplies the exact
    // ordered set for a new search. Re-derive it before opening any world.
    const rotating=source.turnContracts!==undefined;
    if(rotating)assert.deepEqual(source.turnContracts,turnContracts,'changed theater orientation basis');
    else assert.deepEqual(placement.orientations,[0]);
    const handle=Object.freeze({canonicalId:id,sourceVersion:version,placementContractSha256,
      ...(rotating?{turnBasisSha256:digest(turnContracts)}:{turns:0}),
      biome:entry.biome,size:entry.size,...settlement,sourceBlob:original.sourceBlob,targets:targets.length});
    sources.set(handle,{entry,placement,blueprint,planBuildingPlacement,traceTradeNavigation,targets,
      ...(rotating && {placements})});
    return handle;
  }
  assert.equal(fixture.sourceVersion,version);
  // Without a basis the archived request stays fixed at its one tested turn.
  const rotating=source.turnContracts!==undefined;
  assert.equal(fixture.canonicalId,id);
  const {testedSite:prior,placement} = fixture;
  assert.equal(digest(placement),placementContractSha256);
  assert.deepEqual(createTradeFixtureContract(blueprint,{sourceVersion:version,turns:prior.turns,
    maxFoundationCells:placement.maxFoundationCells}),placement);
  const raw = await readFile(resolve(builder,'docs/building-pool/unified',prior.evidence));
  assert.equal(hash(raw),prior.evidenceSha256);
  const matches = JSON.parse(raw).rows.filter(row=>row.canonicalId===id && row.version===version);
  assert.equal(matches.length,1);
  const [row] = matches;
  assert.equal(row.replay.snapshotDigest,prior.snapshotSha256);
  assert.equal(row.replay.turns,prior.turns);
  assert.equal(row.contactColumns,placement.foundations.length);
  assert.equal(row.replay.preservedDoorPairs,2);
  assert.deepEqual(row.entrances,prior.entrances);
  assert.deepEqual(row.origin,prior.origin);
  assert(row.replay.navigation.reachedPositions>0);
  assert(hasArchivedAdjacentTheaterLeaves(blueprint,placement),'expected two adjacent original trade entrances');
  assert(blueprint.voxels.every(v=>!v.material.startsWith('pack5:') || v.physicalVariant),'missing physical variant');
  if(rotating){
    const derived=archivedTheaterTurnContracts(blueprint,fixture,createTradeFixtureContract);
    assert.deepEqual(source.turnContracts,derived.turnContracts,'changed archived theater orientation basis');
    assert.equal(digest(derived.placements[0]),placementContractSha256);
    // The archived replay count is intrinsic interior circulation; mounted checks still
    // require it at every turn plus current support under every authored route target.
    const handle=Object.freeze({canonicalId:id,sourceVersion:version,placementContractSha256,
      turnBasisSha256:digest(derived.turnContracts),archivedTurns:prior.turns,biome:entry.biome,size:entry.size,...settlement,
      evidenceSha256:prior.evidenceSha256});
    sources.set(handle,{entry,placement,placements:derived.placements,blueprint,planBuildingPlacement,traceTradeNavigation,
      targets:readOriginalTradeRouteTargets(blueprint),expectedNavigation:row.replay.navigation.reachedPositions});
    return handle;
  }
  const handle = Object.freeze({canonicalId:id,sourceVersion:version,placementContractSha256,
    turns:prior.turns,biome:entry.biome,size:entry.size,...settlement,evidenceSha256:prior.evidenceSha256});
  sources.set(handle,{entry,placement,blueprint,planBuildingPlacement,traceTradeNavigation,
    expectedNavigation:row.replay.navigation.reachedPositions});
  return handle;
}

export function theaterInputs(handle, source, site) {
  const data = sources.get(handle);
  assert(data && site.classification===theaterClass(handle) && site.biome===handle.biome &&
    handle.canonicalId===source.canonicalId && handle.sourceVersion===source.sourceVersion &&
    (data.placements ? Array.isArray(source.turnContracts) && digest(source.turnContracts)===handle.turnBasisSha256 :
      source.turnContracts===undefined) &&
    digest(data.placement)===source.placementContractSha256 && digest(data.blueprint)===source.sourceVersion,
    'foreign or changed theater source');
  return {...data,tradeApproach:true,supportApproach:site.biome==='enchanted-forest'};
}

// All five-step lanes start ONE cell beyond their trade doors. Only the first tip joins the road.
// The second tip must be reachable across the one shared edge at the same end of that road.
export function pairedTheaterLinks(input, candidate, road) {
  const {blueprint,placement} = input, {plan,approaches} = candidate;
  const orient = tradePlacementTransform(blueprint,plan);
  assert.deepEqual(placement.orientations,[plan.turns]);
  assert.equal(plan.sourceVersion,placement.sourceVersion);
  assert.equal(plan.canonicalId,placement.canonicalId);
  assert.deepEqual(plan.entrances,placement.entrances.map(d=>({at:orient(d.at),facing:facing[plan.turns],road:true})));
  assert.equal(approaches.length,placement.entrances.length);
  assert.equal(approaches.length,blueprint.openings.filter(o=>o.type==='entrance').length);
  assert(road.length>=2);
  assert.deepEqual(road.at(-1),approaches[0].at(-1));
  const [dx,dz] = directions[plan.turns];
  return approaches.map((lane,i)=>{
    const [x,,z] = plan.entrances[i].at;
    assert(lane.length===5 && lane.every(([a,,b],n)=>a===x+dx*(n+1) && b===z+dz*(n+1)),
      'missing or shifted theater lane');
    const route = [...road,...lane.toReversed().slice(i===0?1:0)];
    const path = [...route,plan.entrances[i].at];
    assert(new Set(path.map(([a,,b])=>a+','+b)).size===path.length &&
      path.every(([a,y,b],j)=>!j || Math.abs(a-path[j-1][0])+Math.abs(b-path[j-1][2])===1 &&
        Math.abs(y-path[j-1][1])<=1),'disconnected theater lane');
    return {route};
  });
}

export function verifyMountedTheater(world,input,candidate,road) {
  pairedTheaterLinks(input,candidate,road);
  assert(verifyPavedVillageConnections(world,[road]).ok,'road is not walkable both ways');
  const placedAt = tradePlacementTransform(input.blueprint,candidate.plan);
  for(const [u,v] of input.placement.foundations) {
    const [x,y,z]=placedAt([u,0,v]);
    assert(collides(world,x+.5,y-.002,z+.5),'missing mounted support at '+[x,y-1,z]);
  }
  for(const {x,z,fromY,toYExclusive} of [...candidate.plan.foundation,...candidate.approachFill])
    for(let y=fromY;y<toYExclusive;y++)assert.equal(world.get(x,y,z),BLOCK.STONE,'changed support at '+[x,y,z]);
  const state = {rotation:candidate.plan.turns,open:true};
  const panelId = resolveManualFivePackAsset('pack2:020',{orientation:state.rotation,state}).numericId;
  const checks = candidate.plan.entrances.map((door,index)=>{
    const check = inspectWalkableSettlementEntrance(world,candidate,door);
    assert(check?.entrance.index===index && check.forward.ok && check.reverse.ok,'unwalkable theater door '+index);
    for(const dy of [0,1]){
      const [x,y,z]=door.at, panel=world.getPack2State(x,y+dy,z);
      assert(panel?.id===panelId && panel.open && panel.rotation===candidate.plan.turns,'wrong mounted door panel');
    }
    return check;
  });
  for(const check of checks.slice(1))assert.deepEqual(checks[0].roadStart,check.roadStart);
  // Older trade originals omit target Y. Only a unique clear authored floor can supply it.
  const targets=readOriginalTradeRouteTargets(input.blueprint);
  const navigation=traceReviewedTheaterCirculation({blueprint:input.blueprint,targets,trace:input.traceTradeNavigation,
    clear:point=>!collides(world,...placedAt(point,0))});
  if(input.expectedNavigation!==undefined)assert.equal(navigation.reachedPositions,input.expectedNavigation);
  // A rotating basis always proves current target support, even with an archived count.
  if(input.expectedNavigation===undefined||input.placements) {
    assert.deepEqual(targets,input.targets);
    for(const {x,y,z,name} of targets){
      const [u,h,v]=placedAt([x+.5,y,z+.5],0);
      assert(collides(world,u,h-.002,v),'unsupported theater target '+name);
    }
  }
  if(requiresAuthoredStageStairs(input.blueprint)){
    const stairs=readPreparedAuthoredStageStairs(input.blueprint,candidate.plan.sourceVersion);
    assert(stairs?.length,'unverified mounted stage stairs');
    for(const stair of stairs){
      const shape=orientedTradeShape(stair.asset,stair.orientation,candidate.plan.turns,stair.variant);
      const owner=world.manual14Layer?.get(placedAt(stair.at));
      assert(owner?.asset===stair.asset&&owner.numericId===shape.numericId&&owner.orientation===shape.orientation&&
        owner.variant===stair.variant,'missing exact mounted stage stair owner '+stair.at);
      const checked=checkStageStairRoute(world,placedAt,stair);
      assert(checked.forward&&checked.reverse,'unwalkable authored stage stair '+stair.at);
    }
  }
  return checks;
}

// Invert the stock half-open rotated footprint plus setback. A known blocked column
// eliminates a rectangle of possible origins. The mask never certifies a pose.
export function theaterFootprintMask(placement,center,radius,blockedXZ) {
  const [width,,depth]=placement.dimensions, s=placement.setbacks, [turns]=placement.orientations;
  const {max:[w,d]}=settlementFootprintBounds({width,depth},{origin:[0,0,0],turns});
  const x0=center[0]-Math.floor(w/2)-radius, z0=center[2]-Math.floor(d/2)-radius;
  const size=2*radius+1, mask=new Uint8Array(size*size);
  function exclude(x,z) {
    const left=Math.max(0,x-x0-w-s+1), right=Math.min(size,x-x0+s+1);
    if(left>=right)return;
    const end=Math.min(size,z-z0+s+1);
    for(let j=Math.max(0,z-z0-d-s+1);j<end;j++)mask.fill(1,j*size+left,j*size+right);
  }
  if(blockedXZ)for(let z=z0-s;z<z0+size-1+d+s;z++)
    for(let x=x0-s;x<x0+size-1+w+s;x++)if(blockedXZ(x,z)===true)exclude(x,z);
  return {exclude,remaining:()=>mask.length-mask.reduce((n,v)=>n+v,0),refuses:(x,z,t)=>t===turns && x>=x0 && x<x0+size && z>=z0 && z<z0+size &&
    mask[(z-z0)*size+x-x0]===1};
}

// Negative-only developer preflight. A missed bit is not proof of bearing, ownership or a road.
export function pairedTheaterHardPreflight({placements,center,radius,reasonAt,exactOrigin,exactTurns,current=()=>true}){
  const start=performance.now(), finish=(noRoom,turns,poses)=>({noRoom,turns,poses,ms:Math.round(performance.now()-start)});
  if(typeof reasonAt!=='function'||!current()||!Number.isSafeInteger(radius)||radius<1||radius>48)return finish(false,0,0);
  const hard=(x,z)=>['landmark','outside-region'].includes(reasonAt(x,z));
  let turns=0,poses=0;
  for(const p of placements){
    const [turn]=p.orientations;
    if(exactOrigin&&turn!==exactTurns)continue;
    if(exactOrigin){
      const [x,,z]=exactOrigin,[width,,depth]=p.dimensions,s=p.setbacks;
      const {max:[w,d]}=settlementFootprintBounds({width,depth},{origin:[0,0,0],turns:turn});
      if(Math.abs(x-center[0]+Math.floor(w/2))>radius||Math.abs(z-center[2]+Math.floor(d/2))>radius)return finish(false,0,0);
      let blocked=false;
      for(let b=z-s;b<z+d+s&&!blocked;b++)for(let a=x-s;a<x+w+s;a++)if(hard(a,b)){blocked=true;break;}
      if(!blocked)return finish(false,turns+1,poses+1);
      poses++;
    }else{
      const mask=theaterFootprintMask(p,center,radius,hard);
      poses+=(2*radius+1)**2;
      if(mask.remaining())return finish(false,turns+1,poses);
    }
    turns++;
  }
  return finish(turns>0&&current(),turns,poses);
}
 export function surveyPairedTheater({input,site,world,pavingWorld=world,reservedAt,blockedXZ,bounds,metrics,lotBudget,roadBiomeAllowed,roadReservedAt,repairBearing,onFootingRefused}) {
  const {placement,planBuildingPlacement,tradeApproach,supportApproach}=input;
  const {radius,maxColumns,maxChecks,targetScores,exactOrigin,exactTurns}=bounds;
  if(exactOrigin!==undefined)assert(Array.isArray(exactOrigin)&&exactOrigin.length===3&&exactOrigin.every(Number.isSafeInteger)&&
    [0,1,2,3].includes(exactTurns),'invalid exact theater pose');
  else assert(exactTurns===undefined,'exact theater turn needs an origin');
  const gapRepairs=new Map(),seen=new Map(), key=(x,z)=>x+','+z;
  const revision=createMobSourceRevision(world), epoch=revision();
  const ownerRevision=createMobSourceRevision(pavingWorld), ownerEpoch=ownerRevision();
  const unchanged=()=>revision()===epoch&&ownerRevision()===ownerEpoch;
  // Only enumerate the ordered turns derived by the pinned Builder. The stock
  // survey sorts nearest translations first. Each actual terrain call still
  // receives a single-turn contract, never the enumeration view.
  const choices=theaterPlacementChoices(input.placements??[placement]);
  const surveyContract=input.placements?{...placement,orientations:[...choices.keys()]}:placement;
  const masks=new Map(), outlets=new Map();
  const staticColumns=new Map();
  function blocked(x,z) {
    const k=key(x,z);
    if(!staticColumns.has(k))staticColumns.set(k,blockedXZ?.(x,z)===true);
    return staticColumns.get(k);
  }
  for(const [turns,p] of choices) {
    masks.set(turns,theaterFootprintMask({...p,orientations:[turns]},site.center,radius,blockedXZ && blocked));
    if(input.placements){
      const at=tradePlacementTransform(input.blueprint,{origin:[0,0,0],turns});
      const [a,,b]=at(p.entrances[0].at), [dx,dz]=directions[turns];
      // Keep all five authored lane cells; exterior road may use a bounded local detour.
      outlets.set(turns,Array.from({length:5},(_,i)=>[a+(i+1)*dx,b+(i+1)*dz]));
    }
  }
  // One exact mask per allowed turn, before bearing reads and before stock
  // sorts translations. A clear bit is only an upper bound on available space.
  const room=()=>Object.fromEntries([...masks].map(([turn,mask])=>[turn,mask.remaining()]));
  const space=metrics.footprintSpace={afterStatic:room(),deniedColumns:{noBearing:0,water:0,ownerOrBuffer:0}};
  const decisions=new Map();
  metrics.maskRefusals=0;
  metrics.reservationReads=0;
  function bearingColumnAt(x,z) {
    const k=key(x,z);
    metrics.bearingRequests++;
    if(!seen.has(k)) {
      if(seen.size+roadColumns.size>=maxColumns)return null;
      let observed=readSettlementPlotBearing(world,x,z,site.biome);
      if(!observed&&repairBearing){const repair=repairBearing(x,z);if(repair.ok&&repair.fills.length){observed=repair.bearing;gapRepairs.set(k,repair.fills);(metrics.repairedBearingColumns??=[]).push({at:[x,z],fills:repair.fills.length});}}
      seen.set(k,observed);
      metrics.columns++;
    }
    return seen.get(k);
  }
  function isReserved(x,z) {
    const col=bearingColumnAt(x,z);
    return !col || col.water || reservedAt(x,col.topY,z)!==false;
  }
  const roadColumns=new Map();
  const foreign=(x,z)=>settlementBiomeAt(x,z,world.seed)!==site.biome;
  function roadBearing(x,z) {
    if(!foreign(x,z))return bearingColumnAt(x,z);
    if(roadBiomeAllowed?.(x,z)!==true||typeof roadReservedAt!=='function')return null;
    const k=key(x,z);metrics.bearingRequests++;
    if(!roadColumns.has(k)){
      if(seen.size+roadColumns.size>=maxColumns)return null;
      roadColumns.set(k,readSettlementPlotBearing(world,x,z,settlementBiomeAt(x,z,world.seed)));metrics.columns++;
    }
    return roadColumns.get(k);
  }
  const roadReserved=(x,z)=>{if(!foreign(x,z))return isReserved(x,z);const col=roadBearing(x,z);return !col||col.water||roadReservedAt(x,col.topY,z)!==false;};
  const approachSurfaceAt=(x,z)=>{if(roadReserved(x,z))return null;const col=roadBearing(x,z);return col&&{topY:col.topY,bearing:true,kind:settlementBiomeAt(x,z,world.seed)};};
  const effectiveReservedAt=(x,y,z)=>foreign(x,z)&&roadBiomeAllowed?.(x,z)===true?roadReservedAt(x,y,z):reservedAt(x,y,z);
  // Only the survey reuses the exact same top-Y decision, on one immutable revision.
  // Keep recheck, approach, road and fill readers live. Never cache a spent budget.
  function surveyReserved(x,z) {
    const k=key(x,z);
    if(decisions.has(k))return decisions.get(k);
    const denied=isReserved(x,z);
    if(seen.has(k)){
      metrics.reservationReads++;
      decisions.set(k,denied);
      if(denied){
        const column=seen.get(k);
        // A null stock bearing can also mean protected terrain or a collision.
        // Never describe it as an occupied building or cache an exhausted budget.
        const reason=!column?'noBearing':column.water?'water':'ownerOrBuffer';space.deniedColumns[reason]++;
        const samples=space.deniedColumnSamples??=[];if(samples.length<12)samples.push({at:[x,z],reason,biome:settlementBiomeAt(x,z,world.seed),top:column?.topY??null});
        for(const mask of masks.values())mask.exclude(x,z);
      }
    }
    return denied;
  }
  // The stock planner's own bounded cuts and footing fills. Each lane keeps its original threshold and street end.
  const options={tradeApproach,supportApproach,isReserved,adaptFootingTerrain:true,adaptFootprintTerrain:true,approachSurfaceAt,approachReserved:roadReserved};
  if(unchanged() && Object.values(space.afterStatic).every(n=>n===0)){
    space.excludedBeforeSurvey=(2*radius+1)**2*masks.size;
    metrics.poses=0;
    return {candidate:null,road:null,options};
  }
  const place=(_,pose,terrain)=>{
    const contract=choices.get(pose.turns),result=planBuildingPlacement(contract,pose,terrain);
    if(result.reason==='foundation-depth')onFootingRefused?.(pose,contract);
    return result;
  };
  let tried=0;
  return next();
  function next() {
    let road, skip=tried;
    const result=surveyPlot[site.classification](world,site,surveyContract,place,{
      ...options,isReserved:surveyReserved,bearingColumnAt,radius,stride:1,
      ...(exactOrigin&&{screenPose:({origin})=>origin[1]===exactOrigin[1]||'outside-exact-pose'}),
      screenFoundation(x,z,turns){
        // A rejected draft can resume on the same immutable revision and budget.
        // Skip its completed prefix before consulting any world owner.
        if(skip>0){skip--;return 'prior-probe';}
        if(exactOrigin&&(x!==exactOrigin[0]||z!==exactOrigin[2]||turns!==exactTurns))return 'outside-exact-pose';
        if(lotBudget?.overallExpired())return 'search-timed-out';
        if(lotBudget?.expired(key(x,z)))return 'lot-timed-out';
        if(seen.size+roadColumns.size>=maxColumns || metrics.checks>=Math.min(maxChecks,targetScores))return 'bounded-out';
        if(masks.get(turns).refuses(x,z,turns)){metrics.maskRefusals++;return 'plot-reserved';}
        if(outlets.get(turns)?.some(([a,b])=>blocked(x+a,z+b)&&roadBiomeAllowed?.(x+a,z+b)!==true))return 'protected-outlet';
        if(!unchanged())return 'stale-frontage';
      },
      acceptPlacement(candidate) {
        metrics.checks++;
        const {approaches,plan}=candidate;
        const lot=key(plan.origin[0],plan.origin[2]);
        if(lotBudget?.overallExpired())return 'search-timed-out';
        if(lotBudget?.expired(lot))return 'lot-timed-out';
        if(approaches.some(l=>l.length!==5))return 'incomplete-door-pair';
        const [dx,dz]=directions[plan.turns], [x,,z]=approaches[0].at(-1);
        const occupied=hearthPlotReservation(candidate);
        const tip=approaches[0].at(-1),preferred=[x+3*dx,z+3*dz];
        if(approaches.flat().some(p=>endpointConflict(world,site,p,false,effectiveReservedAt,roadBiomeAllowed)))return 'protected-approach';
        const current=()=>unchanged()&&!lotBudget?.overallExpired()&&!lotBudget?.expired(lot);
        const fallbackCurrent=()=>current()&&seen.size+roadColumns.size<maxColumns;
        const reserved=(a,b)=>occupied(a,b)||roadReserved(a,b);
        const approachColumns=new Set(approaches.flat().map(([a,,b])=>key(a,b)));
        const actualColumn=(a,b)=>{
          const column=roadBearing(a,b);
          // A prospective cave fill is not present in the unchanged stock road world.
          return !column||gapRepairs.has(key(a,b))?null:column;
        };
        const fallbackReserved=(a,b)=>reserved(a,b)||approachColumns.has(key(a,b));
        const fallbackBlocked=(a,y,b)=>Boolean(endpointConflict(world,site,[a,y+1,b],false,effectiveReservedAt));
        const checkRoute=route=>{
          if(!current())return {reason:'stale-or-expired-road-search'};
          if(route.some(([a,,b])=>gapRepairs.has(key(a,b))))return {reason:'planned-road-bearing-not-mounted'};
          if(route.some(p=>endpointConflict(world,site,p,false,effectiveReservedAt,roadBiomeAllowed)))return {reason:'protected-endpoint'};
          const contract=choices.get(plan.turns),[w,,d]=contract.dimensions;
          const columns=new Set([...route,...approaches.flat()].map(([a,,b])=>key(a,b)));
          const outside=[...columns].filter(k=>foreign(...k.split(',').map(Number)));
          if(outside.length*5>w*d+outside.length)return {reason:'outside-biome-road-budget'};
          const allowed=new Set(outside),approvedRoadBiome=(a,b)=>allowed.has(key(a,b))&&roadBiomeAllowed?.(a,b)===true;
          const stock=prepareRoad[site.classification](world,{site,routes:[route],retainNaturalApproaches:true,reserved,roadBiomeAllowed:approvedRoadBiome});
          if(!stock?.cells.length)return {reason:'stock-road-no-paving'};
          if(!stock.isCurrent())return {reason:'stale-or-expired-road-search'};
          const protection=inspectActualTheaterPaving(world,pavingWorld,stock.cells);
          if(protection)return {reason:/^(foreign-|unknown-)/.test(protection.reason)?'unverified-paving-owner':'protected-paving',protection};
          const walk=verifyPavedVillageConnections(world,[route]);
          if(!walk.ok)return {reason:'stock-road-unwalkable',walk};
          try{pairedTheaterLinks({...input,placement:contract},candidate,route);}catch(e){return {reason:e.message};}
          return {road:{route,reserved,cells:stock.cells,roadBiomeAllowed:approvedRoadBiome}};
        };
        let straight=[],straightReason;
        for(let n=3;n>=0;n--){
          const a=x+n*dx,b=z+n*dz,column=roadBearing(a,b);
          if(!column){straightReason='missing-road-bearing';break;}
          if((n&&occupied(a,b))||roadReserved(a,b)){straightReason='protected-outlet';break;}
          if(gapRepairs.has(key(a,b))){straightReason='planned-road-bearing-not-mounted';break;}
          straight.push([a,column.topY+1,b]);
        }
        const result=chooseTheaterRoadOutlet({straight:straightReason?null:straight,straightReason,checkRoute,world,site,start:tip,preferred,
          facing:facing[plan.turns],column:actualColumn,reserved:fallbackReserved,blocked:fallbackBlocked,isCurrent:fallbackCurrent});
        const counters=metrics.roadOutletRefusals??={};
        if(result.initialReason||result.reason){
          const reason=result.initialReason??result.reason;counters[reason]=(counters[reason]??0)+1;
          const samples=metrics.roadOutletSamples??=[];if(samples.length<8)samples.push({origin:plan.origin,turns:plan.turns,reason,straight,walk:result.initialWalk??result.walk,protection:result.initialProtection??result.protection,ranked:result.ranked?.outcomes});
        }
        if(!result.road)return result.reason;
        if(!current())return 'stale-or-expired-road-search';
        if(result.ranked)metrics.localRoadOutletSuccesses=(metrics.localRoadOutletSuccesses??0)+1;
        road=result.road;
        return true;
      },
    });
    const {candidate}=result;
    if(!unchanged())return {candidate:null,road:null,options};
    space.afterObservedColumns=room();
    tried=result.attempts;
    metrics.poses=tried;
    metrics.refusals??={};
    for(const [reason,n] of Object.entries(result.refusals))if(reason!=='prior-probe')
      metrics.refusals[reason]=(metrics.refusals[reason]??0)+n;
    const selected=candidate && choices.get(candidate.plan.turns);
    const usedRoute=new Set(candidate?[...candidate.approaches.flat(),...road.route].map(([x,,z])=>key(x,z)):[]);
    const gapFills=candidate?[...gapRepairs.entries()].filter(([k])=>{const [x,z]=k.split(',').map(Number),{min,max}=candidate.plan.bounds,edge=selected.setbacks;return usedRoute.has(k)||x>=min[0]-edge&&x<max[0]+edge&&z>=min[2]-edge&&z<max[2]+edge;}).flatMap(([,cells])=>cells):[];
    return {candidate,road,options,placement:selected,gapFills,
      ...(candidate && (input.placements||lotBudget) && metrics.checks<Math.min(maxChecks,targetScores) && seen.size+roadColumns.size<maxColumns && {next})};
  }
}

export function checkTheaterSupport(world,candidate,reservedAt,inspectFill=(at)=>inspectTerrainPreparationCell(world,at,'fill',{reservedAt})) {
  for(const {x,z,fromY,toYExclusive} of [...candidate.plan.foundation,...candidate.approachFill]){
    for(let y=fromY;y<toYExclusive;y++) {
      const cell=inspectFill([x,y,z]);
      assert(cell.ok,JSON.stringify(cell));
    }
  }
}

// Diagnostics for an already-empty coarse window. Counts overlap intentionally.
// This does not change stock rejection, ownership, or perform any bearing/grade reads.
export function summarizeEmptyParcelMask({placement,center,radius,offsets,causeAt,approachOffsets,expired=()=>false}){
  const [turns]=placement.orientations,[width,,depth]=placement.dimensions,s=placement.setbacks;
  const {max:[w,d]}=settlementFootprintBounds({width,depth},{origin:[0,0,0],turns});
  const masks=new Map(),counts={};
  let steps=0;
  const cutoff=()=>((steps++&63)===0)&&expired();
  const incomplete=()=>({incomplete:true,reason:"diagnostic-budget",waterAndBearingChecked:false});
  const x0=center[0]-Math.floor(w/2)-radius,z0=center[2]-Math.floor(d/2)-radius;
  for(let z=z0-s;z<z0+2*radius+d+s;z++)for(let x=x0-s;x<x0+2*radius+w+s;x++){
    if(cutoff())return incomplete();
    for(const reason of causeAt(x,z)){
      if(!masks.has(reason))masks.set(reason,theaterFootprintMask(placement,center,radius));
      masks.get(reason).exclude(x,z);
    }
  }
  for(const [reason,mask] of masks){
    let total=0;
    for(const {x,z} of offsets){if(cutoff())return incomplete();total+=Number(mask.refuses(x,z,turns));}
    counts[reason]=total;
  }
  let approachClaim=0;
  for(const {x,z} of offsets){
    if(cutoff())return incomplete();
    if(approachOffsets.some(([dx,dz])=>causeAt(x+dx,z+dz).some(reason=>reason!=='outside-region'&&reason!=='outside-biome')))approachClaim++;
  }
  const first=offsets[0];
  let witness=null;
  if(first)outer:for(let z=first.z-s;z<first.z+d+s;z++)for(let x=first.x-s;x<first.x+w+s;x++){
    if(cutoff())return incomplete();
    const reasons=causeAt(x,z);if(reasons.length){witness={origin:[first.x,first.z],at:[x,z],reasons};break outer;}
  }
  if(first&&!witness)for(const [dx,dz] of approachOffsets){
    const x=first.x+dx,z=first.z+dz,reasons=causeAt(x,z).filter(reason=>reason!=='outside-region'&&reason!=='outside-biome');
    if(reasons.length){witness={origin:[first.x,first.z],at:[x,z],reasons,approach:true};break;}
  }
  return {overlappingCounts:counts,approachClaim,witness,waterAndBearingChecked:false};
}

