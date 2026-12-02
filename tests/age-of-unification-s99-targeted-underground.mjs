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
const seed=9901,w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});
const read=(x,y,z)=>{sourceReads++;return w.cell(x,y,z);},mix=v=>{v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
const ar=w.arrival();
const remaining=[[0,'dungeon-entry'],[0,'crypt'],[1,'crypt'],[2,'crypt'],[3,'dungeon-entry'],[3,'crypt'],[4,'crypt']];
const centers=BIOMES.map(()=>[]),screen={anchor:0,roofFloor:0,protected:0,route:0,planner:0},cohorts=[];
for(let j=-72;j<=72;j++)for(let i=-72;i<=72;i++){const x=i*64+32,z=j*64+32,b=BIOMES.indexOf(w.surface(x,z).biome);if(b>=0)centers[b].push({i,j,x,z,rank:mix(seed^Math.imul(i,0x5bd1e995)^Math.imul(j,0x27d4eb2d))});}
for(const c of centers)c.sort((a,b)=>a.rank-b.rank);
for(const [b,kind] of remaining){
 const k=BIOMES[b]+':'+kind,blue=kind==='crypt'?catalog.get('aw:architecture9:'+b+':below'):roomCatalog19(b)[0],rx=Math.max(...blue.cells.map(v=>Math.abs(v.x)))+1,rz=Math.max(...blue.cells.map(v=>Math.abs(v.z)))+1,h=Math.max(...blue.cells.map(v=>v.y))+1;
 let localAttempts=0,centerCount=0,anchorCount=0,screened=0;const occupied=new Set(blue.cells.map(c=>key(c.x,c.y,c.z)));
 search:for(const c of centers[b].slice(0,96)){
  centerCount++;const cy=-57+mix(seed^Math.imul(c.i,0x9e3779b1)^Math.imul(c.j,0x85ebca77)^0x52)%25;
  // South-facing cave rim: source route enters shell toward +z.
  for(const dz of [20,18,16,14,12,10,8,6,4,2,0,22,24])for(const dx of [0,-4,4,-8,8,-12,12,-16,16]){
   const x=c.x+dx,z=c.z+dz;if(w.surface(x,z).biome!==BIOMES[b])continue;
   for(let y=cy-15;y<=cy+7;y++){
    if(y< -150||y> -25||read(x,y,z)!==air||read(x,y+1,z)!==air||!solid.has(read(x,y-1,z)))continue;
    anchorCount++;screen.anchor++;const F=z+1,B=z+2*rz+1,L=x-rx,R=x+rx,top=y+h,base=y-2;
    if(![[L,F],[L,B],[R,F],[R,B],[x,F],[x,B],[x,z+rz+1]].every(([xx,zz])=>{const s=w.surface(xx,zz);return s.biome===BIOMES[b]&&s.height>=top+7&&solid.has(read(xx,top,zz))&&solid.has(read(xx,base,zz));})){screen.roofFloor++;continue;}
    let safe=true;
    for(let zz=F;zz<=B&&safe;zz++)for(let xx=L;xx<=R;xx++){const s=w.surface(xx,zz);if(s.biome!==BIOMES[b]||s.height<top+7||!solid.has(read(xx,top,zz))||!solid.has(read(xx,base,zz))){safe=false;break;}}
    if(!safe){screen.roofFloor++;continue;}screened++;
    if(Math.floor(ar.x)+8>=L&&Math.floor(ar.x)-8<=R&&Math.floor(ar.z)+8>=F&&Math.floor(ar.z)-8<=B){screen.protected++;continue;}
    if(localAttempts>=128)break search;localAttempts++;attempts++;
    const p=planUnderground24(w,x,y,z,{experimental:true,kind});if(!p){screen.planner++;continue;}
    {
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
 }
 cohorts.push({biome:BIOMES[b],kind,centerCount,anchorCount,screened,localAttempts,admitted:found.has(k)});
}
eq(found.size>0,true);eq(planUnderground24(w,0,-60,0),null);
console.log('S99 AW targeted underground consumer',JSON.stringify({assertions,seed,screen,cohorts,attempts,sourceReads,authoredReads,volumeReads,routeChecks,exteriorChecks,carved,lined,sites:[...found.values()],registered:false,placed:false,terrainWrites:0}));
