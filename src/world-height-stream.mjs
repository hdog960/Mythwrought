// Renderer-owned bounded selection. No voxel reads or GPU allocation.
import {runtimeSectionForY,runtimeMeshKey,runtimeSectionBounds,upperOccupancy,UPPER_SECTION_COUNT,physicalBodyRegions} from './world-height.mjs';
import {veilreachOutsideSideFrustum as outside} from './veilreach/native-volume-frustum.mjs';
import {UPPER_GPU_OWNERS,SURFACE_CONSTRUCTION_GPU_OWNERS} from './world-height-budget.mjs';
import {isWorldAscensionGenerator} from './environment-ground.mjs';
import {limitCompositionDepthWindow} from './world-ascension/depth-residency.mjs';
import {createMobSourceRevision} from './mobs/source-edit-epoch.mjs';
import {chooseNearNaturalDonor} from './near-natural-ground-demand.mjs';
import {orientedParts} from './block-packs/pack-5/fixture.mjs';
import {resolvePack5BuilderAsset} from './pack5-integration/catalog.mjs';

// This is a sparse owner index, never a voxel scan. A Pack 5 anchor alone
// cannot prove its footprint; only a real layer list permits physical indexing.
const surfaceByWorld=new WeakMap();
function constructionAtSurface(world,positive=false,overlayOnly=false){
 if(typeof world.get!=='function'||!world.edits?.keys||!world.pack2Cells?.keys||
    (world.pack3Runtime!=null&&typeof world.pack3Runtime.entries!=='function')||!world.manual14Layer?.entriesInSection||
    world.pack5Layer&&world.pack5Layer.count?.()!==0&&typeof world.pack5Layer.list!=='function')return null;
 let cache=surfaceByWorld.get(world);
 if(!cache){
  cache={read:createMobSourceRevision(world)};
  surfaceByWorld.set(world,cache);
 }
 const revision=cache.read();
 if(cache.revision!==revision){
  const occupied=new Set(),solid=new Set(),overlays=new Set();
  const mark=([x,y,z],physical=true,overlay=false)=>{
   if(runtimeSectionForY(y)!==0)return;
   const key=runtimeMeshKey(Math.floor(x/16),Math.floor(z/16),0);
   occupied.add(key);if(physical)solid.add(key);if(overlay)overlays.add(key);
  };
  for(const id of world.edits.keys())mark(id.split(',').map(Number),Number.isInteger(world.edits.get?.(id))&&world.edits.get(id)>0);
  for(const id of world.pack2Cells.keys())mark(id.split(',').map(Number),true,true);
  for(const row of world.pack3Runtime?.entries()??[])mark(row.at,true,true);
  // Use real rotated fixture backing cells, not an anchor approximation. The
  // same world mutation revision invalidates the cache on place/remove/restore.
  for(const row of world.pack5Layer?.list?.()??[]){
   const {descriptor}=resolvePack5BuilderAsset(row.symbolicId,row.variant);
   for(const part of orientedParts(descriptor,row.rotation))
    mark(part.cell.map((v,i)=>v+row.anchor[i]),true,true);
  }
  cache.occupied=occupied;cache.solid=solid;cache.overlays=overlays;
  cache.revision=revision;
 }
 return c=>(overlayOnly?cache.overlays:positive?cache.solid:cache.occupied).has(runtimeMeshKey(c.cx,c.cz,0))||
   world.manual14Layer.entriesInSection(c.cx,c.cz,0).length>0;
}
// QA witness acquisition must not invent evidence for an already selected authored pair.
// If its real planner receipt is absent/stale, request one normal stock replan at the current pose.
export function needsNormalStockSelectionWitnessRefresh(wanted,proof,wholePreview){
 if(wholePreview||!(wanted instanceof Set)||wanted.size<=25)return false;
 const selected=proof?.selected;return proof?.policy!=="stock-height-surface-pairs-v1"||!Array.isArray(selected)||selected.length!==wanted.size||[...wanted].some((k,i)=>k!==selected[i]);
}
export function planHeightStream(world,player,legacy,surfaceCandidates,planes=null,groundCandidates,stockSelectionEvidence){
 const pairedExtras=[]; let baseOwners;
 const finish=rows=>{if(stockSelectionEvidence){const key=c=>runtimeMeshKey(c.cx,c.cz,c.section);Object.assign(stockSelectionEvidence,{policy:"stock-height-surface-pairs-v1",baseOwners:baseOwners??rows.map(key),pairedExtras:[...pairedExtras],selected:rows.map(key)});}return rows;};
 const {x,feet,z}=player;
 const base=world.base??world;
 const active=runtimeSectionForY(feet)??0,cx=Math.floor(x/16),cz=Math.floor(z/16);
 if(active<0||feet<3){
  return finish(isWorldAscensionGenerator(base.generationProfile?.generator)?limitCompositionDepthWindow(player,legacy):legacy);
 }
 const near=feet>=16,natural=feet>=32,upper=[],ground=legacy.filter(c=>c.section===0);
 const body=new Set((physicalBodyRegions({x,feet,z})??[]).map(r=>r.key));
 const distance=(v,lo,hi)=>Math.max(lo-v,0,v-hi);
 for(let s=1;s<=UPPER_SECTION_COUNT;s++)for(let a=cx-2;a<=cx+2;a++)for(let b=cz-2;b<=cz+2;b++){
  const withinNeighbor=Math.max(Math.abs(a-cx),Math.abs(b-cz))<=1;
  const nearby=near&&withinNeighbor&&Math.abs(s-active)<=1;
  const key=runtimeMeshKey(a,b,s),required=body.has(key);
  const mountainApproach=!near&&s===1&&withinNeighbor&&base.surfaceApproachUpperOccupied?.(key)===true;
  const frostboundCrown=!natural&&s>1&&s<=4&&withinNeighbor&&base.surfaceFrostboundCrownOccupied?.(key)===true;
  // Sky islands use the local physical window in Y as well as X/Z. Edits and
  // surface landmarks still use their original admission rules.
  const withinSkyWindow=!base.upperSourceProfile||Math.abs(s-active)<=2;
  const surfaceLandmark=natural&&!withinSkyWindow&&base.surfaceApproachUpperOccupied?.(key)===true;
  const occupied=mountainApproach||frostboundCrown||surfaceLandmark||
   upperOccupancy(world,key,{natural:natural&&withinSkyWindow||nearby||required});
  if(!required&&!nearby&&!occupied)continue;
  const y=runtimeSectionBounds(s);
  const score=distance(x,a*16,(a+1)*16)**2+distance(z,b*16,(b+1)*16)**2+
    distance(feet+.89,y.minY,y.maxY+1)**2;
  upper.push({cx:a,cz:b,section:s,required,occupied,score});
 }
 if(!upper.length)return finish(legacy);
 upper.sort((a,b)=>Number(b.required)-Number(a.required)||a.score-b.score||a.section-b.section||a.cz-b.cz||a.cx-b.cx);
 // At surface height, retain authored roofs and the terrain competing with them.
 // Preserve the original cap unless the ordinary shortlist actually drops authored construction.
 const isAuthored=c=>c.occupied&&upperOccupancy(world,runtimeMeshKey(c.cx,c.cz,c.section),{natural:false});
 const occupiedUpper=upper.filter(c=>c.occupied);
 const originalSurfaceOwners=active===0&&!near&&!natural&&occupiedUpper.slice(UPPER_GPU_OWNERS).some(isAuthored);
 // A high surface approach is still ordinary terrain, not flight. Only an
 // actual authored upper owner in the current stock frustum may request the
 // already-supported surface expansion. Keep the previous shortlist as well
 // whenever it fits; never change the global GPU or mesh byte limits.
 const approach=active===0&&near&&!natural&&player.onGround===true&&planes;
 const initialOwners=new Set(occupiedUpper.slice(0,UPPER_GPU_OWNERS));
 const visibleAuthored=new Set(approach?occupiedUpper.filter(c=>c.section<=2&&isAuthored(c)&&!outside(planes,upperBounds(c))):[]);
 const missingVisible=[...visibleAuthored].filter(c=>!initialOwners.has(c));
 const expandedApproach=missingVisible.length>0;
 const protectedOwners=new Set([...initialOwners,...visibleAuthored]);
 const moreSurfaceOwners=originalSurfaceOwners||expandedApproach;
 const upperCapacity=expandedApproach?Math.min(SURFACE_CONSTRUCTION_GPU_OWNERS,protectedOwners.size):
  moreSurfaceOwners?Math.min(SURFACE_CONSTRUCTION_GPU_OWNERS,occupiedUpper.length):UPPER_GPU_OWNERS;
 if(expandedApproach)upper.sort((a,b)=>Number(b.required)-Number(a.required)||Number(initialOwners.has(b))-Number(initialOwners.has(a))||Number(visibleAuthored.has(b))-Number(visibleAuthored.has(a))||a.score-b.score||a.section-b.section||a.cz-b.cz||a.cx-b.cx);
 else if(moreSurfaceOwners)upper.sort((a,b)=>Number(b.required)-Number(a.required)||Number(isAuthored(b))-Number(isAuthored(a))||a.score-b.score||a.section-b.section||a.cz-b.cz||a.cx-b.cx);
 const chosen=[],keys=new Set();let occupiedCount=0;
 const insert=c=>{
  const k=runtimeMeshKey(c.cx,c.cz,c.section);
  if(chosen.length>=25||keys.has(k)||c.section>0&&c.occupied&&occupiedCount>=upperCapacity)return;
  chosen.push(c);keys.add(k);if(c.section>0&&c.occupied)occupiedCount++;
 };
 for(const c of upper.filter(c=>c.required))insert(c);
 for(const c of ground.filter(c=>body.has(runtimeMeshKey(c.cx,c.cz,c.section))))insert(c);
 if(feet<=52)for(const c of ground.filter(c=>Math.max(Math.abs(c.cx-cx),Math.abs(c.cz-cz))<=1))insert(c);
 for(const c of upper)insert(c);
 // When a mounted roof competes with distant terrain, keep its matching
 // ground if a free outer slot exists. Preserve all previously selected
 // construction, the inner 3x3, the body and the upper-owner limits.
 if(!natural){
  const tail=ground.filter(c=>!keys.has(runtimeMeshKey(c.cx,c.cz,0)));
  const slots=25-chosen.length;
  // Near a high landing the first upper section can contain ordinary
  // stone, timber or glazing, even in worlds with no Pack 3 roof. Only
  // authored owners already selected above can reprioritize the ground.
  const underRoof=c=>{
   const k=runtimeMeshKey(c.cx,c.cz,1);
   return keys.has(k)&&((!near&&world.pack3Runtime?.upperOccupied?.(k))||
     world.edits?.upperOccupied?.(k)||world.manual14Layer?.upperOccupied?.(k));
  };
  if(tail.length>slots){
   const occupied=constructionAtSurface(world),physical=constructionAtSurface(world,true);
   const roofPriority=ground.some(underRoof);
   // A player inside genuinely authored ground can see a distant wing of
   // the same surface structure even when its roof is wholly below the
   // upper section. Natural upper owners still retain their existing slots.
   // Prefer positive physical construction only; keep the fixed 25 cap,
   // inner body owners, upper limits, and original roof ordering.
   const groundedAuthored=!roofPriority&&player.onGround===true&&physical?.({cx,cz})&&tail.slice(slots).some(physical);
   if(occupied&&(roofPriority||groundedAuthored)){
    const wantedGround=roofPriority?occupied:physical;
    const keep=new Set(tail.slice(0,slots).filter(c=>underRoof(c)||wantedGround(c)));
    for(const c of tail.slice(slots))if(keep.size<slots&&underRoof(c)&&wantedGround(c))keep.add(c);
    // Adjacent ground-only wings need no corresponding upper roof cell.
    for(const c of tail.slice(slots))if(keep.size<slots&&wantedGround(c))keep.add(c);
    for(const c of tail)if(keep.size<slots)keep.add(c);
    for(const c of tail)if(keep.has(c))insert(c);
   }
  }
 }
 // Retain only the existing near-first shortlist at an overflowing surface.
 // A grounded turn uses this sparse shortlist; a newly visible upper owner
 // may request one bounded refresh without changing body ownership.
 if(surfaceCandidates&&!natural&&occupiedCount===upperCapacity){
  for(const c of upper){
   if((c.section!==1&&!(active===0&&near&&c.section===2))||c.required||!c.occupied)continue;
   const key=runtimeMeshKey(c.cx,c.cz,c.section);
   if(!upperOccupancy(world,key,{natural:false}))continue;
   const {minY,maxY}=runtimeSectionBounds(c.section),x=16*c.cx,z=16*c.cz;
   surfaceCandidates.push({...c,key,bounds:[x,minY,z,x+16,maxY+1,z+16],
    padded:[x-1,minY-1,z-1,x+17,maxY+2,z+17]});
  }
  if(surfaceCandidates.every(c=>keys.has(c.key)))surfaceCandidates.length=0;
 }
 for(const c of ground)insert(c);
 // A dense authored structure can require one more ground section even after
 // the roof-aware shortlist. Keep the near-body terrain and every prior owner;
 // only add a bounded actual authored ground/roof pair, never natural extras.
 const visibleHighPairs=approach&&!moreSurfaceOwners&&player.onGround===true;
 // On a high grounded surface landing, an empty upper prefetch placeholder has
 // no physical mesh to preserve. Keep the original paired allowance and all
 // previously chosen real/body owners: if its visible authored ground overflow
 // is beyond that allowance, substitute only proven-empty near upper slots.
 // The stock cap remains 25 base + at most 3 pairs; never evict occupied land.
 if(approach&&chosen.length===25&&(moreSurfaceOwners||visibleHighPairs)){
  const occupied=constructionAtSurface(world,visibleHighPairs,visibleHighPairs),physical=constructionAtSurface(world,true);
  // Same original eligibility/order as the paired-extra block below. The first
  // three retain their existing allowance; only excess visible positive ground
  // may borrow a known empty upper slot, in deterministic native ground order.
  if(occupied&&physical){
   const tail=ground.filter(c=>{const k=runtimeMeshKey(c.cx,c.cz,0),above=runtimeMeshKey(c.cx,c.cz,1);return !keys.has(k)&&occupied(c)&&keys.has(above)&&upperOccupancy(world,above,{natural:false})&&(!visibleHighPairs||(!outside(planes,upperBounds(c))&&!outside(planes,upperBounds({...c,section:1}))));});
   const overflow=tail.slice(3).filter(c=>physical(c)&&!outside(planes,upperBounds(c))&&!outside(planes,upperBounds({...c,section:1})));
   // Empty occupied=false rows entered only as near/required prefetch. Require
   // the near window so the original occupancy calculation included natural
   // terrain, and explicitly refuse protected body, authored or landmark keys.
   const empty=[];
   for(let i=chosen.length-1;i>=0;i--){const c=chosen[i],k=runtimeMeshKey(c.cx,c.cz,c.section);if(c.section<=0||c.required||c.occupied||body.has(k)||Math.max(Math.abs(c.cx-cx),Math.abs(c.cz-cz))>1||Math.abs(c.section-active)>1)continue;if(upperOccupancy(world,k,{natural:true})||base.surfaceApproachUpperOccupied?.(k)===true||base.surfaceFrostboundCrownOccupied?.(k)===true)continue;empty.push(i);}
   const borrow=c=>{const i=empty.shift();if(i===undefined)return false;const prior=chosen[i],old=runtimeMeshKey(prior.cx,prior.cz,prior.section),key=runtimeMeshKey(c.cx,c.cz,0);keys.delete(old);chosen[i]=c;keys.add(key);return true;};
   for(const c of overflow)if(!borrow(c))break;
   // A high grounded view of real authored construction can otherwise lose
   // ordinary adjacent land behind the existing dense upper shortlist. First
   // preserve the authored-pair overflow policy above. Never retire an occupied
   // upper section, physical/body owner, or increase the 25+3 allocation.
   // Borrow only for stock nearby ground already eligible in the legacy window;
   // exclude every authored/edited ground owner and every pending pair so no
   // unrelated layout or authored pair is displaced by ordinary terrain.
   const allAuthored=constructionAtSurface(world);
   if(!overflow.length&&visibleHighPairs&&allAuthored&&tail.length>=2&&tail.some(c=>physical(c)&&!outside(planes,upperBounds(c)))){
    const pendingPairs=new Set(tail.map(c=>runtimeMeshKey(c.cx,c.cz,0)));
    for(const c of ground){const k=runtimeMeshKey(c.cx,c.cz,0);if(keys.has(k)||pendingPairs.has(k)||allAuthored(c)||Math.max(Math.abs(c.cx-cx),Math.abs(c.cz-cz))!==2||!tail.some(pair=>Math.max(Math.abs(pair.cx-c.cx),Math.abs(pair.cz-c.cz))<=2)||outside(planes,upperBounds(c)))continue;if(!borrow(c))break;}
   }
  }
 }
 if(stockSelectionEvidence)baseOwners=chosen.map(c=>runtimeMeshKey(c.cx,c.cz,c.section));
 if((moreSurfaceOwners||visibleHighPairs)&&active===0&&chosen.length===25){
  const occupied=constructionAtSurface(world,visibleHighPairs,visibleHighPairs);
  if(occupied)for(const c of ground){
   if(chosen.length>=28)break;
   const k=runtimeMeshKey(c.cx,c.cz,0),above=runtimeMeshKey(c.cx,c.cz,1);
   if(!keys.has(k)&&occupied(c)&&keys.has(above)&&upperOccupancy(world,above,{natural:false})&&(!visibleHighPairs||(!outside(planes,upperBounds(c))&&!outside(planes,upperBounds({...c,section:1}))))){chosen.push(c);keys.add(k);if(stockSelectionEvidence)pairedExtras.push({ground:k,above,authoredGround:true,authoredUpper:true});}
  }
 }
 // Keep the stock initial allocation. The stationary exchange below needs
 // actual uploaded bounds and water state before retiring any ground owner.
 if(groundCandidates&&planes&&active===0&&!natural&&chosen.length>=25){
  for(const c of ground){
   if(Math.max(Math.abs(c.cx-cx),Math.abs(c.cz-cz))<=1)continue;
   const key=runtimeMeshKey(c.cx,c.cz,0);
   const [x,z]=[16*c.cx,16*c.cz],{minY,maxY}=runtimeSectionBounds(0);
   groundCandidates.push({...c,key,bounds:[x,minY,z,x+16,maxY+1,z+16],
    padded:[x-1,minY-1,z-1,x+17,maxY+2,z+17]});
  }
  if(groundCandidates.every(c=>keys.has(c.key)))groundCandidates.length=0;
 }
 return finish(chosen);
}

