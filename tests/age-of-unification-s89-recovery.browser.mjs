import {mountSharedOriginAWRendering} from './uni/src/age-of-integration/aw-shared-origin-rendering.mjs';
import {createAWSharedOriginFrame} from './uni/src/age-of-integration/aw-shared-origin.mjs';
import {SHARED_VS,bindAWSharedPatch} from './uni/src/age-of-integration/aw-shared-origin-gpu.mjs';
import {VS,FS} from './uni/src/age-of-integration/aw-original-terrain-shaders.mjs';
import {CANDIDATE_MATERIALS,SYMBOLS} from './aw/src/aetherwilds/material-port.mjs';
import * as dep0 from './aw/src/aetherwilds/folded-primary-fiftyseven.mjs';
import * as dep1 from './aw/src/aetherwilds/folded-branch-staging-fiftynine.mjs';
import * as dep2 from './aw/src/aetherwilds/folded-sealing-sixtythree.mjs';
import * as dep3 from './aw/src/aetherwilds/folded-entrance-boundary-sixtythree.mjs';
import * as dep4 from './aw/src/aetherwilds/folded-progression-fiftynine.mjs';
import * as dep5 from './aw/src/aetherwilds/puzzles-twentytwo.mjs';
import * as dep6 from './aw/src/aetherwilds/puzzle-devices-twentythree.mjs';
import * as dep7 from './aw/src/aetherwilds/vertical-wing-fiftyfour.mjs';
import * as dep8 from './aw/src/aetherwilds/folded-complete-controller-sixtythree.mjs';
import * as dep9 from './aw/src/aetherwilds/folded-shortcut-traversal-sixtyfour.mjs';
import {createRestorableFoldedController} from './uni/src/age-of-integration/restorable-folded-controller.mjs';
import {createAetherwildsProvider} from './aw/src/aetherwilds/provider.mjs';
import {createComposedWorld} from './aw/src/aetherwilds/composed-world.mjs';
import {diagnoseFoldedPrimary57} from './aw/src/aetherwilds/folded-primary-fiftyseven.mjs';
import {diagnoseFoldedBranch59} from './aw/src/aetherwilds/folded-branches-fiftynine.mjs';
import {diagnoseFoldedDescendant60} from './aw/src/aetherwilds/folded-descendants-sixty.mjs';
import {diagnoseFoldedExpansion61} from './aw/src/aetherwilds/folded-expansion-sixtyone.mjs';
import {diagnoseVertical62} from './aw/src/aetherwilds/folded-vertical-sixtytwo.mjs';
import {certifyStacked62,certifyReturn62,foldedRoutePreview62} from './aw/src/aetherwilds/folded-route-certificates-sixtytwo.mjs';
import {dungeonGraph15} from './aw/src/aetherwilds/dungeon-fifteen.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:3912,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseFoldedPrimary57(w,558,-148,1472,{experimental:true,rotation:1,side:1}).plan;
const bs=['crossing','reservoir'].map((kind,i)=>diagnoseFoldedBranch59(w,p,{experimental:true,kind,maxAttempts:i?1:22}).plan),a=diagnoseFoldedDescendant60(w,p,bs,{experimental:true,kind:'archive',maxAttempts:2}).plan,x=[],v=[];
for(const [kind,maxAttempts] of [['workshop',15],['observatory',18]])x.push(diagnoseFoldedExpansion61(w,p,bs,a,x,{experimental:true,kind,maxAttempts}).plan);
for(const [kind,maxAttempts] of [['council',24],['vault',6],['retreat',1]])v.push(diagnoseVertical62(w,p,bs,a,x,v,{experimental:true,kind,maxAttempts}).plan);
import {diagnoseShortcut63,shortcutOverlay63} from './aw/src/aetherwilds/folded-shortcuts-sixtythree.mjs';
import {buildSeal63,sealedOverlay63,auditFoldedStage63} from './aw/src/aetherwilds/folded-sealing-sixtythree.mjs';
import {supportedStairRoute54} from './aw/src/aetherwilds/vertical-wing-fiftyfour.mjs';
const all=[...bs,a,...x,...v],primary=[0,1,2],open=all.map(q=>q.id),shortcuts=[];
for(const edge of dungeonGraph15(1).edges.filter(e=>e.gate==='return-verified')){const q=diagnoseShortcut63(w,p,bs,a,x,v,shortcuts,{experimental:true,from:edge.from,to:edge.to,maxVisited:60000}).plan;if(!q)throw Error('shortcut setup');shortcuts.push(q);}
const returns=shortcuts.map(q=>q.id);
import {entranceBoundary63} from './aw/src/aetherwilds/folded-entrance-boundary-sixtythree.mjs';
import {foldedController63,foldedCompleteOverlay63} from './aw/src/aetherwilds/folded-complete-controller-sixtythree.mjs';
import {decodeSection55} from './aw/src/aetherwilds/packed-staging-fiftyfive.mjs';
const seal=buildSeal63(w,p,bs,a,x,v,shortcuts,{experimental:true});
import {foldedHostController64,initialFoldedHostProgress64} from './aw/src/aetherwilds/folded-host-controller-sixtyfour.mjs';
import {composeRestorableAetherwildsProgression} from './uni/src/age-of-integration/aetherwilds-restorable-progression.mjs';
import {openExclusiveGameplayWorld} from './uni/src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveRecoverableTerrainWorld} from './uni/src/age-of-integration/exclusive-recoverable-terrain-world.mjs';
import {GAMEPLAY_STORE} from './uni/src/age-of-integration/gameplay-transactions.mjs';
export async function run(phase){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1200));};
 const scope={worldId:'aw-s89-persistent-fixture',profileId:'fixture-profile',generation:'g1'},actorId='actor',identity={profileId:scope.profileId,generationId:scope.generation,residencyId:'aw-resident-1',terrainEpoch:4},sourceCommit='8540637a96455919916bc54a32531982a2790ffb',initialProgress=initialFoldedHostProgress64(64),center=q=>({x:q.x+.5,y:q.y,z:q.z+.5}),key=q=>[q.x,q.y,q.z].join(',');
 let allow=true,owner=true,pose=center(p.route[0]),host=null,db=null,controller=null,aborts=0,lost=0,auth=0,restoreProof=true,restoreChecks=0;
 const base=()=>({base:{scope,initialState:JSON.stringify({inventory:{stock:{clay:3}},health:19}),readContext:()=>({...scope,actorId,mode:'survival',writable:true,active:true}),canInitialize:()=>true,validateState:r=>{const s=JSON.parse(r);return s.health===19&&s.inventory.stock.clay===3;}},lease:()=>owner,verifyAllWriters:()=>owner,routes:[{source:'fixture:ordinary',plan:()=>null}],health:{authorizeReserve:()=>false,authorizeClear:()=>false},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}});
 const make=()=>composeRestorableAetherwildsProgression({ports:base(),actorId,siteId:p.id,identity,initialProgress,sourceCommit,readObservation:()=>({identity,dimension:'aetherwilds_v1',siteId:p.id,resident:owner,ownerActive:owner,player:pose}),verifyCommand:()=>{auth++;return allow;},verifyRestoreHistory:f=>{restoreChecks++;return restoreProof===true&&f.history.length===f.record.progress.revision-64;}});
 let bridge=make();
 const open=()=>openExclusiveRecoverableTerrainWorld({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:bridge.ports,authorizeArchive:()=>true,authorizeGroup:()=>false,authorizeCarry:()=>false,readTargetRevision:()=>identity.terrainEpoch});
 const sync=async(player)=>{const v=await bridge.inspect(db);if(!v)throw Error('snapshot');host={...identity,dimension:'aetherwilds_v1',siteId:p.id,resident:owner,ownerActive:owner,pending:false,revision:v.revision,lastRequestId:v.record.lastRequestId,player,progress:v.record.progress};return v;};
 const factory=createRestorableFoldedController(Object.assign({},dep0,dep1,dep2,dep3,dep4,dep5,dep6,dep7,dep8,dep9));
 const opts=()=>({experimental:true,revision:64,identity,readCanonical:()=>host,authorize:()=>true});
 let s,commits=0,restores=0,lastRequest,receipt,peak=0,sectionPeak=0;
 const event=(q,i,kind='branch')=>{const route=i===undefined?q.route:p.route,g=i===undefined?q.gate:q.cells,j=route.findIndex(v=>key(v)===key(g[0]));return {dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,expectedStageRevision:s.stageRevision,...(i===undefined?{kind,branch:q.id,from:q.edge.from,to:q.edge.to}:{kind:'gate',gate:i,from:q.from,to:q.to}),start:center(route[j-1]),end:center(route[j+1])};};
 const puzzle=i=>{const d=p.devices[i];return {dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,expectedStageRevision:s.stageRevision,kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:center(d.interaction),action:d.action,cueObserved:true};};
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});eq(!!gl,true);gl.viewport(0,0,128,128);gl.clearColor(0,0,0,1);
 let render=null,renderAuth=true,windowAuth=true,epoch=identity.terrainEpoch,seenRevision=0,delay=null;
 const g=p.gates[0].cells[0],origin=[g.x-2,g.y-1,g.z-2],ev0=()=>event(p.gates[0],0);
 const ev=(()=>{s={revision:64,stageRevision:1};return ev0();})();
 const dx=ev.end.x-ev.start.x,dz=ev.end.z-ev.start.z,len=Math.hypot(dx,dz),f=[dx/len,0,dz/len],axis=Math.abs(dx)>Math.abs(dz)?0:2,sign=Math.sign(axis===0?dx:dz),shift=k=>origin.map((v,i)=>v+(i===axis?k*5*sign:0));
 const cam={aspect:1,fog:[.2,.3,.4],skyLight:[.8,.9,1],caveHaze:.7,artQuality:1,eye:[ev.start.x-f[0]*.6,ev.start.y+1.25,ev.start.z-f[2]*.6],forward:f,right:[f[2],0,-f[0]],up:[0,1,0]};
 const read=async world=>{const r=await bridge.inspect(world);if(delay){const d=delay;delay=null;d.enter();await d.wait;}return r;};
 let materialAuth=true,frameAuth=true;const tags=Object.fromEntries(CANDIDATE_MATERIALS.map(m=>[m.id,m.id.includes('crystal')?5:3]));
 const start=()=>mountSharedOriginAWRendering({gl,world:db,bridge:{inspect:read},controller,baseCell:(...args)=>w.cell(...args),materials:CANDIDATE_MATERIALS,symbols:SYMBOLS,materialTags:tags,verifyMaterialAuthority:(m,t)=>materialAuth===true&&JSON.stringify(m)===JSON.stringify(tags),verifyFrameAuthority:(a,f)=>frameAuth===true&&a.canonicalRevision===f.canonicalRevision&&a.stageRevision===f.revision,identity,siteId:p.id,sourceCommit,patchOrigin:origin,verifyWindow:()=>windowAuth,verifyCurrent:t=>renderAuth===true&&epoch===identity.terrainEpoch&&owner===true&&t.canonicalRevision===seenRevision});
 const pixels=async(expected=true)=>{gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);eq(await render.draw(cam),expected);gl.finish();const a=new Uint8Array(128*128*4);gl.readPixels(0,0,128,128,gl.RGBA,gl.UNSIGNED_BYTE,a);eq(gl.getError(),gl.NO_ERROR);return a;};

 const overlay=state=>foldedCompleteOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary:state.primary,open:state.open,returns:state.returns});
 const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 const cells=(o,ps)=>{let count=0;for(const [x,y,z] of ps)for(let i=x;i<x+5;i++)for(let j=y;j<y+5;j++)for(let k=z;k<z+5;k++)if(o.cell(i,j,k)!=='aw:air')for(const q of dirs)if(o.cell(i+q[0],j+q[1],k+q[2])==='aw:air')count++;return count;};
 const differences=(a,b,p)=>{let n=0;for(let i=p[0]-1;i<=p[0]+5;i++)for(let j=p[1]-1;j<=p[1]+5;j++)for(let k=p[2]-1;k<=p[2]+5;k++)if(a.cell(i,j,k)!==b.cell(i,j,k))n++;return n;};
 const beforeOverlay=overlay({primary:[],open:[],returns:[]}),predicted=overlay({primary:[0],open:[],returns:[]});
 const window=[[-2,-1,0],[-1,0,1],[0,1,2]].map(a=>a.map(shift)).find(ps=>[0,1,2].some(d=>Math.floor(Math.min(...ps.map(q=>q[d]))/16)!==Math.floor((Math.max(...ps.map(q=>q[d]))+4)/16))&&cells(beforeOverlay,ps)*144<=24576&&cells(predicted,ps)*144<=24576&&ps.some(q=>differences(beforeOverlay,predicted,q)===0)&&ps.some(q=>differences(beforeOverlay,predicted,q)>0));
 eq(!!window,true);cam.anchor=[...window[0]];cam.eye=cam.eye.map(v=>Math.round(v*8)/8);
 const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 try{
 if(phase==='commit'){
  db=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:bridge.ports});eq((await db.transactions.initialize()).ok,true);const raw=(await db.transactions.snapshot()).raw;await db.close();db=await open();eq((await db.transactions.activateArchive(raw)).ok,true);
  await sync(pose);controller=factory.foldedHostController64(w,p,bs,a,x,v,shortcuts,seal,opts());eq(!!controller,true);eq(bridge.bind(controller),true);s=controller.snapshot();
  const e=ev0();pose=e.start;await sync(pose);const cmd=controller.prepare(s,e);eq(!!cmd,true);const commit=await bridge.submit(db,cmd,'s89-offline-gate');eq(commit.ok,true);const rec=await bridge.recover(db,commit.request);eq(rec.status,'committed');pose=rec.destination;await sync(pose);s=controller.settle(s,cmd,rec.controllerReceipt);eq(!!s,true);
 }else{
  db=await open();const record=await bridge.inspect(db);eq(record.revision,1);pose=record.record.destination;await sync(pose);controller=await bridge.restoreController(db,(restore,verifyRestore)=>factory.foldedHostController64(w,p,bs,a,x,v,shortcuts,seal,{...opts(),restore,verifyRestore}));eq(!!controller,true);s=controller.snapshot();eq(restoreChecks>0,true);
 }
 seenRevision=1;eq(s.revision,65);eq(s.stageRevision,2);eq(s.primary,[0]);const canonical=(await db.transactions.snapshot()).raw;
 render=start();const refreshed=await render.refresh(window);eq(!!refreshed,true);eq(refreshed.patches,3);
 const image=await pixels();let visible=0;for(let i=0;i<image.length;i+=4)if(image[i]||image[i+1]||image[i+2])visible++;eq(visible>0,true);eq((await db.transactions.snapshot()).raw,canonical);
 const pixelHash=await digest(image),canonicalHash=await digest(new TextEncoder().encode(canonical));render.dispose();eq(render.stats().totalGPUBytes,0);eq(controller.close(s),true);
 return {assertions:n,phase,revision:1,stageRevision:s.stageRevision,canonicalHash,pixelHash,visible,meshBytes:refreshed.meshBytes,sectionPeak:refreshed.sectionPeak,accountedPeakBytes:refreshed.accountedPeakBytes,restoreChecks,disposedBytes:render.stats().totalGPUBytes};
 }finally{render?.dispose();await db?.close();}
}
