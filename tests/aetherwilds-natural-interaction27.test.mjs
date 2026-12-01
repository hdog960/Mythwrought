import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseUnderground25} from '../src/aetherwilds/underground-admission-twentyfive.mjs';
import {naturalBody27,naturalSweep27,naturalRay27,observedNaturalDevice27} from '../src/aetherwilds/natural-interaction-twentyseven.mjs';
import {puzzleStart22} from '../src/aetherwilds/puzzles-twentytwo.mjs';
let checks=0,approachSweeps=0,gateSweeps=0,actions=0,hits=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const specs=[[0,2700,-2616,-61,1624,1],[1,2702,2376,-65,-2600,1],[2,2700,-312,-58,3880,0],[3,2700,-2232,-63,88,1],[4,2701,-712,-60,-680,3]],sols=[[2,0,1],[1,2,0],[0,1],[0,1,2],[0,0,1,2,2]];
const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5});
for(const [b,seed,x,y,z,rotation] of specs){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseUnderground25(w,x,y,z,{experimental:true,kind:'entry-trial',rotation}).plan;
 const c=naturalBody27(w,p,{experimental:true}),o=naturalBody27(w,p,{experimental:true,open:true});ok(c);ok(o);
 for(let i=1;i<o.approach.length;i++){const a=center(o.approach[i-1]),b=center(o.approach[i]);ok(naturalSweep27(o,a,b));ok(naturalSweep27(o,b,a));approachSweeps+=2;}
 const g=c.view.gate[0],axis=rotation%2?'x':'z',a=center(g),v={...a,[axis]:a[axis]-1},u={...a,[axis]:a[axis]+1};
 for(const width of [.4,.6,.9])for(const dy of [0,.4,.8]){const s={...v,y:v.y+dy},t={...u,y:u.y+dy};eq(naturalSweep27(c,s,t,{width}),false);eq(naturalSweep27(c,t,s,{width}),false);ok(naturalSweep27(o,s,t,{width}));ok(naturalSweep27(o,t,s,{width}));gateSweeps+=4;}
 for(const d of o.view.devices){const origin={...center(d.approach),y:d.approach.y+1.5},target={...center(d.interaction),y:d.interaction.y+.5},hit=naturalRay27(o,origin,target);ok(hit,d.id);eq([hit.x,hit.y,hit.z],[d.interaction.x,d.interaction.y,d.interaction.z]);hits++;}
 let state=puzzleStart22(b,27);for(let n=0;n<sols[b].length;n++){const d=o.view.devices[sols[b][n]],e={room:state.room,dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:state.revision,device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action,cueObserved:true,tick:n+1,weightObserved:true,weight:1};
 eq(observedNaturalDevice27(c,state,e),null);eq(observedNaturalDevice27(o,state,{...e,origin:{...e.origin,x:e.origin.x+2}}),null);const next=observedNaturalDevice27(o,state,e);ok(next,d.id);state=next;actions++;}ok(state.complete);
}
console.log(JSON.stringify({checks,approachSweeps,gateSweeps,actions,hits}));
