import { BLOCK, worldKey } from '../voxel.mjs';
import { WORLD_MAX_Y } from '../depth.mjs';
import { PHYSICAL_MAX_Y } from '../world-height.mjs';
import { discoverProceduralSettlementSite,readSettlementPlotBearing,settlementRegionAt,settlementRegionContains,settlementBiomeAt } from './site-discovery.mjs';
import { inspectPrestigeSnowBearing,planSnowTreeClearance } from './prestige-snow-bearing.mjs';
import { generatedTreeClearanceView } from './prestige-generated-trees.mjs';
import { inspectSettlementSnowDetail } from './terrain-preparation-protection.mjs';
import { planPrestigeBearingGap,prestigeBearingGapView } from './prestige-bearing-gap.mjs';

import { prepareSnowCityHill } from './snow-city-hill-preview.mjs';

const lanes=new WeakMap(),hillRoads=new WeakSet();
const fail=(reason,at)=>({ok:false,reason,at});
const numbers=(value,count)=>Array.isArray(value)&&value.length===count&&value.every(Number.isSafeInteger);

export function inspectSnowCityServiceBearing(world,site,{origin,dimensions,setbacks}={},hill){
 const region=settlementRegionAt(site?.center?.[0],site?.center?.[2]);
 if(!region||site.classification!=='city'||site.biome!=='snow'||world.base.authoredTerrain||
   world.base.edits.size||world.edits.size||world.pack2Cells.size||world.manual14Layer?.size()!==0||
   world.pack3Runtime?.size()!==0||world.pack5Layer?.snapshot().entries.length!==0||
   !numbers(origin,2)||!numbers(dimensions,2)||dimensions.some(v=>v<1||v>48)||
   !Number.isSafeInteger(setbacks)||setbacks<0||setbacks>2||
   JSON.stringify(discoverProceduralSettlementSite(world,region.regionX,region.regionZ))!==JSON.stringify(site))
   return fail('not-authentic-pristine-snow-city');
 const [x,z]=origin,[width,depth]=dimensions, water=new Map();
 function reservedAt(a,_y,c){
   if(hill&&hill.reservedAt?.(a,_y,c)!==false||!settlementRegionContains(region.regionX,region.regionZ,a,c)||settlementBiomeAt(a,c,world.seed)!=='snow')return true;
   for(let x=a-1;x<=a+1;x++)for(let z=c-1;z<=c+1;z++){
     const key=[x,z].join(',');
     if(!water.has(key)){
       let wet=false;
       for(let y=-12;y<=PHYSICAL_MAX_Y;y++){
         const id=world.get(x,y,z);
         if(!Number.isSafeInteger(id)||id===76||world.getPack2State?.(x,y,z)?.id===76){wet=true;break;}
       }
       water.set(key,wet);
     }
     if(water.get(key))return true;
   }
   return false;
 }
 const unverified=[],probes=[];
 for(let b=z-setbacks;b<z+depth+setbacks;b++)for(let a=x-setbacks;a<x+width+setbacks;a++){
   if(reservedAt(a,0,b))return fail('snow-city-protected-boundary-or-water',[a,b]);
   const verified=readSettlementPlotBearing(world,a,b,'snow');
   if(verified?.water)return fail('snow-city-protected-water',[a,b]);
   if(verified)continue;
   let y=WORLD_MAX_Y;while(y>=0&&world.get(a,y,b)===BLOCK.AIR)y--;
   // The full source inspection, not just a material code, grants a cut.
   const row=inspectPrestigeSnowBearing(world,site,a,b,{reservedAt,cutAt:[a,y,b],cityService:true});
   if(row.ok)probes.push(row.probe);
   unverified.push([a,b]);
 }
 const trees=probes.length?planSnowTreeClearance(world,site,{probes,reservedAt,cityService:true}):{ok:true,groups:[],cells:[]};
 if(!trees.ok)return trees;
 const treeView=generatedTreeClearanceView(world,trees.cells), details=[], fills=[];
 // The first pass can prove a full tree but leave a native ground ornament
 // hidden under its canopy. Revisit only those original blocking columns.
 // The projected AIR is limited to the exact source-owned tree cells; the
 // underlying generator still has to prove the detail (not just its ID).
 for(const [a,b] of unverified){
   if(readSettlementPlotBearing(treeView,a,b,'snow'))continue;
   let y=WORLD_MAX_Y;while(y>=0&&treeView.get(a,y,b)===BLOCK.AIR)y--;
   if(y<0)continue;
   const detail=inspectSettlementSnowDetail(treeView,[a,y,b],treeView.get(a,y,b),{reservedAt});
   if(detail.ok)details.push({at:[a,y,b],material:detail.material});
 }
 const cuts=[...trees.cells,...details];
 const clearView=details.length?generatedTreeClearanceView(world,cuts):treeView;
 for(const [a,b] of unverified){
   if(readSettlementPlotBearing(clearView,a,b,'snow'))continue;
   const gap=planPrestigeBearingGap(world,site,a,b,{reservedAt,view:clearView});
   if(!gap.ok)return fail(gap.reason,gap.at??[a,b]);
   fills.push(...gap.fills);
 }
 const cells=cuts.map(({at,material})=>[...at,material]);
 const fillCells=fills.map(({at,material,fill})=>[...at,material,fill]);
 const shape={origin:origin.slice(),dimensions:dimensions.slice(),setbacks};
 let view=prestigeBearingGapView(clearView,fills),hillCells,approach;
 if(hill){
   const grade=prepareSnowCityHill(world,site,shape,view,{...hill,reservedAt,clearedDetail:new Map(cuts.map(({at,material})=>[worldKey(...at),material]))});
   if(!grade.ok)return grade;
   cells.push(...grade.cuts.map(({at,material})=>[...at,material]));
   hillCells=grade.fills.map(({at,material,fill})=>[...at,material,fill]);
   view=grade.view;approach=grade.approach;
 }
 const receipt={shape,site:site.id,generator:world.base.generationProfile.generator,cells,fillCells,...(hill&&{hillCells,approach,padY:hill.padY,beforeSha256:hill.beforeSha256})};
 const result={ok:true,receipt,view};
 lanes.set(result,{world,bytes:JSON.stringify(receipt)});
 return result;
}
// Only independently reverified detached owners can apply a receipt. Never
// dereference the caller's projected view for writes.
export function verifySnowCityServiceBearing(world,site,expected,hill){
 const fresh=inspectSnowCityServiceBearing(world,site,expected?.shape,hill);
 return fresh.ok&&lanes.get(fresh)?.world===world&&JSON.stringify(fresh.receipt)===JSON.stringify(expected)?fresh.receipt:null;
}

