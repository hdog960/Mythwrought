import {bindNamedFeatureFaceReservation} from './named-feature-face-reservation.mjs';
import {generalStoreSources} from './original-general-store.mjs';
import {planGeneratedTreeClearance,generatedTreeClearanceView} from './prestige-generated-trees.mjs';
import {readSettlementPlotBearing,settlementRegionContains,settlementBiomeAt} from './site-discovery.mjs';
import {PHYSICAL_MAX_Y} from '../world-height.mjs';
import {WORLD_MAX_Y} from '../depth.mjs';
import {BLOCK} from '../voxel.mjs';
import {ENVIRONMENT_GROUND} from '../environment-ground.mjs';
const fail=(reason,at)=>({ok:false,reason,at,grantsAuthority:false});
export function mountainMerchantContactInScope(site,source,contract,[x,z],at){
 if(site?.classification!=='village'||site.biome!=='mountain'||!generalStoreSources.includes(source)||source.biome!=='mountain'||contract?.sourceVersion!==source.sourceVersion||JSON.stringify(contract.dimensions)!==JSON.stringify(source.contractDimensions??[source.extents.x,source.extents.y,source.extents.z])||!Array.isArray(at)||at.length!==3||!at.every(Number.isSafeInteger)||![x,z].every(Number.isSafeInteger)||!Array.isArray(contract.orientations)||contract.orientations.length!==1||contract.orientations[0]!==0)return false;
 const [w,,d]=contract.dimensions,s=contract.setbacks,[a,,b]=at;return Number.isInteger(s)&&s>=0&&s<=8&&a>=x-s&&a<x+w+s&&b>=z-s&&b<z+d+s;
}
/** Authenticated whole-tree clearance only, then rerun actual stock bearing. No writer or grant. */
export function projectMountainMerchantFootprint(world,site,source,contract,origin,{reservedAt,independentReservedAt,claimRecords,current=()=>true}={}){
 if(!Array.isArray(origin)||origin.length!==2||!mountainMerchantContactInScope(site,source,contract,origin,[origin[0],0,origin[1]])||typeof reservedAt!=='function'||!current()||world.base?.generationProfile?.generator!=='mythwrought-world-ascension-v120')return fail('invalid-mountain-merchant-tree-scope');
 const [rx,rz]=site.id.split(':').slice(-2).map(Number),[x,z]=origin,[w,,d]=contract.dimensions,s=contract.setbacks,probes=[],water=new Map();
 const wet=(a,b)=>{const k=a+','+b;if(!water.has(k)){let yes=false;for(let y=0;y<=PHYSICAL_MAX_Y&&!yes;y++)yes=world.get(a,y,b)===76||world.getPack2State?.(a,y,b)?.id===76;water.set(k,yes);}return water.get(k);};
 const safeWith=(reservation,a,y,b)=>{if(reservation(a,y,b)!==false||!settlementRegionContains(rx,rz,a,b)||settlementBiomeAt(a,b,world.seed)!=='mountain')return true;for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)if(wet(i,j))return true;return false;};
 const coarse=(a,y,b)=>safeWith(reservedAt,a,y,b);
 const independent=typeof independentReservedAt==='function'?(a,y,b)=>safeWith(independentReservedAt,a,y,b):null;
 const safe=bindNamedFeatureFaceReservation(world,coarse,independent,claimRecords);
 for(let b=z-s;b<z+d+s;b++)for(let a=x-s;a<x+w+s;a++){
  if(!current())return fail('stale-mountain-merchant-tree-search');if(reservedAt(a,0,b)!==false||!settlementRegionContains(rx,rz,a,b)||settlementBiomeAt(a,b,world.seed)!=='mountain')return fail('protected-merchant-column',[a,b]);
  const natural=readSettlementPlotBearing(world,a,b,'mountain');if(natural?.water)return fail('water',[a,b]);if(natural)continue;
  let top;for(let y=Math.max(WORLD_MAX_Y,world.base.shatteredPeaksTerraceTopY(a,b)??WORLD_MAX_Y);y>=0;y--){const id=world.get(a,y,b);if(id===BLOCK.AIR)continue;if([BLOCK.WOOD,ENVIRONMENT_GROUND.coldNeedles].includes(id))top=[a,y,b];break;}
  if(!top)return fail('not-tree-obstruction',[a,b]);probes.push(top);
 }
 if(!probes.length)return {ok:true,view:world,contacts:[],grantsAuthority:false};
 const plan=planGeneratedTreeClearance(world,{probes,reservedAt:safe,biome:'mountain'});if(!plan.ok)return fail(plan.reason,plan.at);
 const view=generatedTreeClearanceView(world,plan.cells),tops=[];
 for(let b=z-s;b<z+d+s;b++)for(let a=x-s;a<x+w+s;a++){const bearing=readSettlementPlotBearing(view,a,b,'mountain');if(!bearing||bearing.water)return fail('post-clearance-bearing-refused',[a,b]);tops.push(bearing.topY);}
 if(!current())return fail('stale-mountain-merchant-tree-search');return {ok:true,view,contacts:probes,reservedAt:safe,plan,record:JSON.stringify({trees:plan.trees,cells:plan.cells.map(({at,material})=>[...at,material])}),tops:{low:Math.min(...tops),high:Math.max(...tops)},grantsAuthority:false};
}
