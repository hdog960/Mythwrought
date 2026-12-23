// Initial empty Village fallback. Only read the verified construction image.
// No storage writes, approval, materialized building or stage.
import { inspectInitialSnowCover, snowCoverMaterial } from './initial-prestige-snow-cover.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';
import { isCandidateGeologyMaterial } from '../../src/living-underworld/protected-entrance-envelope.mjs';
import { mountainV8Material } from '../../src/manual-biomes/mountain-v8-materials.mjs';
import { planPrestigeHillBrush } from '../../src/civilization/prestige-hill-brush.mjs';
import { planPrestigeHillRoute } from '../../src/civilization/prestige-hill-route.mjs';
import { maxApproachCells } from './prestige-frontage-detour.mjs';
import { inspectTerrainPreparationCell } from '../../src/civilization/terrain-preparation-protection.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { draftVillagePlacementStorage } from '../../src/civilization/placement-save-repair.mjs';
import { prepareHillsideReceiver } from '../../src/civilization/settlement-hillside.mjs';
import { readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { prepareCityRoad, prepareTownRoad, prepareVillageRoad } from '../../src/civilization/village-road.mjs';
import { inspectWalkableSettlementEntrance, verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';
import { endpointConflict, pavingProtection } from '../../src/civilization/prestige-road-detour.mjs';
import { orientPrestigeContract } from './prestige-turn.mjs';

// Same distinction as openPrestigeHillComposed. The stock brush clips a
// positively protected fringe column, never a platform or an unknown read.
const protectedReasons=new Set(['reserved','generated-cave','authored-cave','underworld-route','district-feature',
  'legacy-landmark','settlement-protection','saved-edit','pack2-cell','pack2-state','authored-terrain','manual14-cell',
  'pack3-cell','pack5-cell','manual14-bearing','pack5-bearing','dungeon-construction']);
const initialHillReviews=new WeakMap();
export function readInitialHillReview(proposal,world,storageBefore) {
  const record=initialHillReviews.get(proposal);
  return record?.world===world&&record.current()&&same(record.before,storageBefore)&&
    JSON.stringify(proposal)===record.bytes?{current:record.current,reservedAt:record.reservedAt,
      inputApproach:JSON.parse(record.approachBytes)}:null;
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const fail=(reason,at,detail)=>({ok:false,reason,at,detail});
const key=at=>at.join(',');
function overlay(world, additions, paving=new Map(), before) {
  // Expose only stock read ports to the physical and placement checks.
  const view={base:world.base,seed:world.seed,edits:world.edits,pack2Cells:world.pack2Cells,
    get:(...at)=>paving.get(key(at))?.id??additions.get(key(at))??world.get(...at),
    getPack2State:(...at)=>paving.get(key(at))??world.getPack2State(...at)};
  for(const k of ['rotationAt','ownsForgottenDepthsConstructionCell','stagedNonblockCollision'])
    if(typeof world[k]==='function')view[k]=world[k].bind(world);
  view.forgottenDepthsSource=world.forgottenDepthsSource;
  if(before) {
    // The protected-cell inspector binds Manual 1–4 to its exact world.
    // Open the verified empty banks on this view. No borrowed owner or writer.
    const {getItem}=draftVillagePlacementStorage(world.seed,before);
    const deny=()=>{throw Error('read-only hill projection');};
    mountSettlementConstruction(view,{getItem,setItem:deny,removeItem:deny},{includePack3:true,allowCompactPack1:true});
  } else {
    for(const k of ['manual14Layer','manual14Collision','pack3Runtime','pack5Layer','pack5Collision'])
      Object.defineProperty(view,k,{get:()=>world[k]});
  }
  return Object.freeze(view);
}

export function previewInitialHill({world,site,source,contract,catalog,blueprint,before,beforeSha256,pose,lane,ways=[],reservedAt,current}) {
  const [x,y,z]=pose.origin,h=contract.dimensions[1],{w,d,inset,authored,column}=orientPrestigeContract(contract,pose.turns);
  const scope={site:site.id,seed:world.seed,generator:world.base.generationProfile.generator,beforeSha256};
  const footprint={min:[x,z],max:[x+w,z+d]}, padY=y-1;
  if (!current() || lane && !verifyPavedVillageConnections(world,[lane]).ok) return fail('blocked-natural-lane');
  // The caller protects the surface to physical ceiling. Include the entire
  // ten-cell support range and the neighboring cells below Y0 as well.
  const wet=new Map();
  const blocked=(a,b,c)=>{
    if(reservedAt(a,b,c)!==false)return true;
    for(let i=a-1;i<=a+1;i++)for(let j=c-1;j<=c+1;j++) {
      const k=i+','+j;
      if(!wet.has(k)) {
        let water=false;
        for(let v=padY-11;v<0;v++){
          const id=world.get(i,v,j);
          if(!Number.isSafeInteger(id)||id===76||world.getPack2State(i,v,j)?.id===76){water=true;break;}
        }
        wet.set(k,water);
      }
      if(wet.get(k))return true;
    }
    return false;
  };
  const inspect=(at,action)=>inspectTerrainPreparationCell(world,at,action,{reservedAt:blocked});
  let cover;
  const readCell=(a,b,c)=>{
    const id=world.get(a,b,c);
    if(id===76 || world.getPack2State(a,b,c)?.id===76)return {id:76,kind:'water'};
    if(blocked(a,b,c))return {id,kind:'protected'};
    if(cover?.removed.has(key([a,b,c])))return {id:BLOCK.AIR,kind:'empty'};
    if(id===BLOCK.AIR)return {id,kind:'empty'};
    const rock=isCandidateGeologyMaterial(id)||mountainV8Material(id)?.terrain===true;
    return {id,kind:rock&&collides(world,a+.5,b+.99,c+.5)?'solid':'protected'};
  };
  const plan=()=>planPrestigeHillBrush({scope,biome:site.biome,footprint,padY,clearHeight:h,
    readCell,current,inspectFill(a,b,c) {
      const v=inspect([a,b,c],'fill');
      if(v.ok && v.material===BLOCK.AIR)return 'clear';
      return protectedReasons.has(v.reason)?'protected':'unverified';
    }});
  let brush=plan();
  if(site.biome==='snow' && brush.reason==='protrusion' && brush.at &&
     snowCoverMaterial(world.get(...brush.at)) && !blocked(...brush.at)){
    cover=inspectInitialSnowCover({world,site,before,footprint,padY,clearHeight:h,reservedAt:blocked,current});
    if(!cover.ok)return fail('snow-cover-refused',brush.at,cover);
    brush=plan();
  }
  if(!brush.ok){
    let detail;
    if (brush.at) {
      const id=world.get(...brush.at);
      detail={id,blocked:blocked(...brush.at)};
      if(['unverified-fill','protected-fill'].includes(brush.reason))detail.obstruction=inspect(brush.at,'fill');
      if(brush.reason==='protrusion')detail.inspection=inspect(brush.at,id===BLOCK.AIR?'fill':'cut');
    }
    return {...fail(brush.reason,brush.at,detail),snowCover:cover?.record};
  }
  if(!brush.edits.length)return fail('empty-hill');
  const additions=new Map(cover?.removed);
  if(additions.size+brush.edits.length>brush.work.maxEdits)return fail('local-edit-budget');
  for(const e of brush.edits){
    if(additions.has(key(e.at))||world.get(...e.at)!==BLOCK.AIR)return fail('not-original-air',e.at);
    additions.set(key(e.at),e.state.id);
  }
  if(!before||world.manual14Layer?.world!==world||world.manual14Layer.size()!==0||
     world.pack3Runtime.size()!==0||world.pack5Layer.snapshot().entries.length!==0)
    return fail('nonempty-or-unverified-owners');
  const grade=overlay(world,additions,undefined,before);
  const bearing=(a,c)=>readSettlementPlotBearing(grade,a,c,site.biome);
  // Only the original natural socket may terminate the new road. Derive the
  // whole graded course from collision, with no reserved or inferred points.
  let found=lane?followLane():fail('no-way-off-the-pad');
  // The finished slope can be too steep to walk straight down. The same pad may still meet level ground along its edge.
  for(let i=0;!found.ok&&i<ways.length;i++) {
    const next=leavePad(ways[i]);
    if(next.ok||!lane)found=next;
  }
  if(!found.ok)return found;
  const {path,head,detour}=found;
  const route=detour?.stockRoute?.route.map(at=>[...at])??path.slice(head-1);
  const road=detour?.stockRoute?{cells:detour.stockRoute.paving,isCurrent:current}:(site.classification==='city'?prepareCityRoad:site.classification==='town'?prepareTownRoad:prepareVillageRoad)(grade,{site,routes:[route],retainNaturalApproaches:true,
    reserved:(a,c)=>{const b=bearing(a,c);return !b||b.water||blocked(a,b.topY,c);}});
  if(!road?.cells.length||!road.isCurrent())return fail('hill-paving-refused',route);
  // The stock hill route paves only air that this pad itself fills. Every other road stays on original ground.
  for(const cell of detour?.stockRoute?[]:road.cells){
    if(world.get(...cell.at)!==cell.prior||blocked(...cell.at)||pavingProtection(world,cell.at))
      return fail('not-original-paving-ground',cell.at);
  }
  const paving=new Map(road.cells.map(e=>[key(e.at),e.state]));
  const paved=overlay(world,additions,paving);
  const course=detour?.stockRoute?[...path.slice(0,head-1),...route,...detour.beyond.slice(1)]:path;
  if(!verifyPavedVillageConnections(paved,[course]).ok)return fail('blocked-paved-grade',course);
  const inputApproach=path.slice(0,head);
  const fit=prepareHillsideReceiver({world:grade,site,catalog,blueprint,canonicalId:source.canonicalId,
    pose,approach:inputApproach,reservedAt:blocked,deferredRoad:{route,cells:road.cells},prestige:true,preflight:true});
  // A paver on the pad's own fresh edge is not natural ground to the receiver. Accept exactly the stock route's pavers there.
  const ownPavers=detour?.stockRoute&&fit.inspection?.conflicts?.length>0&&fit.inspection.conflicts.every(c=>
    c.kind==='paving'&&c.reason==='protected-paving'&&c.protection==='unknown-natural-occupancy'&&
    same(c.at,c.observedAt)&&paving.has(key(c.at))&&additions.has(key(c.at)));
  if(!fit.ok&&!ownPavers)return fail(fit.reason,fit.at,fit.protection);
  const {entrance,terrain,readOnlyPath,recessLanding,derivedApproachFill,groundPlanComplete}=fit.inspection;
  if(!groundPlanComplete||terrain.cuts.length||terrain.foundation.length||derivedApproachFill?.length||
    !same(readOnlyPath,inputApproach))return fail('additional-terrain-required',pose.origin);
  const approach=[...inputApproach],preview=new Map(additions);
  // Project only exact full authored floor cells for the doorway walk. A
  // vacant recessed lip can use one protected stone above verified grade.
  // Each step in from the outer wall line is one authored column and its turned world column.
  const lip=Math.max(0,inset-1), doorway=step=>{const [a,b]=column(step);return [x+a,z+b];};
  for(let step=0;step<lip;step++) {
    const [u,v]=doorway(step), outer=bearing(u,v);
    if(!outer||outer.water || additions.has(key([u,outer.topY,v])) ||
       !same(readSettlementPlotBearing(world,u,v,site.biome),outer) ||
       (inset===3 && [...additions.keys()].some(k=>k.startsWith(u+',')&&k.endsWith(','+v))))
      return fail('changed-outer-tread',[u,v]);
    approach.unshift([u,outer.topY+1,v]);
  }
  for(let step=lip;step<=inset+1;step++) {
    const [u,v]=doorway(step),[a,b]=authored(step), at=[u,y,v],local=[a,0,b],feet=[a,1,b];
    const floor=blueprint.placements.find(c=>same(c.at,local));
    if (floor) {
      if(!['foundation','floor'].includes(floor.role)||floor.occupancy?.kind!=='full-cell'||
        !['live:stone','live:wood'].includes(floor.asset)||!blueprint.walkable.some(q=>same(q,feet)))
        return fail('unsupported-authored-entry',at);
      preview.set(key(at),floor.asset==='live:stone'?BLOCK.STONE:BLOCK.WOOD);
    } else {
      if(step!==lip||![1,2,3].includes(inset)||recessLanding?.kind!=='one-block'||
         !same(recessLanding.rows,[{x:u,z:v,fromY:y,toYExclusive:y+1}])||!inspect(at,'fill').ok)
        return fail('unverified-recess',at);
      preview.set(key(at),BLOCK.STONE);
    }
    if(blueprint.placements.some(c=>c.at[0]===local[0]&&c.at[2]===local[2]&&[1,2].includes(c.at[1])))
      return fail('occupied-authored-entry',at);
  }
  if(inset>0){const [u,v]=doorway(lip);approach.unshift([u,y+1,v]);}
  const walk=inspectWalkableSettlementEntrance(overlay(world,preview,paving),
    {plan:{entrances:[entrance]},approaches:[approach]},entrance);
  if(!walk?.forward.ok||!walk.reverse.ok)return fail('hill-entrance-refused',approach);
  if(!current())return fail('stale-hill');
  const proposal={kind:'initial-prestige-hill-preview-v1',scope,source,pose,brush,snowCover:cover?.record,recessLanding,
    approach,road:{route,cells:road.cells},walk,checkedContacts:contract.foundations.length,
    ...(detour&&{detour:{kind:detour.stockRoute?'stock-hill-route':'natural-road',padCells:detour.edge,
      outlet:{kind:'natural-outlet',at:detour.outlet},beyond:detour.beyond}}),
    grantsAuthority:false,mounted:false};
  initialHillReviews.set(proposal,{world,current,before:structuredClone(before),bytes:JSON.stringify(proposal),
    approachBytes:JSON.stringify(inputApproach),reservedAt:blocked});
  return {ok:true,proposal};

  function followLane() {
    const path=[];
    for (const [a,,c] of lane) {
      const b=bearing(a,c);
      if(!b||b.water)return fail('missing-graded-bearing',[a,c]);
      const point=[a,b.topY+1,c];
      const conflict=endpointConflict(world,site,point,false,blocked);
      if(conflict)return fail(conflict.reason,conflict.at);
      path.push(point);
    }
    if(!same(path.at(-1),lane.at(-1))||additions.has(key([path.at(-1)[0],path.at(-1)[1]-1,path.at(-1)[2]])))
      return fail('hill-covers-outlet',lane.at(-1));
    if(!verifyPavedVillageConnections(grade,[path]).ok)return fail('blocked-graded-lane',path);
    return {ok:true,path,head:3};
  }

  // Follow one way out on the finished pad. Its edge cells must stand on the pad, and every later cell must still be the
  // original dry ground. Up to five cells are the unpaved approach. A longer raised edge is drawn and walked by stock.
  function leavePad({edge,path:cells}) {
    for(const [i,at] of cells.entries()) {
      const [a,feet,c]=at,b=bearing(a,c);
      if(!b||b.water||b.topY!==feet-1||i>=edge&&!same(readSettlementPlotBearing(world,a,c,site.biome),b))return fail('changed-way-out',at);
      const conflict=endpointConflict(world,site,at,false,blocked);
      if(conflict)return fail(conflict.reason,conflict.at);
    }
    if(!verifyPavedVillageConnections(grade,[cells]).ok)return fail('blocked-graded-lane',cells);
    if(edge<=maxApproachCells)return {ok:true,path:cells,head:Math.max(3,edge),detour:{edge,outlet:cells.at(-1),beyond:cells.slice(edge)}};
    // The outlet is the first cell after the last raised one. It can be original ground on the pad's own edge.
    const raised=([a,feet,c])=>additions.has(key([a,feet-1,c]));
    const end=cells.findLastIndex(raised)+1,head=Math.min(maxApproachCells,end-1),beyond=cells.slice(end);
    if(head<3||!cells.slice(head,end).every(raised))return fail('pad-edge-is-original-ground',cells[end]);
    const start=cells[head-1],outlet=beyond[0],walked=new Set(cells.slice(0,head-1).map(([a,,c])=>a+','+c));
    const pad=new Set(brush.columns.filter(col=>col.zone==='platform').map(({xz})=>xz.join(',')));
    const stockRoute=planPrestigeHillRoute({before:world,world:grade,site,start,outlet:{at:outlet,kind:'natural-outlet'},isCurrent:current,
      reserved:(a,c)=>a>=x&&a<x+w&&c>=z&&c<z+d||walked.has(a+','+c)||blocked(a,padY,c),
      readOwnedSupport:(a,c)=>{const at=[a,padY,c],id=pad.has(a+','+c)?additions.get(key(at)):undefined;return id===undefined?null:{at,id,ring:0};},
      verifyEndpoint:(at,kind)=>same(at,kind==='door'?start:outlet)});
    return stockRoute.ok?{ok:true,path:cells,head,detour:{edge:end,outlet,beyond,stockRoute}}:fail(stockRoute.reason,outlet);
  }
}
