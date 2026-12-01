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
import {frontierProgression53} from '../src/aetherwilds/frontier-progression-fiftythree.mjs';
const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>key(a)===key(b);
for(const bi of [1,2]){
 const [seed,x,y,z,rotation]=bi===1?[2900,3896,-63,856,2]:[2803,3896,-60,3496,3];
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side:1,offset:2}).plan;
 let prior={plan:p,approach:a,wing,variant:'compact-wing',open:[0,1,2],branchOpen:true},ordered=[wing];
 const add=(kind,fn,variant)=>{const d=fn(w,prior,{experimental:true,kind,maxAttempts:1200});assert.ok(d.plan,kind+' '+d.reason);prior={plan:p,approach:a,base:prior,open:prior.open,variant,chamber:d.plan,chamberOpen:true};ordered.push(d.plan);return d.plan;};
 if(bi===2){const res=diagnoseReservoir36(w,p,a,{experimental:true,side:1,offset:-4}).plan,council=diagnoseBent40(w,p,res,a,{experimental:true,kind:'council',side:-1,offset:-3,gap:3}).plan,archive=diagnoseArchive34(w,p,wing,a,{experimental:true,gap:5}).plan,ret=diagnoseReturn35(w,p,wing,archive,a,{experimental:true,side:-1,offset:2,clearance:3,width:1}).plan;const base={...prior,variant:'compact-return',archive,returnPlan:ret,archiveOpen:true,returnOpen:true};prior={plan:p,approach:a,base,open:base.open,variant:'bent-council',reservoir:res,reservoirOpen:true,council,councilOpen:true};ordered.push(archive,res,council,ret);for(const kind of ['workshop','observatory'])add(kind,diagnoseSparsePortal47,'sparse-portal47');}
 else{add('archive',diagnosePortalChamber43,'portal-chamber');for(const kind of ['workshop','observatory'])add(kind,diagnoseRegionalPortal46,'regional-portal46');}
 const c=frontierProgression53(w,prior,{experimental:true,revision:53});assert.ok(c,p.biome+' controller');assert.equal(frontierProgression53(w,prior,{experimental:true}),null);
 let s=c.snapshot(),ev=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,expectedStageRevision:s.stageRevision}),ends=(route,cell)=>{const i=route.findIndex(v=>same(v,cell));return {start:center(route[i-1]),end:center(route[i+1])};};
 const v=compactOverlay33(w,p,{experimental:true,open:[0,1,2]}),gate=i=>({...ev(),kind:'gate',gate:i,from:p.roomIds[i],to:p.roomIds[i+1],...ends(p.route,v.gates[i].cells[0])}),branch=q=>({...ev(),kind:'branch',chamber:q.id,from:q.edge.from,to:q.edge.to,...ends(q.route,q.gate[0])});
 assert.equal(s.connectedRooms,1);assert.equal(s.complete,false);assert.equal(c.request({...s}),null);assert.equal(c.advance(s,branch(ordered.at(-1))),null);assert.equal(c.advance(s,gate(1)),null);s=c.advance(s,gate(0));assert.ok(s);assert.equal(c.advance(s,gate(1)),null);
 const sol=bi===1?[1,2,0]:[0,1];for(const i of sol){const d=v.devices[i],e={...ev(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action,cueObserved:true};assert.equal(c.advance(s,{...e,target:e.origin}),null);if(bi===1)assert.equal(c.advance(s,{...e,cueObserved:false}),null);const old=s;s=c.advance(s,e);assert.ok(s,p.biome+' puzzle '+i);assert.equal(c.advance(old,e),null);}
 assert.ok(s.puzzle.complete);s=c.advance(s,gate(1));assert.ok(s);s=c.advance(s,gate(2));assert.ok(s);
 assert.equal(c.advance(s,branch(ordered.at(-1))),null);
 for(const q of ordered){const e=branch(q),old=s;assert.equal(c.advance(s,{...e,start:e.end,end:e.start}),null);assert.equal(c.advance(s,{...e,expectedStageRevision:s.stageRevision-1}),null);assert.equal(c.advance(s,{...e,pending:true}),null);s=c.advance(s,e);assert.ok(s,p.biome+' '+q.id+' '+q.edge.from+' -> '+q.edge.to);assert.equal(c.advance(old,e),null);assert.equal(c.staging(s).revision,s.stageRevision);assert.ok(s.opened.includes(q.id));const view=issuedOverlay49(w,c.request(s));for(const g of q.gate)assert.equal(view.cell(g.x,g.y,g.z),AIR);assert.equal(s.complete,false);}
 assert.ok(s.frontierComplete);assert.equal(s.connectedRooms,bi===1?8:10);assert.equal(s.missingRooms,bi===1?4:2);assert.equal(s.complete,false);assert.equal(issuedOverlay49(w,c.request(s)).changes.length,issuedOverlay49(w,prior).changes.length);assert.equal(c.advance(s,{...ev(),kind:'branch',chamber:'unissued-vault'}),null);assert.ok(c.close(s));assert.equal(c.request(s),null);
 console.log(JSON.stringify({controller:p.biome,revision:s.revision,stages:s.stageRevision,puzzleActions:sol.length,primaryGates:s.open.length,optionalGates:s.opened.length,connectedRooms:s.connectedRooms,missingRooms:s.missingRooms,frontierComplete:s.frontierComplete,complete:s.complete}));
}
