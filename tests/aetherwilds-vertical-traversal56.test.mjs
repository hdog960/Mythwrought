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
import {frontierProgression54} from '../src/aetherwilds/frontier-progression-fiftyfour.mjs';
import {diagnoseVerticalWing54,verticalWingOverlay54,supportedStairRoute54} from '../src/aetherwilds/vertical-wing-fiftyfour.mjs';
import {undergroundStaging54,issuedOverlay54,decodeSection54} from '../src/aetherwilds/packed-staging-fiftyfour.mjs';
import {diagnoseFoldedLevel55,foldedLevelOverlay55} from '../src/aetherwilds/folded-level-fiftyfive.mjs';
import {frontierProgression55} from '../src/aetherwilds/frontier-progression-fiftyfive.mjs';
import {undergroundStaging55,issuedOverlay55,decodeSection55} from '../src/aetherwilds/packed-staging-fiftyfive.mjs';
import {certifyVerticalTraversal56,verticalTraversalPreview56} from '../src/aetherwilds/vertical-traversal-fiftysix.mjs';
const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>key(a)===key(b);
for(const bi of [2]){
 const [seed,x,y,z,rotation]=bi===1?[2900,3896,-63,856,2]:[2803,3896,-60,3496,3];
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side:1,offset:2}).plan;
 let prior={plan:p,approach:a,wing,variant:'compact-wing',open:[0,1,2],branchOpen:true},ordered=[wing];
 const add=(kind,fn,variant)=>{const d=fn(w,prior,{experimental:true,kind,maxAttempts:1200});assert.ok(d.plan,kind+' '+d.reason);prior={plan:p,approach:a,base:prior,open:prior.open,variant,chamber:d.plan,chamberOpen:true};ordered.push(d.plan);return d.plan;};
 if(bi===2){const res=diagnoseReservoir36(w,p,a,{experimental:true,side:1,offset:-4}).plan,council=diagnoseBent40(w,p,res,a,{experimental:true,kind:'council',side:-1,offset:-3,gap:3}).plan,archive=diagnoseArchive34(w,p,wing,a,{experimental:true,gap:5}).plan,ret=diagnoseReturn35(w,p,wing,archive,a,{experimental:true,side:-1,offset:2,clearance:3,width:1}).plan;const base={...prior,variant:'compact-return',archive,returnPlan:ret,archiveOpen:true,returnOpen:true};prior={plan:p,approach:a,base,open:base.open,variant:'bent-council',reservoir:res,reservoirOpen:true,council,councilOpen:true};ordered.push(archive,res,council,ret);for(const kind of ['workshop','observatory'])add(kind,diagnoseSparsePortal47,'sparse-portal47');}
 else{add('archive',diagnosePortalChamber43,'portal-chamber');for(const kind of ['workshop','observatory'])add(kind,diagnoseRegionalPortal46,'regional-portal46');}
 const d=diagnoseVerticalWing54(w,prior,{experimental:true,kind:'vault',cohort:'lower',maxAttempts:27});assert.ok(d.plan);prior={plan:p,approach:a,base:prior,open:prior.open,variant:'vertical-wing54',chamber:d.plan,chamberOpen:true};ordered.push(d.plan);
 const vault=prior.chamber,result=diagnoseFoldedLevel55(w,prior,{experimental:true,kind:'retreat',cohort:'lower',fold:false,maxAttempts:1});assert.ok(result.plan);const retreat=result.plan;
 const req={plan:p,approach:a,base:prior,open:prior.open,variant:'folded-level55',chamber:retreat,chamberOpen:true};
 const summary=[];
 for(const q of [vault,retreat])for(const reverse of [false,true]){
 const cert=certifyVerticalTraversal56(w,req,q.id,{experimental:true,reverse});assert.ok(cert,q.kind+' '+reverse);
 assert.equal(cert.steps.length,q.route.length-1);assert.equal(cert.rise-cert.drop,reverse?-q.rise:q.rise);
 assert.equal(certifyVerticalTraversal56(w,req,q.id,{experimental:true,width:1.01}),null);assert.equal(certifyVerticalTraversal56(w,req,q.id,{experimental:true,height:2.51}),null);
 assert.equal(verticalTraversalPreview56(w,req,{...cert},{experimental:true}),null);assert.equal(verticalTraversalPreview56(w,{...req},cert,{experimental:true}),null);
 const controller=verticalTraversalPreview56(w,req,cert,{experimental:true,revision:56});assert.ok(controller);
 let s=controller.snapshot();for(const step of cert.steps)for(let i=1;i<step.poses.length;i++){
 const old=s,e={expectedRevision:s.revision,dimension:'aetherwilds_v1',resident:true,pending:false,request:req,chamber:q.id,from:s.position,to:step.poses[i]};
 assert.equal(controller.advance(s,{...e,expectedRevision:s.revision-1}),null);assert.equal(controller.advance(s,{...e,pending:true}),null);assert.equal(controller.advance(s,{...e,request:{...req}}),null);assert.equal(controller.advance(s,{...e,to:{...e.to,y:e.to.y+2}}),null);
 s=controller.advance(s,e);assert.ok(s);assert.equal(controller.advance(old,e),null);
 }assert.ok(s.complete);assert.equal(s.revision,56+cert.segments);assert.equal(s.index,cert.steps.length);assert.ok(controller.close(s));assert.equal(controller.close(s),false);
 summary.push({kind:q.kind,reverse,steps:cert.steps.length,rise:cert.rise,drop:cert.drop,walk:cert.walk,segments:cert.segments,revision:s.revision});
 }
 assert.equal(certifyVerticalTraversal56(w,{...req,chamberOpen:false},retreat.id,{experimental:true}),null);
 assert.equal(certifyVerticalTraversal56(w,{...req,base:{...prior,chamberOpen:false}},retreat.id,{experimental:true}),null);
 assert.equal(certifyVerticalTraversal56(w,req,'unissued',{experimental:true}),null);
 console.log(JSON.stringify({biome:p.biome,body:{width:.6,height:1.8},summary}));
}
