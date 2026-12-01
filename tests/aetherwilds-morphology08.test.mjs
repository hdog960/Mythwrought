import assert from 'node:assert/strict';
import {terrain8,cave8} from '../src/aetherwilds/morphology-eight.mjs';
let checks=0,connected=0;const ok=v=>{assert.ok(v);checks++;};
const terr=new Set(),caves=new Set(),ds=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
for(let b=0;b<6;b++){const f=[];for(let z=-48;z<=48;z+=4)for(let x=-48;x<=48;x+=4){const v=terrain8(b,x,z);ok(Number.isFinite(v)&&Math.abs(v)<=18);f.push(Math.round(v*100));}terr.add(JSON.stringify(f));
const cells=new Set();for(let z=-28;z<=28;z++)for(let x=-28;x<=28;x++)for(let y=-16;y<=16;y++)if(cave8(b,x,y,z))cells.add([x,y,z].join(','));
ok(cells.has('0,0,0'));const queue=[[0,0,0]],seen=new Set(['0,0,0']);for(let k=0;k<queue.length;k++)for(const d of ds){const v=queue[k].map((a,i)=>a+d[i]),key=v.join(',');if(cells.has(key)&&!seen.has(key)){seen.add(key);queue.push(v);}}
ok(seen.size===cells.size);connected+=seen.size;caves.add(JSON.stringify([...cells]));}
ok(terr.size===6);ok(caves.size===6);
console.log(JSON.stringify({checks,connected,terrain:terr.size,caves:caves.size}));
