import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseCompact33,compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {diagnoseArchive34} from '../src/aetherwilds/compact-archive-thirtyfour.mjs';
import {diagnoseReservoir36} from '../src/aetherwilds/reservoir-wing-thirtysix.mjs';
import {diagnoseBent40} from '../src/aetherwilds/bent-extension-forty.mjs';
import {diagnoseReturn35} from '../src/aetherwilds/archive-return-thirtyfive.mjs';
import {undergroundStaging40} from '../src/aetherwilds/packed-staging-forty.mjs';
import {bentController40} from '../src/aetherwilds/bent-controller-forty.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:2803,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,3896,-60,3496,{experimental:true,kind:'four',rotation:3}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side:1,offset:2}).plan,res=diagnoseReservoir36(w,p,a,{experimental:true,side:1,offset:-4}).plan,archive=diagnoseArchive34(w,p,wing,a,{experimental:true,gap:5}).plan,council=diagnoseBent40(w,p,res,a,{experimental:true,kind:'council',side:-1,offset:-3,gap:3}).plan,ret=diagnoseReturn35(w,p,wing,archive,a,{experimental:true,side:-1,offset:2,clearance:3,width:1}).plan;
const c=bentController40(w,p,a,wing,archive,res,council,ret,{experimental:true,revision:40});assert.ok(c);assert.equal(bentController40(w,p,a,wing,archive,res,council,ret,{experimental:true}),null);
let s=c.snapshot();const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>['x','y','z'].every(k=>a[k]===b[k]),ends=(route,cell)=>{const i=route.findIndex(v=>same(v,cell));return {start:center(route[i-1]),end:center(route[i+1])};};
const v=compactOverlay33(w,p,{experimental:true,open:[0,1,2]}),ev=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision}),gate=i=>({...ev(),kind:'gate',gate:i,from:p.roomIds[i],to:p.roomIds[i+1],...ends(p.route,v.gates[i].cells[0])}),branch=(kind,q)=>({...ev(),kind:'branch',branch:kind,from:q.edge.from,to:q.edge.to,...ends(q.route,q.gate[0])});
assert.equal(c.advance(s,branch('crossing',wing)),null);assert.equal(c.request({...s}),null);s=c.advance(s,gate(0));assert.ok(s);
for(const i of [0,1]){const d=v.devices[i],e={...ev(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action};assert.equal(c.advance(s,{...e,target:e.origin}),null);s=c.advance(s,e);assert.ok(s);}
assert.ok(s.puzzle.complete);s=c.advance(s,gate(1));assert.ok(s);assert.equal(c.advance(s,branch('archive',archive)),null);assert.equal(c.advance(s,branch('council',council)),null);assert.equal(c.advance(s,branch('return',ret)),null);
const stage=undergroundStaging40(w,{experimental:true,byteCap:800000});let rev=0;assert.ok(stage.replace(rev++,[c.request(s)]).ok);
for(const [kind,q] of [['reservoir',res],['council',council],['crossing',wing],['archive',archive],['return',ret]]){const e=branch(kind,q),old=s;assert.equal(c.advance(s,{...e,start:e.end,end:e.start}),null);assert.equal(c.advance(s,{...e,pending:true}),null);s=c.advance(s,e);assert.ok(s,kind);assert.equal(c.advance(old,e),null);assert.equal(s[kind],true);const next=stage.replace(rev++,[c.request(s)]);assert.ok(next.ok,next.reason);assert.ok(next.peakBytes<800000);}
s=c.advance(s,gate(2));assert.ok(s);assert.equal(s.revision,50);const req=c.request(s);assert.ok(req.base.branchOpen&&req.base.archiveOpen&&req.reservoirOpen&&req.councilOpen);assert.deepEqual(req.open,[0,1,2]);assert.ok(req.base.returnOpen);assert.ok(stage.replace(rev++,[req]).ok);assert.ok(stage.release(rev,true).ok);assert.ok(c.close(s));assert.equal(c.request(s),null);
console.log(JSON.stringify({revision:s.revision,rayActions:2,mainTransitions:3,branchTransitions:5,stagedRevisions:rev}));
