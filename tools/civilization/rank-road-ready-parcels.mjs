import {ownerMask} from './prestige-owner-claims.mjs';
import {createPrestigeLotBudget} from './prestige-lot-budget.mjs';
import { isOpenedMirageDevelopmentSource } from './open-frozen-mirage-development-source.mjs';
import { describeRoadReceiverPose } from './road-pose-evidence.mjs';
import { createHash } from 'node:crypto';
import { createRoadArchiveAuthenticationMemo } from './road-archive-authentication-memo.mjs';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { draftVillagePlacementStorage } from '../../src/civilization/placement-save-repair.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { createColumnBearingMemo, screenPrestigeFooting } from '../../src/civilization/prestige-footing-scout.mjs';
import { MAX_VILLAGE_PLACEMENT_STAGE_LENGTH, openVillagePlacementStage, consecutiveVillageRoadStages } from '../../src/civilization/placement-stage.mjs';
import { allowsNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { inSettlementSiteRegion } from '../../src/civilization/settlement-entrance-cuts.mjs';
import { createPrestigeRoadPlanner } from '../../src/civilization/prestige-road-detour.mjs';
import { prepareHillsideReceiver } from '../../src/civilization/settlement-hillside.mjs';
import { STEP_HEIGHT } from '../../src/physics.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { proceduralSettlementSites, readSettlementPlotBearing as originalBearing } from '../../src/civilization/site-discovery.mjs';
import { BLOCK, worldKey } from '../../src/voxel.mjs';

const dirs = [[0,-1],[1,0],[0,1],[-1,0]];
const facings = ['north','east','south','west'];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const maxApproachStepSamples = 3;
const maxFoundationRefusalSamples = 3;
const maxSetbackRefusalSamples = 3;
const blocked = Symbol('column budget');
const ownerImage = world => JSON.stringify([world.base.generationProfile,world.save(),world.pack2Snapshot(),
  world.manual14Layer.snapshot(),world.pack5Layer.snapshot(),world.pack3Runtime?.serialize()]);

const gridPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger);
const samePoint=(a,b)=>gridPoint(a)&&gridPoint(b)&&a.every((n,i)=>n===b[i]);
export function lateralSpurTerminal(anchor, travel, offset) {
  if(!gridPoint(anchor)||!dirs.some(([x,z])=>x===travel?.[0]&&z===travel?.[1])||![-2,2].includes(offset))return null;
  return [anchor[0]-offset*travel[1],anchor[1],anchor[2]+offset*travel[0]];
}
export function exactOneCellLateralSpur(road, terminal, anchor, protectedFloor) {
  if(!gridPoint(terminal)||!gridPoint(anchor)||terminal[1]!==anchor[1]||
     !((terminal[0]===anchor[0]&&Math.abs(terminal[2]-anchor[2])===2)||
       (terminal[2]===anchor[2]&&Math.abs(terminal[0]-anchor[0])===2))||
     road?.route?.length!==3||road?.cells?.length!==1||
     !samePoint(road.route[0],terminal)||!samePoint(road.route[2],anchor))return false;
  const middle=[(terminal[0]+anchor[0])/2,terminal[1],(terminal[2]+anchor[2])/2];
  const at=[middle[0],middle[1]-1,middle[2]], cell=road.cells[0];
  return samePoint(road.route[1],middle)&&samePoint(cell?.at,at)&&cell.state?.id===VILLAGE_ROAD_PAVING_ID&&
    [0,1].includes(cell.state.rotation)&&Number.isSafeInteger(cell.prior)&&protectedFloor(...at)===false;
}

function bounded(n,lo,hi){ return Number.isSafeInteger(n) && n>=lo && n<=hi; }
function doorFor(entry,turns){
  const [w,,d]=entry.placement.dimensions,{ at:[x,y,z],facing }=entry.placement.entrances[0];
  const floors=[[x,z],[d-1-z,x],[w-1-x,d-1-z],[z,w-1-x]];
  const [dx,dz]=floors[turns], travel=dirs[(facings.indexOf(facing)+turns)%4];
  return {dx,dy:y,dz,travel};
}

