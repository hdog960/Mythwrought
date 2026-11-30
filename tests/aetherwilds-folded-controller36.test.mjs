import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseCompact33,compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseFoldedSanctum35} from '../src/aetherwilds/folded-sanctum-thirtyfive.mjs';
import {foldedController36} from '../src/aetherwilds/folded-controller-thirtysix.mjs';
import {issuedOverlay35} from '../src/aetherwilds/archive-staging-thirtyfive.mjs';
const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>['x','y','z'].every(k=>a[k]===b[k]);
for(const [seed,x,y,z] of [[2900,-712,-63,424],[2701,-712,-60,-680]]){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),make=()=>diagnoseCompact33(w,x,y,z,{experimental:true,kind:'three',rotation:3}).plan,p=make(),a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseFoldedSanctum35(w,p,a,{experimental:true,side:1,offset:2}).plan;
 assert.ok(wing);assert.equal(foldedController36(w,p,{...wing},a,{experimental:true}),null);
 const c=foldedController36(w,p,wing,a,{experimental:true,revision:36});assert.ok(c);
 const other=make(),oa=reserveCompactApproach33(w,other,{experimental:true}),ow=diagnoseFoldedSanctum35(w,other,oa,{experimental:true,side:1,offset:2}).plan;assert.equal(foldedController36(w,other,ow,oa,{experimental:true}),null);
 let state=c.snapshot();const ev=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:state.revision});
 const v=compactOverlay33(w,p,{experimental:true,open:[0,1]}),ends=(route,gate)=>{const i=route.findIndex(q=>same(q,gate.cells?.[0]??gate[0]));return {start:center(route[i-1]),end:center(route[i+1])};};
 const gate=i=>({...ev(),kind:'gate',gate:i,from:p.roomIds[i],to:p.roomIds[i+1],...ends(p.route,v.gates[i])}),sanctum=()=>({...ev(),kind:'sanctum',from:wing.edge.from,to:wing.edge.to,...ends(wing.route,wing.gate)});
 assert.equal(c.advance(state,sanctum()),null);assert.equal(c.request({...state}),null);
 assert.equal(c.advance(state,gate(1)),null);assert.equal(c.advance(state,{...gate(0),start:gate(0).end}),null);
 state=c.advance(state,gate(0));assert.ok(state);assert.equal(c.advance(state,gate(1)),null);
 for(const i of [0,0,1,2,2]){const d=v.devices[i],e={...ev(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action};
 assert.equal(c.advance(state,{...e,target:e.origin,hit:d.interaction}),null);const old=state;state=c.advance(state,e);assert.ok(state);assert.equal(c.advance(old,e),null);}
 assert.ok(state.puzzle.complete);assert.deepEqual(state.puzzle.values,[2,1,2]);state=c.advance(state,gate(1));assert.ok(state);assert.equal(c.request(state).sanctumOpen,false);
 const before=state,e=sanctum();assert.equal(c.advance(state,{...e,start:e.end,end:e.start}),null);assert.equal(c.advance(state,{...e,expectedRevision:0}),null);assert.equal(c.advance(state,{...e,pending:true}),null);
 state=c.advance(state,e);assert.ok(state);assert.equal(state.room,3);assert.equal(state.sanctumOpen,true);assert.equal(c.advance(before,e),null);assert.equal(c.advance(state,sanctum()),null);
 const request=c.request(state),overlay=issuedOverlay35(w,request);assert.ok(overlay);for(const v of wing.gate)assert.equal(overlay.cell(v.x,v.y,v.z),'aw:air');assert.ok(c.close(state));assert.equal(c.request(state),null);
 console.log(JSON.stringify({seed,revision:state.revision,actions:5,transitions:3}));
}
