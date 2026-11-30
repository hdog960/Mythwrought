import assert from 'node:assert/strict';
import {ALL_AW_120} from '../src/aetherwilds/native-batch-ten.mjs';
import {nativeModel17,nativeAdmission17} from '../src/aetherwilds/native-admission-seventeen.mjs';
let checks=0,admitted=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++;},ok=v=>{assert.ok(v);checks++;};
for(const d of ALL_AW_120){const m=nativeModel17(d.id);ok(m&&m.body.length>0);eq(m.id,d.id);eq(m.biome,d.biome);eq(m.hostile,d.hostile);const bottom=Math.min(0,Math.floor(Math.min(...m.body.map(p=>p.y-p.h/2)))),v={id:d.id,x:10,y:50,z:10,revision:2,observation:{revision:2,resident:true,natural:true,edited:false,capacityAvailable:true,occupied:false,reservationClear:true,playerDistance:32}};
 const w={metadata:{dimension:'aetherwilds_v1'},surface:()=>({biome:d.biome}),cell:(x,y,z)=>y<50+bottom?'aw:deep-aetherstone':'aw:air'};
 ok(nativeAdmission17(w,v));admitted++;
 for(const patch of [{resident:false},{edited:true},{natural:false},{occupied:true},{reservationClear:false},{capacityAvailable:false},{playerDistance:3},{revision:3}])eq(nativeAdmission17(w,{...v,observation:{...v.observation,...patch}}),null);
 eq(nativeAdmission17({...w,cell:()=> 'aw:air'},v),null);eq(nativeAdmission17({...w,cell:()=> 'aw:deep-aetherstone'},v),null);eq(nativeAdmission17({...w,metadata:{dimension:'main'}},v),null);}
console.log(JSON.stringify({checks,admitted,models:ALL_AW_120.length}));
