// Developer-only ordinary plot path. No hillside, cohort, worker, installer or admission authority.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { settlementFootprintBounds } from '../../src/civilization/settlement-footprint-cuts.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';
import { surveyHearthVillagePlot, hearthPlotReservation } from '../../src/civilization/village-plot.mjs';
import { prepareVillageRoad } from '../../src/civilization/village-road.mjs';
import { inspectTerrainPreparationCell } from '../../src/civilization/terrain-preparation-protection.mjs';
import { endpointConflict, pavingProtection } from '../../src/civilization/prestige-road-detour.mjs';
import { readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { readOriginalTradeRouteTargets, tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { inspectWalkableSettlementEntrance, verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';
import { openPinnedBuilderSources, authenticatePinnedBlueprint } from './pinned-builder-sources.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = obj => hash(JSON.stringify(obj));
const facing = ['north','east','south','west'];
const directions = [[0,-1],[1,0],[0,1],[-1,0]];
const sources = new WeakMap();

// No archived fixture: derive only the original north edge at turn zero. Like
// the standard pending constructor, budget at most the stock four cells/contact.
// Returns geometry, never a fixture, recovered site, or placement authority.
export function singleTheaterContract(blueprint,original,createTradeFixtureContract) {
  assert.equal(blueprint.category,'theater');
  const doors=blueprint.openings.filter(o=>o.type==='entrance');
  assert(doors.length===1 && doors[0].doorSymbol==='pack2:020' && doors[0].y===2 &&
    doors[0].z===0 && doors[0].clearHeightCells>=2,'expected a single authored Y2 north edge door');
  assert(!blueprint.nativeMaterialOverrides?.length && blueprint.voxels.length===original.placements);
  const contacts=blueprint.voxels.filter(v=>v.kind==='foundation').length;
  const placement=createTradeFixtureContract(blueprint,{sourceVersion:original.version,turns:0,
    maxFoundationCells:contacts*4});
  assert.deepEqual(placement.dimensions,original.dimensions);
  assert(blueprint.routeTargets?.length,'missing original route targets');
  const targets=readOriginalTradeRouteTargets(blueprint);
  for(const v of blueprint.voxels) {
    if(v.material.startsWith('pack5:'))assert(v.physicalVariant,'missing physical variant');
    resolveManualFivePackAsset(v.material,{orientation:v.material==='pack2:013'?0:v.orientation??0,variant:v.physicalVariant});
  }
  return {placement,targets};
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
  assert.equal(entry.category,'theater');
  assert.equal(blueprint.category,entry.category);
  assert.equal(blueprint.biome,entry.biome);
  assert.equal(entry.sourceVersion,version);
  assert(isSettlementSizeEligible('village',entry.size));
  const load = name => import(pathToFileURL(resolve(builder,name)));
  const {createTradeFixtureContract} = await load('tools/building-pool/fixture-placement-contracts.mjs');
  const {planBuildingPlacement} = await load('src/building-pool/unified/placement.mjs');
  const {traceTradeNavigation} = await load('tools/building-pool/trace-trade-navigation.mjs');
  if(!fixture) {
    assert.equal(frozen.git('rev-parse',frozen.builderHead+':'+original.sourcePath),original.sourceBlob);
    const {placement,targets}=singleTheaterContract(blueprint,original,createTradeFixtureContract);
    assert.equal(digest(placement),placementContractSha256);
    const handle=Object.freeze({canonicalId:id,sourceVersion:version,placementContractSha256,turns:0,
      biome:entry.biome,size:entry.size,sourceBlob:original.sourceBlob,targets:targets.length});
    sources.set(handle,{entry,placement,blueprint,planBuildingPlacement,traceTradeNavigation,targets});
    return handle;
  }
  assert.equal(fixture.sourceVersion,version);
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
  const doors = blueprint.openings.filter(o=>o.type==='entrance');
  assert(doors.length===2 && doors.every(d=>d.doorSymbol==='pack2:020' && d.y===2 && d.z===1) &&
    Math.abs(doors[0].x-doors[1].x)===1,'expected two adjacent original trade entrances');
  assert(blueprint.voxels.every(v=>!v.material.startsWith('pack5:') || v.physicalVariant),'missing physical variant');
  const handle = Object.freeze({canonicalId:id,sourceVersion:version,placementContractSha256,
    turns:prior.turns,biome:entry.biome,size:entry.size,evidenceSha256:prior.evidenceSha256});
  sources.set(handle,{entry,placement,blueprint,planBuildingPlacement,traceTradeNavigation,
    expectedNavigation:row.replay.navigation.reachedPositions});
  return handle;
}

export function theaterInputs(handle, source, site) {
  const data = sources.get(handle);
  assert(data && site.classification==='village' && site.biome===handle.biome &&
    handle.canonicalId===source.canonicalId && handle.sourceVersion===source.sourceVersion &&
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
  const navigation=input.traceTradeNavigation({...input.blueprint,routeTargets:targets},
    point=>!collides(world,...placedAt(point,0)));
  if(input.expectedNavigation!==undefined)assert.equal(navigation.reachedPositions,input.expectedNavigation);
  else {
    assert.deepEqual(targets,input.targets);
    for(const {x,y,z,name} of targets){
      const [u,h,v]=placedAt([x+.5,y,z+.5],0);
      assert(collides(world,u,h-.002,v),'unsupported theater target '+name);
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
  return {exclude,refuses:(x,z,t)=>t===turns && x>=x0 && x<x0+size && z>=z0 && z<z0+size &&
    mask[(z-z0)*size+x-x0]===1};
}

export function surveyPairedTheater({input,site,world,reservedAt,blockedXZ,bounds,metrics}) {
  const {placement,planBuildingPlacement,tradeApproach,supportApproach}=input;
  const {radius,maxColumns,maxChecks,targetScores}=bounds;
  const seen=new Map(), key=(x,z)=>x+','+z;
  const revision=createMobSourceRevision(world), epoch=revision();
  const mask=theaterFootprintMask(placement,site.center,radius,blockedXZ);
  const decisions=new Map();
  metrics.maskRefusals=0;
  metrics.reservationReads=0;
  function bearingColumnAt(x,z) {
    const k=key(x,z);
    metrics.bearingRequests++;
    if(!seen.has(k)) {
      if(seen.size>=maxColumns)return null;
      seen.set(k,readSettlementPlotBearing(world,x,z,site.biome));
      metrics.columns++;
    }
    return seen.get(k);
  }
  function isReserved(x,z) {
    const col=bearingColumnAt(x,z);
    return !col || col.water || reservedAt(x,col.topY,z)!==false;
  }
  // Only the survey reuses the exact same top-Y decision, on one immutable revision.
  // Keep recheck, approach, road and fill readers live. Never cache a spent budget.
  function surveyReserved(x,z) {
    const k=key(x,z);
    if(decisions.has(k))return decisions.get(k);
    const denied=isReserved(x,z);
    if(seen.has(k)){
      metrics.reservationReads++;
      decisions.set(k,denied);
      if(denied)mask.exclude(x,z);
    }
    return denied;
  }
  const options={tradeApproach,supportApproach,isReserved};
  let road;
  const result=surveyHearthVillagePlot(world,site,placement,planBuildingPlacement,{
    ...options,isReserved:surveyReserved,bearingColumnAt,radius,stride:1,
    screenFoundation(x,z,turns){
      if(seen.size>=maxColumns || metrics.checks>=Math.min(maxChecks,targetScores))return 'bounded-out';
      if(mask.refuses(x,z,turns)){metrics.maskRefusals++;return 'plot-reserved';}
      if(revision()!==epoch)return 'stale-frontage';
    },
    acceptPlacement(candidate) {
      metrics.checks++;
      const {approaches,plan}=candidate;
      if(approaches.some(l=>l.length!==5))return 'incomplete-door-pair';
      const [dx,dz]=directions[plan.turns], [x,,z]=approaches[0].at(-1);
      const occupied=hearthPlotReservation(candidate),route=[];
      for(let n=3;n>=0;n--){
        const a=x+n*dx,b=z+n*dz;
        if((n && occupied(a,b)) || isReserved(a,b))return 'protected-outlet';
        const p=[a,bearingColumnAt(a,b).topY+1,b];
        if(endpointConflict(world,site,p,false,reservedAt))return 'protected-endpoint';
        route.push(p);
      }
      if(approaches.flat().some(p=>endpointConflict(world,site,p,false,reservedAt)))return 'protected-approach';
      const reserved=(a,b)=>occupied(a,b)||isReserved(a,b);
      const stock=prepareVillageRoad(world,{site,routes:[route],retainNaturalApproaches:true,reserved});
      if(!stock?.cells.length || !stock.isCurrent() || stock.cells.some(c=>pavingProtection(world,c.at)) ||
        !verifyPavedVillageConnections(world,[route]).ok)return 'unverified-stock-road';
      try { pairedTheaterLinks(input,candidate,route); }catch(e){return e.message;}
      road={route,reserved,cells:stock.cells};
      return true;
    },
  });
  const {candidate}=result;
  if(revision()!==epoch)return {candidate:null,road:null,options};
  Object.assign(metrics,{poses:result.attempts,refusals:result.refusals});
  return {candidate,road,options};
}

export function checkTheaterSupport(world,candidate,reservedAt) {
  for(const {x,z,fromY,toYExclusive} of [...candidate.plan.foundation,...candidate.approachFill]){
    for(let y=fromY;y<toYExclusive;y++) {
      const cell=inspectTerrainPreparationCell(world,[x,y,z],'fill',{reservedAt});
      assert(cell.ok,JSON.stringify(cell));
    }
  }
}