function upperBounds(c){
 const {minY,maxY}=runtimeSectionBounds(c.section),x=16*c.cx,z=16*c.cz;
 return [x,minY,z,x+16,maxY+1,z+16];
}

// Called only on the existing sparse shortlist. Views outside the current
// frustum, natural-only owners, moving/airborne players and the hard cap
// cannot demand a refresh. Caller records a signature per streaming center.
export function surfaceVisiblePrioritySignature(candidates,planes,player,wanted,capacity){
 if(!planes||player.onGround!==true||runtimeSectionForY(player.feet)!==0||player.feet<16||
    Math.hypot(player.vX??0,player.vZ??0)>.001||capacity>=SURFACE_CONSTRUCTION_GPU_OWNERS)return '';
 return candidates.filter(c=>c.section<=2&&!c.required&&c.occupied&&!wanted.has(c.key)&&!outside(planes,c.bounds)).map(c=>c.key).sort().join(';');
}

// Only lend a slot when the entire section (with hysteresis) AND all uploaded
// geometry are out of view. Unknown bounds protect that owner.
export function surfaceTurnExchange(candidates,planes,player,chunks){
 if(!planes||!player.onGround||Math.hypot(player.vX,player.vZ)>.001)return null;
 const next=candidates.find(c=>!chunks.has(c.key)&&!outside(planes,c.bounds));
 if(!next)return null;
 for(let i=candidates.length-1;i>=0;i--){
  const c=candidates[i],gpu=chunks.get(c.key);
  if(!gpu||!outside(planes,c.padded))continue;
  if((gpu.count||gpu.styledOpaque)&&!outside(planes,gpu.visualBounds)||
     gpu.waterCount&&!outside(planes,gpu.waterVisualBounds)||
     gpu.packedOpaque&&!outside(planes,gpu.packedOpaque.bounds)||
     gpu.instancedRoof&&!outside(planes,gpu.instancedRoof.bounds))continue;
  return {retire:c.key,next};
 }
 return null;
}


