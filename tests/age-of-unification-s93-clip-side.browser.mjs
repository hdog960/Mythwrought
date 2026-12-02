import {VS} from '../src/age-of-integration/aw-original-terrain-shaders.mjs';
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
import {reconstructLocalizedPrecision,inspectCoverage} from '../src/age-of-integration/aw-raster-coverage-witness.mjs';
export function run(){
 let assertions=0;const eq=(a,b)=>{assertions++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+assertions+' '+JSON.stringify([a,b]));};
 const key=q=>[q.x,q.y,q.z].join(','),center=q=>({x:q.x+.5,y:q.y,z:q.z+.5});
 const gate=p.gates[0],j=p.route.findIndex(v=>key(v)===key(gate.cells[0])),start=center(p.route[j-1]),end=center(p.route[j+1]);
 const dx=end.x-start.x,dz=end.z-start.z,len=Math.hypot(dx,dz),f=[dx/len,0,dz/len],axis=Math.abs(dx)>Math.abs(dz)?0:2,sign=Math.sign(axis===0?dx:dz),g=gate.cells[0],origin=[g.x-2,g.y-1,g.z-2],shift=k=>origin.map((v,i)=>v+(i===axis?k*5*sign:0));
 const cam={eye:[start.x-f[0]*.6,start.y+1.25,start.z-f[2]*.6],forward:f,right:[f[2],0,-f[0]],up:[0,1,0],aspect:1};
 const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 const corners=[[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],[[0,0,1],[0,1,1],[0,1,0],[0,0,0]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[1,0,1],[1,1,1],[0,1,1],[0,0,1]],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]];
 const overlay=primary=>foldedCompleteOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary,open:[],returns:[]});
 const before=overlay([]),after=overlay([0]);eq(!!before,true);eq(!!after,true);
 const cells=(o,ps)=>{const out=[];for(const [x,y,z] of ps)for(let i=x;i<x+5;i++)for(let j=y;j<y+5;j++)for(let k=z;k<z+5;k++)if(o.cell(i,j,k)!=='aw:air')for(let d=0;d<6;d++){const q=dirs[d];if(o.cell(i+q[0],j+q[1],k+q[2])==='aw:air')out.push([i,j,k,d]);}return out;};
 const differences=(a,b,p)=>{let n=0;for(let i=p[0]-1;i<=p[0]+5;i++)for(let j=p[1]-1;j<=p[1]+5;j++)for(let k=p[2]-1;k<=p[2]+5;k++)if(a.cell(i,j,k)!==b.cell(i,j,k))n++;return n;};
 const window=[[-2,-1,0],[-1,0,1],[0,1,2]].map(a=>a.map(shift)).find(ps=>[0,1,2].some(d=>Math.floor(Math.min(...ps.map(q=>q[d]))/16)!==Math.floor((Math.max(...ps.map(q=>q[d]))+4)/16))&&cells(before,ps).length*144<=24576&&cells(after,ps).length*144<=24576&&ps.some(q=>differences(before,after,q)===0)&&ps.some(q=>differences(before,after,q)>0));eq(!!window,true);eq(window.map(q=>differences(before,after,q)),[0,0,3]);
 const N=48,M=16777215,canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});eq(!!gl,true);const bits=gl.getParameter(gl.SUBPIXEL_BITS);eq(bits,4);gl.viewport(0,0,N,N);gl.clearColor(0,0,0,1);
 const target=gl.createFramebuffer(),color=gl.createTexture(),depth=gl.createTexture(),vao=gl.createVertexArray(),input=gl.createBuffer(),feedback=gl.createBuffer(),tf=gl.createTransformFeedback();
 const texture=(t,format)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,format,N,N);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);};
 texture(color,gl.RGBA8);texture(depth,gl.DEPTH_COMPONENT24);gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);eq(gl.checkFramebufferStatus(gl.FRAMEBUFFER),gl.FRAMEBUFFER_COMPLETE);
 function make(vs,fs,capture=false){const pr=gl.createProgram();gl.bindAttribLocation(pr,0,'aPos');for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(pr,sh);gl.deleteShader(sh);}if(capture)gl.transformFeedbackVaryings(pr,['clipWitness'],gl.INTERLEAVED_ATTRIBS);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));return pr;}
 const s82='#version 300 es\nlayout(location=0) in vec3 aPos;uniform vec3 eye,right,up,forward;void main(){vec3 d=aPos-eye;float z=dot(d,forward);gl_Position=vec4(dot(d,right)*1.15,dot(d,up)*1.15,1.02*z-.21,z);}';
 const withCapture=s=>s.replace('void main(){','out vec4 clipWitness;void main(){').replace(/gl_Position=vec4\([^;]+;/,m=>m+'clipWitness=gl_Position;');
 const flat='#version 300 es\nprecision highp float;out vec4 c;void main(){c=vec4(1.);}';
 const programs=[make(withCapture(s82),flat,true),make(withCapture(VS),flat,true)];
 const sample=make('#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}','#version 300 es\nprecision highp float;precision highp int;uniform highp sampler2D t;out vec4 outColor;void main(){float z=texelFetch(t,ivec2(gl_FragCoord.xy),0).r;uint n=uint(round(clamp(z,0.,1.)*16777215.));outColor=vec4(float(n&255u),float((n>>8u)&255u),float((n>>16u)&255u),255.)/255.;}');
 const direct=make('#version 300 es\nlayout(location=0) in vec4 aPos;void main(){gl_Position=aPos;}',flat);let capturedVertices=0,streamPeak=0,frames=[];
 function capture(view,kind,aspect){
  const pr=programs[kind],triangles=[],provenance=[];gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,N,N);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.CULL_FACE);gl.useProgram(pr);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,input);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,tf);
  for(const q of window){const list=cells(view,[q]),data=new Float32Array(list.length*18);let i=0;for(const [x,y,z,d] of list)for(const n of [0,1,2,0,2,3]){const c=corners[d][n];data.set([x-q[0]+c[0],y-q[1]+c[1],z-q[2]+c[2]],i);i+=3;}
   gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);const out=new Float32Array(list.length*24);gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,feedback);gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,out.byteLength,gl.STREAM_READ);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,feedback);
   for(const k of ['eye','right','up','forward'])gl.uniform3fv(gl.getUniformLocation(pr,kind?'u'+k[0].toUpperCase()+k.slice(1):k),k==='eye'?cam[k].map((v,i)=>v-q[i]):cam[k]);if(kind){gl.uniform1f(gl.getUniformLocation(pr,'uAspect'),aspect);gl.uniform1f(gl.getUniformLocation(pr,'uTan'),Math.tan(72*Math.PI/360));}
   gl.beginTransformFeedback(gl.TRIANGLES);gl.drawArrays(gl.TRIANGLES,0,data.length/3);gl.endTransformFeedback();gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,feedback);gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,out);eq(gl.getError(),gl.NO_ERROR);
   for(const face of list){provenance.push({face,patch:q},{face,patch:q});}capturedVertices+=out.length/4;streamPeak=Math.max(streamPeak,data.byteLength+out.byteLength);for(let i=0;i<out.length;i+=12)triangles.push([Array.from(out.slice(i,i+4)),Array.from(out.slice(i+4,i+8)),Array.from(out.slice(i+8,i+12))]);
  }gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,null);gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.useProgram(sample);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depth);gl.uniform1i(gl.getUniformLocation(sample,'t'),0);gl.drawArrays(gl.TRIANGLES,0,3);const raw=new Uint8Array(N*N*4);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,raw);eq(gl.getError(),gl.NO_ERROR);return {triangles,raw,provenance};
 }
 // Fixed S87 winning model, not retrained against holdout.
 const selected={clipMode:'reverse',projection:'reciprocal',interp:'planeAnchor'};
 const original={eye:[...cam.eye],forward:[...cam.forward],right:[...cam.right],up:[...cam.up]};
 const normalize=v=>{const n=Math.hypot(...v);return v.map(x=>x/n);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function pose(yaw,pitch,side,advance,height){const dir=original.forward.map((x,i)=>x*Math.cos(yaw)*Math.cos(pitch)+original.right[i]*Math.sin(yaw)*Math.cos(pitch)+original.up[i]*Math.sin(pitch));cam.forward=normalize(dir);cam.right=normalize(cross([0,1,0],cam.forward));cam.up=normalize(cross(cam.forward,cam.right));cam.eye=original.eye.map((x,i)=>x+side*original.right[i]+advance*original.forward[i]+height*original.up[i]);}
 function directDepth(tri){
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,N,N);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.CULL_FACE);gl.useProgram(direct);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,input);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(tri.flat()),gl.STREAM_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);gl.drawArrays(gl.TRIANGLES,0,tri.length);
  const mask=new Uint8Array(N*N*4);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,mask);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.useProgram(sample);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depth);gl.uniform1i(gl.getUniformLocation(sample,'t'),0);gl.drawArrays(gl.TRIANGLES,0,3);const raw=new Uint8Array(N*N*4);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,raw);eq(gl.getError(),gl.NO_ERROR);return {raw,mask};
 }
 const value=(a,i)=>a[4*i]+256*a[4*i+1]+65536*a[4*i+2];
 // Fixed policies selected before viewing the held-out masks. Distinguish
 // homogeneous side-plane clipping, GPU projected replay, and CPU edge coverage.
 const maskAt=(m,i)=>m[i*4]!==0;
 function clipSide(p,axis,sign){
  const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],fa=a[3]+sign*a[axis],fb=b[3]+sign*b[axis];if(fa>=0)out.push(a);if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);out.push(a.map((v,k)=>v+(b[k]-v)*t));}}return out;
 }
 function polygon(tri,full){const d=inspectCoverage(tri,N,0,0,selected);let p=d.clipVertices;if(full)for(const axis of [0,1])for(const sign of [1,-1])p=clipSide(p,axis,sign);return p;}
 function fans(p){const a=[];for(let i=1;i+1<p.length;i++)a.push(p[0],p[i],p[i+1]);return a;}
 function project(p){return p.map(v=>[Math.round((v[0]/v[3]+1)*N*8)/16,Math.round((v[1]/v[3]+1)*N*8)/16]);}
 function projected(p){return fans(p.map(v=>[v[0]*2/N-1,v[1]*2/N-1,0,1]));}
 function cpuMask(p){const a=new Uint8Array(N*N),edge=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]),top=(a,b)=>b[1]<a[1]||b[1]===a[1]&&b[0]<a[0];
  for(let k=1;k+1<p.length;k++){let [u,v,w]=[p[0],p[k],p[k+1]],d=edge(u,v,...w);if(d===0)continue;if(d<0)[v,w]=[w,v];const sides=[[v,w],[w,u],[u,v]];for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(sides.every(([a,b])=>{const e=edge(a,b,x+.5,y+.5);return e>0||e===0&&top(a,b);}))a[y*N+x]=1;}return a;}
 function row(kind,view,aspect,label){
  const {triangles,provenance}=capture(view,kind,aspect),ids=[];
  // Fixed evenly distributed candidate selection from actual geometry crossing a side plane.
  for(let i=0;i<triangles.length;i++){const tri=triangles[i],near=polygon(tri,false);if(near.length<3)continue;const full=polygon(tri,true);if(full.length<3)continue;if(!near.some(v=>Math.abs(v[0])>v[3]||Math.abs(v[1])>v[3]))continue;ids.push(i);}
  const sampleIds=ids.filter((_,i)=>i%Math.max(1,Math.floor(ids.length/12))===0).slice(0,12),rows=[];
  for(const id of sampleIds){const tri=triangles[id],original=directDepth(tri),near=polygon(tri,false),full=polygon(tri,true),np=project(near),fp=project(full);
   const n=directDepth(projected(np)),f=directDepth(projected(fp)),c=directDepth(fans(full)),cn=cpuMask(np),cf=cpuMask(fp);
   const counts={visible:0,nearGPU:0,fullGPU:0,homogeneousGPU:0,nearCPU:0,fullCPU:0,nearCpuVsReplay:0,fullCpuVsReplay:0};const witnesses=[];
   for(let i=0;i<N*N;i++){const a=maskAt(original.mask,i),b=maskAt(n.mask,i),d=maskAt(f.mask,i),e=maskAt(c.mask,i);counts.visible+=a;counts.nearGPU+=a!==b;counts.fullGPU+=a!==d;counts.homogeneousGPU+=a!==e;counts.nearCPU+=a!==!!cn[i];counts.fullCPU+=a!==!!cf[i];counts.nearCpuVsReplay+=b!==!!cn[i];counts.fullCpuVsReplay+=d!==!!cf[i];if((a!==!!cn[i]||a!==!!cf[i])&&witnesses.length<8)witnesses.push({x:i%N,y:Math.floor(i/N),original:a,nearGPU:b,fullGPU:d,homogeneousGPU:e,nearCPU:!!cn[i],fullCPU:!!cf[i]});}
   rows.push({id,face:provenance[id].face,nearVertices:near.length,fullVertices:full.length,...counts,witnesses});
  }return {label,eligible:ids.length,rows};
 }
 try{
 const rows=[];for(const [yaw,pitch,side,advance,height,aspect] of [[.113,-.062,.29,.19,.13,1.17],[-.193,.092,-.31,-.14,.21,.91]]){pose(yaw,pitch,side,advance,height);for(const kind of [0,1])rows.push(row(kind,after,aspect,'heldout-'+rows.length));}
 const all=rows.flatMap(r=>r.rows);eq(rows.length,4);eq(all.length>0,true);eq(all.every(r=>r.visible>0)||all.some(r=>r.visible>0),true);
 const totals=Object.fromEntries(['visible','nearGPU','fullGPU','homogeneousGPU','nearCPU','fullCPU','nearCpuVsReplay','fullCpuVsReplay'].map(k=>[k,all.reduce((n,r)=>n+r[k],0)]));
 return {assertions,subpixelBits:bits,capturedVertices,streamPeak,heldoutFrames:4,triangles:all.length,actualDraws:all.length*4,pixelComparisons:all.length*N*N,modelComparisons:all.length*N*N*5,totals,rows};

 }finally{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(target);gl.deleteTexture(color);gl.deleteTexture(depth);gl.deleteVertexArray(vao);gl.deleteBuffer(input);gl.deleteBuffer(feedback);gl.deleteTransformFeedback(tf);for(const p of [...programs,sample,direct])gl.deleteProgram(p);}
}