/** DEV-only exact owner observations; absence is not permission to grade. */
export function describeRoadGradeOwnerFact(world, contract, projection, refusal, roadFeet) {
  const originY=roadFeet[1]-projection.dy;
  if(refusal.reason!=='no-bearing'||!(world?.base?.edits instanceof Map)||
     !Number.isSafeInteger(originY)||!Number.isSafeInteger(contract?.dimensions?.[1]))return null;
  const [x,z]=refusal.at;
  // Only non-air saved cells in the intended floor/clearance slice. Do not
  // reject a different height or infer that a missing edit means natural air.
  for(let y=originY;y<originY+contract.dimensions[1];y++){
    const material=world.base.edits.get(worldKey(x,y,z));
    if(Number.isSafeInteger(material)&&material>BLOCK.AIR)
      return {state:'protected-saved-edit-at-nominal-grade',at:[x,y,z],material,originY,grantsAuthority:false};
  }
  return {state:'unclassified-bearing-refusal',originY,grantsAuthority:false};
}
const overlapsRetainedBox=([l,r,t,b], boxes)=>boxes.some(([a,c,d,e])=>l<c&&r>a&&t<e&&b>d);

/** Observe one existing stock footing call. The memo and reservation ports
 * are invoked in their original order, with no diagnostic terrain lookups. */
export function screenRoadFooting({ site, contract, projection, turns, socket, reach, offset, memo, pavers, retainedBoxes }, samples) {
  const { x, z, dx, dy, dz, tx, tz, box } = projection;
  const origin = [x, 0, z];
  const isPaved = (px, pz) => pavers.has(px + ',' + pz);
  if (!samples || (samples.foundation.length >= maxFoundationRefusalSamples &&
      samples.setback.length >= maxSetbackRefusalSamples))
    return screenPrestigeFooting(site, contract, origin, turns, memo, isPaved);

  const setbackColumns = (box[1] - box[0]) * (box[3] - box[2]);
  let column, reads = 0, paverChecks = 0, highest = -Infinity;
  let contactTopY, lowestContact = Infinity, highestContact = -Infinity;
  memo = memo.forPose?.(origin, turns) ?? memo;
  const observedMemo = {
    column(px, pz) {
      column = memo.column(px, pz);
      return column;
    },
    read(px, pz) {
      const bearing = memo.read(px, pz);
      if (++reads <= setbackColumns) highest = Math.max(highest, bearing.topY);
      else {
        contactTopY = bearing.topY;
        lowestContact = Math.min(lowestContact, contactTopY);
        highestContact = Math.max(highestContact, contactTopY);
      }
      return bearing;
    },
  };
  const result = screenPrestigeFooting(site, contract, origin, turns, observedMemo, (px, pz) => {
    paverChecks++;
    return isPaved(px, pz);
  });
  const foundation = result.reason === 'foundation-depth' || result.reason === 'surface-rise';
  if (!foundation && result.reason !== 'no-bearing' && result.reason !== 'plot-surface') return result;
  const collection = foundation ? samples.foundation : samples.setback;
  const limit = foundation ? maxFoundationRefusalSamples : maxSetbackRefusalSamples;
  if (collection.length >= limit) return result;

  const baseY = foundation ? highest + 1 : null;
  const facing = facings[dirs.findIndex(([ax, az]) => ax === tx && az === tz)];
  collection.push({
    origin: [x, baseY, z], turns, reason: result.reason, phase: foundation ? 'foundation' : 'setback',
    firstRefusedColumn: result.at,
    ...(foundation ? {
      contact: { topY: contactTopY, gap: highest - contactTopY,
        minObservedContactY: lowestContact, maxObservedContactY: highestContact },
    } : {
      setbackBearing: column.bearing ? { topY: column.bearing.topY, id: column.bearing.id } : null,
      compatibleSurface: column.kind,
    }),
    setbackBox: box, observedSetbackColumns: Math.min(reads, setbackColumns),
    authoredRoadEntrance: { at: [x + dx, baseY === null ? null : baseY + dy, z + dz], facing },
    retainedRoadFeet: socket, reach, lateralOffset: offset,
    reservations: {
      paverColumnsChecked: paverChecks, retainedPaverConflict: false,
      retainedLotOverlap: retainedBoxes?.length ? overlapsRetainedBox(box, retainedBoxes) : null,
    },
    routeVerified: false, grantsPlacementAuthority: false,
  });
  return result;
}
/** Diagnostic only: a verified road socket is a height reference, not a grade or a walk. */
export function describeFirstRoadFootingRefusal(refusal, {x,z,dx,dy,dz,box}, turns, roadFeet, column) {
  return { reason:refusal.reason, originXZ:[x,z], turns, doorXZ:[x+dx,z+dz], doorOffsetY:dy,
    setbackBox:[...box], firstRefusedColumn:[...refusal.at], retainedRoadFeet:[...roadFeet],
    observed:{ inRegion:column.inRegion, compatibleSurfaceClass:column.kind,
      bearing:column.bearing ? { at:[...refusal.at], topY:column.bearing.topY, id:column.bearing.id,
        water:column.bearing.water===true } : null,
      protection:refusal.reason==='plot-reserved'?'retained-paver':
        refusal.reason==='outside-site-region'?'not-tested':'retained-paver-not-hit; other-protection-untested' },
    nominalRoadAlignedOriginY:roadFeet[1]-dy, gradeProposal:null, grantsPlacementAuthority:false };
}

