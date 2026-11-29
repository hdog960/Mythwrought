import assert from 'node:assert/strict';
import {anomaly9,EXTRA_ANOMALIES} from '../src/aetherwilds/anomaly-nine.mjs';
let checks=0,connected=0;const ok=v=>{assert.ok(v);checks++;};
const d=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],fingerprints=new Set();
for(let b=0;b<EXTRA_ANOMALIES.length;b++){
 const cells=new Set();for(let z=-30;z<=30;z++)for(let x=-30;x<=30;x++)for(let y=-18;y<=18;y++)if(anomaly9(b,x,y,z))cells.add([x,y,z].join(','));
 ok(cells.has('0,0,0'));const seen=new Set(['0,0,0']),q=[[0,0,0]];for(let i=0;i<q.length;i++)for(const v of d){const n=q[i].map((a,j)=>a+v[j]),k=n.join(',');if(cells.has(k)&&!seen.has(k)){seen.add(k);q.push(n);}}
 ok(seen.size===cells.size);ok(cells.size>1000);connected+=seen.size;fingerprints.add(JSON.stringify([...cells]));
}ok(fingerprints.size===3);console.log(JSON.stringify({checks,connected,shapes:fingerprints.size}));