/** Borrow one existing ground slot for exact authored geometry in the stock view. */
/** Once a grounded player enters a real authored surface owner, request one
 * bounded replan for visible missing physical ground, not on every frame.
 * The caller deduplicates these exact keys by streaming center. */
export function surfaceGroundPrioritySignature(world,candidates,planes,player,wanted){
 if(!candidates.length||!planes||player.onGround!==true||player.feet<3||runtimeSectionForY(player.feet)!==0)return '';
 const physical=constructionAtSurface(world,true),cx=Math.floor(player.x/16),cz=Math.floor(player.z/16);
 if(!physical?.({cx,cz}))return '';
 return candidates.filter(c=>!wanted.has(c.key)&&physical(c)&&!outside(planes,c.bounds)).map(c=>'ground:'+c.key).sort().join(';');
}
export function surfaceGroundTurnExchange(world,candidates,planes,player,chunks,wanted){
 if(!candidates.length||!planes||player.onGround!==true||player.feet<3||runtimeSectionForY(player.feet)!==0||
    ![player.vX,player.vZ].every(Number.isFinite)||Math.hypot(player.vX,player.vZ)>.001)return null;
 const authored=constructionAtSurface(world),physical=constructionAtSurface(world,true);
 if(!authored||!physical)return null;
 const inner=c=>Math.max(Math.abs(c.cx-Math.floor(player.x/16)),Math.abs(c.cz-Math.floor(player.z/16)))<=1;
 const next=candidates.find(c=>!inner(c)&&!wanted.has(c.key)&&!chunks.has(c.key)&&
    !outside(planes,c.bounds)&&physical(c));
 if(!next)return null;
 for(let i=candidates.length-1;i>=0;i--){
  const c=candidates[i],gpu=chunks.get(c.key);
  if(!gpu||!wanted.has(c.key)||inner(c)||authored(c)||!outside(planes,c.padded)||
     gpu.waterCount!==0||gpu.water?.count>0)continue;
  if((gpu.count||gpu.styledOpaque)&&!outside(planes,gpu.visualBounds)||
     gpu.packedOpaque&&!outside(planes,gpu.packedOpaque.bounds)||
     gpu.instancedRoof&&!outside(planes,gpu.instancedRoof.bounds))continue;
  return {retire:c.key,next};
 }
 return null;
}


