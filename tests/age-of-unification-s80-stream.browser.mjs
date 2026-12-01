import {mountStreamingAWRendering} from '../src/age-of-integration/aw-streaming-rendering.mjs';
import {CANDIDATE_MATERIALS} from '../aw-source/src/aetherwilds/material-port.mjs';
import * as dep0 from '../aw-source/src/aetherwilds/folded-primary-fiftyseven.mjs';
import * as dep1 from '../aw-source/src/aetherwilds/folded-branch-staging-fiftynine.mjs';
import * as dep2 from '../aw-source/src/aetherwilds/folded-sealing-sixtythree.mjs';
import * as dep3 from '../aw-source/src/aetherwilds/folded-entrance-boundary-sixtythree.mjs';
import * as dep4 from '../aw-source/src/aetherwilds/folded-progression-fiftynine.mjs';
import * as dep5 from '../aw-source/src/aetherwilds/puzzles-twentytwo.mjs';
import * as dep6 from '../aw-source/src/aetherwilds/puzzle-devices-twentythree.mjs';
import * as dep7 from '../aw-source/src/aetherwilds/vertical-wing-fiftyfour.mjs';
import * as dep8 from '../aw-source/src/aetherwilds/folded-complete-controller-sixtythree.mjs';
import * as dep9 from '../aw-source/src/aetherwilds/folded-shortcut-traversal-sixtyfour.mjs';
import {createRestorableFoldedController} from '../src/age-of-integration/restorable-folded-controller.mjs';
import {createAetherwildsProvider} from '../aw-source/src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../aw-source/src/aetherwilds/composed-world.mjs';
import {diagnoseFoldedPrimary57} from '../aw-source/src/aetherwilds/folded-primary-fiftyseven.mjs';
import {diagnoseFoldedBranch59} from '../aw-source/src/aetherwilds/folded-branches-fiftynine.mjs';
import {diagnoseFoldedDescendant60} from '../aw-source/src/aetherwilds/folded-descendants-sixty.mjs';
import {diagnoseFoldedExpansion61} from '../aw-source/src/aetherwilds/folded-expansion-sixtyone.mjs';
import {diagnoseVertical62} from '../aw-source/src/aetherwilds/folded-vertical-sixtytwo.mjs';
import {certifyStacked62,certifyReturn62,foldedRoutePreview62} from '../aw-source/src/aetherwilds/folded-route-certificates-sixtytwo.mjs';
import {dungeonGraph15} from '../aw-source/src/aetherwilds/dungeon-fifteen.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:3912,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseFoldedPrimary57(w,558,-148,1472,{experimental:true,rotation:1,side:1}).plan;
const bs=['crossing','reservoir'].map((kind,i)=>diagnoseFoldedBranch59(w,p,{experimental:true,kind,maxAttempts:i?1:22}).plan),a=diagnoseFoldedDescendant60(w,p,bs,{experimental:true,kind:'archive',maxAttempts:2}).plan,x=[],v=[];
for(const [kind,maxAttempts] of [['workshop',15],['observatory',18]])x.push(diagnoseFoldedExpansion61(w,p,bs,a,x,{experimental:true,kind,maxAttempts}).plan);
for(const [kind,maxAttempts] of [['council',24],['vault',6],['retreat',1]])v.push(diagnoseVertical62(w,p,bs,a,x,v,{experimental:true,kind,maxAttempts}).plan);
import {diagnoseShortcut63,shortcutOverlay63} from '../aw-source/src/aetherwilds/folded-shortcuts-sixtythree.mjs';
import {buildSeal63,sealedOverlay63,auditFoldedStage63} from '../aw-source/src/aetherwilds/folded-sealing-sixtythree.mjs';
import {supportedStairRoute54} from '../aw-source/src/aetherwilds/vertical-wing-fiftyfour.mjs';
const all=[...bs,a,...x,...v],primary=[0,1,2],open=all.map(q=>q.id),shortcuts=[];
for(const edge of dungeonGraph15(1).edges.filter(e=>e.gate==='return-verified')){const q=diagnoseShortcut63(w,p,bs,a,x,v,shortcuts,{experimental:true,from:edge.from,to:edge.to,maxVisited:60000}).plan;if(!q)throw Error('shortcut setup');shortcuts.push(q);}
const returns=shortcuts.map(q=>q.id);
import {entranceBoundary63} from '../aw-source/src/aetherwilds/folded-entrance-boundary-sixtythree.mjs';
import {foldedController63,foldedCompleteOverlay63} from '../aw-source/src/aetherwilds/folded-complete-controller-sixtythree.mjs';
import {decodeSection55} from '../aw-source/src/aetherwilds/packed-staging-fiftyfive.mjs';
const seal=buildSeal63(w,p,bs,a,x,v,shortcuts,{experimental:true});
import {foldedHostController64,initialFoldedHostProgress64} from '../aw-source/src/aetherwilds/folded-host-controller-sixtyfour.mjs';
import {composeRestorableAetherwildsProgression} from '../src/age-of-integration/aetherwilds-restorable-progression.mjs';
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveRecoverableTerrainWorld} from '../src/age-of-integration/exclusive-recoverable-terrain-world.mjs';
import {GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1200));};
 const scope={worldId:'aw-s80-'+crypto.randomUUID(),profileId:'fixture-profile',generation:'g1'},actorId='actor',identity={profileId:scope.profileId,generationId:scope.generation,residencyId:'aw-resident-1',terrainEpoch:4},sourceCommit='8540637a96455919916bc54a32531982a2790ffb',initialProgress=initialFoldedHostProgress64(64),center=q=>({x:q.x+.5,y:q.y,z:q.z+.5}),key=q=>[q.x,q.y,q.z].join(',');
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
 const windows=[[-1,0],[0,1],[1,2]].map(a=>a.map(shift)),cam={eye:[ev.start.x-f[0]*.6,ev.start.y+1.25,ev.start.z-f[2]*.6],forward:f,right:[f[2],0,-f[0]],up:[0,1,0]};
 const read=async world=>{const r=await bridge.inspect(world);if(delay){const d=delay;delay=null;d.enter();await d.wait;}return r;};
 const start=()=>mountStreamingAWRendering({gl,world:db,bridge:{inspect:read},controller,baseCell:(...args)=>w.cell(...args),materials:CANDIDATE_MATERIALS,identity,siteId:p.id,sourceCommit,patchOrigin:origin,verifyWindow:()=>windowAuth,verifyCurrent:t=>renderAuth===true&&epoch===identity.terrainEpoch&&owner===true&&t.canonicalRevision===seenRevision});
 const pixels=async(expected=true)=>{gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);eq(await render.draw(cam),expected);gl.finish();const a=new Uint8Array(128*128*4);gl.readPixels(0,0,128,128,gl.RGBA,gl.UNSIGNED_BYTE,a);eq(gl.getError(),gl.NO_ERROR);return a;};
 const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],faces=new Set();let comparisons=0,visible=0,peakTotal=0,shiftUploads=0,meshUploads=0;
 async function seamCheck(window){
  const o=foldedCompleteOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary:s.primary,open:s.open,returns:s.returns});if(!o)throw Error('original overlay');
  const expected=new Set();for(const [ox,oy,oz] of window)for(let xx=ox;xx<ox+5;xx++)for(let yy=oy;yy<oy+5;yy++)for(let zz=oz;zz<oz+5;zz++){
   if(o.cell(xx,yy,zz)==='aw:air')continue;
   for(let j=0;j<6;j++){const d=dirs[j];if(o.cell(xx+d[0],yy+d[1],zz+d[2])==='aw:air')expected.add([xx,yy,zz,j].join(','));}
  }
  faces.clear();eq(await render.inspectFaces((p,data)=>{
   for(let i=0;i<data.length;i+=36){
    const mins=[Infinity,Infinity,Infinity],maxs=[-Infinity,-Infinity,-Infinity];
    for(let k=0;k<6;k++)for(let d=0;d<3;d++){const v=data[i+k*6+d]+p[d];mins[d]=Math.min(mins[d],v);maxs[d]=Math.max(maxs[d],v);}
    const axis=mins.findIndex((v,d)=>v===maxs[d]);if(axis<0)return false;
    const neg=[...mins],pos=[...mins];neg[axis]--;const a=o.cell(...neg),b=o.cell(...pos);
    if((a==='aw:air')===(b==='aw:air'))return false;
    const cell=a==='aw:air'?pos:neg,id=[...cell,2*axis+(a==='aw:air'?1:0)].join(',');
    if(faces.has(id)||!expected.has(id))return false;faces.add(id);comparisons++;
   }return true;
  }),true);eq(faces.size,expected.size);eq([...faces].sort(),[...expected].sort());
 }
 const suspend=()=>{let enter,release;const entered=new Promise(r=>enter=r),wait=new Promise(r=>release=r);delay={enter,wait};return {entered,release};};
 try{
 db=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:bridge.ports});eq((await db.transactions.initialize()).ok,true);const raw=(await db.transactions.snapshot()).raw;await db.close();db=await open();eq((await db.transactions.activateArchive(raw)).ok,true);
 await sync(pose);controller=factory.foldedHostController64(w,p,bs,a,x,v,shortcuts,seal,opts());eq(!!controller,true);eq(bridge.bind(controller),true);s=controller.snapshot();
 // One original durable gate is prerequisite setup, not a repeated result.
 const e=ev0();pose=e.start;await sync(pose);const cmd=controller.prepare(s,e);eq(!!cmd,true);const r=await bridge.submit(db,cmd,'setup');eq(r.ok,true);const rec=await bridge.recover(db,r.request);pose=rec.destination;await sync(pose);s=controller.settle(s,cmd,rec.controllerReceipt);eq(!!s,true);seenRevision=1;
 const canonical=(await db.transactions.snapshot()).raw;
 render=start();const first=await render.refresh(windows[0]);eq(!!first,true);eq(first.patches,2);await seamCheck(windows[0]);const initialPixels=await pixels();eq(initialPixels.some((v,i)=>i%4!==3&&v!==0),true);
 for(const window of windows.slice(1)){const q=await render.refresh(window);eq(!!q,true);eq(q.patches,2);eq(q.uploadedBytes,0);shiftUploads+=q.uploadedBytes;await seamCheck(window);await pixels();}
 const back=await render.refresh(windows[0]);eq(!!back,true);eq(back.uploadedBytes,0);eq((await pixels()).every((v,i)=>v===initialPixels[i]),true);peakTotal=back.accountedPeakBytes;meshUploads=back.meshUploads;
 eq(await render.refresh([origin,origin]),null);eq(await render.refresh([origin,shift(2)]),null);eq(await render.refresh([origin,shift(1),shift(2),shift(3)]),null);
 windowAuth={};await pixels(false);eq(render.stats().totalGPUBytes,0);windowAuth=true;eq(!!(await render.refresh(windows[0])),true);
 epoch++;await pixels(false);eq(render.stats().totalGPUBytes,0);epoch--;eq(!!(await render.refresh(windows[0])),true);
 // Deny mid-flight read, recover exact stage without new canonical writes.
 let d=suspend(),pending=render.refresh(windows[1]);await d.entered;renderAuth=false;d.release();eq(await pending,null);eq(render.stats().totalGPUBytes,0);renderAuth=true;eq(!!(await render.refresh(windows[0])),true);
 // Dispose while actual canonical read is suspended: no late GPU resurrection.
 d=suspend();pending=render.refresh(windows[1]);await d.entered;render.dispose();d.release();eq(await pending,null);eq(render.stats().totalGPUBytes,0);eq(render.stats().closed,true);
 render=start();eq(!!(await render.refresh(windows[0])),true);d=suspend();pending=render.draw(cam);await d.entered;render.dispose();d.release();eq(await pending,false);eq(render.stats().totalGPUBytes,0);
 render=start();eq(!!(await render.refresh(windows[0])),true);const final=await pixels();eq(final.every((v,i)=>v===initialPixels[i]),true);for(let i=0;i<final.length;i+=4)if(final[i]||final[i+1]||final[i+2])visible++;
 eq((await db.transactions.snapshot()).raw,canonical);render.dispose();eq(render.stats().totalGPUBytes,0);eq(controller.close(s),true);
 return {assertions:n,actualSeamFaceComparisons:comparisons,windows:3,patchesPerWindow:2,streamingMeshUploads:meshUploads,packedShiftUploadBytes:shiftUploads,actualVisiblePixels:visible,exactReturnPixels:true,asyncDisposalCases:2,accountedPeakBytes:peakTotal,disposedBytes:render.stats().totalGPUBytes,revision:1,stageRevision:s.stageRevision};
 }finally{render?.dispose();await db?.close();}
}
