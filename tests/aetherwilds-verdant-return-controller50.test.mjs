import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseCompact33,compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {diagnoseArchive34} from '../src/aetherwilds/compact-archive-thirtyfour.mjs';
import {diagnoseReservoir36} from '../src/aetherwilds/reservoir-wing-thirtysix.mjs';
import {diagnoseCouncil37} from '../src/aetherwilds/council-wing-thirtyseven.mjs';
import {verdantChamberController43} from '../src/aetherwilds/verdant-chamber-controller-fortythree.mjs';
import {diagnosePortalChamber43} from '../src/aetherwilds/portal-chamber-fortythree.mjs';
import {diagnoseTrialReturn42} from '../src/aetherwilds/trial-return-fortytwo.mjs';
import {diagnoseInteriorReturn41} from '../src/aetherwilds/interior-return-fortyone.mjs';
import {diagnoseWorkshop38} from '../src/aetherwilds/workshop-wing-thirtyeight.mjs';
import {diagnoseObservatory39} from '../src/aetherwilds/observatory-wing-thirtynine.mjs';
import {undergroundStaging43} from '../src/aetherwilds/packed-staging-fortythree.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:2911,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,3912,-60,-680,{experimental:true,kind:'four',rotation:1}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side:1,offset:2}).plan,res=diagnoseReservoir36(w,p,a,{experimental:true,side:1,offset:-4}).plan,archive=diagnoseArchive34(w,p,wing,a,{experimental:true,gap:5}).plan,council=diagnoseCouncil37(w,p,res,a,{experimental:true,gap:5}).plan;
const base={plan:p,approach:a,wing,archive,variant:'compact-archive',open:[0,1,2],branchOpen:true,archiveOpen:true},workshop=diagnoseWorkshop38(w,base,res,council,{experimental:true,gap:5}).plan,observatory=diagnoseObservatory39(w,base,res,council,workshop,{experimental:true,side:-1,offset:-2,gap:5}).plan;
const ret=diagnoseInteriorReturn41(w,base,res,council,workshop,observatory,{experimental:true,kind:'observatory'}).plan;
const tr=diagnoseTrialReturn42(w,base,res,council,workshop,observatory,{experimental:true}).plan;
const prior={plan:p,approach:a,base,open:base.open,variant:'dual-return',reservoir:res,reservoirOpen:true,council,councilOpen:true,workshop,workshopOpen:true,observatory,observatoryOpen:true,interiorReturn:ret,returnOpen:true,trialReturn:tr,trialReturnOpen:true};
const vault=diagnosePortalChamber43(w,prior,{experimental:true,kind:'vault',maxAttempts:1200}).plan,inner={plan:p,approach:a,base:prior,open:base.open,variant:'portal-chamber',chamber:vault,chamberOpen:true},retreat=diagnosePortalChamber43(w,inner,{experimental:true,kind:'retreat',maxAttempts:1200}).plan;
import {verdantReturnController50} from '../src/aetherwilds/verdant-return-controller-fifty.mjs';
const c=verdantReturnController50(w,p,a,wing,archive,res,council,workshop,observatory,ret,tr,vault,retreat,{experimental:true,revision:50});assert.ok(c);
let s=c.snapshot();const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>['x','y','z'].every(k=>a[k]===b[k]),ends=(route,cell)=>{const i=route.findIndex(v=>same(v,cell));return {start:center(route[i-1]),end:center(route[i+1])};};
const v=compactOverlay33(w,p,{experimental:true,open:[0,1,2]}),ev=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision}),gate=i=>({...ev(),kind:'gate',gate:i,from:p.roomIds[i],to:p.roomIds[i+1],...ends(p.route,v.gates[i].cells[0])}),branch=(kind,q)=>({...ev(),kind:'branch',branch:kind,from:q.edge.from,to:q.edge.to,...ends(q.route,q.gate[0])});
assert.equal(c.prepare(s),null);assert.equal(c.advance(s,{...ev(),kind:'retreat-return'}),null);s=c.advance(s,gate(0));assert.ok(s);
for(const i of [2,0,1]){const d=v.devices[i];s=c.advance(s,{...ev(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action});assert.ok(s);}
s=c.advance(s,gate(1));assert.ok(s);
for(const [kind,q] of [['reservoir',res],['council',council],['vault',vault],['retreat',retreat],['trialReturn',tr],['crossing',wing],['archive',archive],['workshop',workshop],['observatory',observatory],['return',ret]]){s=c.advance(s,branch(kind,q));assert.ok(s,kind);assert.equal(c.prepare(s),null);}
s=c.advance(s,gate(2));assert.ok(s);const before=s,ready=c.prepare(s);assert.ok(ready);s=ready.state;assert.equal(c.prepare(s),null);assert.equal(c.request(before),null);assert.equal(c.request({...s}),null);assert.equal(c.request(s).returnOpen,false);assert.equal(c.staging(s).revision,1);
const q=ready.plan,e={...ev(),kind:'retreat-return',expectedStageRevision:1,from:q.edge.from,to:q.edge.to,...ends(q.route,q.gate[0])};
for(const altered of [{expectedStageRevision:0},{pending:true},{resident:false},{expectedRevision:before.revision},{start:e.end,end:e.start},{to:e.from}]){assert.equal(c.advance(s,{...e,...altered}),null);assert.equal(c.snapshot(),s);assert.equal(c.staging(s).revision,1);}
const previous=s;s=c.advance(s,e);assert.ok(s);assert.equal(s.retreatReturn,true);assert.equal(c.request(s).returnOpen,true);assert.equal(c.staging(s).revision,2);assert.equal(c.staging(s).sites[0].returnOpen,true);assert.equal(c.advance(previous,e),null);assert.equal(c.advance(s,{...e,expectedRevision:s.revision,expectedStageRevision:2}),null);assert.ok(c.close(s));assert.equal(c.request(s),null);assert.equal(c.staging(s),null);
console.log(JSON.stringify({controller:'verdant-return',revision:s.revision,route:q.route.length,stageRevisions:2,rayActions:3,priorBranchTransitions:10,newReturnTransitions:1}));
