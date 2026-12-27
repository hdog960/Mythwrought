import {enchantedTreeCandidateAtSite,planEnvironmentalColumn,keepLegacyGroveTree} from '../l9-game/src/manual-biomes/environment-v7.mjs';
import {VoxelWorld,baseBlock,terrainHeight,chunkCoord,CHUNK_SIZE}from '../l9-game/src/voxel.mjs';
import {voxelLandmarksForChunk} from '../l9-game/src/voxel-landmarks.mjs';
import {v6BiomeAt}from '../l9-game/src/manual-biomes/v6-balanced-biomes.mjs';
import {readFileSync as read} from 'node:fs';

import {openM2World,planM2WorldChoice} from '../l9-game/src/manual-biomes/m2-runtime-bridge.mjs';
import {draftVillagePlacementStorage} from '../l9-game/src/civilization/placement-save-repair.mjs';
import {discoverProceduralSettlementSite,readSettlementPlotBearing,settlementCellProtected} from '../l9-game/src/civilization/site-discovery.mjs';
import {mountSettlementConstruction} from '../l9-game/src/civilization/settlement-materializer.mjs';
import {scanHearthPlot} from '../l9-game/src/civilization/village-plot.mjs';
import {planBuildingPlacement}from'../builder/src/building-pool/unified/placement.mjs';
import {appendFileSync}from'node:fs';
import {ownerFileOptions}from'../l9-game/tools/civilization/prestige-owner-claims.mjs';
const [file,target]=process.argv.slice(2),seed=937901,biome='enchanted-forest',classification= 'village';
const owners=ownerFileOptions(read('owner-flags.txt','utf8').trim().split('\n')).forSeed(seed);
const before=JSON.parse(read('sites-937901.json'))[0].input.before,storage=draftVillagePlacementStorage(seed,before),{world:real}=openM2World(storage,planM2WorldChoice(String(seed)));
mountSettlementConstruction(real,storage,{allowCompactPack1:true,includePack3:false});
const c=JSON.parse(read('moonbough.json'));
import {originalTradeManual14Cells} from '../l9-game/tools/civilization/audit-original-trade-section-phases.mjs';
import {tradePlacementTransform} from '../l9-game/src/civilization/trade-materializer.mjs';
import {validateHearthRoofBudget,validateHearthManual14Budget} from '../l9-game/src/civilization/hearth-materializer.mjs';
import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const bp=JSON.parse(read('moonbough-source.json')),vs=bp.voxels;
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');assert.equal(hash(bp),c.sourceVersion);

