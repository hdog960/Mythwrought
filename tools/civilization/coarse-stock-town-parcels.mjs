import assert from'node:assert/strict';
import{claimedColumns}from'./plan-initial-prestige-frontage.mjs';
import{settlementBiomeAt,settlementRegionContains,settlementCellProtected}from'../../src/civilization/site-discovery.mjs';
import{LIVE_DISTRICT_SIZE}from'../../src/live-voxel-world.mjs';
const named=['court','rotunda','rotundaApproach','twinwood','canopyGate','archwood','fallenGiant'];
/** Pure developer-only ranking over already-built prefix maps. No world grant. */
export function rankCoarseTownMasks({masks,side,x0,z0,contract,center,districtSize=LIVE_DISTRICT_SIZE,check=()=>{}}){
 assert(masks.length===3&&masks.every(m=>m.length===(side+1)**2));const S=side+1;
 const sum=(m,l,t,r,b)=>m[b*S+r]-m[b*S+l]-m[t*S+r]+m[t*S+l],margin=(contract.setbacks??1)+1,counts={tested:0,landmark:0,owner:0,biome:0,coarseClear:0},bests=new Map();
 for(const turn of contract.orientations){const [w,,d]=contract.dimensions,[width,depth]=turn%2?[d,w]:[w,d];for(let v=margin;v+depth+margin<=side;v++){check();for(let u=margin;u+width+margin<=side;u++){
   counts.tested++;if(sum(masks[1],u,v,u+width,v+depth)){counts.owner++;continue;}if(sum(masks[0],u-margin,v-margin,u+width+margin,v+depth+margin)){counts.landmark++;continue;}if(sum(masks[2],u-margin,v-margin,u+width+margin,v+depth+margin)){counts.biome++;continue;}counts.coarseClear++;
   const x=x0+u,z=z0+v,cx=x+Math.floor(width/2),cz=z+Math.floor(depth/2),score=(cx-center[0])**2+(cz-center[1])**2,key=Math.floor(cx/districtSize)+','+Math.floor(cz/districtSize)+':'+turn,old=bests.get(key);
   if(!old||score<old.score)bests.set(key,{x,z,cx,cz,width,depth,turn,score});
 }}}
 return {counts,bests};
}
/** Independent search extent is not a saved owner. Predict the full neighboring
 * cell reach of every touched whole district grove; report genuine protected
 * neighbor conflicts without granting tree removal or changing any owner mask. */
