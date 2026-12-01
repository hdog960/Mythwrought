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
let admissions=0;
for(const bi of [1,5]){
 const [seed,x,y,z,rotation]=bi===5?[2800,1224,-64,-3416,1]:[2900,3896,-63,856,2];
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side:bi===5?-1:1,offset:2}).plan;
 let prior={plan:p,approach:a,wing,variant:'compact-wing',open:[0,1,2],branchOpen:true},anchors=[...p.anchors,wing.anchor],kinds;
 const wrap=(b,q,on,variant='trial-portal49')=>({plan:p,approach:a,base:b,open:b.open,variant,chamber:q,chamberOpen:on});
 if(bi===5){const res=diagnoseReservoir36(w,p,a,{experimental:true,side:-1,offset:-4}).plan,council=diagnoseBent40(w,p,res,a,{experimental:true,kind:'council',side:1,offset:1,gap:3}).plan;prior={plan:p,approach:a,base:prior,open:prior.open,variant:'bent-council',reservoir:res,reservoirOpen:true,council,councilOpen:true};anchors.push(res.anchor,council.anchor);kinds=['archive','workshop','observatory','vault','retreat'];}
 else{const ar=diagnosePortalChamber43(w,prior,{experimental:true,kind:'archive',maxAttempts:1200}).plan;assert.ok(ar);prior=wrap(prior,ar,true,'portal-chamber');anchors.push(ar.anchor);for(const kind of ['workshop','observatory']){const q=diagnoseRegionalPortal46(w,prior,{experimental:true,kind,maxAttempts:1200}).plan;assert.ok(q);prior=wrap(prior,q,true,'regional-portal46');anchors.push(q.anchor);}kinds=['reservoir','council','vault','retreat'];}
 const dv=compactOverlay33(w,p,{experimental:true,open:[0,1,2]}).devices;
 for(const kind of kinds){
 if(kind==='observatory'&&prior.chamber?.kind!=='workshop'||kind==='retreat'&&prior.chamber?.kind!=='vault'||bi===1&&kind==='council'&&prior.chamber?.kind!=='reservoir'||bi===1&&kind==='vault'&&prior.chamber?.kind!=='council')continue;
 const d=diagnoseTrialPortal49(w,prior,{experimental:true,kind,maxAttempts:1200});console.log(JSON.stringify({bi,kind,reason:d.reason,attempts:d.attempts,portals:d.portals,columns:d.columns,required:d.required,reasons:d.reasons}));
 if(!d.plan)continue;
 const q=d.plan,old=issuedOverlay49(w,prior),closed=trialPortalComposite49(w,prior,q,{experimental:true,open:false}),open=trialPortalComposite49(w,prior,q,{experimental:true,open:true});assert.ok(old&&closed&&open,kind+' composite');assert.equal(trialPortalComposite49(w,prior,{...q},{experimental:true,open:true}),null);
 const doors=new Set(q.door.map(key));for(const c of old.changes)if(!doors.has(key(c)))assert.equal(open.cell(c.x,c.y,c.z),c.material);
 const last=q.route.at(-2),dx=q.anchor.x-last.x,dz=q.anchor.z-last.z;for(const c of roomCatalog19(bi)[{reservoir:6,archive:5,council:7,workshop:8,observatory:9,vault:10,retreat:11}[kind]].cells)assert.equal(open.cell(q.anchor.x+dx*c.z-dz*c.x,q.anchor.y-1+c.y,q.anchor.z+dz*c.z+dx*c.x),c.material);
 for(const [i,c] of q.route.entries()){assert.ok(open.cell(c.x,c.y-1,c.z)!==AIR);assert.equal(open.cell(c.x,c.y,c.z),AIR);assert.equal(open.cell(c.x,c.y+1,c.z),AIR);if(i){const u=q.route[i-1];assert.equal(Math.abs(c.x-u.x)+Math.abs(c.z-u.z),1);}}
 for(const c of q.gate){assert.ok(closed.cell(c.x,c.y,c.z)!==AIR);assert.equal(open.cell(c.x,c.y,c.z),AIR);}for(const c of a.cells)assert.equal(open.cell(c.x,c.y,c.z),c.material);for(const d0 of dv)for(const c of [...d0.cells,d0.approach,d0.interaction,{...d0.approach,y:d0.approach.y-1},{...d0.approach,y:d0.approach.y+1}])assert.equal(open.cell(c.x,c.y,c.z),old.cell(c.x,c.y,c.z));
 const before=reach(closed,p.route[0]),after=reach(open,p.route[0]);assert.equal(before.has(key(q.anchor)),false,kind+' bypass');assert.ok(after.has(key(q.anchor)),kind+' unreachable');for(const c of anchors){assert.ok(before.has(key(c)));assert.ok(after.has(key(c)));}
 const stage=undergroundStaging49(w,{experimental:true});assert.ok(stage.replace(0,[wrap(prior,q,false)]).ok);const next=stage.replace(1,[wrap(prior,q,true)]);assert.ok(next.ok,next.reason);const v=stage.inspect(2)[0],m=new Map(open.changes.map(c=>[key(c),c])),seen=new Set();for(const {id,data} of v.buffers)for(const c of decodeSection49(id,data,v.palette)){const k=key(c),t=m.get(k);assert.ok(t&&!seen.has(k));seen.add(k);assert.equal(c.old,t.old);assert.equal(c.material,t.material);assert.equal(w.cell(c.x,c.y,c.z),c.old);assert.equal(open.cell(c.x,c.y,c.z),c.material);}assert.equal(seen.size,m.size);assert.ok(seen.size<=96000);const snapshot=stage.snapshot();assert.equal(stage.replace(1,[wrap(prior,q,true)]).reason,'revision');assert.deepEqual(stage.snapshot(),snapshot);assert.ok(stage.release(2,true).ok);
 const newRoom=bi!==5||kind==='retreat';if(newRoom)admissions++;anchors.push(q.anchor);prior=wrap(prior,q,true);console.log(JSON.stringify({bi,kind,admitted:true,newRoom,edits:q.changes,route:q.route.length,doors:q.door.length,combined:seen.size,peak:next.peakBytes,section:Math.max(...next.peakSections.map(s=>s.bytes)),anchor:q.anchor,regionCount:anchors.length}));
 }
}
assert.ok(admissions>0);
