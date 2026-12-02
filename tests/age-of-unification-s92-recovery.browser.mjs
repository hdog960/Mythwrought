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
export async function run(phase,prior=null){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1200));};
 const scope={worldId:'aw-s92-persistent-fixture',profileId:'fixture-profile',generation:'g1'},actorId='actor',identity={profileId:scope.profileId,generationId:scope.generation,residencyId:'aw-resident-1',terrainEpoch:4},sourceCommit='8540637a96455919916bc54a32531982a2790ffb',initialProgress=initialFoldedHostProgress64(64),center=q=>({x:q.x+.5,y:q.y,z:q.z+.5}),key=q=>[q.x,q.y,q.z].join(',');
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
 const start=()=>mountSharedOriginAWRendering({gl,world:db,bridge:{inspect:read},controller,baseCell:(...args)=>w.cell(...args),materials:CANDIDATE_MATERIALS,symbols:SYMBOLS,materialTags:tags,verifyMaterialAuthority:(m,t)=>materialAuth===true&&JSON.stringify(m)===JSON.stringify(tags),verifyFrameAuthority:(a,f)=>frameAuth===true&&a.canonicalRevision===f.canonicalRevision&&a.stageRevision===f.revision,identity,siteId:p.id,sourceCommit,patchOrigin:localOrigin,verifyWindow:()=>windowAuth,verifyCurrent:t=>renderAuth===true&&epoch===identity.terrainEpoch&&owner===true&&t.canonicalRevision===seenRevision});
 const pixels=async(expected=true)=>{gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);eq(await render.draw(cam),expected);gl.finish();const a=new Uint8Array(128*128*4);gl.readPixels(0,0,128,128,gl.RGBA,gl.UNSIGNED_BYTE,a);eq(gl.getError(),gl.NO_ERROR);return a;};

 const overlay=state=>foldedCompleteOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary:state.primary,open:state.open,returns:state.returns});
 const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 const cells=(o,ps)=>{let count=0;for(const [x,y,z] of ps)for(let i=x;i<x+5;i++)for(let j=y;j<y+5;j++)for(let k=z;k<z+5;k++)if(o.cell(i,j,k)!=='aw:air')for(const q of dirs)if(o.cell(i+q[0],j+q[1],k+q[2])==='aw:air')count++;return count;};
 const differences=(a,b,p)=>{let n=0;for(let i=p[0]-1;i<=p[0]+5;i++)for(let j=p[1]-1;j<=p[1]+5;j++)for(let k=p[2]-1;k<=p[2]+5;k++)if(a.cell(i,j,k)!==b.cell(i,j,k))n++;return n;};
 let localOrigin=origin;
 const selected=[{q:shortcuts[0],kind:'return',name:'first-return'}];
 function local(q,kind){
  const e=event(q,undefined,kind),g=q.gate[0],dx=e.end.x-e.start.x,dz=e.end.z-e.start.z,len=Math.hypot(dx,dz);
  if(!len)throw Error('local route');
  const forward=[dx/len,0,dz/len],p0=[g.x-2,g.y-1,g.z-2];
  localOrigin=p0;cam.anchor=[...p0];cam.eye=[e.start.x-forward[0]*.6,e.start.y+1.25,e.start.z-forward[2]*.6].map(v=>Math.round(v*8)/8);cam.forward=forward;cam.right=[forward[2],0,-forward[0]];
  return [p0];
 }
 const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 const history=async()=>{const raw=(await db.transactions.snapshot()).raw,q=JSON.parse(raw);return {raw,revision:q.revision,receipts:q.receipts.length,last:q.receipts.at(-1)};};
 async function advance(e,interrupt=false){
  pose=e.kind==='puzzle'?center(e.position):e.start;await sync(pose);
  const cmd=controller.prepare(s,e);eq(!!cmd,true);
  const before=await history(),r=await bridge.submit(db,cmd,'s92-step-'+before.revision);eq(r.ok,true);
  const after=await history();eq(after.revision,before.revision+1);eq(after.receipts,before.receipts+1);
  if(interrupt){eq(controller.snapshot(),s);eq(controller.pending(),cmd);eq(controller.inspect(s),null);return {request:r.request,priorRevision:s.revision,expected:cmd.nextProgress,destination:cmd.destination};}
  const rec=await bridge.recover(db,r.request);eq(rec.status,'committed');pose=rec.destination;await sync(pose);s=controller.settle(s,cmd,rec.controllerReceipt);eq(!!s,true);eq((await history()).raw,after.raw);return null;
 }
 async function restore(){
  db=await open();const record=await bridge.inspect(db);eq(record.revision,prior.revision);pose=record.record.destination;await sync(pose);
  const before=await history();eq(await digest(new TextEncoder().encode(before.raw)),prior.canonicalHash);
  if(prior.interrupted){const rec=await bridge.recover(db,prior.interrupted.request);eq(rec.status,'committed');eq(rec.progress,prior.interrupted.expected);eq(rec.destination,prior.interrupted.destination);eq((await history()).raw,before.raw);}
  controller=await bridge.restoreController(db,(restore,verifyRestore)=>factory.foldedHostController64(w,p,bs,a,x,v,shortcuts,seal,{...opts(),restore,verifyRestore}));eq(!!controller,true);s=controller.snapshot();eq(restoreChecks>0,true);eq(s.revision,64+record.revision);
  eq((await history()).raw,before.raw);eq(auth,0);
 }
 // Dedicated fixture D24 target and independent fullscreen depth encoder.
 const N=128,fb=gl.createFramebuffer(),color=gl.createTexture(),depth=gl.createTexture();
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.bindTexture(gl.TEXTURE_2D,color);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,N,N);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
 gl.bindTexture(gl.TEXTURE_2D,depth);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,N,N);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);eq(gl.checkFramebufferStatus(gl.FRAMEBUFFER),gl.FRAMEBUFFER_COMPLETE);
 function program(vs,fs){const p=gl.createProgram();for(const [t,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh);gl.deleteShader(sh);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;}
 const full='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,-0.9,1.);}';
 const fg=program(full,'#version 300 es\nprecision highp float;out vec4 c;void main(){c=vec4(1.,0.,1.,1.);}'),sample=program(full,'#version 300 es\nprecision highp float;precision highp int;uniform highp sampler2D t;out vec4 c;void main(){uint n=uint(round(clamp(texelFetch(t,ivec2(gl_FragCoord.xy),0).r,0.,1.)*16777215.));c=vec4(float(n&255u),float((n>>8u)&255u),float((n>>16u)&255u),255.)/255.;}');const vao=gl.createVertexArray();gl.disable(gl.DITHER);
 const readColor=()=>{const b=new Uint8Array(N*N*4);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,b);eq(gl.getError(),gl.NO_ERROR);return b;};
 async function frame(foreground=false){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,N,N);gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,1);gl.clearDepth(1);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(foreground){gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.enable(gl.SCISSOR_TEST);gl.scissor(48,48,32,32);gl.useProgram(fg);gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);}
  eq(await render.draw(cam),true);gl.finish();const rgba=readColor();gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.useProgram(sample);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depth);gl.uniform1i(gl.getUniformLocation(sample,'t'),0);gl.drawArrays(gl.TRIANGLES,0,3);const d=readColor();return {rgba,d};}
 const eqPixel=(a,b,i)=>a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2]&&a[i+3]===b[i+3];
 async function cameraFrames(spec){const e=event(spec.q,undefined,spec.kind),delta=[e.end.x-e.start.x,0,e.end.z-e.start.z],len=Math.hypot(...delta),dir=delta.map(v=>v/len),right=[dir[2],0,-dir[0]],out=[];
 for(const side of [0,1])for(const [distance,height,lateral] of [[.15,.75,0],[.15,1.25,0],[.6,1.1,.22],[.6,1.1,-.22]]){
  const at=side?e.end:e.start,forward=dir.map(v=>side?-v:v);cam.forward=forward;cam.right=[forward[2],0,-forward[0]];cam.eye=[at.x-forward[0]*distance+right[0]*lateral,at.y+height,at.z-forward[2]*distance+right[2]*lateral];
  const plain=await frame(),occluded=await frame(true);let inside=0,outside=0,depthVisible=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=4*(y*N+x);if(plain.d[i]!==255||plain.d[i+1]!==255||plain.d[i+2]!==255)depthVisible++;
   if(x>=48&&x<80&&y>=48&&y<80){if(occluded.rgba[i]===255&&occluded.rgba[i+1]===0&&occluded.rgba[i+2]===255)inside++;}else if(eqPixel(plain.rgba,occluded.rgba,i)&&eqPixel(plain.d,occluded.d,i))outside++;}
  eq(inside,1024);eq(outside,N*N-1024);eq(depthVisible>0,true);out.push({side,distance,height,lateral,color:await digest(plain.rgba),depth:await digest(plain.d),foregroundColor:await digest(occluded.rgba),foregroundDepth:await digest(occluded.d),depthVisible,foregroundPixels:inside,unchangedOutside:outside});
 }return out;}
 async function image(spec){
  const snap=await history(),window=local(spec.q,spec.kind),o=overlay(s),expected=new Set();
  for(const [ox,oy,oz] of window)for(let x=ox;x<ox+5;x++)for(let y=oy;y<oy+5;y++)for(let z=oz;z<oz+5;z++){
   if(o.cell(x,y,z)==='aw:air')continue;for(let d=0;d<6;d++){const v=dirs[d];if(o.cell(x+v[0],y+v[1],z+v[2])==='aw:air')expected.add([x,y,z,d].join(','));}
  }
  eq(expected.size>0,true);eq(expected.size*120<=24576,true);seenRevision=snap.revision;render=start();const stats=await render.refresh(window);if(!stats)throw Error('refresh '+spec.name+' stage '+s.stageRevision+' expected faces '+expected.size);eq(stats.patches,1);eq(stats.meshBytes,expected.size*120);
  const faces=new Set(),meshHashes=[];
  const chunks=[];eq(await render.inspectFaces((p,data)=>{
   for(let i=0;i<data.length;i+=120){const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];for(let j=0;j<6;j++)for(let k=0;k<3;k++){const v=data[i+j*20+k]+p[k];mn[k]=Math.min(mn[k],v);mx[k]=Math.max(mx[k],v);}const axis=mn.findIndex((v,k)=>v===mx[k]);if(axis<0)return false;const neg=[...mn],pos=[...mn];neg[axis]--;const na=o.cell(...neg)==='aw:air',pa=o.cell(...pos)==='aw:air';if(na===pa)return false;const key=[...(na?pos:neg),2*axis+(na?1:0)].join(',');if(faces.has(key)||!expected.has(key))return false;faces.add(key);}
   chunks.push(data.slice());return true;
  }),true);eq([...faces].sort(),[...expected].sort());for(const data of chunks)meshHashes.push(await digest(data));
  const frames=await cameraFrames(spec),visible=frames[0].depthVisible;
  eq(visible>0,true);eq((await history()).raw,snap.raw);const pixelHash=frames[0].color;render.dispose();eq(render.stats().totalGPUBytes,0);render=null;
  return {name:spec.name,window,stage:s.stageRevision,faces:faces.size,meshHashes,pixelHash,visible,frames,meshBytes:stats.meshBytes,sectionPeak:stats.sectionPeak,accountedPeakBytes:stats.accountedPeakBytes,disposedBytes:0};
 }
 try{
 const transitions=[];let output=[];
 if(phase==='commit'){
  db=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:bridge.ports});eq((await db.transactions.initialize()).ok,true);const raw=(await db.transactions.snapshot()).raw;await db.close();db=await open();eq((await db.transactions.activateArchive(raw)).ok,true);await sync(pose);controller=factory.foldedHostController64(w,p,bs,a,x,v,shortcuts,seal,opts());eq(!!controller,true);eq(bridge.bind(controller),true);s=controller.snapshot();
  await advance(event(p.gates[0],0));for(const i of [1,2,0])await advance(puzzle(i));await advance(event(p.gates[1],1));await advance(event(p.gates[2],2));
  for(const [kind,list] of [['branch',all],['return',shortcuts]])for(const q of list){const spec=selected.find(z=>z.q===q),before=spec?await image(spec):null;await advance(event(q,undefined,kind));if(spec){const after=await image(spec);eq(before.stage+1,after.stage);eq(JSON.stringify(before.meshHashes)!==JSON.stringify(after.meshHashes),true);transitions.push({name:spec.name,before,after,pixelsChanged:before.frames.some((v,i)=>v.color!==after.frames[i].color),depthChanged:before.frames.some((v,i)=>v.depth!==after.frames[i].depth)});}}
 }else{await restore();}
 eq(s.revision,82);eq(s.stageRevision,16);eq(s.frontierComplete,true);
 for(const spec of selected)output.push(await image(spec));
 const snap=await history();eq(snap.revision,18);eq(snap.receipts,18);eq(controller.close(s),true);
 return {assertions:n,phase,revision:snap.revision,receipts:snap.receipts,stageRevision:s.stageRevision,canonicalHash:await digest(new TextEncoder().encode(snap.raw)),output,transitions,restoreChecks,auth};

 }finally{render?.dispose();gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.deleteTexture(color);gl.deleteTexture(depth);gl.deleteVertexArray(vao);gl.deleteProgram(fg);gl.deleteProgram(sample);await db?.close();}
}