export function inspectCoarseGroveHalo(plans,center,{inRegion,inBiome,occupied,protectedAt}){
 const [cx,cz]=center,seen=new Set(),blocked=[],deltas=[[0,0,0],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];let requiredReach=0;
 for(const plan of plans){assert(Array.isArray(plan.cells),'Unknown district grove provenance');for(const [x,y,z]of plan.cells)for(const [a,b,c]of deltas){const at=[x+a,y+b,z+c],k=at.join(',');if(seen.has(k))continue;seen.add(k);requiredReach=Math.max(requiredReach,Math.abs(at[0]-cx),Math.abs(at[2]-cz));
 const reason=!inRegion(at[0],at[2])?'outside-region':!inBiome(at[0],at[2])?'different-biome':occupied(at[0],at[2])?'foreign-owner':protectedAt(...at)?'protected-cell':null;if(reason&&blocked.length<8)blocked.push({at,reason});
 }}
 return{requiredReach,inspected:seen.size,blocked,completeWholeGroveProofStillRequired:true};
}
// Advisory only: exact source district masks, one lightweight region metadata
// pass. No height/bearing, no grade, no road plan, no placement permission.
export function coarseStockTownParcels(world,site,contract,owner,{deadline,maxExact=3,excludedOriginXZ=[]}={}){
 assert(site.biome==='temperate','This coarse preselector requires the exact Temperate Town source policy');assert(site.classification==='town'&&site.id===('civ:surface-v1:'+world.seed+':'+site.id.split(':').slice(-2).join(':')));
 assert(Number.isFinite(deadline)&&deadline>performance.now()&&deadline<=performance.now()+90000);assert(Number.isSafeInteger(maxExact)&&maxExact>=1&&maxExact<=3);assert(Array.isArray(excludedOriginXZ)&&excludedOriginXZ.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isSafeInteger)));
 assert(contract?.sourceVersion&&contract?.canonicalId&&contract.dimensions?.length===3&&contract.dimensions.every(n=>Number.isSafeInteger(n)&&n>0)&&contract.orientations?.length&&contract.orientations.every(n=>[0,1,2,3].includes(n)),'Missing/invalid exact source contract');const region=site.id.split(':').slice(-2).map(Number),[rx,rz]=region,side=768,x0=rx*side,z0=rz*side,S=side+1,base=world.base;
 assert(settlementRegionContains(rx,rz,x0,z0)&&settlementRegionContains(rx,rz,x0+side-1,z0+side-1)&&!settlementRegionContains(rx,rz,x0+side,z0));
 const started=performance.now(),check=()=>{assert(performance.now()<deadline,'Coarse advisory deadline expired')};const marked=new Uint8Array(side*side);let districts=0,namedCells=0;
 for(let z=z0;z<z0+side;z+=LIVE_DISTRICT_SIZE){check();for(let x=x0;x<x0+side;x+=LIVE_DISTRICT_SIZE){
   const district=base.liveDistrictAt(x,z);assert(Array.isArray(district.trees),'No stock district provenance');districts++;
   for(const kind of named){const plan=district[kind];if(!plan)continue;assert(Array.isArray(plan.cells));for(const [a,,b]of plan.cells)if(settlementRegionContains(rx,rz,a,b)){const i=(b-z0)*side+a-x0;if(!marked[i]){namedCells++;marked[i]=1;}}}
 }}
 const masks=[new Uint32Array(S*S),new Uint32Array(S*S),new Uint32Array(S*S)];const add=(m,i,n)=>{m[i]=m[i-1]+m[i-S]-m[i-S-1]+n;};
 for(let z=0;z<side;z++){check();for(let x=0;x<side;x++){const i=(z+1)*S+x+1;add(masks[0],i,marked[z*side+x]);add(masks[1],i,Number(owner.occupied(x0+x,z0+z)));add(masks[2],i,Number(settlementBiomeAt(x0+x,z0+z,world.seed)!==site.biome));}}
 const {counts,bests}=rankCoarseTownMasks({masks,side,x0,z0,contract,center:[site.center[0],site.center[2]],check});
 const margin=(contract.setbacks??1)+1,attempted=[];let prospect=null;
 // Check only bounded, distinct exact source parcels against the complete
 // stock district+legacy landmark predicate. Do not claim all remaining coarse
 // clear parcels are clear; actual native grade and route remain mandatory.
 for(const p of [...bests.values()].filter(p=>!excludedOriginXZ.some(([x,z])=>Math.max(Math.abs(p.x-x),Math.abs(p.z-z))<32)).sort((a,b)=>a.score-b.score).slice(0,maxExact)){
   check();const exact=new Map(),records=new Map(),left=p.x-margin,top=p.z-margin,right=p.x+p.width+margin-1,bottom=p.z+p.depth+margin-1;
   const got=claimedColumns(base,left,top,right,bottom,world,exact,undefined,true,records);assert(got,'Stock exact landmark index incomplete');const hits=[...exact].filter(([k,v])=>{const [x,z]=k.split(',').map(Number);return v==='landmark'&&x>=left&&x<=right&&z>=top&&z<=bottom;});
   // All footprint+margin columns were exact same Temperate biome. Stock
   // surfaceLandmarkReserved can only be true for snow/desert/enchanted.
   // For other biomes this helper must NOT claim surface-landmark clear.
   assert.equal(site.biome,'temperate','This coarse second stage only proves exact Temperate parcels');
   const observation=owner.review({owner:contract.canonicalId,version:contract.sourceVersion,seed:world.seed,site:site.id,dimensions:contract.dimensions,turns:p.turn,origin:[p.x,site.center[1],p.z],road:[]});
   const plans=new Set();for(const [cell,list]of records){const [x,z]=cell.split(',').map(Number);if(x<left||x>right||z<top||z>bottom)continue;for(const record of list)if(record.kind==='district-tree'&&record.plan)plans.add(record.plan);}
   const halo=inspectCoarseGroveHalo(plans,[p.cx,p.cz],{inRegion:(x,z)=>settlementRegionContains(rx,rz,x,z),inBiome:(x,z)=>settlementBiomeAt(x,z,world.seed)===site.biome,occupied:owner.occupied,protectedAt:(x,y,z)=>!!settlementCellProtected(world,x,y,z)});
   const minimumBrushReach=Math.max(Math.ceil(Math.max(p.width,p.depth)/2)+margin+8,halo.requiredReach+1);
   attempted.push({...p,legacyAndDistrictLandmarkHits:hits.length,ownerState:observation.state,unresolved:observation.unresolved.length,hints:observation.hints.length,halo,minimumBrushReach});
   if(!hits.length&&!halo.blocked.length&&minimumBrushReach<=192&&observation.state==='pending-root-reservation'&&!observation.hints.length&&!observation.unresolved.length){
     prospect={originXZ:[p.x,p.z],centerXZ:[p.cx,p.cz],turns:p.turn,score:p.score,minimumBrushReach,halo,requiresActualBearingGradeRoad:true,grantsPlacementAuthority:false};break;
   }
 }
 return{site:site.id,region,dimensions:contract.dimensions,districts,namedCells,counts,attempted,prospect,elapsedMs:Math.round(performance.now()-started),grantsPlacementAuthority:false,detail:'One exact district/owner/biome metadata pass; bounded exact stock named/legacy check; no actual grade, road, placement or proof.'};
}
