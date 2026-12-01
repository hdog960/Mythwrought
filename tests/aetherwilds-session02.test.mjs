import assert from 'node:assert/strict';
import {BIOMES,createAetherwildsProvider,DIMENSION} from '../src/aetherwilds/provider.mjs';
import {planCrossing,planCrossingCommit,recoverCrossing} from '../src/aetherwilds/crossing.mjs';
import {composeCandidate,caveVoid,islandCell} from '../src/aetherwilds/native-geometry.mjs';
let checks=0;const ok=v=>{assert.ok(v);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
let maxStep=0;const counts=Object.fromEntries(BIOMES.map(b=>[b,0]));
for(let seed=100;seed<132;seed++){
 const p=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true});
 for(let j=-8;j<8;j++)for(let i=-8;i<8;i++){
 const x=i*773+seed*13%77,z=j*809+seed%97,s=p.surface(x,z);counts[s.biome]++;
 for(const [dx,dz] of [[1,0],[0,1]]){const d=Math.abs(s.elevation-p.surface(x+dx,z+dz).elevation);maxStep=Math.max(maxStep,d);ok(d<2);}
 }
 const a=p.arrival();eq(p.surface(Math.floor(a.x),Math.floor(a.z)).biome,BIOMES[0]);
}
for(const b of BIOMES)ok(counts[b]>8192*.14&&counts[b]<8192*.195);
const forms=new Set(),flora=new Set();let cave=0,island=0;
for(let seed=10;seed<14;seed++){
 const p=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),g=composeCandidate(p),a=p.arrival(),ax=Math.floor(a.x),az=Math.floor(a.z);
 for(let z=az-256;z<=az+256;z+=8)for(let x=ax-256;x<=ax+256;x+=8){const s=g.surface(x,z);
 if(s.formation){forms.add(s.formation);eq(g.cell(x,s.height,z),s.top);}
 const c=g.cell(x,s.height+1,z);if(c!=='aw:air')flora.add(c);
 for(let y=-65;y<-30;y+=5)if(caveVoid(p.metadata.seed,x,y,z,s.height)){eq(g.cell(x,y,z),'aw:air');cave++;}
 for(let y=125;y<=190;y+=5){const v=islandCell(p.metadata.seed,x,y,z);if(v){eq(g.cell(x,y,z),v);island++;}}
 }
}
eq(forms.size,3);eq(flora.size,3);ok(cave>0);ok(island>0);
for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const x=i*64,z=j*64+32;let seam=false;for(let y=-65;y<=-25;y++)if(caveVoid(10,x-1,y,z,30)&&caveVoid(10,x,y,z,30))seam=true;ok(seam);}
const a={dimension:'main',x:4,y:10,z:5},b={dimension:DIMENSION,x:8,y:30,z:7},landing={...b,x:9},player={...a,x:3},pair={id:'pair:1',a,b};
const state={revision:9,player},request={id:'tx:1',expectedRevision:9,rod:a,pair};
const obs=(revision,safe=true)=>p=>({rod:true,loaded:true,pairId:pair.id,revision,safe,landing:p.dimension===DIMENSION?landing:player});
const planned=planCrossing({state,request,observe:obs(9)});ok(planned.ok);eq(planned.intent.destination,landing);
for(const bad of [{...request,expectedRevision:8},{...request,rod:{...a,x:80}},{...request,pair:{...pair,b:a}}])ok(!planCrossing({state,request:bad,observe:obs(9)}).ok);
ok(!planCrossing({state,request,observe:obs(9,false)}).ok);ok(!planCrossing({state:{...state,lastCrossingId:request.id},request,observe:obs(9)}).ok);
const intent=planned.intent,prepared={...state,revision:10,pending:intent},receipt={id:intent.id,revision:10,durable:true};
const args={state:prepared,intent,receipt,observe:obs(10)};
ok(planCrossingCommit(args).ok);ok(!planCrossingCommit({...args,receipt:{...receipt,durable:false}}).ok);ok(!planCrossingCommit({...args,observe:obs(10,false)}).ok);
ok(!planCrossingCommit({...args,intent:{...intent,destination:{...landing,x:10}}}).ok);
eq(recoverCrossing(prepared).action,'abort-uncommitted-intent');eq(recoverCrossing({...prepared,pending:null,player:landing}).action,'retain-authoritative-location');
const back=planCrossing({state:{revision:11,player:landing},request:{id:'tx:2',expectedRevision:11,rod:b,pair},observe:obs(11)});ok(back.ok);eq(back.intent.destination,player);
console.log(JSON.stringify({checks,counts,maxStep,cave,island,forms:[...forms],flora:[...flora]}));
