import assert from 'node:assert/strict';
import {sealedSpine22,spineReach22} from '../src/aetherwilds/sealed-spine-twentytwo.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {markedTrial20} from '../src/aetherwilds/dungeon-function-twenty.mjs';
let checks=0,rooms=0,gates=0,cells=0,gateMasks=0;
const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
for(let b=0;b<6;b++){const a=sealedSpine22(b);ok(a);eq(a.rooms.length,4);eq(a.gates.length,3);const m=new Map(a.cells.map(v=>[[v.x,v.y,v.z].join(','),v.material])),old=roomCatalog19(b).slice(0,4);old[1]=markedTrial20(b);
 for(const r of old){const p=a.rooms.find(v=>v.id===r.id);for(const v of r.cells)eq(m.get([v.x,v.y,v.z+p.offset].join(',')),v.material);}
 for(const g of a.gates){eq(g.cells.length,9);for(const v of g.cells)ok(!m.has([v.x,v.y,v.z].join(',')));for(const x of [-2,2])for(let y=1;y<=3;y++)ok(m.has([x,y,g.z].join(',')));}
 for(let mask=0;mask<8;mask++){const open=a.gates.filter((_,i)=>mask&(1<<i)).map(g=>g.gate);let n=1;while(n<=3&&(mask&(1<<(n-1))))n++;
 eq(spineReach22(a,open).rooms,a.rooms.slice(0,n).map(r=>r.id),'mask '+b+':'+mask);gateMasks++;}
 eq(spineReach22(a,['unknown']),null);rooms+=a.rooms.length;gates+=a.gates.length;cells+=a.cells.length;
}
console.log(JSON.stringify({checks,rooms,gates,cells,gateMasks}));
