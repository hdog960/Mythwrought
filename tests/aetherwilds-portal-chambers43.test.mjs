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
for(const [bi,seed,x,y,z,rotation,side,offset,rs,bs,bo] of [[0,2911,3912,-60,-680,1,1,2,1,0,0],[1,2900,3896,-63,856,2,1,2,1,0,0],[3,2700,-2232,-63,88,1,-1,1,1,1,-1],[5,2800,1224,-64,-3416,1,-1,2,-1,1,1]]){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side,offset}).plan,base={plan:p,approach:a,wing,variant:'compact-wing',open:[0,1,2],branchOpen:true};let req=base,old=[...p.anchors,wing.anchor],oldKinds=['main','main','main','main','crossing'];
 if(bi===0){const archive=diagnoseArchive34(w,p,wing,a,{experimental:true,gap:5}).plan,res=diagnoseReservoir36(w,p,a,{experimental:true,side:1,offset:-4}).plan,council=diagnoseCouncil37(w,p,res,a,{experimental:true,gap:5}).plan;Object.assign(base,{archive,variant:'compact-archive',archiveOpen:true});const workshop=diagnoseWorkshop38(w,base,res,council,{experimental:true,gap:5}).plan,obs=diagnoseObservatory39(w,base,res,council,workshop,{experimental:true,side:-1,offset:-2,gap:5}).plan,ret=diagnoseInteriorReturn41(w,base,res,council,workshop,obs,{experimental:true,kind:'observatory'}).plan,tr=diagnoseTrialReturn42(w,base,res,council,workshop,obs,{experimental:true}).plan;req={plan:p,approach:a,base,open:base.open,variant:'dual-return',reservoir:res,reservoirOpen:true,council,councilOpen:true,workshop,workshopOpen:true,observatory:obs,observatoryOpen:true,interiorReturn:ret,returnOpen:true,trialReturn:tr,trialReturnOpen:true};old.push(archive.anchor,res.anchor,council.anchor,workshop.anchor,obs.anchor);oldKinds.push('archive','reservoir','council','workshop','observatory');}
 else if(bi!==1){const res=diagnoseReservoir36(w,p,a,{experimental:true,side:rs,offset:-4}).plan,council=diagnoseBent40(w,p,res,a,{experimental:true,kind:'council',side:bs,offset:bo,gap:3}).plan;req={plan:p,approach:a,base,open:base.open,variant:'bent-council',reservoir:res,reservoirOpen:true,council,councilOpen:true};old.push(res.anchor,council.anchor);oldKinds.push('reservoir','council');}
 const root=req,chambers=[],surveys=[];
 const wrap=(b,q,on)=>({plan:p,approach:a,base:b,open:b.open,variant:'portal-chamber',chamber:q,chamberOpen:on});
 for(const kind of bi===0?['vault','retreat']:['archive']){
 const d=diagnosePortalChamber43(w,req,{experimental:true,kind,maxAttempts:1200}),q=d.plan;assert.ok(q,kind+':'+d.reason);const prior=issuedOverlay43(w,req),closed=portalChamberComposite43(w,req,q,{experimental:true,open:false}),open=portalChamberComposite43(w,req,q,{experimental:true,open:true});assert.ok(prior&&closed&&open);assert.equal(portalChamberComposite43(w,req,{...q},{experimental:true,open:true}),null);
 const door=new Set(q.door.map(key));for(const c of prior.changes)if(!door.has(key(c)))assert.equal(open.cell(c.x,c.y,c.z),c.material,'predecessor');
 const last=q.route.at(-2),dx=q.anchor.x-last.x,dz=q.anchor.z-last.z;for(const c of roomCatalog19(bi)[kind==='vault'?10:kind==='retreat'?11:5].cells)assert.equal(open.cell(q.anchor.x+dx*c.z-dz*c.x,q.anchor.y-1+c.y,q.anchor.z+dz*c.z+dx*c.x),c.material,'authored');
 for(const [i,c] of q.route.entries()){assert.ok(open.cell(c.x,c.y-1,c.z)!==AIR);assert.equal(open.cell(c.x,c.y,c.z),AIR);assert.equal(open.cell(c.x,c.y+1,c.z),AIR);if(i){const u=q.route[i-1];assert.equal(Math.abs(c.x-u.x)+Math.abs(c.z-u.z),1);}}
 for(const c of q.gate){assert.ok(closed.cell(c.x,c.y,c.z)!==AIR);assert.equal(open.cell(c.x,c.y,c.z),AIR);}for(const c of a.cells)assert.equal(open.cell(c.x,c.y,c.z),c.material);
 const before=reach(closed,p.route[0]),after=reach(open,p.route[0]);assert.equal(before.has(key(q.anchor)),false,kind+' bypass');assert.ok(after.has(key(q.anchor)),kind+' open');for(const c of [...old,...chambers.map(c=>c.anchor)]){assert.ok(before.has(key(c)));assert.ok(after.has(key(c)));}
 chambers.push(q);surveys.push({kind,attempts:d.attempts,portals:d.portals,columns:d.columns,reasons:d.reasons,route:q.route.length,doors:q.door.length,edits:q.changes,anchor:q.anchor});req=wrap(req,q,true);
 }
 const stage=undergroundStaging43(w,{experimental:true,byteCap:1048576});let rev=0;const prefix=[];
 // Every primary and existing branch prefix, with all new chambers closed.
 const prefixBase=(m,flags)=>{const z={...base,open:Array.from({length:m},(_,i)=>i),branchOpen:!!flags.crossing,...(bi===0?{archiveOpen:!!flags.archive}:{})};if(bi===1)return z;return {...root,open:z.open,base:z,reservoirOpen:!!flags.reservoir,councilOpen:!!flags.council,...(bi===0?{workshopOpen:!!flags.workshop,observatoryOpen:!!flags.observatory,returnOpen:!!flags.observatory,trialReturnOpen:!!flags.council}:{})};};
 const state=(m,flags,opens)=>{let v=prefixBase(m,flags);for(let i=0;i<chambers.length;i++)v=wrap(v,chambers[i],!!opens[i]);return v;};
 const allFlags={},steps=[];for(let m=0;m<=3;m++)steps.push([m,{},[]]);for(const k of oldKinds.slice(4)){allFlags[k]=true;steps.push([3,{...allFlags},[]]);}for(let i=0;i<chambers.length;i++)steps.push([3,{...allFlags},Array.from({length:i+1},()=>true)]);
 for(const [m,f,opens] of steps){const v=issuedOverlay43(w,state(m,f,opens));assert.ok(v);const seen=reach(v,p.route[0]);for(let j=0;j<old.length;j++)assert.equal(seen.has(key(old[j])),j<4?j<=m:!!f[oldKinds[j]],'old prefix '+bi+' '+j);for(let j=0;j<chambers.length;j++)assert.equal(seen.has(key(chambers[j].anchor)),!!opens[j],'new prefix '+bi+' '+j);prefix.push(seen.size);}
 if(chambers.length===2)assert.equal(issuedOverlay43(w,state(3,allFlags,[false,true])),null);
 const held=state(3,allFlags,[]);assert.ok(stage.replace(rev++,[held]).ok);let peak=0,section=0;
 for(let i=0;i<chambers.length;i++){const request=state(3,allFlags,Array.from({length:i+1},()=>true)),next=stage.replace(rev++,[request]);assert.ok(next.ok,next.reason);peak=Math.max(peak,next.peakBytes);section=Math.max(section,...next.peakSections.map(s=>s.bytes));assert.equal(next.state.sites[0].chamberStates[i].open,true);}
 const v=stage.inspect(rev)[0],overlay=issuedOverlay43(w,req),m=new Map(overlay.changes.map(c=>[key(c),c])),seen=new Set();
 for(const {id,data} of v.buffers)for(const c of decodeSection43(id,data,v.palette)){const k=key(c),t=m.get(k);assert.ok(t&&!seen.has(k));seen.add(k);assert.equal(c.old,t.old);assert.equal(c.material,t.material);assert.equal(w.cell(c.x,c.y,c.z),c.old);assert.equal(overlay.cell(c.x,c.y,c.z),c.material);}
 assert.equal(seen.size,m.size);const snapshot=stage.snapshot();assert.equal(stage.replace(rev-1,[req]).reason,'revision');assert.deepEqual(stage.snapshot(),snapshot);assert.ok(stage.release(rev,true).ok);
 console.log(JSON.stringify({bi,surveys,combined:seen.size,prefix,peak,maxSection:section,stagedRevisions:rev}));
}
