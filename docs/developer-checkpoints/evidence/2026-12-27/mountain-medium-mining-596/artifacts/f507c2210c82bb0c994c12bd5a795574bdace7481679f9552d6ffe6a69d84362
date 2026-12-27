import {BLOCK,worldKey} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as G} from '../environment-ground.mjs';
import {WORLD_MAX_Y} from '../depth.mjs';
import {Pack2LiveWorld} from '../pack2-world.mjs';
import {inspectSnowParcelDecoration} from './settlement-snow-decoration.mjs';
import {inspectSnowTreeSourceCell,inspectSettlementSnowDetail} from './terrain-preparation-protection.mjs';
import {generatedTreeClearanceView} from './prestige-generated-trees.mjs';
import {readSettlementPlotBearing,discoverProceduralSettlementSite,proceduralSettlementSites,settlementRegionAt,settlementRegionContains,settlementBiomeAt} from './site-discovery.mjs';
// Read only: authentic source tree groups intersecting an actual Snow bearing
// contact; the materializer must subsequently revalidate and apply exact roots.
export function inspectPrestigeSnowBearing(world,site,x,z,{reservedAt,cutAt,cityService=false}={}){
 const region=(site?.classification==='town'||cityService&&site?.classification==='city')&&settlementRegionAt(site.center?.[0],site.center?.[2]);
 const city=site?.classification==='city'&&region&&settlementRegionContains(region.regionX,region.regionZ,x,z)&&settlementBiomeAt(x,z,world.seed)==='snow'&&
   JSON.stringify(discoverProceduralSettlementSite(world,region.regionX,region.regionZ))===JSON.stringify(site);
 const town=site?.classification==='town'&&region&&settlementRegionContains(region.regionX,region.regionZ,x,z)&&settlementBiomeAt(x,z,world.seed)==='snow'&&[...proceduralSettlementSites(world,region.regionX,region.regionZ)].some(s=>JSON.stringify(s)===JSON.stringify(site));
 if(site?.biome!=='snow'||(site.classification!=='village'&&!city&&!town)||world.edits.size||world.pack2Cells.size||typeof reservedAt!=='function')return {ok:false,reason:'not-pristine-snow'};
 let probe,material;for(let y=WORLD_MAX_Y;y>=0;y--){const id=world.get(x,y,z);if(id===BLOCK.AIR)continue;if([BLOCK.WOOD,G.coldNeedles,G.snowyNeedles,369,370,371,372,G.aetherBark,271,273,274,281,283,306].includes(id)){probe=[x,y,z];material=id;}break;}
 if(cutAt){probe=cutAt;material=world.get(...cutAt);}
 if(!probe)return {ok:false,reason:'not-snow-tree'};
 const detail=[271,273,274,281,283,306,370].includes(material)?inspectSettlementSnowDetail(world,probe,material,{reservedAt}):null;
 if(detail?.ok){const cells=[{at:probe,material}],bearing=readSettlementPlotBearing(generatedTreeClearanceView(world,cells),x,z,'snow');if(cutAt||bearing&&!bearing.water)return {ok:true,probe,bearing,plan:{kind:'snow-tree-bearing-v1',groups:[{source:'frostbound-detail',tx:x,tz:z,root:detail.ground,cells:[[...probe,material]]}],cells}};}
 const natural=new Pack2LiveWorld(world.base),bounds={minX:x-17,maxX:x+18,minZ:z-17,maxZ:z+18};
 const footprint={seed:world.seed,generator:world.base.generationProfile.generator,biome:'snow',classification:site.classification,site:site.id,lots:[{min:[x,z],max:[x+1,z+1],approach:[]}],roads:[]};
 try{
   const source=inspectSnowParcelDecoration(natural,footprint,bounds,{reservedAt,knownEmptyOwners:['manual14','pack3','pack5'],...(city&&{citySite:site}),...(town&&{townSite:site})});
   const groups=source.candidates.filter(t=>t.cells.some(c=>c.slice(0,3).every((a,i)=>a===probe[i])));
   if(!groups.length)return {ok:false,reason:'unattributed-snow-needle',probe};
   const cells=new Map();let inspected=0;
   while(groups.length<=50){
     for(;inspected<groups.length;inspected++){const t=groups[inspected];
       if(t.source==='frostbound-detail')continue;
       for(const [a,b,c,id] of [t.root,...t.cells]){
         const at=[a,b,c],checked=inspectSnowTreeSourceCell(world,at,id,{reservedAt});
         if(!checked.ok)return checked;if(id===undefined)continue;
         const k=worldKey(...at),old=cells.get(k);if(old&&old.material!==id)return {ok:false,reason:'conflicting-snow-tree-ownership',at};
         cells.set(k,{at,material:id});
       }
       for(const other of source.candidates)if(!groups.includes(other)&&other.cells.some(([a,b,c])=>cells.has(worldKey(a,b,c))))groups.push(other);
     }
     const rows=[...cells.values()],view=generatedTreeClearanceView(world,rows),bearing=readSettlementPlotBearing(view,x,z,'snow');
     if(cutAt||bearing&&!bearing.water)return {ok:true,probe,bearing,plan:{kind:'snow-tree-bearing-v1',groups,cells:rows}};
     // A second tree or loose snow ornament can remain directly below the
     // first canopy. Prove that exact remaining top contact before proceeding.
     let remaining;for(let y=WORLD_MAX_Y;y>=0;y--){const id=view.get(x,y,z);if(id!==BLOCK.AIR){remaining={at:[x,y,z],id,below:view.get(x,y-1,z)};break;}}
     if(!remaining||bearing?.water)break;
     const additional=source.candidates.filter(t=>!groups.includes(t)&&t.cells.some(c=>c.slice(0,3).every((a,i)=>a===remaining.at[i])));
     if(additional.length){groups.push(...additional);continue;}
     const checked=inspectSettlementSnowDetail(world,remaining.at,remaining.id,{reservedAt});
     if(checked.ok){const a=remaining.at,k=worldKey(...a);if(cells.has(k))break;cells.set(k,{at:a,material:remaining.id});groups.push({source:'frostbound-detail',tx:x,tz:z,root:checked.ground,cells:[[...a,remaining.id]]});continue;}
     return {ok:false,reason:'snow-ground-still-unverified',probe,remaining};
   }
   return {ok:false,reason:'snow-ground-still-unverified',probe};
 }catch(e){return {ok:false,reason:e.message,probe};}
}

