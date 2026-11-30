import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseUnderground25,undergroundOverlay25} from '../src/aetherwilds/underground-admission-twentyfive.mjs';
import {undergroundPuzzle26,undergroundDeviceStep26,caveApproach26} from '../src/aetherwilds/underground-puzzle-twentysix.mjs';
import {puzzleStart22} from '../src/aetherwilds/puzzles-twentytwo.mjs';
let checks=0,actions=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const w=createComposedWorld(createAetherwildsProvider({worldSeed:1900,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseUnderground25(w,1952,-40,-3520,{experimental:true,kind:'entry-trial',rotation:1}).plan;
const old=undergroundOverlay25(w,p,{experimental:true}),closed=undergroundPuzzle26(w,p,{experimental:true}),open=undergroundPuzzle26(w,p,{experimental:true,open:true});ok(closed,'closed');ok(open,'open');eq(closed.devices.length,3);eq(closed.gate.length,3);
const key=v=>[v.x,v.y,v.z].join(','),diff=new Set(closed.delta.map(key));for(const v of old.changes)if(!diff.has(key(v)))eq(closed.cell(v.x,v.y,v.z),v.material);
for(const v of closed.gate){ok(closed.cell(v.x,v.y,v.z)!=='aw:air');eq(open.cell(v.x,v.y,v.z),'aw:air');}
function flood(view){const start=p.route[0],q=[start],seen=new Set([key(start)]);for(let i=0;i<q.length;i++){const v=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(n.x<p.bounds.L||n.x>p.bounds.R||n.z<p.bounds.F||n.z>p.bounds.B||seen.has(key(n))||view.cell(n.x,n.y-1,n.z)==='aw:air'||view.cell(n.x,n.y,n.z)!=='aw:air'||view.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));q.push(n);}}return seen;}
const c=flood(closed),o=flood(open);ok(!c.has(key(p.anchors[1])));ok(o.has(key(p.anchors[1])));for(const d of open.devices){ok(o.has(key(d.approach)));ok(!c.has(key(d.approach)));}
const approach=caveApproach26(w,p);ok(approach.length>1);eq(approach.at(-1),p.route[0]);for(let i=0;i<approach.length;i++){const v=approach[i];eq(w.cell(v.x,v.y,v.z),'aw:air');eq(w.cell(v.x,v.y+1,v.z),'aw:air');ok(w.cell(v.x,v.y-1,v.z)!=='aw:air');if(i)eq(Math.abs(v.x-approach[i-1].x)+Math.abs(v.z-approach[i-1].z),1);}
let s=puzzleStart22(5,26);for(const i of [0,0,1,1,2,2]){const d=open.devices[i],e={room:s.room,dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,device:d.id,position:d.approach,hit:d.interaction,action:d.action,weightObserved:true,weight:1};eq(undergroundDeviceStep26(closed,s,e),null);eq(undergroundDeviceStep26(open,s,{...e,hit:{...e.hit,x:e.hit.x+1}}),null);const n=undergroundDeviceStep26(open,s,e);ok(n);s=n;actions++;}ok(s.complete);
console.log(JSON.stringify({checks,actions,delta:closed.delta.length,partition:closed.partition.length,gate:closed.gate.length,closedReach:c.size,openReach:o.size,approach:approach.length}));
