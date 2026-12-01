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
import {reconstructDepth} from '../src/age-of-integration/aw-raster-reconstruction.mjs';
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
 let capturedVertices=0,streamPeak=0,frames=[];
 function capture(view,kind,aspect){
  const pr=programs[kind],triangles=[];gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,N,N);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.CULL_FACE);gl.useProgram(pr);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,input);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,tf);
  for(const q of window){const list=cells(view,[q]),data=new Float32Array(list.length*18);let i=0;for(const [x,y,z,d] of list)for(const n of [0,1,2,0,2,3]){const c=corners[d][n];data.set([x-q[0]+c[0],y-q[1]+c[1],z-q[2]+c[2]],i);i+=3;}
   gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);const out=new Float32Array(list.length*24);gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,feedback);gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,out.byteLength,gl.STREAM_READ);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,feedback);
   for(const k of ['eye','right','up','forward'])gl.uniform3fv(gl.getUniformLocation(pr,kind?'u'+k[0].toUpperCase()+k.slice(1):k),k==='eye'?cam[k].map((v,i)=>v-q[i]):cam[k]);if(kind){gl.uniform1f(gl.getUniformLocation(pr,'uAspect'),aspect);gl.uniform1f(gl.getUniformLocation(pr,'uTan'),Math.tan(72*Math.PI/360));}
   gl.beginTransformFeedback(gl.TRIANGLES);gl.drawArrays(gl.TRIANGLES,0,data.length/3);gl.endTransformFeedback();gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,feedback);gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,out);eq(gl.getError(),gl.NO_ERROR);
   capturedVertices+=out.length/4;streamPeak=Math.max(streamPeak,data.byteLength+out.byteLength);for(let i=0;i<out.length;i+=12)triangles.push([Array.from(out.slice(i,i+4)),Array.from(out.slice(i+4,i+8)),Array.from(out.slice(i+8,i+12))]);
  }gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,null);gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.useProgram(sample);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depth);gl.uniform1i(gl.getUniformLocation(sample,'t'),0);gl.drawArrays(gl.TRIANGLES,0,3);const raw=new Uint8Array(N*N*4);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,raw);eq(gl.getError(),gl.NO_ERROR);return {triangles,raw};
 }
 function ideal(view,kind,aspect,x,y){const sx=kind?aspect*Math.tan(72*Math.PI/360):1/1.15,sy=kind?Math.tan(72*Math.PI/360):1/1.15,u=(2*(x+.5)/N-1)*sx,v=(2*(y+.5)/N-1)*sy,ray=cam.forward.map((d,i)=>d+u*cam.right[i]+v*cam.up[i]);let near=Infinity;
  for(const [a,b,c,d] of cells(view,window)){const pos=[a,b,c],axis=Math.floor(d/2);if(Math.abs(ray[axis])<1e-9)continue;const t=(pos[axis]+(d%2===0?1:0)-cam.eye[axis])/ray[axis];if(t<(kind?.1501/2.0015:.21/2.02)||t>(kind?.1501/.0015:10.5)||t>=near)continue;if(pos.every((n,i)=>i===axis||(cam.eye[i]+ray[i]*t>=n-1e-8&&cam.eye[i]+ray[i]*t<=n+1+1e-8)))near=t;}return near===Infinity?M:Math.round((kind?1.00075-.07505/near:1.01-.105/near)*M);
 }
 const variants=[{name:'clip6-ideal',planes:6,bits:null},{name:'clip6-snap',planes:6,bits},{name:'clip2-ideal',planes:2,bits:null},{name:'clip2-snap',planes:2,bits},{name:'clip6-snap-inclusive',planes:6,bits,strict:false},{name:'clip2-snap-inclusive',planes:2,bits,strict:false}];
 function metrics(){return {max:0,sum:0,over2:0,coverage:0};}
 function add(m,a,b){const e=Math.abs(a-b);m.max=Math.max(m.max,e);m.sum+=e;if(e>2)m.over2++;if((a===M)!==(b===M))m.coverage++;}
 try{
  for(const [kind,view,aspect,label] of [[0,before,1,'S82-before'],[0,after,1,'S82-after'],[1,before,1,'S83-before'],[1,after,1,'S83-after'],[1,after,16/9,'S83-wide'],[1,after,9/16,'S83-tall']]){
   const {triangles,raw}=capture(view,kind,aspect),row={label,triangles:triangles.length,ideal:metrics(),variants:{},allPixels:{}};const models=variants.map(v=>({v,r:reconstructDepth(triangles,N,v)}));
   for(const {v,r} of models){row.variants[v.name]={...metrics(),clipped:r.clipped,projected:r.projected,degenerate:r.degenerate};row.allPixels[v.name]=metrics();}
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,got=raw[4*i]+256*raw[4*i+1]+65536*raw[4*i+2],historical=x%3===1&&y%3===1;if(historical)add(row.ideal,got,ideal(view,kind,aspect,x,y));for(const {v,r} of models){const want=Math.round(r.depth[i]*M);add(row.allPixels[v.name],got,want);if(historical)add(row.variants[v.name],got,want);}}
   frames.push(row);
  }
  eq(Math.max(...frames.slice(0,2).map(r=>r.ideal.max)),2164);eq(Math.max(...frames.slice(2).map(r=>r.ideal.max)),1790);eq(frames.length,6);
  return {assertions,subpixelBits:bits,frames,capturedVertices,streamPeak,historicalRays:1536,allPixels:6*N*N};
 }finally{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(target);gl.deleteTexture(color);gl.deleteTexture(depth);gl.deleteVertexArray(vao);gl.deleteBuffer(input);gl.deleteBuffer(feedback);gl.deleteTransformFeedback(tf);for(const p of [...programs,sample])gl.deleteProgram(p);}
}
