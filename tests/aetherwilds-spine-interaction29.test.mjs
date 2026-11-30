import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseSpine28} from '../src/aetherwilds/natural-spine-twentyeight.mjs';
import {spineController29,spineBody29,spineSweep29} from '../src/aetherwilds/spine-interaction-twentynine.mjs';
let checks=0,actions=0,gateSweeps=0,approachSweeps=0,transitions=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const specs=[[0,2911,3912,-60,-680,1,'four'],[1,2900,3896,-63,856,2,'three'],[2,2803,3896,-60,3496,3,'three'],[3,2903,56,-64,2008,3,'three'],[4,2900,-712,-63,424,3,'three'],[5,2800,1224,-64,-3416,1,'four']],sols=[[2,0,1],[1,2,0],[0,1],[0,1,2],[0,0,1,2,2],[0,0,1,1,2,2]];
const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5});
for(const [b,seed,x,y,z,rotation,kind] of specs){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseSpine28(w,x,y,z,{experimental:true,kind,rotation}).plan;
 const ctl=spineController29(w,p,{experimental:true,revision:29});ok(ctl);eq(spineController29(w,p,{experimental:true}),null);
 let state=ctl.snapshot();const event=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:state.revision});const gate=i=>({kind:'gate',gate:i,from:p.roomIds[i],to:p.roomIds[i+1],...event()});
 const old=state;state=ctl.advance(state,gate(0));ok(state);transitions++;eq(ctl.advance(old,{...gate(0),expectedRevision:old.revision}),null);eq(ctl.advance({...state},gate(1)),null);eq(ctl.advance(state,gate(1)),null);
 const q=spineBody29(w,p,{experimental:true,open:state.open});for(let n=0;n<sols[b].length;n++){const d=q.view.devices[sols[b][n]],e={...event(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action,cueObserved:true,tick:n+1,weightObserved:true,weight:1};
 eq(ctl.advance(state,{...e,target:{...e.target,y:99}}),null);const last=state;state=ctl.advance(state,e);ok(state,d.id);eq(ctl.advance(last,e),null);actions++;}
 ok(state.puzzle.complete);
 for(let i=1;i<p.roomIds.length-1;i++){state=ctl.advance(state,gate(i));ok(state);transitions++;}
 const all=state.open,c=spineBody29(w,p,{experimental:true}),o=spineBody29(w,p,{experimental:true,open:all});
 for(const g of c.view.gates){const a=center(g.cells[0]),axis=rotation%2?'x':'z',s={...a,[axis]:a[axis]-1},t={...a,[axis]:a[axis]+1};for(const width of [.4,.6,.9])for(const dy of [0,.4,.8]){const u={...s,y:s.y+dy},v={...t,y:t.y+dy};eq(spineSweep29(c,u,v,{width}),false);eq(spineSweep29(c,v,u,{width}),false);ok(spineSweep29(o,u,v,{width}));ok(spineSweep29(o,v,u,{width}));gateSweeps+=4;}}
 // Centerline from natural anchor to first room only, not entire cave access.
 const stop=p.route.findIndex(v=>v.x===p.anchors[0].x&&v.z===p.anchors[0].z);ok(stop>0);
 for(let i=1;i<=stop;i++){ok(spineSweep29(c,center(p.route[i-1]),center(p.route[i])));ok(spineSweep29(c,center(p.route[i]),center(p.route[i-1])));approachSweeps+=2;}
 ok(ctl.close(state));eq(ctl.advance(state,gate(0)),null);eq(spineController29(w,p,{experimental:true}),null);
}
console.log(JSON.stringify({checks,actions,gateSweeps,approachSweeps,transitions}));
