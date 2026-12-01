import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseCompact33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {compactBody34,compactSweep34,compactRay34,compactController34} from '../src/aetherwilds/compact-interaction-thirtyfour.mjs';
const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5});
for(const [seed,x,y,z,rotation,sol] of [[2900,3896,-63,856,2,[1,2,0]],[2803,3896,-60,3496,3,[0,1]]]){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),make=()=>diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation}).plan,p=make(),a=reserveCompactApproach33(w,p,{experimental:true});
 const c=compactController34(w,p,{experimental:true,revision:34});assert.ok(c);assert.equal(compactController34(w,make(),{experimental:true}),null);
 const closed=compactBody34(w,p,{experimental:true}),open=compactBody34(w,p,{experimental:true,open:[0,1,2]});let gateSweeps=0,approachSweeps=0;
 const dx=rotation===1?-1:rotation===3?1:0,dz=rotation===0?1:rotation===2?-1:0;
 for(const g of closed.view.gates){const v=center(g.cells[0]),s={...v,x:v.x-dx,z:v.z-dz},t={...v,x:v.x+dx,z:v.z+dz};
 for(const width of [.4,.6,.9])for(const dy of [0,.4,.8]){const u={...s,y:s.y+dy},v={...t,y:t.y+dy};assert.equal(compactSweep34(closed,u,v,{width}),false);assert.equal(compactSweep34(closed,v,u,{width}),false);assert.ok(compactSweep34(open,u,v,{width}));assert.ok(compactSweep34(open,v,u,{width}));gateSweeps+=4;}}
 const end=p.route.findIndex(v=>v.x===p.anchors[0].x&&v.z===p.anchors[0].z);assert.ok(end>0);const path=[...a.path,...p.route.slice(1,end+1)];
 for(let i=1;i<path.length;i++)for(const width of [.4,.6,.9]){assert.ok(compactSweep34(closed,center(path[i-1]),center(path[i]),{width}));assert.ok(compactSweep34(closed,center(path[i]),center(path[i-1]),{width}));approachSweeps+=2;}
 let state=c.snapshot();const ev=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:state.revision}),gate=i=>({...ev(),kind:'gate',gate:i,from:p.roomIds[i],to:p.roomIds[i+1]});
 assert.equal(c.advance(state,gate(1)),null);state=c.advance(state,gate(0));assert.ok(state);assert.equal(c.advance(state,gate(1)),null);
 for(let i=0;i<sol.length;i++){const d=open.view.devices[sol[i]],e={...ev(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action,cueObserved:true,tick:i+1,weightObserved:true,weight:1};
 assert.equal(c.advance(state,{...e,origin:{x:e.origin.x+1,y:e.origin.y,z:e.origin.z}}),null);
 assert.equal(c.advance(state,{...e,target:e.origin,hit:d.interaction}),null);
 const old=state;state=c.advance(state,e);assert.ok(state,d.id);assert.equal(c.advance(old,e),null);}
 assert.ok(state.puzzle.complete);for(let i=1;i<3;i++){state=c.advance(state,gate(i));assert.ok(state);}assert.deepEqual(state.open,[0,1,2]);assert.ok(c.close(state));assert.equal(compactController34(w,make(),{experimental:true}),null);
 console.log(JSON.stringify({seed,gateSweeps,approachSweeps,actions:sol.length}));
}
