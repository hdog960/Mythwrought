import {diagnoseRetreatReturn44,retreatReturnComposite44} from '../src/aetherwilds/retreat-return-fortyfour.mjs';
import {undergroundStaging45,issuedOverlay45,decodeSection45} from '../src/aetherwilds/packed-staging-fortyfive.mjs';
import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {diagnoseCompact33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {diagnoseArchive34} from '../src/aetherwilds/compact-archive-thirtyfour.mjs';
import {diagnoseReservoir36} from '../src/aetherwilds/reservoir-wing-thirtysix.mjs';
import {diagnoseCouncil37} from '../src/aetherwilds/council-wing-thirtyseven.mjs';
import {diagnoseWorkshop38} from '../src/aetherwilds/workshop-wing-thirtyeight.mjs';
import {diagnoseObservatory39} from '../src/aetherwilds/observatory-wing-thirtynine.mjs';
import {diagnoseInteriorReturn41} from '../src/aetherwilds/interior-return-fortyone.mjs';
import {diagnoseTrialReturn42} from '../src/aetherwilds/trial-return-fortytwo.mjs';
import {diagnoseBent40} from '../src/aetherwilds/bent-extension-forty.mjs';
import {diagnosePortalChamber43,portalChamberComposite43} from '../src/aetherwilds/portal-chamber-fortythree.mjs';
import {undergroundStaging43,issuedOverlay43,decodeSection43} from '../src/aetherwilds/packed-staging-fortythree.mjs';
const key=v=>[v.x,v.y,v.z].join(','),AIR='aw:air';
function reach(v,start){const f=[start],seen=new Set([key(start)]),b=v.bounds;for(let i=0;i<f.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=f[i],q={x:u.x+dx,y:u.y,z:u.z+dz};if(q.x<b.L||q.x>b.R||q.z<b.F||q.z>b.B||seen.has(key(q))||v.cell(q.x,q.y-1,q.z)===AIR||v.cell(q.x,q.y,q.z)!==AIR||v.cell(q.x,q.y+1,q.z)!==AIR)continue;seen.add(key(q));f.push(q);}return seen;}
for(const [bi,seed,x,y,z,rotation,side,offset,rs,bs,bo] of [[0,2911,3912,-60,-680,1,1,2,1,0,0]]){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side,offset}).plan,base={plan:p,approach:a,wing,variant:'compact-wing',open:[0,1,2],branchOpen:true};let req=base,old=[...p.anchors,wing.anchor],oldKinds=['main','main','main','main','crossing'];
 if(bi===0){const archive=diagnoseArchive34(w,p,wing,a,{experimental:true,gap:5}).plan,res=diagnoseReservoir36(w,p,a,{experimental:true,side:1,offset:-4}).plan,council=diagnoseCouncil37(w,p,res,a,{experimental:true,gap:5}).plan;Object.assign(base,{archive,variant:'compact-archive',archiveOpen:true});const workshop=diagnoseWorkshop38(w,base,res,council,{experimental:true,gap:5}).plan,obs=diagnoseObservatory39(w,base,res,council,workshop,{experimental:true,side:-1,offset:-2,gap:5}).plan,ret=diagnoseInteriorReturn41(w,base,res,council,workshop,obs,{experimental:true,kind:'observatory'}).plan,tr=diagnoseTrialReturn42(w,base,res,council,workshop,obs,{experimental:true}).plan;req={plan:p,approach:a,base,open:base.open,variant:'dual-return',reservoir:res,reservoirOpen:true,council,councilOpen:true,workshop,workshopOpen:true,observatory:obs,observatoryOpen:true,interiorReturn:ret,returnOpen:true,trialReturn:tr,trialReturnOpen:true};old.push(archive.anchor,res.anchor,council.anchor,workshop.anchor,obs.anchor);oldKinds.push('archive','reservoir','council','workshop','observatory');}
 else if(bi!==1){const res=diagnoseReservoir36(w,p,a,{experimental:true,side:rs,offset:-4}).plan,council=diagnoseBent40(w,p,res,a,{experimental:true,kind:'council',side:bs,offset:bo,gap:3}).plan;req={plan:p,approach:a,base,open:base.open,variant:'bent-council',reservoir:res,reservoirOpen:true,council,councilOpen:true};old.push(res.anchor,council.anchor);oldKinds.push('reservoir','council');}

