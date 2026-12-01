import {mountReusingAWRendering} from '../src/age-of-integration/aw-reusing-rendering.mjs';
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
 const scope={worldId:'aw-s81-'+crypto.randomUUID(),profileId:'fixture-profile',generation:'g1'},actorId='actor',identity={profileId:scope.profileId,generationId:scope.generation,residencyId:'aw-resident-1',terrainEpoch:4},sourceCommit='8540637a96455919916bc54a32531982a2790ffb',initialProgress=initialFoldedHostProgress64(64),center=q=>({x:q.x+.5,y:q.y,z:q.z+.5}),key=q=>[q.x,q.y,q.z].join(',');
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
 const cam={eye:[ev.start.x-f[0]*.6,ev.start.y+1.25,ev.start.z-f[2]*.6],forward:f,right:[f[2],0,-f[0]],up:[0,1,0]};
 const read=async world=>{const r=await bridge.inspect(world);if(delay){const d=delay;delay=null;d.enter();await d.wait;}return r;};
 const start=()=>mountReusingAWRendering({gl,world:db,bridge:{inspect:read},controller,baseCell:(...args)=>w.cell(...args),materials:CANDIDATE_MATERIALS,identity,siteId:p.id,sourceCommit,patchOrigin:origin,verifyWindow:()=>windowAuth,verifyCurrent:t=>renderAuth===true&&epoch===identity.terrainEpoch&&owner===true&&t.canonicalRevision===seenRevision});
 const pixels=async(expected=true)=>{gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);eq(await render.draw(cam),expected);gl.finish();const a=new Uint8Array(128*128*4);gl.readPixels(0,0,128,128,gl.RGBA,gl.UNSIGNED_BYTE,a);eq(gl.getError(),gl.NO_ERROR);return a;};
 const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],faces=new Set();let comparisons=0,colorComparisons=0; const palette=new Map(CANDIDATE_MATERIALS.map(m=>[m.id,m.palette?.[0]]));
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
    const face=2*axis+(a==='aw:air'?1:0),hex=palette.get(o.cell(...cell)),shade=[.83,.76,1,.62,.9,.72][face];
    if(!hex)return false;
    for(let k=0;k<6;k++)for(let c=0;c<3;c++){const expectedColor=Math.fround(parseInt(hex.slice(1+2*c,3+2*c),16)/255*shade);if(data[i+k*6+3+c]!==expectedColor)return false;colorComparisons++;}
   }return true;
  }),true);eq(faces.size,expected.size);eq([...faces].sort(),[...expected].sort());
 }
 const suspend=()=>{let enter,release;const entered=new Promise(r=>enter=r),wait=new Promise(r=>release=r);delay={enter,wait};return {entered,release};};
 try{
 db=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:bridge.ports});eq((await db.transactions.initialize()).ok,true);const raw=(await db.transactions.snapshot()).raw;await db.close();db=await open();eq((await db.transactions.activateArchive(raw)).ok,true);
 await sync(pose);controller=factory.foldedHostController64(w,p,bs,a,x,v,shortcuts,seal,opts());eq(!!controller,true);eq(bridge.bind(controller),true);s=controller.snapshot();
 // Select an actual three-patch window crossing a section boundary, with
 // a real gate in its center patch and a second overlapping window.
 const overlay=state=>foldedCompleteOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary:state.primary,open:state.open,returns:state.returns});
 const count=(o,ps)=>{let n=0;for(const [x,y,z] of ps)for(let i=x;i<x+5;i++)for(let j=y;j<y+5;j++)for(let k=z;k<z+5;k++)if(o.cell(i,j,k)!=='aw:air')for(const d of dirs)if(o.cell(i+d[0],j+d[1],k+d[2])==='aw:air')n++;return n;};
 const across=ps=>[0,1,2].some(d=>Math.floor(Math.min(...ps.map(q=>q[d]))/16)!==Math.floor((Math.max(...ps.map(q=>q[d]))+4)/16));
 const beforeOverlay=overlay(s),predicted=overlay({...s,primary:[0]});
 const candidates=[[-2,-1,0],[-1,0,1],[0,1,2]].map(a=>a.map(shift));
 const pair=candidates.flatMap(a=>candidates.map(b=>[a,b])).find(([a,b])=>a!==b&&a.filter(q=>b.some(r=>key({x:q[0],y:q[1],z:q[2]})===key({x:r[0],y:r[1],z:r[2]}))).length===2&&across(a)&&across(b)&&[a,b].every(q=>count(beforeOverlay,q)*144<=24576&&count(predicted,q)*144<=24576));
 eq(!!pair,true);const [firstWindow,nextWindow]=pair;
 render=start();const first=await render.refresh(firstWindow);eq(!!first,true);eq(first.patches,3);eq(first.meshUploads,3);await seamCheck(firstWindow);const before=await pixels();
 const e=ev0();pose=e.start;await sync(pose);const cmd=controller.prepare(s,e);eq(!!cmd,true);const commit=await bridge.submit(db,cmd,'s81-gate');eq(commit.ok,true);
 const rec=await bridge.recover(db,commit.request);eq(rec.status,'committed');pose=rec.destination;await sync(pose);s=controller.settle(s,cmd,rec.controllerReceipt);eq(!!s,true);seenRevision=1;
 const changed=await render.refresh(firstWindow);eq(!!changed,true);eq(changed.patches,3);eq(changed.revision,2);eq(changed.uploadedBytes>0,true);await seamCheck(firstWindow);const after=await pixels();eq(after.some((v,i)=>v!==before[i]),true);
 const shiftResult=await render.refresh(nextWindow);eq(!!shiftResult,true);eq(shiftResult.patches,3);eq(shiftResult.uploadedBytes,0);eq(shiftResult.meshUploads-changed.meshUploads,1);eq(shiftResult.reusedMeshes-changed.reusedMeshes,2);await seamCheck(nextWindow);const next=await pixels();
 const reversed=await render.refresh([...nextWindow].reverse());eq(!!reversed,true);eq(reversed.meshUploads,shiftResult.meshUploads);eq(reversed.reusedMeshes-shiftResult.reusedMeshes,3);eq((await pixels()).every((v,i)=>v===next[i]),true);
 const back=await render.refresh(firstWindow);eq(!!back,true);eq(back.meshUploads-reversed.meshUploads,1);eq((await pixels()).every((v,i)=>v===after[i]),true);eq(back.accountedPeakBytes<=2097152,true);eq(back.sectionPeak<=884736,true);eq(back.meshBytes<=24576,true);
 const saved=await db.transactions.snapshot();eq(saved.revision,1);render.dispose();eq(render.stats().totalGPUBytes,0);eq(controller.close(s),true);
 return {assertions:n,threePatchWindows:2,actualCrossSection:true,actualGeometryComparisons:comparisons,actualColorComponentComparisons:colorComparisons,stageChangePackedBytes:changed.uploadedBytes,stageChangeMeshUploads:changed.meshUploads-first.meshUploads,stageChangeReusedMeshes:changed.reusedMeshes-first.reusedMeshes,shiftMeshUploads:shiftResult.meshUploads-changed.meshUploads,shiftReusedMeshes:2,reorderReusedMeshes:3,exactOrderAndReturnPixelParity:true,accountedPeakBytes:back.accountedPeakBytes,sectionPeak:back.sectionPeak,meshBytes:back.meshBytes,disposedBytes:render.stats().totalGPUBytes,revision:1,stageRevision:s.stageRevision};
 }finally{render?.dispose();await db?.close();}
}