/** Describe a rejected projection; only the terminal uses observed paver shape. */
export function describeRejectedRoadApproachStep(world, threshold, approach, edgeIndex) {
  const from = edgeIndex ? approach[edgeIndex - 1] : threshold;
  const to = approach[edgeIndex], terminal = edgeIndex === approach.length - 1;
  const feet = terminal ? pavedRoadPosition(world, ...to).feet : to[1];
  return {
    edgeIndex,
    from: { at: [...from], kind: edgeIndex ? 'natural-projection' : 'authored-threshold', feet: from[1] },
    to: { at: [...to], kind: terminal ? 'owned-paver' : 'natural-projection', feet },
    integerDelta: to[1] - from[1], normalizedDelta: feet - from[1], stepHeight: STEP_HEIGHT,
  };
}

/** Bound a review-only search of open lots beside actual existing pavers. The original reviewed
 * pavement is an independently pinned stage pair, not caller-supplied road geometry. The caller
 * must supply the live world, trusted expected digests (not computed from untrusted input), and
 * complete native + retained parcel reservation reader. maxColumns bounds the cheap bearing
 * reads; owner verification, native site identity and separately capped native finalists are not
 * charged against that bearing budget.
 * This reports candidates for existing Prestige preflight/review, with no placement authority. */
export function rankRoadReadyParcels(input){return rankRoadReady(input,null);}
// Explicit DEV source-only rank, not catalog membership or a runtime writer.
export function rankPendingMirageRoadReadyParcels(input, source){
  if(!isOpenedMirageDevelopmentSource(source))throw new TypeError('Independent opened Mirage source required');
  return rankRoadReady(input,null,source);
}
// This closure shares one authenticated road archive, not a placement permit.
// The ordinary public entry above never retains a verified archive.
export function createScopedRoadArchiveRanker(){
  const memo=createRoadArchiveAuthenticationMemo();
  return input=>rankRoadReady(input,memo);
}
async function rankRoadReady({world,site,catalog,canonicalId,sourceVersion,placement,paving,
  queueRevision,ownerSnapshot,ownerPairs,owners:preparedOwners,
  expectedPlacementSha256,expectedPavingSha256,near,reservedAt,isCurrent=()=>true,maxSockets=12,maxPoses=36,maxResolved=3,maxColumns=1800,includeApproachStepDiagnostics=false,frontageBank=null,allowLateralSpurs=false,includePoseEvidence=false,captureBearingRefusals=false,retainedBoxes=[],lotBudget=createPrestigeLotBudget()},archiveMemo,effectiveSource){
  const no=(state,detail={})=>({ok:false,state,reviewOnly:true,grantsPlacementAuthority:false,...detail});
  if(!world||!site||!near||!Array.isArray(near)||near.length!==2||!near.every(Number.isSafeInteger)||
      typeof captureBearingRefusals!=='boolean'||typeof includePoseEvidence!=='boolean'||typeof includeApproachStepDiagnostics!=='boolean'||typeof allowLateralSpurs!=='boolean'||typeof reservedAt!=='function'||typeof isCurrent!=='function'||!bounded(maxSockets,1,16)||!bounded(maxPoses,1,64)||
      !bounded(maxResolved,1,4)||!bounded(maxColumns,1,4096)||typeof placement!=='string'||typeof paving!=='string'||
      placement.length>MAX_VILLAGE_PLACEMENT_STAGE_LENGTH||paving.length>MAX_VILLAGE_PLACEMENT_STAGE_LENGTH) return no('invalid-road-scout-input');
  const owners=ownerMask(world.seed,{queueRevision,ownerSnapshot,ownerPairs,owners:preparedOwners});
  if(owners){
    const terrainReserved=reservedAt;
    reservedAt=(x,y,z)=>owners.occupied(x,z)||terrainReserved(x,y,z);
  }
  const scope={seed:world.seed,site:site.id,generator:world.base?.generationProfile?.generator};
  const tick=createMobSourceRevision(world), prior=tick();
  const current=()=>isCurrent()===true&&tick()===prior;
  const context={world,site,scope,placement,paving,expectedPlacementSha256,expectedPavingSha256};
  const authenticate=()=>authenticateRoadArchive(context,current,no);
  // The non-cached path preserves validation ordering as before. Worker hits
  // compare exact authenticated bytes and current owners before returning.
  const authentication=archiveMemo ? archiveMemo.observe(context,current,authenticate) : authenticate();
  if(!authentication.ok)return no(authentication.state);
  if(!current())return no('stale-world');
  const {nativeSite,roadStage,road,nativeSiteBasis}=authentication;
  site=nativeSite;
  const entry=catalog?.get?.(canonicalId), contract=entry?.placement;
  if(!contract||entry.canonicalId!==canonicalId||entry.sourceVersion!==sourceVersion||entry.biome!==site.biome||
    !entry.settlements?.includes(site.classification)||!isSettlementSizeEligible(site.classification,entry.size)||
    !(effectiveSource === undefined ? allowsNewAlphaBuilding(entry) :
      effectiveSource.canonicalId===canonicalId && effectiveSource.sourceVersion===sourceVersion &&
      effectiveSource.grantsAuthority===false && site.biome==='desert' && site.classification==='village' &&
      sha(JSON.stringify(contract))===effectiveSource.placementContractSha256)||contract.entrances?.length!==1||
    !contract.entrances[0].road||!facings.includes(contract.entrances[0].facing)) return no('exact-catalog-entry-required');
  if(!current())return no('stale-world');
  const blueprint=await catalog.loadBlueprint(canonicalId,{settlement:site.classification,version:sourceVersion});
  if(!blueprint||sha(JSON.stringify(blueprint))!==sourceVersion||
     (effectiveSource!==undefined&&sha(JSON.stringify(effectiveSource.blueprint))!==sourceVersion))return no('unverified-source-payload');
  if(!current())return no('stale-world');
  const pavers=new Set(road.map(({at:[x,,z]})=>x+','+z));
  const sockets=road.filter(({at:[x,,z]})=>!owners?.occupied(x,z)).map(({at:[x,y,z]})=>({feet:[x,y+1,z],distance:Math.abs(x-near[0])+Math.abs(z-near[1])}))
    .sort((a,b)=>a.distance-b.distance||a.feet[0]-b.feet[0]||a.feet[2]-b.feet[2]||a.feet[1]-b.feet[1]);
  let bank=null;
  if(frontageBank){
    const boxes=[];
    for(const plot of roadStage.plots){
      const owner=catalog.get(plot.canonicalId), placement=owner?.placement;
      if(!placement||owner.sourceVersion!==plot.sourceVersion) return no('missing-exact-retained-lot-contract');
      const [w,,d]=placement.dimensions,[x,,z]=plot.origin, margin=placement.setbacks;
      const [width,depth]=plot.turns%2?[d,w]:[w,d];
      boxes.push([x-margin,x+width+margin,z-margin,z+depth+margin]);
    }
    bank=frontageBank.bind({world,current,boxes,key:JSON.stringify([scope,site.biome,site.center,
      expectedPlacementSha256,expectedPavingSha256])});
    if(!bank)return no('stale-or-foreign-frontage-bank');
  }
  const offsets=allowLateralSpurs?[0,-2,2]:[0];
  function projection(socket,turns,reach,offset=0){
    const {dx,dy,dz,travel:[tx,tz]}=doorFor(entry,turns);
    const [w,,d]=contract.dimensions,[ox,oz]=turns%2?[d,w]:[w,d],s=contract.setbacks;
    const recessed=dx+tx>=0&&dx+tx<ox&&dz+tz>=0&&dz+tz<oz;
    const outerStep=recessed?2:1;
    const target=offset?lateralSpurTerminal(socket,[tx,tz],offset):socket;
    const x=target[0]-dx-(reach+outerStep-1)*tx,z=target[2]-dz-(reach+outerStep-1)*tz;
    return {dx,dy,dz,tx,tz,x,z,outerStep,box:[x-s,x+ox+s,z-s,z+oz+s]};
  }
  // The primary arm changes only physical reads, never projections, shortlist or order.
  const shortlist=sockets.slice(0,maxSockets);
  const lotKey=socket=>socket.join(',');
  const expired=key=>lotBudget.timedOut.has(key)||lotBudget.expired(key);
  const seen=new Set(), results=[], refusals={};
  const count=reason=>{refusals[reason]=(refusals[reason]??0)+1;};
  let columnReads=0, activeLot;
  const lotExpired=Symbol('lot deadline');
  const memo=createColumnBearingMemo(world,site,contract,(world,x,z,biome)=>{
    if(lotBudget.overallExpired()||expired(activeLot))throw lotExpired;
    if(columnReads===maxColumns)throw blocked;
    columnReads++;
    return bank ? bank.read(x,z,()=>originalBearing(world,x,z,biome)) : originalBearing(world,x,z,biome);
  }, { blueprint, reservedAt, knownEmptyOwners: ['manual14','pack3','pack5'].filter(name =>
    roadStage.staged[name]?.length && roadStage.staged[name].every(cell => cell === null)) });
  const positive=[], approachStepSamples=[];
  const poseEvidence=includePoseEvidence?[]:null;
  const bearingRefusals=captureBearingRefusals?{foundation:[],setback:[]}:null;
  let firstFootingRefusal=null, firstUnclassifiedGradeProspect=null;
  const gradeOwnerFacts={overlappingRetainedLots:0,savedEditAtNominalGrade:0,unclassifiedBearing:0};
  let budgetSpent=false, projected=0, resolved=0;

  outer:for(const {feet:socket,distance} of shortlist)for(const turns of contract.orientations)for(const reach of [3,4,5])for(const offset of offsets){
    if(lotBudget.overallExpired()||projected>=maxPoses)break outer;
    if(!current())return no('stale-world');
    const lot=activeLot=lotKey(socket);
    if(expired(lot))continue;
    const projectedPose=projection(socket,turns,reach,offset);
    const {dx,dy,dz,tx,tz,x,z,outerStep,box}=projectedPose;
    const key=(offset?[x,z,turns,...socket]:[x,z,turns]).join(',');
    if(seen.has(key))continue;
    seen.add(key);projected++;
    try{
      if(owners?.intersects(box[0],box[2],box[1],box[3])){
        count('queue-owner-overlap');continue;
      }
      if(poseEvidence&&overlapsRetainedBox(box,retainedBoxes)){
        count('retained-lot-overlap');gradeOwnerFacts.overlappingRetainedLots++;
        continue;
      }
      const footing=screenRoadFooting({site,contract,projection:projectedPose,turns,socket,reach,offset,
        memo,pavers,retainedBoxes},bearingRefusals);
      if(!footing.ok){
        count(footing.reason);
        // screenPrestigeFooting has already memoized this column, including null.
        if(poseEvidence && footing.at && ['outside-site-region','plot-reserved','water','no-bearing','plot-surface'].includes(footing.reason)){
          const fact=describeFirstRoadFootingRefusal(footing,projectedPose,turns,socket,memo.column(...footing.at));
          const owner=describeRoadGradeOwnerFact(world,contract,projectedPose,footing,socket);
          if(owner)fact.ownerAtNominalGrade=owner;
          if(owner?.state==='protected-saved-edit-at-nominal-grade')gradeOwnerFacts.savedEditAtNominalGrade++;
          if(owner?.state==='unclassified-bearing-refusal'){
            gradeOwnerFacts.unclassifiedBearing++;
            firstUnclassifiedGradeProspect??=fact;
          }
          if(!firstFootingRefusal || (footing.reason==='no-bearing' && firstFootingRefusal.reason!=='no-bearing'))
            firstFootingRefusal=fact;
        }
        continue;
      }
      const pose={origin:[x,footing.baseY,z],turns},approach=[];
      const [px,pz]=[x+dx,z+dz];
      const steps=offset?reach:reach-1;
      for(let i=0;i<steps;i++){
        const a=px+(outerStep+i)*tx,b=pz+(outerStep+i)*tz;
        const c=memo.read(a,b);
        if(!c||c.water||reservedAt(a,c.topY+1,b)!==false)break;
        approach.push([a,c.topY+1,b]);
      }
      if(approach.length!==steps){count('unavailable-approach');continue;}
      if(!offset)approach.push(socket);
      const failedEdge=approach.findIndex((p,i)=>Math.abs(p[1]-(i?approach[i-1][1]:footing.baseY+dy))>1);
      if(failedEdge!==-1){
        if(!offset&&includeApproachStepDiagnostics&&approachStepSamples.length<maxApproachStepSamples){
          if(!current())return no('stale-world');
          approachStepSamples.push({pose,socket,reach,
            ...describeRejectedRoadApproachStep(world,[px,footing.baseY+dy,pz],approach,failedEdge)});
        }
        count('approach-step');continue;
      }
      if(expired(lot))continue;
      results.push({lot,pose,approach,footing,distance,...(offset&&{spurAnchor:socket})});
    }catch(error){if(error===lotExpired)continue;if(error!==blocked)throw error;budgetSpent=true;break outer;}
  }
  for(const trial of results.sort((a,b)=>a.footing.fills-b.footing.fills||a.approach.length-b.approach.length||
      a.distance-b.distance||a.pose.origin[0]-b.pose.origin[0]||a.pose.origin[2]-b.pose.origin[2])){
    if(!current())return no('stale-world');
    if(lotBudget.overallExpired()||resolved===maxResolved)break;
    if(expired(trial.lot))continue;
    resolved++;
    let deferredRoad;
    if(trial.spurAnchor){
      const [ax,ay,az]=trial.spurAnchor, terminal=trial.approach.at(-1);
      const [x,y,z]=trial.pose.origin,[w,h,d]=contract.dimensions, s=contract.setbacks;
      const [width,depth]=trial.pose.turns%2?[d,w]:[w,d];
      const bounds={min:[x-s,y,z-s],max:[x+width+s,y+h,z+depth+s]};
      const planner=createPrestigeRoadPlanner({world,site,isCurrent:current,
        reservedAt:(px,py,pz)=>px===ax&&py===ay-1&&pz===az?false:reservedAt(px,py,pz)});
      const road=planner.connect(terminal,trial.spurAnchor,bounds,trial.approach.slice(0,-1));
      if(expired(trial.lot)||lotBudget.overallExpired())continue;
      if(!road.ok){count(road.reason);continue;}
      if(!exactOneCellLateralSpur(road,terminal,trial.spurAnchor,
        (px,py,pz)=>pavers.has(px+','+pz)||reservedAt(px,py,pz)!==false)){
        count('not-exact-one-cell-lateral-spur');continue;
      }
      deferredRoad={route:road.route,cells:road.cells};
    }
    const result=prepareHillsideReceiver({world,site,catalog,blueprint,canonicalId,pose:trial.pose,approach:trial.approach,
      reservedAt,deferredRoad,prestige:true,preflight:true});
    if(!current())return no('stale-world');
    if(expired(trial.lot)||lotBudget.overallExpired())continue;
    if(poseEvidence)poseEvidence.push(describeRoadReceiverPose(trial.pose,result,deferredRoad));
    if(!result.ok){count(result.reason);continue;}
    if(!current())return no('stale-world');
    const {lot:_lot,...accepted}=trial;
    positive.push({ ...accepted, ...(deferredRoad&&{deferredRoad}), entrance:result.inspection.entrance,
      cutCells:result.inspection.terrain.cuts.length, foundationRuns:result.inspection.terrain.foundation.length });
    break;
  }
  if(!current())return no('stale-world');
  return {ok:positive.length>0,state:positive.length?'road-and-footing-review-candidate':(lotBudget.overallExpired()?'search-timed-out':lotBudget.timedOut.size?'lot-timed-out':'no-road-ready-pose-in-bound'),
    ...(lotBudget.timedOut.size&&{timedOutLots:[...lotBudget.timedOut]}),
    ...(owners&&{ownerObservation:owners.stamp}),
    reviewOnly:true,grantsPlacementAuthority:false,canonicalId,sourceVersion,scope,nativeSiteBasis,expectedPlacementSha256,expectedPavingSha256,
    ...(archiveMemo&&{archiveAuthenticationReused:authentication.reused}),
    ...(bearingRefusals&&{bearingRefusals}),
    limits:{maxSockets,maxPoses,maxResolved,maxColumns}, counts:{sockets:shortlist.length,projected,screened:results.length,
      nativeResolved:resolved,columnReads,columnBudgetSpent:budgetSpent},refusals,candidates:positive,...(poseEvidence&&{poseEvidence:{kind:'existing-receiver-preflight-only',
      entries:poseEvidence,firstFootingRefusal,firstUnclassifiedGradeProspect,gradeOwnerFacts,unknownWithoutReceiver:projected-poseEvidence.length,incompleteCoverage:true}}),...(bank&&{sharedFrontageFacts:bank.counts}),...(includeApproachStepDiagnostics&&{
      approachStepDiagnostics:{kind:'rejected-straight-projection-only',sampleLimit:maxApproachStepSamples,
        unsampled:(refusals['approach-step']??0)-approachStepSamples.length,samples:approachStepSamples}
    })};
}