for(const kind of ['vault','retreat']){const d=diagnosePortalChamber43(w,req,{experimental:true,kind,maxAttempts:1200});assert.ok(d.plan);req={plan:p,approach:a,base:req,open:req.open,variant:'portal-chamber',chamber:d.plan,chamberOpen:true};}
const baseView=issuedOverlay43(w,req),d=diagnoseRetreatReturn44(w,req,{experimental:true}),q=d.plan;assert.ok(q,d.reason);
const wrap=(on,base=req,retreatReturn=q)=>({plan:p,approach:a,base,open:base.open,variant:'retreat-return44',retreatReturn,returnOpen:on});
const closed=issuedOverlay45(w,wrap(false)),open=issuedOverlay45(w,wrap(true));assert.ok(closed&&open);assert.equal(issuedOverlay45(w,wrap(true,{...req,chamberOpen:false})),null);assert.equal(issuedOverlay45(w,wrap(true,req,{...q})),null);assert.equal(issuedOverlay45(w,{...wrap(true),open:[0,1]}),null);
const doorKeys=new Set(q.door.map(key)),gateKeys=new Set(q.gate.map(key)),external=new Set(q.external.map(key));
for(const c of q.route){assert.ok(open.cell(c.x,c.y-1,c.z)!==AIR);assert.equal(open.cell(c.x,c.y,c.z),AIR);assert.equal(open.cell(c.x,c.y+1,c.z),AIR);}
function cut(v){const q0=q.external[0],seen=new Set([key(q0)]),todo=[q0];for(let i=0;i<todo.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=todo[i],c={x:u.x+dx,y:u.y,z:u.z+dz};if(external.has(key(c))&&!seen.has(key(c))&&v.cell(c.x,c.y,c.z)===AIR&&v.cell(c.x,c.y+1,c.z)===AIR){seen.add(key(c));todo.push(c);}}return seen.has(key(q.external.at(-1)));}
assert.equal(cut(closed),false);assert.equal(cut(open),true);
const a0=reach(baseView,p.route[0]),a1=reach(closed,p.route[0]),a2=reach(open,p.route[0]);for(const k of a0){assert.ok(a1.has(k));assert.ok(a2.has(k));}
const stage=undergroundStaging45(w,{experimental:true});const first=stage.replace(0,[req]);assert.ok(first.ok);const closedStage=stage.replace(1,[wrap(false)]);assert.ok(closedStage.ok,closedStage.reason);const openedStage=stage.replace(2,[wrap(true)]);assert.ok(openedStage.ok,openedStage.reason);assert.equal(openedStage.state.sites[0].returnOpen,true);assert.equal(openedStage.state.sites[0].chamberStates.length,2);assert.equal(openedStage.state.sites[0].chamberStates[1].kind,'retreat');
const packed=stage.inspect(3)[0],expected=new Map(open.changes.map(c=>[key(c),c])),seen=new Set();
for(const {id,data} of packed.buffers)for(const c of decodeSection45(id,data,packed.palette)){const k=key(c),v=expected.get(k);assert.ok(v&&!seen.has(k));seen.add(k);assert.equal(c.old,v.old);assert.equal(c.material,v.material);assert.equal(w.cell(c.x,c.y,c.z),c.old);assert.equal(open.cell(c.x,c.y,c.z),c.material);}
assert.equal(seen.size,expected.size);const saved=stage.snapshot();assert.equal(stage.replace(2,[wrap(false)]).reason,'revision');assert.deepEqual(stage.snapshot(),saved);assert.equal(stage.replace(3,[wrap(true,req,{...q})]).reason,'invalid-plan');assert.deepEqual(stage.snapshot(),saved);assert.ok(stage.release(3,true).ok);
const small=undergroundStaging45(w,{experimental:true,byteCap:first.state.bytes});assert.ok(small.replace(0,[req]).ok);assert.equal(small.replace(1,[wrap(true)]).reason,'byte-cap');assert.equal(small.snapshot().revision,1);
console.log(JSON.stringify({route:q.route.length,external:q.external.length,doors:q.door.length,edits:q.changes,base:baseView.changes.length,combined:seen.size,preservedReach:a0.size,closedReach:a1.size,openReach:a2.size,peak:Math.max(closedStage.peakBytes,openedStage.peakBytes),section:Math.max(...openedStage.peakSections.map(s=>s.bytes)),stagedRevisions:3}));
}
