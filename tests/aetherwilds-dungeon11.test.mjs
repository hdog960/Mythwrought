import assert from 'node:assert/strict';
import {dungeonRoom11,terrain11,cave11} from '../src/aetherwilds/dungeon-morphology-eleven.mjs';
import {auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {MATERIAL11} from '../src/aetherwilds/architecture-eleven.mjs';
import {SYMBOLS} from '../src/aetherwilds/material-port.mjs';
let checks=0,roomCells=0,roomWalk=0,cavity=0;const ok=v=>{assert.ok(v);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const tf=new Set(),cf=new Set(),rf=new Set(),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
for(let b=0;b<6;b++){const room=dungeonRoom11(b),v=auditBuilding9(room);eq(v.grounded,v.cells);eq(v.reachable,v.walkable);ok(v.exit);for(const c of room.cells)ok(SYMBOLS.includes(c.material));roomCells+=v.cells;roomWalk+=v.walkable;rf.add(JSON.stringify(room.cells.map(c=>[c.x,c.y,c.z])));
 const vals=[];for(let z=-52;z<=52;z+=4)for(let x=-52;x<=52;x+=4){const q=terrain11(b,x,z);ok(Number.isFinite(q)&&Math.abs(q)<=18);vals.push(Math.round(q*100));}tf.add(JSON.stringify(vals));
 const cells=new Set();for(let z=-30;z<=30;z++)for(let x=-30;x<=30;x++)for(let y=-16;y<=16;y++)if(cave11(b,x,y,z))cells.add([x,y,z].join(','));
 ok(cells.has('0,0,0'));const seen=new Set(['0,0,0']),q=[[0,0,0]];for(let i=0;i<q.length;i++)for(const d of dirs){const n=q[i].map((a,j)=>a+d[j]),k=n.join(',');if(cells.has(k)&&!seen.has(k)){seen.add(k);q.push(n);}}
 eq(seen.size,cells.size);cavity+=seen.size;cf.add(JSON.stringify([...cells]));}
eq(tf.size,6);eq(cf.size,6);eq(rf.size,6);eq(new Set(SYMBOLS).size,SYMBOLS.length);for(const m of MATERIAL11)ok(SYMBOLS.includes(m[0]));
console.log(JSON.stringify({checks,roomCells,roomWalk,cavity,rooms:rf.size,forms:tf.size,caves:cf.size}));
