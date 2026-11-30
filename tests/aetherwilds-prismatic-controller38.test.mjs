import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseCompact33,compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseFoldedSanctum35} from '../src/aetherwilds/folded-sanctum-thirtyfive.mjs';
import {diagnosePrismaticWing37} from '../src/aetherwilds/prismatic-wings-thirtyseven.mjs';
import {prismaticController38} from '../src/aetherwilds/prismatic-controller-thirtyeight.mjs';
import {undergroundStaging38,issuedOverlay38} from '../src/aetherwilds/packed-staging-thirtyeight.mjs';
const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>['x','y','z'].every(k=>a[k]===b[k]);
for(const [seed,x,y,z,co,ro,order] of [[2900,-712,-63,424,-3,-4,['crossing','sanctum','reservoir']],[2701,-712,-60,-680,-4,2,['reservoir','crossing','sanctum']]]){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'three',rotation:3}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),f=diagnoseFoldedSanctum35(w,p,a,{experimental:true,side:1,offset:2}).plan,c=diagnosePrismaticWing37(w,p,f,a,{experimental:true,kind:'crossing',side:-1,offset:co}).plan,r=diagnosePrismaticWing37(w,p,f,a,{experimental:true,kind:'reservoir',side:1,offset:ro}).plan;
 assert.equal(prismaticController38(w,p,f,a,{...c},r,{experimental:true}),null);
 const control=prismaticController38(w,p,f,a,c,r,{experimental:true,revision:38});assert.ok(control);assert.equal(prismaticController38(w,p,f,a,c,r,{experimental:true}),null);
 let state=control.snapshot();const ev=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:state.revision}),v=compactOverlay33(w,p,{experimental:true,open:[0,1]}),ends=(route,gate)=>{const i=route.findIndex(q=>same(q,gate.cells?.[0]??gate[0]));return {start:center(route[i-1]),end:center(route[i+1])};};
 const gate=i=>({...ev(),kind:'gate',gate:i,from:p.roomIds[i],to:p.roomIds[i+1],...ends(p.route,v.gates[i])}),branch=k=>{const q={crossing:c,reservoir:r,sanctum:f}[k];return {...ev(),kind:k==='sanctum'?'sanctum':'branch',branch:k,from:q.edge.from,to:q.edge.to,...ends(q.route,q.gate)};};
 for(const k of order)assert.equal(control.advance(state,branch(k)),null);assert.equal(control.request({...state}),null);
 state=control.advance(state,gate(0));assert.ok(state);assert.equal(control.advance(state,branch('reservoir')),null);
 for(const i of [0,0,1,2,2]){const d=v.devices[i],e={...ev(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action};state=control.advance(state,e);assert.ok(state);}
 assert.ok(state.puzzle.complete);state=control.advance(state,gate(1));assert.ok(state);const staging=undergroundStaging38(w,{experimental:true,byteCap:800000});let rev=0;assert.ok(staging.replace(rev++,[control.request(state)]).ok);
 for(const k of order){const e=branch(k),old=state;assert.equal(control.advance(state,{...e,start:e.end,end:e.start}),null);assert.equal(control.advance(state,{...e,expectedRevision:0}),null);assert.equal(control.advance(state,{...e,pending:true}),null);state=control.advance(state,e);assert.ok(state);assert.equal(state.revision,old.revision+1);assert.equal(control.advance(old,e),null);assert.equal(control.advance(state,branch(k)),null);
 const req=control.request(state),o=issuedOverlay38(w,req);assert.ok(o);const q={crossing:c,reservoir:r,sanctum:f}[k];for(const g of q.gate)assert.equal(o.cell(g.x,g.y,g.z),'aw:air');const next=staging.replace(rev++,[req]);assert.ok(next.ok,next.reason);assert.ok(next.peakBytes<800000);}
 assert.equal(state.room,3);assert.ok(state.crossing&&state.reservoir&&state.sanctumOpen);assert.ok(control.close(state));assert.equal(control.request(state),null);assert.ok(staging.release(rev,true).ok);
 console.log(JSON.stringify({seed,revision:state.revision,actions:5,transitions:5,stagedRevisions:rev}));
}
