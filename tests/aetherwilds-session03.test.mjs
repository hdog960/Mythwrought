import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES,DIMENSION} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {SYMBOLS,VERDANT_PLANTS,createNumericReader} from '../src/aetherwilds/material-port.mjs';
import {planFirstPair} from '../src/aetherwilds/first-pair.mjs';
let checks=0;const ok=v=>{assert.ok(v);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;},throws=f=>{assert.throws(f);checks++;};
let rampCells=0,entrances=0,arrivals=0;const islands=new Set();
for(let s=0;s<12;s++){
 const base=createAetherwildsProvider({worldSeed:200+s,isolatedCandidate:true}),world=createComposedWorld(base),a=world.arrival(),x=Math.floor(a.x),z=Math.floor(a.z);
 eq(world.surface(x,z).biome,BIOMES[0]);eq(world.cell(x,a.feet,z),'aw:air');eq(world.cell(x,a.feet+1,z),'aw:air');ok(world.cell(x,a.feet-1,z)!=='aw:air');eq(world.cell(a.rod.x,a.rod.y,a.rod.z),'aw:air');ok(world.cell(a.rod.x,a.rod.y-1,a.rod.z)!=='aw:air');arrivals++;
 for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const e=world.entrance(i,j);if(!e)continue;entrances++;
  let last=e.from;
  for(let xx=e.start;xx<=e.end;xx++){const y=Math.floor(e.from+(e.to-e.from)*(xx-e.start)/200);ok(Math.abs(y-last)<=1);last=y;
   for(let dz=-1;dz<=1;dz++){ok(world.cell(xx,y,e.z+dz)!=='aw:air');for(let dy=1;dy<=3;dy++){eq(world.cell(xx,y+dy,e.z+dz),'aw:air');rampCells++;}}
  }
  ok(world.cell(e.end+1,e.to+1,e.z)==='aw:air');
 }
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const x=i*192+96,z=j*192+96,b=base.surface(x,z).biome;for(let y=120;y<=212;y++){const v=world.aerial(x,y,z);if(v&&v!=='aw:sky-rock'){islands.add(v);eq(v,({[BIOMES[0]]:'aw:verdant-island-turf',[BIOMES[1]]:'aw:root-island-bark',[BIOMES[4]]:'aw:prism-island-crystal',[BIOMES[2]]:'aw:fungal-island-cap',[BIOMES[3]]:'aw:dread-island-slate',[BIOMES[5]]:'aw:savannah-island-sandstone'})[b]);}}}
}
eq(islands.size,6);ok(entrances>0);
const world=createComposedWorld(createAetherwildsProvider({worldSeed:218,isolatedCandidate:true}));
const mapping=Object.fromEntries(SYMBOLS.map((k,i)=>[k,i]));
throws(()=>createNumericReader(world,mapping));throws(()=>createNumericReader(world,{...mapping,'aw:sky-rock':1},{approved:true}));
const reader=createNumericReader(world,mapping,{approved:true}),a=world.arrival(),x=Math.floor(a.x),z=Math.floor(a.z);
const read=reader.readBox(x,a.feet-2,z,4,4,4);eq(read.length,64);eq(read[0],reader.get(x,a.feet-2,z));throws(()=>reader.readBox(x,0,z,17,1,1));throws(()=>reader.readBox(x,256,z,1,2,1));
for(const p of VERDANT_PLANTS){ok(!p.solid);for(const b of p.boxes){ok(b.every(v=>v>=0&&v<=1));ok(b.slice(0,3).every((v,i)=>v<b[i+3]));}}
const rod={dimension:'main',x:3,y:4,z:5},state={revision:8,player:{...rod,x:2}},request={id:'pair-1',rod,expectedRevision:8};
const observe=p=>p.dimension==='main'?{revision:8,loaded:true,rod:true,pairId:null,firstPairEligible:true}:{revision:8,loaded:true,unedited:true,placementSafe:true,pairId:null};
const plan=planFirstPair({state,request,world,observe});ok(plan.ok);eq(plan.command.counterpart,a.rod);ok(!planFirstPair({state,request,world,observe:p=>({...observe(p),pairId:'old'})}).ok);ok(!planFirstPair({state,request,world,observe:p=>({...observe(p),unedited:false})}).ok);ok(!planFirstPair({state,request:{...request,expectedRevision:7},world,observe}).ok);
console.log(JSON.stringify({checks,arrivals,entrances,rampCells,islands:[...islands]}));
