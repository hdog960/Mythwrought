import {mountSharedOriginAWRendering} from '../src/age-of-integration/aw-shared-origin-rendering.mjs';
import {createAWSharedOriginFrame} from '../src/age-of-integration/aw-shared-origin.mjs';
import {SHARED_VS,bindAWSharedPatch} from '../src/age-of-integration/aw-shared-origin-gpu.mjs';
import {VS,FS} from '../src/age-of-integration/aw-original-terrain-shaders.mjs';
import {CANDIDATE_MATERIALS,SYMBOLS} from '../aw-source/src/aetherwilds/material-port.mjs';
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
 const scope={worldId:'aw-s85-'+crypto.randomUUID(),profileId:'fixture-profile',generation:'g1'},actorId='actor',identity={profileId:scope.profileId,generationId:scope.generation,residencyId:'aw-resident-1',terrainEpoch:4},sourceCommit='8540637a96455919916bc54a32531982a2790ffb',initialProgress=initialFoldedHostProgress64(64),center=q=>({x:q.x+.5,y:q.y,z:q.z+.5}),key=q=>[q.x,q.y,q.z].join(',');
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
 // Distinct cohort: exact halo changes and actual sampled depth texture.
 const overlay=state=>foldedCompleteOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary:state.primary,open:state.open,returns:state.returns});
 const cells=(o,ps)=>{const out=[];for(const [x,y,z] of ps)for(let i=x;i<x+5;i++)for(let j=y;j<y+5;j++)for(let k=z;k<z+5;k++)if(o.cell(i,j,k)!=='aw:air')for(let d=0;d<6;d++){const q=dirs[d];if(o.cell(i+q[0],j+q[1],k+q[2])==='aw:air')out.push([i,j,k,d]);}return out;};
 const differences=(a,b,p)=>{let n=0;for(let i=p[0]-1;i<=p[0]+5;i++)for(let j=p[1]-1;j<=p[1]+5;j++)for(let k=p[2]-1;k<=p[2]+5;k++)if(a.cell(i,j,k)!==b.cell(i,j,k))n++;return n;};
 const beforeOverlay=overlay(s),predicted=overlay({...s,primary:[0]});
 const windows=[[-2,-1,0],[-1,0,1],[0,1,2]].map(a=>a.map(shift));
 const window=windows.find(ps=>[0,1,2].some(d=>Math.floor(Math.min(...ps.map(q=>q[d]))/16)!==Math.floor((Math.max(...ps.map(q=>q[d]))+4)/16))&&cells(beforeOverlay,ps).length*144<=24576&&cells(predicted,ps).length*144<=24576&&ps.some(q=>differences(beforeOverlay,predicted,q)===0)&&ps.some(q=>differences(beforeOverlay,predicted,q)>0));
 eq(!!window,true);cam.anchor=[...window[0]];cam.eye=cam.eye.map(v=>Math.round(v*8)/8);const expected=window.map(q=>differences(beforeOverlay,predicted,q));const changedCount=expected.filter(n=>n>0).length;
 const N=32, target=gl.createFramebuffer(), color=gl.createTexture(), depth=gl.createTexture(), vao=gl.createVertexArray();
 const texture=(t,format)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,format,N,N);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);};
 texture(color,gl.RGBA8);texture(depth,gl.DEPTH_COMPONENT24);gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);eq(gl.checkFramebufferStatus(gl.FRAMEBUFFER),gl.FRAMEBUFFER_COMPLETE);
 function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
 const vs=shader(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'),fs=shader(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;precision highp int;uniform highp sampler2D t;out vec4 outColor;void main(){float z=texelFetch(t,ivec2(gl_FragCoord.xy),0).r;uint n=uint(round(clamp(z,0.,1.)*16777215.));outColor=vec4(float(n&255u),float((n>>8u)&255u),float((n>>16u)&255u),255.)/255.;}');
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);eq(gl.getProgramParameter(program,gl.LINK_STATUS),true);gl.deleteShader(vs);gl.deleteShader(fs);
 const sampleDepth=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.viewport(0,0,N,N);gl.useProgram(program);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depth);gl.uniform1i(gl.getUniformLocation(program,'t'),0);gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,3);const raw=new Uint8Array(N*N*4);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,raw);eq(gl.getError(),gl.NO_ERROR);gl.bindVertexArray(null);gl.useProgram(null);return raw;};
 const drawDepth=async()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,N,N);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);eq(await render.draw(cam),true);return sampleDepth();};
 // Independent raster reference: original exposed faces, position-only
 // vertex stream, same projection, same actual depth attachment. No reads
 // from candidate mesh or halo; independent per-cell face generation.
 const mainSource=await (await fetch('/src/main.mjs')).text();
 const vsSource=mainSource.slice(mainSource.indexOf('  const VS=['),mainSource.indexOf('  // Reserved transparent-water material'));
 // Only exact pinned source, not arbitrary evaluation; decode the known
 // single-quoted array rows and two known constant-interpolation rows.
 const shaderLines=vsSource.split('\n').slice(1,-2).flatMap(line=>{
  if(line.includes('vVeilreachFar=int(aMat>='))return ['vVeilreachFar=int(aMat>=512.0);'];
  if(line.includes('vPack2Alpha=fract(aMat)'))return ['vColor=aColor; vDistance=length(d); vUv=aUv; vMat=int(floor(aMat+.001))-vVeilreachFar*512; vPack2Alpha=fract(aMat); }'];
  return [...line.matchAll(/'([^']*)'/g)].map(m=>m[1]);
 });
 const productionVS=shaderLines.join('\n');eq(productionVS,VS);eq(productionVS.includes('1.0015*z-0.1501'),true);eq(productionVS.includes('x/(uAspect*uTan)'),true);
 const rvs=shader(gl.VERTEX_SHADER,productionVS),
 rfs=shader(gl.FRAGMENT_SHADER,FS);
 const referenceProgram=gl.createProgram();for(const [i,k] of ['aPos','aColor','aUv','aMat'].entries())gl.bindAttribLocation(referenceProgram,i,k);gl.attachShader(referenceProgram,rvs);gl.attachShader(referenceProgram,rfs);gl.linkProgram(referenceProgram);eq(gl.getProgramParameter(referenceProgram,gl.LINK_STATUS),true);gl.deleteShader(rvs);gl.deleteShader(rfs);
 const referenceVAO=gl.createVertexArray(),referenceBuffer=gl.createBuffer();
 const corners=[[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],[[0,0,1],[0,1,1],[0,1,0],[0,0,0]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[1,0,1],[1,1,1],[0,1,1],[0,0,1]],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]];
 let referencePeak=0,depthComparisons=0,colorComparisons84=0,visible=0,artDifferences=0,occluded=0;
 const uniforms=q=>{for(const k of ['eye','right','up','forward'])gl.uniform3fv(gl.getUniformLocation(referenceProgram,'u'+k[0].toUpperCase()+k.slice(1)),k==='eye'?cam[k].map((v,i)=>v-cam.anchor[i]):cam[k]);gl.uniform1f(gl.getUniformLocation(referenceProgram,'uAspect'),cam.aspect);gl.uniform1f(gl.getUniformLocation(referenceProgram,'uTan'),Math.tan(72*Math.PI/360));gl.uniform3fv(gl.getUniformLocation(referenceProgram,'uFog'),cam.fog);gl.uniform3fv(gl.getUniformLocation(referenceProgram,'uSkyLight'),cam.skyLight);gl.uniform1f(gl.getUniformLocation(referenceProgram,'uCaveHaze'),cam.caveHaze);gl.uniform1f(gl.getUniformLocation(referenceProgram,'uArtQuality'),cam.artQuality);};
 function bindRef(){gl.useProgram(referenceProgram);gl.bindVertexArray(referenceVAO);gl.bindBuffer(gl.ARRAY_BUFFER,referenceBuffer);for(const [i,n,off] of [[0,3,0],[1,3,12],[2,2,24],[3,1,32]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,off);}gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);}
 function patchRef(view,q){const list=cells(view,[q]),data=new Float32Array(list.length*54);let j=0;for(const [x,y,z,d] of list){const m=view.cell(x,y,z),hex=palette.get(m),rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255*[.83,.76,1,.62,.9,.72][d]);for(const n of [0,1,2,0,2,3]){const c=corners[d][n],uv=d<2?[c[2],c[1]]:d<4?[c[0],c[2]]:[c[0],c[1]];data.set([x-cam.anchor[0]+c[0],y-cam.anchor[1]+c[1],z-cam.anchor[2]+c[2],...rgb,...uv,tags[m]],j);j+=9;}}referencePeak=Math.max(referencePeak,data.byteLength);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);uniforms(q);gl.drawArrays(gl.TRIANGLES,0,data.length/9);}
 function occluder(){bindRef();const q=window[0],data=new Float32Array(54);let j=0;for(const [u,v] of [[-1,-1],[0,-1],[0,1],[-1,-1],[0,1],[-1,1]]){const pt=cam.eye.map((e,i)=>e-cam.anchor[i]+cam.forward[i]*.2+cam.right[i]*u*.2+cam.up[i]*v*.2);data.set([...pt,1,.1,.1,(u+1),v*.5+.5,3],j);j+=9;}gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);uniforms(q);gl.drawArrays(gl.TRIANGLES,0,6);gl.bindVertexArray(null);gl.useProgram(null);}
 function clearTarget(){gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,N,N);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);}
 function readBoth(){const rgba=new Uint8Array(N*N*4);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,rgba);return {rgba,depth:sampleDepth()};}
 async function candidate(withOccluder=false){clearTarget();if(withOccluder)occluder();const previous=gl.getParameter(gl.DEPTH_FUNC);eq(await render.draw(cam),true);eq(gl.getParameter(gl.DEPTH_FUNC),previous);return readBoth();}
 function reference(view,withOccluder=false){clearTarget();if(withOccluder)occluder();bindRef();for(const q of window)patchRef(view,q);gl.bindVertexArray(null);gl.useProgram(null);return readBoth();}
 function compare(a,b){for(let i=0;i<a.rgba.length;i++){if(a.rgba[i]!==b.rgba[i])throw Error('production fragment mismatch '+i);colorComparisons84++;}for(let i=0;i<a.depth.length;i+=4){if(a.depth[i]!==b.depth[i]||a.depth[i+1]!==b.depth[i+1]||a.depth[i+2]!==b.depth[i+2])throw Error('shared depth mismatch '+i);depthComparisons++;}}
 // Draw actual GPU-read compact meshes through the same shared-origin
 // shader and uniform binder at synthetic translated coordinates. Independent
 // source-derived full reference uses unchanged original VS in common frame.
 const fvs=shader(gl.VERTEX_SHADER,SHARED_VS),ffs=shader(gl.FRAGMENT_SHADER,FS),farProgram=gl.createProgram();
 for(const [i,k] of ['aPos','aColor','aUv','aMat'].entries())gl.bindAttribLocation(farProgram,i,k);
 gl.attachShader(farProgram,fvs);gl.attachShader(farProgram,ffs);gl.linkProgram(farProgram);eq(gl.getProgramParameter(farProgram,gl.LINK_STATUS),true);gl.deleteShader(fvs);gl.deleteShader(ffs);
 const farVAO=gl.createVertexArray(),farBuffer=gl.createBuffer();let farPeak=0,farFrames=0,farMeshBytes=0,farDepthChanged=0;
 const translate=(p,d)=>p.map((v,i)=>v+d[i]);
 async function far(d,withOccluder){
  const frame=createAWSharedOriginFrame({identity,canonicalRevision:seenRevision,stageRevision:s.stageRevision,anchor:translate(cam.anchor,d),eye:translate(cam.eye,d),verifyFrame:t=>frameAuth===true&&t.canonicalRevision===seenRevision&&t.stageRevision===s.stageRevision});
  eq(!!frame,true);clearTarget();if(withOccluder)occluder();gl.useProgram(farProgram);gl.bindVertexArray(farVAO);gl.bindBuffer(gl.ARRAY_BUFFER,farBuffer);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
  for(const [i,n,type,off] of [[0,3,gl.UNSIGNED_BYTE,0],[1,3,gl.FLOAT,4],[2,2,gl.UNSIGNED_BYTE,16],[3,1,gl.UNSIGNED_BYTE,18]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,type,false,20,off);}
  for(const k of ['right','up','forward'])gl.uniform3fv(gl.getUniformLocation(farProgram,'u'+k[0].toUpperCase()+k.slice(1)),cam[k]);
  gl.uniform1f(gl.getUniformLocation(farProgram,'uAspect'),cam.aspect);gl.uniform1f(gl.getUniformLocation(farProgram,'uTan'),Math.tan(72*Math.PI/360));gl.uniform3fv(gl.getUniformLocation(farProgram,'uFog'),cam.fog);gl.uniform3fv(gl.getUniformLocation(farProgram,'uSkyLight'),cam.skyLight);gl.uniform1f(gl.getUniformLocation(farProgram,'uCaveHaze'),cam.caveHaze);gl.uniform1f(gl.getUniformLocation(farProgram,'uArtQuality'),cam.artQuality);
  eq(await render.inspectFaces((q,data)=>{farPeak=Math.max(farPeak,data.byteLength);farMeshBytes+=data.byteLength;gl.bindBuffer(gl.ARRAY_BUFFER,farBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);if(!bindAWSharedPatch(gl,farProgram,frame,translate(q,d)))return false;gl.drawArrays(gl.TRIANGLES,0,data.length/20);return gl.getError()===gl.NO_ERROR;}),true);
  frame.dispose();gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);gl.useProgram(null);farFrames++;return readBoth();
 }
 try{
 render=start();const first=await render.refresh(window);eq(!!first,true);eq(first.patches,3);
 {const a=await candidate(),b=reference(beforeOverlay);compare(a,b);}
 const e=ev0();pose=e.start;await sync(pose);const cmd=controller.prepare(s,e);eq(!!cmd,true);const commit=await bridge.submit(db,cmd,'s85-gate');eq(commit.ok,true);const rec=await bridge.recover(db,commit.request);eq(rec.status,'committed');pose=rec.destination;await sync(pose);s=controller.settle(s,cmd,rec.controllerReceipt);eq(!!s,true);seenRevision=1;
 const changed=await render.refresh(window);eq(!!changed,true);eq(changed.meshUploads-first.meshUploads,changedCount);
 const view=overlay(s),art=await candidate();compare(art,reference(view));const shared=await candidate(true);compare(shared,reference(view,true));
 for(let i=0;i<shared.depth.length;i+=4)if(shared.depth.slice(i,i+3).some((v,j)=>v!==art.depth[i+j]))farDepthChanged++;eq(farDepthChanged>0,true);
 for(const m of [2**24,2**28,2**29-4096])for(const sign of [-1,1]){
  const d=[sign*m,0,-sign*m];
  {const image=await far(d,false);compare(image,art);}
  {const image=await far(d,true);compare(image,shared);}
 }
 // Changing the common anchor must not allocate replacement geometry.
 const oldAnchor=cam.anchor;cam.anchor=[...window[1]];const a=await candidate();compare(a,art);cam.anchor=oldAnchor;eq(render.stats().meshUploads,changed.meshUploads);
 frameAuth={};eq(await render.draw(cam),false);eq(render.stats().totalGPUBytes,0);frameAuth=true;const restored=await render.refresh(window);eq(!!restored,true);{const image=await candidate();compare(image,art);}
 const fixtureDepthBytes=N*N*8,accountedWithFixture=restored.accountedPeakBytes+fixtureDepthBytes+8*N*N*4+2*referencePeak+2*farPeak;eq(accountedWithFixture<=2097152,true);eq(restored.meshBytes<=24576,true);
 render.dispose();eq(render.stats().totalGPUBytes,0);eq(controller.close(s),true);
 return {assertions:n,actualColorComponents:colorComparisons84,actualDepthPixels:depthComparisons,farFrames,farMeshBytes,farDepthChanged,farPeak,referencePeak,meshBytes:restored.meshBytes,accountedPeakBytes:restored.accountedPeakBytes,accountedWithFixture,sectionPeak:restored.sectionPeak,frameRevocationRetry:true,anchorChangeZeroUploads:true,disposedBytes:render.stats().totalGPUBytes,revision:1,stageRevision:s.stageRevision};
 }finally{gl.deleteProgram(farProgram);gl.deleteVertexArray(farVAO);gl.deleteBuffer(farBuffer);}

 }finally{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(target);gl.deleteTexture(color);gl.deleteTexture(depth);gl.deleteVertexArray(vao);gl.deleteProgram(program);gl.deleteProgram(referenceProgram);gl.deleteVertexArray(referenceVAO);gl.deleteBuffer(referenceBuffer);}
 }finally{render?.dispose();await db?.close();}
}
