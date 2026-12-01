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
import {regionalGateController51} from '../src/aetherwilds/regional-gate-controller-fiftyone.mjs';
const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>key(a)===key(b);
for(const bi of [3,4,5]){
 const [seed,x,y,z,rotation]=bi===3?[2700,-2232,-63,88,1]:bi===4?[2900,-712,-63,424,3]:[2800,1224,-64,-3416,1];
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:bi===4?'three':'four',rotation}).plan,a=reserveCompactApproach33(w,p,{experimental:true});
 let prior;
 const wrap=(b,q,variant)=>({plan:p,approach:a,base:b,open:b.open,variant,chamber:q,chamberOpen:true});
 const add=(kind,fn,variant)=>{const d=fn(w,prior,{experimental:true,kind,maxAttempts:1200});assert.ok(d.plan,kind+' '+d.reason);prior=wrap(prior,d.plan,variant);return d.plan;};
 if(bi===4){const f=diagnoseFoldedSanctum35(w,p,a,{experimental:true,side:1,offset:2}).plan,c=diagnosePrismaticWing37(w,p,f,a,{experimental:true,kind:'crossing',side:-1,offset:-3}).plan,res=diagnosePrismaticWing37(w,p,f,a,{experimental:true,kind:'reservoir',side:1,offset:-4}).plan;prior={plan:p,approach:a,folded:f,variant:'prismatic-composite',open:[0,1],sanctumOpen:true,wings:[{plan:c,open:true},{plan:res,open:true}]};for(const k of ['archive','council'])add(k,diagnoseSparsePortal47,'sparse-portal47');for(const k of ['workshop','observatory'])add(k,diagnoseCompactPortal48,'compact-portal48');}
 else{const wing=diagnoseOptional33(w,p,a,{experimental:true,side:-1,offset:bi===3?1:2}).plan,res=diagnoseReservoir36(w,p,a,{experimental:true,side:bi===3?1:-1,offset:-4}).plan,council=diagnoseBent40(w,p,res,a,{experimental:true,kind:'council',side:1,offset:bi===3?-1:1,gap:3}).plan,base={plan:p,approach:a,wing,variant:'compact-wing',open:[0,1,2],branchOpen:true};prior={plan:p,approach:a,base,open:base.open,variant:'bent-council',reservoir:res,reservoirOpen:true,council,councilOpen:true};if(bi===3){add('archive',diagnosePortalChamber43,'portal-chamber');for(const k of ['workshop','observatory'])add(k,diagnoseRegionalPortal46,'regional-portal46');}else for(const k of ['archive','workshop','observatory'])add(k,diagnoseTrialPortal49,'trial-portal49');}
 const before=prior,fn=bi===3?diagnoseRegionalPortal46:bi===4?diagnoseCompactPortal48:diagnoseTrialPortal49,variant=bi===3?'regional-portal46':bi===4?'compact-portal48':'trial-portal49',vault=add('vault',fn,variant),retreat=add('retreat',fn,variant),steps=[{plan:vault,variant},{plan:retreat,variant}];
 const c=regionalGateController51(w,before,steps,{experimental:true,revision:51});assert.ok(c);assert.equal(regionalGateController51(w,before,steps,{experimental:true}),null);
 let s=c.snapshot(),event=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,expectedStageRevision:s.stageRevision}),gate=q=>{const i=q.route.findIndex(v=>same(v,q.gate[0]));return {...event(),kind:'gate',chamber:q.id,from:q.edge.from,to:q.edge.to,start:center(q.route[i-1]),end:center(q.route[i+1])};};
 assert.equal(c.request({...s}),null);assert.equal(c.advance(s,{...event(),kind:'prepare-retreat'}),null);assert.equal(c.advance(s,gate(retreat)),null);assert.equal(c.staging(s).revision,1);let e=gate(vault);
 for(const v of [{pending:true},{resident:false},{expectedStageRevision:0},{start:e.end,end:e.start},{chamber:'foreign'}]){assert.equal(c.advance(s,{...e,...v}),null);assert.equal(c.snapshot(),s);}
 const old=s;s=c.advance(s,e);assert.ok(s);assert.equal(s.phase,'vault-open');assert.equal(c.advance(old,e),null);assert.equal(c.request(s).chamberOpen,true);assert.equal(c.staging(s).revision,2);assert.equal(c.advance(s,gate(retreat)),null);
 s=c.advance(s,{...event(),kind:'prepare-retreat'});assert.ok(s);assert.equal(s.phase,'retreat-ready');assert.equal(c.request(s).chamberOpen,false);assert.equal(c.staging(s).revision,3);e=gate(retreat);assert.equal(c.advance(s,{...e,start:e.end,end:e.start}),null);s=c.advance(s,e);assert.ok(s);assert.equal(s.phase,'complete');assert.equal(c.staging(s).revision,4);assert.ok(s.retreat&&s.vault);assert.equal(c.advance(s,{...event(),kind:'prepare-retreat'}),null);assert.equal(c.request(s).chamberOpen,true);assert.ok(c.close(s));assert.equal(c.request(s),null);assert.equal(regionalGateController51(w,before,steps,{experimental:true}),null);
 console.log(JSON.stringify({controller:p.biome,revision:s.revision,stages:s.stageRevision,vaultRoute:vault.route.length,retreatRoute:retreat.route.length,newGateTransitions:2}));
}
