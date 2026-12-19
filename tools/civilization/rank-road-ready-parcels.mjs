import { createHash } from 'node:crypto';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { draftVillagePlacementStorage } from '../../src/civilization/placement-save-repair.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { createColumnBearingMemo, screenPrestigeFooting } from '../../src/civilization/prestige-footing-scout.mjs';
import { MAX_VILLAGE_PLACEMENT_STAGE_LENGTH, openVillagePlacementStage, consecutiveVillageRoadStages } from '../../src/civilization/placement-stage.mjs';
import { allowsNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { inSettlementSiteRegion } from '../../src/civilization/settlement-entrance-cuts.mjs';
import { prepareHillsideReceiver } from '../../src/civilization/settlement-hillside.mjs';
import { STEP_HEIGHT } from '../../src/physics.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { discoverProceduralSettlementSite, proceduralSettlementSites, readSettlementPlotBearing as originalBearing } from '../../src/civilization/site-discovery.mjs';
import { BLOCK } from '../../src/voxel.mjs';

const dirs = [[0,-1],[1,0],[0,1],[-1,0]];
const facings = ['north','east','south','west'];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const maxApproachStepSamples = 3;
const blocked = Symbol('column budget');
const ownerImage = world => JSON.stringify([world.base.generationProfile,world.save(),world.pack2Snapshot(),
  world.manual14Layer.snapshot(),world.pack5Layer.snapshot(),world.pack3Runtime?.serialize()]);

function bounded(n,lo,hi){ return Number.isSafeInteger(n) && n>=lo && n<=hi; }
function doorFor(entry,turns){
  const [w,,d]=entry.placement.dimensions,{ at:[x,y,z],facing }=entry.placement.entrances[0];
  const floors=[[x,z],[d-1-z,x],[w-1-x,d-1-z],[z,w-1-x]];
  const [dx,dz]=floors[turns], travel=dirs[(facings.indexOf(facing)+turns)%4];
  return {dx,dy:y,dz,travel};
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
export async function rankRoadReadyParcels({world,site,catalog,canonicalId,sourceVersion,placement,paving,
  expectedPlacementSha256,expectedPavingSha256,near,reservedAt,isCurrent=()=>true,maxSockets=12,maxPoses=36,maxResolved=3,maxColumns=1800,includeApproachStepDiagnostics=false}){
  const no=(state,detail={})=>({ok:false,state,reviewOnly:true,grantsPlacementAuthority:false,...detail});
  if(!world||!site||!near||!Array.isArray(near)||near.length!==2||!near.every(Number.isSafeInteger)||
      typeof includeApproachStepDiagnostics!=='boolean'||typeof reservedAt!=='function'||typeof isCurrent!=='function'||!bounded(maxSockets,1,16)||!bounded(maxPoses,1,64)||
      !bounded(maxResolved,1,4)||!bounded(maxColumns,1,4096)||typeof placement!=='string'||typeof paving!=='string'||
      placement.length>MAX_VILLAGE_PLACEMENT_STAGE_LENGTH||paving.length>MAX_VILLAGE_PLACEMENT_STAGE_LENGTH||
      sha(placement)!==expectedPlacementSha256||sha(paving)!==expectedPavingSha256) return no('invalid-road-scout-input');
  const scope={seed:world.seed,site:site.id,generator:world.base?.generationProfile?.generator};
  if(!consecutiveVillageRoadStages(placement,paving,scope)) return no('unverified-road-stage');
  const [rx,rz]=scope.site.split(':').slice(3).map(Number);
  const tick=createMobSourceRevision(world), prior=tick();
  const current=()=>isCurrent()===true&&tick()===prior;
  if(!current())return no('stale-world');
  const matchesClass=candidate=>candidate?.id===site.id&&candidate.classification===site.classification&&candidate.biome===site.biome;
  const matchesCenter=candidate=>matchesClass(candidate)&&candidate.center.every((n,i)=>n===site.center?.[i]);
  const liveDescriptors=[...proceduralSettlementSites(world,rx,rz)];
  const liveMatches=liveDescriptors.filter(matchesClass);
  const noLiveDescriptor=liveDescriptors.length===0;
  let nativeSite=liveMatches.find(matchesCenter), nativeSiteBasis='live-center';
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
          const pristine=discoverProceduralSettlementSite(opened.world,rx,rz);
          if(matchesCenter(pristine)){
            nativeSite=pristine;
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
  if(noLiveDescriptor){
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
  const entry=catalog?.get?.(canonicalId), contract=entry?.placement;
  if(!contract||entry.canonicalId!==canonicalId||entry.sourceVersion!==sourceVersion||entry.biome!==site.biome||
    !entry.settlements?.includes(site.classification)||!isSettlementSizeEligible(site.classification,entry.size)||
    !allowsNewAlphaBuilding(entry)||contract.entrances?.length!==1||
    !contract.entrances[0].road||!facings.includes(contract.entrances[0].facing)) return no('exact-catalog-entry-required');
  if(!current())return no('stale-world');
  const blueprint=await catalog.loadBlueprint(canonicalId,{settlement:site.classification,version:sourceVersion});
  if(!blueprint||sha(JSON.stringify(blueprint))!==sourceVersion)return no('unverified-source-payload');
  if(!current())return no('stale-world');
  const pavers=new Set(road.map(({at:[x,,z]})=>x+','+z));
  const sockets=road.map(({at:[x,y,z]})=>({feet:[x,y+1,z],distance:Math.abs(x-near[0])+Math.abs(z-near[1])}))
    .sort((a,b)=>a.distance-b.distance||a.feet[0]-b.feet[0]||a.feet[2]-b.feet[2]||a.feet[1]-b.feet[1]);
  const shortlist=sockets.slice(0,maxSockets);
  const seen=new Set(), results=[], refusals={};
  const count=reason=>{refusals[reason]=(refusals[reason]??0)+1;};
  let columnReads=0;
  const memo=createColumnBearingMemo(world,site,contract,(world,x,z,biome)=>{
    if(columnReads===maxColumns)throw blocked;
    columnReads++;
    return originalBearing(world,x,z,biome);
  });
  const positive=[], approachStepSamples=[];
  let budgetSpent=false, projected=0, resolved=0;

  outer:for(const {feet:socket,distance} of shortlist)for(const turns of contract.orientations)for(const reach of [3,4,5]){
    if(projected>=maxPoses)break outer;
    const {dx,dy,dz,travel:[tx,tz]}=doorFor(entry,turns);
    // Recessed portals have one step inside the original footprint. The live
    // receiver, not this projection, owns the porch proof.
    const [w,,d]=contract.dimensions,[ox,oz]=turns%2?[d,w]:[w,d];
    const recessed=dx+tx>=0&&dx+tx<ox&&dz+tz>=0&&dz+tz<oz;
    const outerStep=recessed?2:1;
    const x=socket[0]-dx-(reach+outerStep-1)*tx,z=socket[2]-dz-(reach+outerStep-1)*tz;
    const key=[x,z,turns].join(',');
    if(seen.has(key))continue;
    seen.add(key);projected++;
    try{
      const footing=screenPrestigeFooting(site,contract,[x,0,z],turns,memo,(a,b)=>pavers.has(a+','+b));
      if(!footing.ok){count(footing.reason);continue;}
      const pose={origin:[x,footing.baseY,z],turns},approach=[];
      const [px,pz]=[x+dx,z+dz];
      for(let i=0;i<reach-1;i++){
        const a=px+(outerStep+i)*tx,b=pz+(outerStep+i)*tz;
        const c=memo.read(a,b);
        if(!c||c.water||reservedAt(a,c.topY+1,b)!==false)break;
        approach.push([a,c.topY+1,b]);
      }
      if(approach.length!==reach-1){count('unavailable-approach');continue;}
      approach.push(socket);
      const failedEdge=approach.findIndex((p,i)=>Math.abs(p[1]-(i?approach[i-1][1]:footing.baseY+dy))>1);
      if(failedEdge!==-1){
        if(includeApproachStepDiagnostics&&approachStepSamples.length<maxApproachStepSamples){
          if(!current())return no('stale-world');
          approachStepSamples.push({pose,socket,reach,
            ...describeRejectedRoadApproachStep(world,[px,footing.baseY+dy,pz],approach,failedEdge)});
        }
        count('approach-step');continue;
      }
      results.push({pose,approach,footing,distance});
    }catch(error){if(error!==blocked)throw error;budgetSpent=true;break outer;}
  }
  for(const trial of results.sort((a,b)=>a.footing.fills-b.footing.fills||a.approach.length-b.approach.length||
      a.distance-b.distance||a.pose.origin[0]-b.pose.origin[0]||a.pose.origin[2]-b.pose.origin[2])){
    if(!current())return no('stale-world');
    if(resolved===maxResolved)break;
    resolved++;
    const result=prepareHillsideReceiver({world,site,catalog,blueprint,canonicalId,pose:trial.pose,approach:trial.approach,
      reservedAt,prestige:true,preflight:true});
    if(!result.ok){count(result.reason);continue;}
    if(!current())return no('stale-world');
    positive.push({ ...trial, entrance:result.inspection.entrance,
      cutCells:result.inspection.terrain.cuts.length, foundationRuns:result.inspection.terrain.foundation.length });
    break;
  }
  if(!current())return no('stale-world');
  return {ok:positive.length>0,state:positive.length?'road-and-footing-review-candidate':'no-road-ready-pose-in-bound',
    reviewOnly:true,grantsPlacementAuthority:false,canonicalId,sourceVersion,scope,nativeSiteBasis,expectedPlacementSha256,expectedPavingSha256,
    limits:{maxSockets,maxPoses,maxResolved,maxColumns}, counts:{sockets:shortlist.length,projected,screened:results.length,
      nativeResolved:resolved,columnReads,columnBudgetSpent:budgetSpent},refusals,candidates:positive,...(includeApproachStepDiagnostics&&{
      approachStepDiagnostics:{kind:'rejected-straight-projection-only',sampleLimit:maxApproachStepSamples,
        unsampled:(refusals['approach-step']??0)-approachStepSamples.length,samples:approachStepSamples}
    })};
}
