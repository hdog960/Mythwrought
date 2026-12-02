import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createAetherwildsProvider,BIOMES} from '../aw-source/src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../aw-source/src/aetherwilds/composed-world.mjs';
import {planUnderground24,undergroundOverlay24} from '../aw-source/src/aetherwilds/underground-placement-twentyfour.mjs';
import {catalog21} from '../aw-source/src/aetherwilds/architecture-twentyone.mjs';
import {roomCatalog19} from '../aw-source/src/aetherwilds/functionality-nineteen.mjs';
import {allocation17} from '../aw-source/src/aetherwilds/materials-seventeen.mjs';
import {SYMBOLS,CANDIDATE_MATERIALS} from '../aw-source/src/aetherwilds/material-port.mjs';
let assertions=0,attempts=0,sourceReads=0,authoredReads=0,volumeReads=0,routeChecks=0,exteriorChecks=0,carved=0,lined=0;
const eq=(a,b)=>{assertions++;assert.deepEqual(a,b);},key=(x,y,z)=>[x,y,z].join(','),sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex'),known=new Set(SYMBOLS),solid=new Set(CANDIDATE_MATERIALS.filter(v=>v.solid).map(v=>v.id)),catalog=new Map(catalog21().map(r=>[r.id,r])),found=new Map(),air='aw:air';
const starts=[[480,-1440],[288,-480],[1632,-480],[-480,-96],[1440,288],[-1248,1056]];
const w=createComposedWorld(createAetherwildsProvider({worldSeed:9705,isolatedCandidate:true}),{expandedMorphology:true});
const read=(x,y,z)=>{sourceReads++;return w.cell(x,y,z);};
for(let b=0;b<6;b++)for(const kind of ['dungeon-entry','crypt']){
 const [cx,cz]=starts[b],k=BIOMES[b]+':'+kind;let localAttempts=0;
 search:for(let dz=-96;dz<=96;dz+=8)for(let dx=-96;dx<=96;dx+=8){
  const x=cx+dx,z=cz+dz;if(w.surface(x,z).biome!==BIOMES[b])continue;
  for(let y=-110;y<=-30;y++){if(read(x,y,z)!==air||read(x,y+1,z)!==air||!solid.has(read(x,y-1,z)))continue;
   if(localAttempts>=320)break search;localAttempts++;attempts++;
   const p=planUnderground24(w,x,y,z,{experimental:true,kind});if(!p)continue;
   const o=undergroundOverlay24(w,p,{experimental:true}),a=kind==='crypt'?catalog.get(p.building):roomCatalog19(b).find(v=>v.id===p.building);eq(!!a,true);
   eq(p.biome,BIOMES[b]);eq(p.kind,kind);eq(o.changes.length,p.changes);eq(p.changes,p.carved+p.lined);eq(p.volume<=24000,true);
   const {L,R,F,B,minY,maxY}=p.bounds,{x:xx,y:cy,z:cz}=p.center,mat=allocation17()[b].ids.at(-1),map=new Map(o.changes.map(v=>[key(v.x,v.y,v.z),v]));eq(map.size,p.changes);
   const authored=new Map(a.cells.map(v=>[key(v.x,v.y,v.z),v.material]));for(const c of a.cells){eq(known.has(c.material),true);eq(o.cell(xx+c.x,cy+c.y,cz+c.z),c.material);authoredReads++;}
   let count=0,c0=0,c1=0;
   for(let zz=F;zz<=B;zz++)for(let x=L;x<=R;x++){
    const s=w.surface(x,zz);eq(s.biome,BIOMES[b]);eq(s.height>=maxY+8,true);eq(solid.has(read(x,maxY+1,zz)),true);eq(solid.has(read(x,minY-1,zz)),true);
    for(let y=minY;y<=maxY;y++){volumeReads++;const old=read(x,y,zz),dy=y-cy,boundary=x===L||x===R||zz===F||zz===B,opening=x===xx&&zz===F&&dy>=1&&dy<=3,expected=authored.get(key(x-xx,dy,zz-cz))??(y===minY||y===maxY||boundary&&!opening?mat:air),change=map.get(key(x,y,zz));
     eq(old===air||old===s.stone,true);eq(o.cell(x,y,zz),expected);eq(!!change,old!==expected);if(change){eq(change.old,old);eq(change.material,expected);count++;if(expected===air)c0++;else{eq(solid.has(expected),true);c1++;}}
    }
   }eq(count,p.changes);eq(c0,p.carved);eq(c1,p.lined);
   for(const v of p.route){eq(solid.has(o.cell(v.x,v.y-1,v.z)),true);eq(o.cell(v.x,v.y,v.z),air);eq(o.cell(v.x,v.y+1,v.z),air);routeChecks++;}
   for(const [x,y,z] of [[L-1,minY,F],[R+1,maxY,B],[L,minY-1,F],[R,maxY+1,B],[L,minY,F-1],[R,maxY,B+1]]){eq(o.cell(x,y,z),read(x,y,z));exteriorChecks++;}
   assert.throws(()=>undergroundOverlay24(w,{...p},{experimental:true}));assertions++;eq(planUnderground24(o,x,y,z,{experimental:true,kind}),null);
   carved+=p.carved;lined+=p.lined;found.set(k,{biome:p.biome,kind,building:a.id,authored:a.cells.length,sourceHash:sha(a.cells.map(v=>[v.x,v.y,v.z,v.material]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2])),x,y,z,volume:p.volume,carved:p.carved,lined:p.lined,localAttempts});break search;
  }
 }
}
eq(found.size>0,true);eq(planUnderground24(w,0,-60,0),null);
console.log('S98 AW underground content consumer',JSON.stringify({assertions,attempts,sourceReads,authoredReads,volumeReads,routeChecks,exteriorChecks,carved,lined,sites:[...found.values()],registered:false,placed:false,terrainWrites:0}));