// Aggregate actual blocking contacts; never delete trees merely because a nearby
// column was scouted. Re-run fresh source inspection for each new contact group.
// A wide real footprint can have hundreds of authenticated contacts. Scale the
// group count with those contacts; the existing cell/edit and ownership limits remain.
export function planSnowTreeClearance(world,site,{probes,reservedAt,maxTrees=Math.min(500,Math.max(50,probes?.length??0)),maxCells=40960,cityService=false}={}){
 if(!Array.isArray(probes)||!probes.length||typeof reservedAt!=='function'||probes.some(p=>!Array.isArray(p)||p.length!==3||!p.every(Number.isSafeInteger)))return {ok:false,reason:'invalid-snow-tree-contacts'};
 const groups=new Map(),cells=new Map();
 // Read the accumulated, positively attributed cells. This view lives only
 // for this proof and reflects later groups without copying every canopy.
 const cleared=generatedTreeClearanceView(world,(x,y,z)=>cells.has(worldKey(x,y,z)));
 for(const at of probes){
  const key=worldKey(...at);if(cells.has(key)){
   // Shared canopy clearance is not proof that this column's lower detail is gone.
   const bearing=readSettlementPlotBearing(cleared,at[0],at[2],'snow');
   if(bearing&&!bearing.water)continue;
  }
  let result=inspectPrestigeSnowBearing(world,site,at[0],at[2],{reservedAt,cityService});
  if(!result.ok||!result.probe.every((v,i)=>v===at[i]))result=inspectPrestigeSnowBearing(world,site,at[0],at[2],{reservedAt,cutAt:at,cityService});
  if(!result.ok||!result.probe.every((v,i)=>v===at[i]))return {ok:false,reason:result.reason??'changed-snow-contact',at};
  for(const group of result.plan.groups){const id=group.source+':'+group.tx+','+group.tz;const old=groups.get(id);if(old&&JSON.stringify(old)!==JSON.stringify(group))return {ok:false,reason:'changed-snow-tree-group',at};groups.set(id,group);}
  for(const cell of result.plan.cells){const id=worldKey(...cell.at),old=cells.get(id);if(old&&old.material!==cell.material)return {ok:false,reason:'conflicting-snow-tree-ownership',at:cell.at};cells.set(id,cell);}
  if(groups.size>maxTrees||cells.size>maxCells)return {ok:false,reason:'snow-tree-clearance-budget'};
 }
 return {ok:true,groups:[...groups.values()].sort((a,b)=>a.source.localeCompare(b.source)||a.tx-b.tx||a.tz-b.tz),cells:[...cells.values()].sort((a,b)=>a.at[0]-b.at[0]||a.at[1]-b.at[1]||a.at[2]-b.at[2])};
}

export function createSnowTreeBearingReader(world,site,{reservedAt}={}){
 const cache=new Map(),metrics={reads:0,proofs:0,reused:0};
 return {metrics,read(x,z){metrics.reads++;const k=x+','+z;if(cache.has(k)){metrics.reused++;return cache.get(k);}metrics.proofs++;const result=inspectPrestigeSnowBearing(world,site,x,z,{reservedAt});cache.set(k,result);return result;}};
}
