import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseCompact33,compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {diagnoseArchive34} from '../src/aetherwilds/compact-archive-thirtyfour.mjs';
import {diagnoseReservoir36} from '../src/aetherwilds/reservoir-wing-thirtysix.mjs';
import {diagnoseCouncil37} from '../src/aetherwilds/council-wing-thirtyseven.mjs';
import {regionalController37} from '../src/aetherwilds/regional-controller-thirtyseven.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:2911,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,3912,-60,-680,{experimental:true,kind:'four',rotation:1}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side:1,offset:2}).plan,res=diagnoseReservoir36(w,p,a,{experimental:true,side:1,offset:-4}).plan,archive=diagnoseArchive34(w,p,wing,a,{experimental:true,gap:5}).plan,council=diagnoseCouncil37(w,p,res,a,{experimental:true,gap:5}).plan;
const c=regionalController37(w,p,a,wing,archive,res,council,{experimental:true,revision:37});assert.ok(c);assert.equal(regionalController37(w,p,a,wing,archive,res,council,{experimental:true}),null);
let s=c.snapshot();const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>['x','y','z'].every(k=>a[k]===b[k]),ends=(route,cell)=>{const i=route.findIndex(v=>same(v,cell));return {start:center(route[i-1]),end:center(route[i+1])};};
const v=compactOverlay33(w,p,{experimental:true,open:[0,1,2]}),ev=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision}),gate=i=>({...ev(),kind:'gate',gate:i,from:p.roomIds[i],to:p.roomIds[i+1],...ends(p.route,v.gates[i].cells[0])}),branch=(kind,q)=>({...ev(),kind:'branch',branch:kind,from:q.edge.from,to:q.edge.to,...ends(q.route,q.gate[0])});
assert.equal(c.advance(s,branch('crossing',wing)),null);assert.equal(c.request({...s}),null);s=c.advance(s,gate(0));assert.ok(s);
for(const i of [2,0,1]){const d=v.devices[i],e={...ev(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action};assert.equal(c.advance(s,{...e,target:e.origin}),null);s=c.advance(s,e);assert.ok(s);}
assert.ok(s.puzzle.complete);s=c.advance(s,gate(1));assert.ok(s);assert.equal(c.advance(s,branch('archive',archive)),null);assert.equal(c.advance(s,branch('council',council)),null);
for(const [kind,q] of [['reservoir',res],['council',council],['crossing',wing],['archive',archive]]){const e=branch(kind,q),old=s;assert.equal(c.advance(s,{...e,start:e.end,end:e.start}),null);assert.equal(c.advance(s,{...e,pending:true}),null);s=c.advance(s,e);assert.ok(s,kind);assert.equal(c.advance(old,e),null);assert.equal(s[kind],true);}
s=c.advance(s,gate(2));assert.ok(s);assert.equal(s.revision,47);const req=c.request(s);assert.ok(req.base.branchOpen&&req.base.archiveOpen&&req.reservoirOpen&&req.councilOpen);assert.deepEqual(req.open,[0,1,2]);assert.ok(c.close(s));assert.equal(c.request(s),null);
console.log(JSON.stringify({revision:s.revision,rayActions:3,mainTransitions:3,branchTransitions:4}));