const manual=originalTradeManual14Cells(bp),roof={staticPlacements:vs.filter(v=>v.material.startsWith('pack3:')).map(({x,y,z,material,orientation=0})=>({at:[x,y,z],asset:material,orientation}))};
function screenPose(plan){
 const [x,y,z]=plan.origin;
 if (Math.abs(Math.floor((x+29)/16)-Math.floor((x+54)/16))>1||Math.abs(Math.floor((z+46)/16)-Math.floor((z+15)/16))>1) return 'seat-neighbor';
 const at=tradePlacementTransform(bp,plan);
 try{validateHearthRoofBudget(roof,plan,at);validateHearthManual14Budget(manual,plan,at,true);}catch(e){return e.message}
}
const output=classification==='village'?'moonbough-sites.jsonl':'dusk6-sites.jsonl';
const seen=new Set(read(output,'utf8').trim().split('\n').filter(Boolean).map(l=>{const r=JSON.parse(l);return r.rx+':'+r.rz;}));
const rows=read(file,'utf8').trim().split('\n').map(JSON.parse);
const world=real.base;
let hits=0,passed=0,checked=0;
const ranked=rows.map(({seed,rx,rz,offers})=>({seed,rx,rz,...offers.find(o=>o.width===+target)})).filter(r=>r.width).sort((a,b)=>a.prospects[0].score-b.prospects[0].score||b.prospects.length-a.prospects.length);
for(const {rx,rz,width,depth,prospects} of ranked){
 console.error('checking',rx,rz,Math.round(performance.now()));if(seen.has(rx+':'+rz))continue;const t0=performance.now();
 const masked=new Map(),borders=new Map(),risk=(x,z)=>{const k=x*1e6+z;if(!borders.has(k))borders.set(k,v6BiomeAt(x,z,seed)?.name!=='enchanted');return borders.get(k);};
 function marked(x,z,w,h){
  for(let u=Math.floor(x/128);u<=Math.floor((x+w-1)/128);u++)for(let v=Math.floor(z/128);v<=Math.floor((z+h-1)/128);v++){
   const key=u*1e5+v;
   let cells=masked.get(key);
   if(!cells){
    cells=new Set();masked.set(key,cells);
    const district=world.liveDistrictAt(128*u,128*v);
    for(const b of [district.court,district.rotunda,district.twinwood,district.canopyGate,district.archwood,district.fallenGiant,...district.trees.filter(p=>keepLegacyGroveTree(seed,p))]){
     if(!b?.cells)continue;
     for(const [a,,c] of b.cells)cells.add(a*1e6+c);
    }
    for(let cx=u*8;cx<u*8+8;cx++)for(let cz=v*8;cz<v*8+8;cz++){
     const voxels=voxelLandmarksForChunk(cx,cz,seed,{heightAt:terrainHeight,baseAt:baseBlock});
     for(const id of voxels.blocks.keys()){const [a,,c]=id.split(',').map(Number);cells.add(a*1e6+c);}
    }
   }
   for(const k of cells){const px=Math.round(k/1e6),pz=k-px*1e6;if(px>=x&&px<x+w&&pz>=z&&pz<z+h)return true;}
  }
  return false;
 }
 const accepted=[];
 check:for(const candidate of prospects){
  const {x,z}=candidate;
  for(let i=-1;i<=width;i++){if(risk(x+i,z-1)||risk(x+i,z+depth))continue check;}
  for(let j=0;j<depth;j++){if(risk(x-1,z+j)||risk(x+width,z+j))continue check;}
  
  accepted.push(candidate);if(accepted.length>=80)break;
 }

 if(!accepted.length)continue;console.error('legacy',accepted.length,Math.round(performance.now()-t0));if(classification==='town')accepted.splice(48);
 const examined=new Map(),limited=[];
 const get=(x,z)=>{
  const k=x*1e6+z;
  if(!examined.has(k)){
   const n=readSettlementPlotBearing(real,x,z,biome);
   examined.set(k,n&&!n.water?n.topY:-999);
  }
  return examined.get(k);
 };
 check:for(const a of accepted){
  if(performance.now()-t0>11000)break;
  const {x,z}=a;let hi=0,lo=999;
  for(const step of [10,5,3,1]){
   for(let i=-1;i<=width;i+=step)for(let j=-1;j<=depth;j+=step){
    const y=get(x+i,z+j);
    if(y<0)continue check;
    hi=Math.max(hi,y);lo=Math.min(lo,y);
    if(hi-lo>5)continue check;
   }
  }
  let fill=0;lo=999;
  for(const [u,v]of c.foundations){const y=get(x+u,z+v);lo=Math.min(lo,y);fill+=hi-y;}
  if(hi-lo>c.maxFoundationDepth||fill>c.maxFoundationCells)continue;
  limited.push({...a,hi,lo,fill});
 }
 if(limited.length)console.error("usable",rx,rz,limited.length,Math.round(performance.now()-t0));if(!limited.length){console.error('none',rx,rz,examined.size,Math.round(performance.now()-t0));continue;}
 const site=discoverProceduralSettlementSite(real,rx,rz,0);
 if(!site||site.biome!==biome||site.classification!==classification||site.waterSamples||owners.occupied(site.center[0],site.center[2]))continue;
 const visited=[];
 for(const a of limited.sort((a,b)=>a.fill-b.fill)){
  if(performance.now()-t0>26000)break;
  const x=a.x+(width>>1),z=a.z+(depth>>1);
  if(visited.some(([u,v])=>Math.max(Math.abs(x-u),Math.abs(z-v))<5))continue;
  visited.push([x,z]);
  const isReserved=(u,v)=>Math.abs(x-u)>56||Math.abs(z-v)>56||Math.floor(u/768)!==rx||Math.floor(v/768)!==rz||owners.occupied(u,v);
  const trial=scanHearthPlot(real,site,c,planBuildingPlacement,classification,{centers:[[x,a.hi+1,z]],radius:5,stride:1,tradeApproach:true,isReserved,screenPose});
  let event=trial.next();while(!event.done)event=trial.next();
  if(!event.value.candidate){console.error('refused',rx,rz,JSON.stringify(event.value.refusals));continue;}
  const origin=event.value.candidate.plan.origin;
  assert.equal(screenPose(event.value.candidate.plan),undefined);const out={seed,rx,rz,site,actions:[{w:width,best:{x:origin[0]+(width>>1),z:origin[2]+(depth>>1)},origin}]};
  appendFileSync(output,JSON.stringify(out)+'\n');
  console.log(JSON.stringify(out));
  if(++hits>=3)process.exit(0);break;
 }
}
