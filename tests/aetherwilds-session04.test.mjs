import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES,DIMENSION} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {EXTRA_VERDANT,ACQUISITION_PROPOSALS} from '../src/aetherwilds/verdant-flora.mjs';
import {SYMBOLS,createNumericReader} from '../src/aetherwilds/material-port.mjs';
import {planFirstPair} from '../src/aetherwilds/first-pair.mjs';
import {gatewayBlueprint,planGatewaySite} from '../src/aetherwilds/gateway.mjs';
let checks=0;const ok=v=>{assert.ok(v);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
let routes=0,steps=0,edgeCells=0,supportCells=0;const aerials=new Set(),plants=new Set();
const tops=['aw:verdant-island-turf','aw:root-island-bark','aw:fungal-island-cap','aw:dread-island-slate','aw:prism-island-crystal','aw:savannah-island-sandstone'];
for(let s=300;s<308;s++){
 const b=createAetherwildsProvider({worldSeed:s,isolatedCandidate:true}),w=createComposedWorld(b);
 const a=w.arrival(),ax=Math.floor(a.x),az=Math.floor(a.z);
 eq(w.cell(ax,a.feet,az),'aw:air');eq(w.cell(a.rod.x,a.rod.y,a.rod.z),'aw:air');
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const e=w.entrance(i,j);if(!e)continue;routes++;
  ok(w.cell(e.start-1,e.from,e.z)!=='aw:air');eq(w.cell(e.start-1,e.from+1,e.z),'aw:air');
  for(let x=e.start;x<=e.end;x++){const y=Math.floor(e.from+(e.to-e.from)*(x-e.start)/200);steps++;
   for(const dz of [-2,2])for(const dy of [1,2]){ok(w.cell(x,y+dy,e.z+dz)!=='aw:air');edgeCells++;}
   for(const dz of [-1,0,1]){for(let dy=0;dy<=20;dy++){ok(w.cell(x,y-dy,e.z+dz)!=='aw:air');supportCells++;}for(let dy=1;dy<=3;dy++)eq(w.cell(x,y+dy,e.z+dz),'aw:air');}
  }
  ok(w.cell(e.end+1,e.to,e.z)!=='aw:air');eq(w.cell(e.end+1,e.to+1,e.z),'aw:air');
 }
 for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const x=i*192+96,z=j*192+96;for(let y=150;y<=211;y++){const v=w.aerial(x,y,z);if(tops.includes(v)){aerials.add(v);eq(v,tops[BIOMES.indexOf(b.surface(x,z).biome)]);}}}
 for(let z=az-48;z<=az+48;z+=2)for(let x=ax-48;x<=ax+48;x+=2){const p=w.surface(x,z),v=w.cell(x,p.height+1,z);if(EXTRA_VERDANT.some(a=>a.id===v))plants.add(v);}
}
eq(aerials.size,6);eq(plants.size,6);ok(routes>0);
for(const p of EXTRA_VERDANT){ok(!p.solid);for(const b of p.boxes){ok(b.every(x=>x>=0&&x<=1));ok(b.slice(0,3).every((v,i)=>v<b[i+3]));}ok(SYMBOLS.includes(p.id));}
eq(new Set(EXTRA_VERDANT.map(p=>JSON.stringify(p.boxes))).size,6);eq(ACQUISITION_PROPOSALS.length,4);
const w=createComposedWorld(createAetherwildsProvider({worldSeed:300,isolatedCandidate:true})),a=w.arrival(),mapping=Object.fromEntries(SYMBOLS.map((k,i)=>[k,i])),reader=createNumericReader(w,mapping,{approved:true});
eq(reader.readBox(Math.floor(a.x),a.feet-1,Math.floor(a.z),2,2,2).length,8);
const rod={dimension:'main',x:3,y:4,z:5},state={revision:8,player:{...rod,x:2}},request={id:'pair-1',rod,expectedRevision:8};
const observe=p=>p.dimension==='main'?{revision:8,loaded:true,rod:true,pairId:null,firstPairEligible:true}:{revision:8,loaded:true,unedited:true,placementSafe:true,pairId:null};
ok(planFirstPair({state,request,world:w,observe}).ok);
for(const bad of [{...a,feet:999},{...a,rod:{...a.rod,x:a.rod.x+100}},{...a,x:NaN}])ok(!planFirstPair({state,request,world:{arrival:()=>bad},observe}).ok);
ok(!planFirstPair({state:{...state,lastCrossingId:request.id},request,world:w,observe}).ok);
const blueprint=gatewayBlueprint(),cells=new Map(blueprint.cells.map(c=>[[c.x,c.y,c.z].join(','),c.material]));
eq(cells.size,blueprint.cells.length);for(let z=-7;z<=7;z++)for(const x of [-2,-1,1,2]){ok(cells.has([x,0,z].join(',')));for(let y=1;y<=3;y++)ok(!cells.has([x,y,z].join(',')));}
let sites=0,relics=0;const auth=()=>({newGeneration:true,ownerApproved:true,caveReachable:true,unedited:true,reservationClear:true,supported:true,clearVolume:true});
for(let i=0;i<3200;i++){const site={x:i*29,y:-50,z:-i*17},p=planGatewaySite({seed:17,site,observe:auth});if(p.ok){sites++;if(p.artifactEligible)relics++;ok(!planGatewaySite({seed:17,site,observe:()=>({...auth(),unedited:false})}).ok);}}
ok(sites>0&&relics>0&&relics<sites);
console.log(JSON.stringify({checks,routes,steps,edgeCells,supportCells,aerials:[...aerials],plants:[...plants],gatewayCells:cells.size,sites,relics}));
