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
import {diagnoseRegionalPortal46,regionalPortalComposite46} from '../src/aetherwilds/regional-portal-fortysix.mjs';
import {undergroundStaging46,issuedOverlay46,decodeSection46} from '../src/aetherwilds/packed-staging-fortysix.mjs';
import {diagnoseSparsePortal47,sparsePortalComposite47} from '../src/aetherwilds/sparse-portal-fortyseven.mjs';
import {undergroundStaging47,issuedOverlay47,decodeSection47} from '../src/aetherwilds/packed-staging-fortyseven.mjs';
import {diagnoseReturn35} from '../src/aetherwilds/archive-return-thirtyfive.mjs';
import {diagnoseFoldedSanctum35} from '../src/aetherwilds/folded-sanctum-thirtyfive.mjs';
import {diagnosePrismaticWing37} from '../src/aetherwilds/prismatic-wings-thirtyseven.mjs';
import {diagnoseCompactPortal48,compactPortalComposite48} from '../src/aetherwilds/compact-portal-fortyeight.mjs';
import {undergroundStaging48,issuedOverlay48,decodeSection48} from '../src/aetherwilds/packed-staging-fortyeight.mjs';
import {diagnoseTrialPortal49,trialPortalComposite49} from '../src/aetherwilds/trial-portal-fortynine.mjs';
import {undergroundStaging49,issuedOverlay49,decodeSection49} from '../src/aetherwilds/packed-staging-fortynine.mjs';
import {compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {surveyAlternateSites50} from '../src/aetherwilds/alternate-sites-fifty.mjs';
for(const biome of ['elderwood','fungal-expanse']){
 const s=surveyAlternateSites50(biome,{experimental:true});assert.ok(s);assert.ok(s.full<=64);assert.ok(s.locations<=4800);console.log(JSON.stringify({biome,locations:s.locations,anchors:s.anchors,full:s.full,sparse:s.sparse,reasons:s.reasons,records:s.records.map(({seed,x,y,z,rotation})=>({seed,x,y,z,rotation}))}));
 for(const {w,p,approach:a,seed} of s.records){
 const bi=biome==='elderwood'?1:2;
 let chosen=null;
 for(const side of [-1,1]){for(const offset of [2,-2,3,-3]){const wing=diagnoseOptional33(w,p,a,{experimental:true,side,offset}).plan;if(!wing)continue;const b={plan:p,approach:a,wing,variant:'compact-wing',open:[0,1,2],branchOpen:true};for(const rs of [-1,1]){const res=diagnoseReservoir36(w,p,a,{experimental:true,side:rs,offset:-4}).plan;if(!res)continue;for(const bs of [-1,1])for(const off of [-3,-1,1,3]){const council=diagnoseBent40(w,p,res,a,{experimental:true,kind:'council',side:bs,offset:off,gap:3}).plan;if(!council)continue;const r={plan:p,approach:a,base:b,open:b.open,variant:'bent-council',reservoir:res,reservoirOpen:true,council,councilOpen:true};if(issuedOverlay49(w,r)){chosen={r,wing,res,council,side,offset,rs,bs,off};break;}}if(chosen)break;}if(chosen)break;}if(chosen)break;}
 if(!chosen){console.log(JSON.stringify({biome,seed,site:p.id,reason:'no-combined-parent'}));continue;}
 let prior=chosen.r,anchors=[...p.anchors,chosen.wing.anchor,chosen.res.anchor,chosen.council.anchor];
 const wrap=(b,q,on)=>({plan:p,approach:a,base:b,open:b.open,variant:'trial-portal49',chamber:q,chamberOpen:on});
 console.log(JSON.stringify({biome,seed,site:p.id,parent:{side:chosen.side,offset:chosen.offset,rs:chosen.rs,bs:chosen.bs,off:chosen.off},base:issuedOverlay49(w,prior).changes.length}));
 for(const kind of ['archive','workshop','observatory','vault','retreat']){
 if(kind==='workshop'&&!anchors.some(v=>v===prior.chamber?.anchor)||kind==='observatory'&&prior.chamber?.kind!=='workshop'||kind==='retreat'&&prior.chamber?.kind!=='vault')continue;
 const d=diagnoseTrialPortal49(w,prior,{experimental:true,kind,maxAttempts:480});console.log(JSON.stringify({biome,seed,kind,reason:d.reason,attempts:d.attempts,reasons:d.reasons}));if(!d.plan)continue;
 const q=d.plan,old=issuedOverlay49(w,prior),closed=trialPortalComposite49(w,prior,q,{experimental:true,open:false}),open=trialPortalComposite49(w,prior,q,{experimental:true,open:true});assert.ok(old&&closed&&open);const doors=new Set(q.door.map(key));for(const c of old.changes)if(!doors.has(key(c)))assert.equal(open.cell(c.x,c.y,c.z),c.material);
 const last=q.route.at(-2),dx=q.anchor.x-last.x,dz=q.anchor.z-last.z;for(const c of roomCatalog19(bi)[{archive:5,workshop:8,observatory:9,vault:10,retreat:11}[kind]].cells)assert.equal(open.cell(q.anchor.x+dx*c.z-dz*c.x,q.anchor.y-1+c.y,q.anchor.z+dz*c.z+dx*c.x),c.material);
 const before=reach(closed,p.route[0]),after=reach(open,p.route[0]);assert.equal(before.has(key(q.anchor)),false);assert.ok(after.has(key(q.anchor)));for(const c of anchors){assert.ok(before.has(key(c)));assert.ok(after.has(key(c)));}
 const st=undergroundStaging49(w,{experimental:true});assert.ok(st.replace(0,[wrap(prior,q,false)]).ok);const next=st.replace(1,[wrap(prior,q,true)]);assert.ok(next.ok,next.reason);const v=st.inspect(2)[0],m=new Map(open.changes.map(c=>[key(c),c]));let n=0;for(const {id,data} of v.buffers)for(const c of decodeSection49(id,data,v.palette)){const k=key(c),t=m.get(k);assert.ok(t);assert.equal(c.old,t.old);assert.equal(c.material,t.material);assert.equal(w.cell(c.x,c.y,c.z),c.old);assert.equal(open.cell(c.x,c.y,c.z),c.material);m.delete(k);n++;}assert.equal(m.size,0);assert.ok(st.release(2,true).ok);
 prior=wrap(prior,q,true);anchors.push(q.anchor);console.log(JSON.stringify({biome,seed,kind,admitted:true,combined:n,peak:next.peakBytes,rooms:anchors.length,route:q.route.length,edits:q.changes}));
 }
 if(anchors.length>=12)break;
 }
}