/** Read only the exact bytes of the hill just staged by this detached owner.
 * All unowned edits and independent protection readers remain visible. */
export function bindSnowCityHillRoad(proof,stage){
 const bound=lanes.get(proof),source=bound?.world,r=proof?.receipt;
 if(!source||bound.bytes!==JSON.stringify(r)||!r?.hillCells?.length||!stage?.staged||stage.road||!Array.isArray(stage.plots)||stage.plots.length!==1||
    stage.plots[0].origin[1]!==r.padY+1||stage.plots[0].origin[0]!==r.shape.origin[0]||stage.plots[0].origin[2]!==r.shape.origin[1]||
    stage.before?.base?.[0]!==JSON.stringify(source.save()))return null;
 const removed=new Map(r.cells.map(([x,y,z])=>[worldKey(x,y,z),BLOCK.AIR]));
 const exact=new Map([...removed,...[...r.fillCells,...r.hillCells].map(([x,y,z,,fill])=>[worldKey(x,y,z),fill])]);
 const staged=stage.staged.base[0],checked=new WeakMap();
 const read=(world,x,z)=>{
  if(world.seed!==source.seed||world.base?.generationProfile?.generator!==r.generator)return null;
  if(!checked.has(world)){
   if(JSON.stringify(world.save())!==staged)return null;
   const base=world.base, edits=Object.freeze({has:k=>base.edits.has(k)&&!(exact.has(k)&&exact.get(k)===base.edits.get(k))});
   const baseView=new Proxy({}, {get(_,k){const v=k==='edits'?edits:Reflect.get(base,k,base);return typeof v==='function'?v.bind(base):v;}});
   checked.set(world,new Proxy({}, {get(_,k){const v=k==='base'?baseView:Reflect.get(world,k,world);return typeof v==='function'?v.bind(world):v;}}));
  }
  return readSettlementPlotBearing(checked.get(world),x,z,'snow');
 };
 hillRoads.add(read);return read;
}
export const readSnowCityHillRoad=(proof,world,x,z)=>hillRoads.has(proof)?proof(world,x,z):null;
