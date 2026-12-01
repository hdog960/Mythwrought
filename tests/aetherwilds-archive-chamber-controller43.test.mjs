import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseCompact33,compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {diagnoseReservoir36} from '../src/aetherwilds/reservoir-wing-thirtysix.mjs';
import {diagnoseBent40} from '../src/aetherwilds/bent-extension-forty.mjs';
import {diagnosePortalChamber43} from '../src/aetherwilds/portal-chamber-fortythree.mjs';
import {archiveChamberController43} from '../src/aetherwilds/archive-chamber-controller-fortythree.mjs';
import {undergroundStaging43} from '../src/aetherwilds/packed-staging-fortythree.mjs';
const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>['x','y','z'].every(k=>a[k]===b[k]),ends=(route,cell)=>{const i=route.findIndex(v=>same(v,cell));return {start:center(route[i-1]),end:center(route[i+1])};};
for(const [bi,seed,x,y,z,rotation,side,offset,rs,bs,bo,puzzle] of [[1,2900,3896,-63,856,2,1,2,1,0,0,[1,2,0]],[3,2700,-2232,-63,88,1,-1,1,1,1,-1,[0,1,2]],[5,2800,1224,-64,-3416,1,-1,2,-1,1,1,[0,0,1,1,2,2]]]){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side,offset}).plan,base={plan:p,approach:a,wing,variant:'compact-wing',open:[0,1,2],branchOpen:true};
 const res=bi===1?null:diagnoseReservoir36(w,p,a,{experimental:true,side:rs,offset:-4}).plan,council=res?diagnoseBent40(w,p,res,a,{experimental:true,kind:'council',side:bs,offset:bo,gap:3}).plan:null,prior=res?{plan:p,approach:a,base,open:base.open,variant:'bent-council',reservoir:res,reservoirOpen:true,council,councilOpen:true}:base,chamber=diagnosePortalChamber43(w,prior,{experimental:true,kind:'archive',maxAttempts:1200}).plan;
 const c=archiveChamberController43(w,p,a,wing,res,council,chamber,{experimental:true,revision:43});assert.ok(c);assert.equal(archiveChamberController43(w,p,a,wing,res,council,chamber,{experimental:true}),null);
 let s=c.snapshot();const v=compactOverlay33(w,p,{experimental:true,open:[0,1,2]}),ev=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision}),gate=i=>({...ev(),kind:'gate',gate:i,from:p.roomIds[i],to:p.roomIds[i+1],...ends(p.route,v.gates[i].cells[0])}),branch=(kind,q)=>({...ev(),kind:'branch',branch:kind,from:q.edge.from,to:q.edge.to,...ends(q.route,q.gate[0])});
 assert.equal(c.advance(s,branch('archive',chamber)),null);assert.equal(c.request({...s}),null);s=c.advance(s,gate(0));assert.ok(s);
 let tick=0;for(const i of puzzle){const d=v.devices[i],e={...ev(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action,cueObserved:true,tick:++tick,weightObserved:true,weight:1};assert.equal(c.advance(s,{...e,target:e.origin}),null);s=c.advance(s,e);assert.ok(s);}
 assert.ok(s.puzzle.complete);s=c.advance(s,gate(1));assert.ok(s);assert.equal(c.advance(s,branch('archive',chamber)),null);
 if(res)assert.equal(c.advance(s,branch('council',council)),null);else assert.equal(c.advance(s,{...ev(),kind:'branch',branch:'reservoir'}),null);
 const stage=undergroundStaging43(w,{experimental:true,byteCap:1048576});let rev=0;assert.ok(stage.replace(rev++,[c.request(s)]).ok);
 for(const [kind,q] of [...(res?[['reservoir',res],['council',council]]:[]),['crossing',wing],['archive',chamber]]){const e=branch(kind,q),old=s;assert.equal(c.advance(s,{...e,start:e.end,end:e.start}),null);assert.equal(c.advance(s,{...e,pending:true}),null);s=c.advance(s,e);assert.ok(s,kind);assert.equal(c.advance(old,e),null);assert.equal(s[kind],true);const next=stage.replace(rev++,[c.request(s)]);assert.ok(next.ok,next.reason);assert.ok(next.peakBytes<1048576);}
 s=c.advance(s,gate(2));assert.ok(s);const req=c.request(s);assert.ok(req.chamberOpen);assert.deepEqual(req.open,[0,1,2]);assert.ok(stage.replace(rev++,[req]).ok);assert.equal(stage.snapshot().sites[0].chamberStates[0].open,true);assert.ok(stage.release(rev,true).ok);assert.ok(c.close(s));assert.equal(c.request(s),null);
 console.log(JSON.stringify({bi,revision:s.revision,rayActions:puzzle.length,mainTransitions:3,branchTransitions:res?4:2,stagedRevisions:rev}));
}