// The same exact stock ground-slot donor policy is used for ordinary natural
// first hits, after the authored aperture demand has completed. No paired
// extras may be altered by the local exchange path in this revision.
export function surfaceNaturalGroundTurnExchange(world,planes,camera,player,chunks,wanted,demand){
 if(!planes||!camera||!demand||runtimeSectionForY(player.feet)!==0)return null;
 const ground=constructionAtSurface(world),base=world.base??world,body=new Set((physicalBodyRegions(player)??[]).map(r=>r.key));
 const authored=ground&&((c)=>{if(ground(c))return true;for(let n=1;n<=UPPER_SECTION_COUNT;n++){const k=runtimeMeshKey(c.cx,c.cz,n);if(upperOccupancy(world,k,{natural:false})||base.surfaceApproachUpperOccupied?.(k)===true||base.surfaceFrostboundCrownOccupied?.(k)===true)return true;}return false;});
 const donor=chooseNearNaturalDonor({world,player,planes,chunks,wanted,body,authored,outside,sectionBounds:runtimeSectionBounds});
 if(!donor)return null;const next=demand.next(world,player,camera,wanted);if(!next||outside(planes,upperBounds(next)))return null;
 demand.committed();return {retire:donor.key,next};
}
// A true aperture can expose a paired authored column just outside the legacy
// two-ring surface window. Only exact ray-proven ring3 pairs may borrow two
// already resident, dry, unmodified, entirely out-of-frustum outer ground slots.
export function surfaceAperturePairExchange(world,planes,player,chunks,wanted,pair,upperCapacity=UPPER_GPU_OWNERS){
 if(!planes||!player?.onGround||![player.feet,player.x,player.z,player.vX,player.vZ].every(Number.isFinite)||player.feet<3||player.feet>=16||Math.hypot(player.vX,player.vZ)>.001||!(wanted instanceof Set)||wanted.size!==25||!(chunks instanceof Map)||!Array.isArray(pair)||![1,2].includes(pair.length)||!Number.isInteger(upperCapacity)||upperCapacity<UPPER_GPU_OWNERS||upperCapacity>SURFACE_CONSTRUCTION_GPU_OWNERS)return null;
 const cx=Math.floor(player.x/16),cz=Math.floor(player.z/16),ring=c=>Math.max(Math.abs(c.cx-cx),Math.abs(c.cz-cz)),base=world.base??world,authored=constructionAtSurface(world);
 const single=pair.length===1; if(!authored||pair[0].section!==0||(!single&&(pair[1].section!==1||pair[0].cx!==pair[1].cx||pair[0].cz!==pair[1].cz))||pair.some(c=>ring(c)!==3||c.key!==runtimeMeshKey(c.cx,c.cz,c.section)||wanted.has(c.key)||chunks.has(c.key)||outside(planes,upperBounds(c))||!Array.isArray(c.at)||c.at.length!==3||!world.manual14Layer?.get?.(c.at)?.shape?.collisionBoxes?.length||runtimeSectionForY(c.at[1])!==c.section||Math.floor(c.at[0]/16)!==c.cx||Math.floor(c.at[2]/16)!==c.cz))return null;
  if(!authored(pair[0])||!single&&(!upperOccupancy(world,pair[1].key,{natural:false})||[...wanted].filter(k=>k.startsWith('sky:')).length>=upperCapacity))return null;
 if(single){const a=pair[0],h=a.confirmed;if(!Array.isArray(h)||h.length!==2||h.some(v=>v.key!==a.key||v.section!==0||v.cx!==a.cx||v.cz!==a.cz||!Array.isArray(v.at)||v.at.length!==3||!v.at.every(Number.isSafeInteger)||runtimeSectionForY(v.at[1])!==0||Math.floor(v.at[0]/16)!==a.cx||Math.floor(v.at[2]/16)!==a.cz||!world.manual14Layer?.get?.(v.at)?.shape?.collisionBoxes?.length||!Array.isArray(v.ray)||v.ray.length!==2||!v.ray.every(Number.isFinite)||!Number.isFinite(v.distance)||v.distance<=0||v.distance>56)||h[0].at.every((v,i)=>v===h[1].at[i])||h[0].ray.every((v,i)=>v===h[1].ray[i]))return null;}
 const protectedBody=new Set(physicalBodyRegions(player).map(c=>c.key)),isOutside=b=>Array.isArray(b)&&b.length===6&&b.every(Number.isFinite)&&outside(planes,b),donors=[];
 for(const [key,gpu] of chunks){if(!wanted.has(key)||gpu.section!==0||protectedBody.has(key)||!/^[-]?\d+,[-]?\d+$/.test(key)||!Number.isInteger(gpu.count)||gpu.count<0||gpu.waterCount!==0||gpu.water?.count>0||gpu.indexedWater||gpu.waterIndexCount>0)continue;
  const [x,z]=key.split(',').map(Number),c={cx:x,cz:z,section:0},b=upperBounds(c);if(ring(c)!==2||authored(c)||!isOutside([b[0]-1,b[1]-1,b[2]-1,b[3]+1,b[4]+1,b[5]+1]))continue;
  if(Array.from({length:UPPER_SECTION_COUNT},(_,i)=>runtimeMeshKey(x,z,i+1)).some(k=>upperOccupancy(world,k,{natural:false})||base.surfaceApproachUpperOccupied?.(k)===true||base.surfaceFrostboundCrownOccupied?.(k)===true))continue;
  if((gpu.count||gpu.styledOpaque)&&!isOutside(gpu.visualBounds)||gpu.packedOpaque&&!isOutside(gpu.packedOpaque.bounds)||gpu.instancedRoof&&!isOutside(gpu.instancedRoof.bounds)||gpu.brickRoof&&!isOutside(gpu.brickRoof.bounds))continue;
  donors.push({key,distance:(x-cx)**2+(z-cz)**2});
 }
 donors.sort((a,b)=>b.distance-a.distance||a.key.localeCompare(b.key));if(donors.length<pair.length)return null;
 return pair.map((next,i)=>({retire:donors[i].key,next}));
}
// Change only the order of already wanted, retry-ready work. An upper/ground
// pair can finish near visible construction before unrelated outer land once
// its own nonempty authored ground is already resident. Otherwise unknown,
// visible, authored, body, inner and wet owners remain ahead of a roof.
export function pickVisibleAuthoredUpperQueue(world,queue,planes,player,wanted,body,ready,residents,camera){
 const first=queue.find(([key])=>ready(key));
 if(!first||first[1][2]!==0||!queue.some(([,at])=>at[2]>0)||!planes||player.onGround!==true||runtimeSectionForY(player.feet)!==0||
    ![player.x,player.z,player.vX,player.vZ].every(Number.isFinite)||Math.hypot(player.vX,player.vZ)>.001||
    typeof world.pack2WaterSectionEntries!=='function'||typeof world.base?.environmentOasisWaterEntries!=='function')return first;
 const authored=constructionAtSurface(world);
 if(!authored)return first;
 const cx=Math.floor(player.x/16),cz=Math.floor(player.z/16);
 let yielded=false,requiresReadyPair=false;
 for(const item of queue){
  const [key,[x,z,section]]=item;
  if(!ready(key))continue;
  if(!wanted.has(key)||body.has(key))return first;
  const owner={cx:x,cz:z,section},bounds=upperBounds(owner);
  if(section>0){
   if(!yielded)return first;
   const physical=world.pack3Runtime?.upperOccupied?.(key)===true||
     world.manual14Layer?.upperOccupied?.(key)===true||world.pack5Layer?.upperOccupied?.(key)===true;
   if(!physical||outside(planes,bounds))return first;
   if(requiresReadyPair){
    // Reorder, never resize, admit or evict: only the first upper section
    // within the protected near ring, on top of a completed authored ground
    // owner. A dirty/pending, empty, unknown or unrelated ground is not proof.
    const ground=runtimeMeshKey(x,z,0),pair=residents?.get?.(ground);
    // Large absolute coordinates require a conservative draw frustum. For a
    // novel queue priority, prove forward support in eye-relative coordinates,
    // so a camera turn away cannot consume the fast path on tolerance alone.
    const eye=camera?.eye,forward=camera?.forward;
    if(!Array.isArray(eye)||eye.length!==3||!eye.every(Number.isFinite)||
       !Array.isArray(forward)||forward.length!==3||!forward.every(Number.isFinite)||
       Math.abs(Math.hypot(...forward)-1)>.001||
       forward.reduce((n,v,i)=>n+v*(bounds[i+(v>=0?3:0)]-eye[i]),0)<=.05)return first;
    if(section!==1||Math.max(Math.abs(x-cx),Math.abs(z-cz))>1||
       !wanted.has(ground)||queue.some(([k])=>k===ground)||!authored({cx:x,cz:z,section:0})||
       !pair||pair.section!==0||pair.x!==x||pair.z!==z||
       !(pair.count>0||pair.styledOpaque?.bytes>0||pair.packedOpaque?.bytes>0||pair.instancedRoof?.bytes>0||pair.brickRoof?.bytes>0))return first;
   }
   return item;
  }
  const inner=Math.max(Math.abs(x-cx),Math.abs(z-cz))<=1;
  if(section!==0||inner||authored(owner))return first;
  if(!outside(planes,bounds.map((n,i)=>n+(i<3?-1:1)))){
   if(!(residents instanceof Map))return first;
   requiresReadyPair=true;
  }
  // Read the same source bucket the real Pack2 water mesh consumes. If
  // the API is absent or yields an unrecognized entry, don't lend priority.
  const water=world.pack2WaterSectionEntries(x,z,section);
  if(!water?.[Symbol.iterator]||![...water].every(row=>Array.isArray(row)&&row[1]&&Number.isInteger(row[1].id)&&row[1].id!==76))return first;
  yielded=true;
 }
 return first;
}



