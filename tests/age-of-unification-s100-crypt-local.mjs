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
let w,seed;const read=(x,y,z)=>{sourceReads++;return w.cell(x,y,z);};
const remaining=[{b:0,seed:9901,anchor:[-160,-60,3188]},{b:4,seed:9705,anchor:[1536,-39,288]}],screen={},cohorts=[],witnesses={};
function refuse(reason,facts){screen[reason]=(screen[reason]??0)+1;if(!witnesses[reason])witnesses[reason]=facts;}
for(const cohort of remaining){
 const {b,anchor}=cohort;seed=cohort.seed;w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});const ar=w.arrival(),kind='crypt';
 const k=BIOMES[b]+':'+kind,blue=catalog.get('aw:architecture9:'+b+':below'),rx=Math.max(...blue.cells.map(v=>Math.abs(v.x)))+1,rz=Math.max(...blue.cells.map(v=>Math.abs(v.z)))+1,h=Math.max(...blue.cells.map(v=>v.y))+1,authored=new Map(blue.cells.map(v=>[key(v.x,v.y,v.z),v.material]));
 let localAttempts=0,centerCount=0,anchorCount=0,screened=0;const [ax,ay,az]=anchor;
 // Exact authenticated entry anchors are source-terrain witnesses, not
 // existing excavation. Search their local rock envelope only.
 search:for(let d=0;d<=24;d++)for(let dx=-d;dx<=d;dx++)for(let dz=-d;dz<=d;dz++){
   if(Math.max(Math.abs(dx),Math.abs(dz))!==d)continue;centerCount++;const x=ax+dx,z=az+dz;if(w.surface(x,z).biome!==BIOMES[b])continue;
   for(const dy of [0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6]){
   const y=ay+dy;if(y<-150||y>-25||read(x,y,z)!==air||read(x,y+1,z)!==air||!solid.has(read(x,y-1,z)))continue;anchorCount++;
   const F=z+1,B=z+2*rz+1,L=x-rx,R=x+rx,top=y+h,base=y-2,centerZ=z+rz+1;
   let why=null,facts={biome:BIOMES[b],x,y,z};
   function fail(reason,xx,yy,zz,value){why=reason;facts={...facts,at:[xx,yy,zz],value};}
   // Exact protection tests from the original before expensive volume reads.
   if(Math.floor(ar.x)+8>=L&&Math.floor(ar.x)-8<=R&&Math.floor(ar.z)+8>=F&&Math.floor(ar.z)-8<=B)why='arrival';
   for(let j=Math.floor((F-2)/256);j<=Math.floor((B+2)/256)&&!why;j++)for(let i=Math.floor((L-2)/256);i<=Math.floor((R+2)/256);i++){const e=w.entrance(i,j);if(e&&e.start-2<=R&&e.end+5>=L&&e.z-4<=B&&e.z+4>=F-1){why='entrance';break;}}
   for(let j=Math.floor((F-2)/128);j<=Math.floor((B+2)/128)&&!why;j++)for(let i=Math.floor((L-2)/128);i<=Math.floor((R+2)/128)&&!why;i++)for(const q of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(q.x>=L-2&&q.x<=R+2&&q.z>=F-2&&q.z<=B+2){why='deep-route';break;}
   for(let j=Math.floor(F/192);j<=Math.floor(B/192)&&!why;j++)for(let i=Math.floor(L/192);i<=Math.floor(R/192);i++)if(w.wonderSite(i,j)){why='wonder';break;}
   if(!why)for(let zz=F;zz<=B&&!why;zz++)for(let xx=L;xx<=R;xx++){const s=w.surface(xx,zz);if(s.biome!==BIOMES[b]){fail('biome',xx,top,zz,s.biome);break;}if(s.height<top+7){fail('overburden',xx,top,zz,s.height);break;}const roof=read(xx,top,zz);if(!solid.has(roof)){fail('roof',xx,top,zz,roof);break;}const floor=read(xx,base,zz);if(!solid.has(floor)){fail('floor',xx,base,zz,floor);break;}}
   if(!why)for(let zz=F;zz<=B&&!why;zz++)for(let xx=L;xx<=R&&!why;xx++){const s=w.surface(xx,zz);for(let yy=y-1;yy<top;yy++){const old=read(xx,yy,zz);if(old!==air&&old!==s.stone){fail('non-rock',xx,yy,zz,old);break;}}}
   if(!why)for(let zz=F;zz<=centerZ;zz++){for(const dy of [1,2]){const v=authored.get(key(0,dy,zz-centerZ))??(zz===F&&dy>3?'liner':air);if(v!==air){fail('authored-route',x,y-1+dy,zz,v);break;}}if(why)break;}
   if(why){refuse(why,facts);continue;}screened++;localAttempts++;attempts++;
   const p=planUnderground24(w,x,y,z,{experimental:true,kind});if(!p){refuse('original-planner-residual',facts);continue;}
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
 cohorts.push({seed,anchor,biome:BIOMES[b],kind,centerCount,anchorCount,screened,localAttempts,admitted:found.has(k)});
}
eq(cohorts.length,2);eq(cohorts.every(c=>c.centerCount>0),true);eq(planUnderground24(w,0,-60,0),null);
console.log('S100 AW crypt local entry-anchor topology',JSON.stringify({assertions,screen,witnesses,cohorts,attempts,sourceReads,authoredReads,volumeReads,routeChecks,exteriorChecks,carved,lined,sites:[...found.values()],registered:false,placed:false,terrainWrites:0}));