function authenticateRoadArchive({world,site,scope,placement,paving,expectedPlacementSha256,expectedPavingSha256},current,no){
  if(sha(placement)!==expectedPlacementSha256||sha(paving)!==expectedPavingSha256)return no('invalid-road-scout-input');
  if(!consecutiveVillageRoadStages(placement,paving,scope)) return no('unverified-road-stage');
  const [rx,rz]=scope.site.split(':').slice(3).map(Number);
  const matchesClass=candidate=>candidate?.id===site.id&&candidate.classification===site.classification&&candidate.biome===site.biome;
  const matchesCenter=candidate=>matchesClass(candidate)&&candidate.center.every((n,i)=>n===site.center?.[i]);
  const liveDescriptors=[...proceduralSettlementSites(world,rx,rz)];
  const liveMatches=liveDescriptors.filter(matchesClass);
  const noLiveDescriptor=liveDescriptors.length===0;
  let nativeSite=liveMatches.find(matchesCenter), nativeSiteBasis='live-center';
  let pristineAlternate=false;
  // The reviewed roads can obscure a formerly valid discovery center. Permit
  // a read-only proof from the SAME already digest-pinned pristine placement
  // before-image when the live region still recognizes the same type, or
  // when no descriptor survives and the full mounted owner image matches.
  // A contradictory descriptor cannot authorize the new fallback.
  if(!nativeSite&&(liveMatches.length||noLiveDescriptor)){
    try{
      const {before}=openVillagePlacementStage(placement,scope).stage;
      const clean=JSON.parse(before.base[0]).edits.length===0&&
        Object.entries(before).every(([k,v])=>['base','profile'].includes(k)||v.every(value=>value===null));
      if(clean){
        const opened=openM2World(draftVillagePlacementStorage(scope.seed,before),planM2WorldChoice(String(scope.seed)));
        if(opened.source==='primary'&&opened.world.seed===scope.seed&&
           JSON.stringify(opened.world.base.generationProfile)===JSON.stringify(world.base.generationProfile)){
          const descriptors=[...proceduralSettlementSites(opened.world,rx,rz)];
          const exact=descriptors.filter(matchesCenter);
          if(exact.length===1){
            nativeSite=exact[0];
            pristineAlternate=nativeSite!==descriptors[0];
            nativeSiteBasis='trusted-pristine-before';
          }
        }
      }
    }catch{}
  }
  if(!nativeSite)return no('unverified-native-site');
  if(!current())return no('stale-world');
  site=nativeSite;
  const roadStage=openVillagePlacementStage(paving,scope).stage;
  const {road}=roadStage;
  if(!road.every(({at,state})=>{
    const owner=world.getPack2State?.(...at);
    return inSettlementSiteRegion(site,at[0],at[2])&&world.get(...at)===VILLAGE_ROAD_PAVING_ID&&world.base?.get(...at)===BLOCK.AIR&&
      owner?.id===state.id&&owner.rotation===state.rotation;
  }))return no('unverified-live-road-owner');
  // A fully developed settlement may hide every live discovery descriptor.
  // With no live descriptor to corroborate identity, authenticate the entire
  // mounted owner state, not just the paver columns, against the pinned pair.
  // Never use this branch to override contradictory live descriptors.
  // A pristine alternate also requires the entire digest-pinned mounted image.
  if(noLiveDescriptor||pristineAlternate){
    if(!road.length||!roadStage.plots.length||roadStage.extension||
        roadStage.staged.constructionFence?.some(raw=>raw!==null))
      return no('unverified-developed-road-image');
    try{
      const storage=draftVillagePlacementStorage(scope.seed,roadStage.staged);
      const opened=openM2World(storage,planM2WorldChoice(String(scope.seed)));
      if(opened.source!=='primary'||opened.world.seed!==scope.seed)
        return no('unverified-developed-road-image');
      mountSettlementConstruction(opened.world,storage,{allowCompactPack1:true,
        includePack3:Object.hasOwn(roadStage.staged,'pack3')});
      if(ownerImage(world)!==ownerImage(opened.world))return no('unverified-developed-road-image');
    }catch{return no('unverified-developed-road-image');}
    if(!current())return no('stale-world');
  }
  return {ok:true,nativeSite,roadStage,road,nativeSiteBasis};
}
