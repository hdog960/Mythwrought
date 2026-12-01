import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';

const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/';
const out=process.env.VEILREACH_EVIDENCE??'artifacts/volume';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:640,height:480},deviceScaleFactor:1});
const hybrid=process.env.VEILREACH_VOLUME_HYBRID==='1';
const report={revision:process.env.VEILREACH_SOURCE,engine:'Chromium SwiftShader',hybrid,errors:[]};
page.on('pageerror',e=>report.errors.push(e.message));
try{
  await page.goto(new URL('tests/',origin).href);
  await page.setContent('<html><body style="margin:0;background:#172536"><canvas id="volume" width="128" height="96"></canvas></body></html>');
  const result=await page.evaluate(async hybrid=>{
    const N=await import('/src/veilreach/native-volume.mjs');
    const G=await import('/src/veilreach/generation.mjs');
    const D=await import('/src/veilreach/distance.mjs');
    const W=await import('/src/world-height.mjs');
    const terrain=G.createSkylands(180,G.VEILREACH_SOURCE_V2),focus={x:24,z:24,feet:120};
    const masked=new Set(['sky:0,1,5','sky:1,1,6','sky:2,0,6','sky:1,2,6']);
    const gen=D.prepareAtlas(terrain,8,8,undefined,120,{},()=>({...focus,masked}));
    let r;do{r=gen.next()}while(!r.done);
    const rows=r.value,vertices=rows.reduce((n,r)=>n+r.values.length/9,0),candidates=[];
    for(const row of rows){
      const {minY,maxY}=W.runtimeSectionBounds(row.section);
      const distance=Math.hypot(Math.max(row.cx*16-focus.x,0,focus.x-(row.cx+1)*16),
        Math.max(minY-focus.feet,0,focus.feet-maxY-1),Math.max(row.cz*16-focus.z,0,focus.z-(row.cz+1)*16));
      if(distance>48||masked.has(row.key))continue;
      let oldRockVertices=0;
      for(let i=0;i<row.values.length;i+=54)if(![516,530].includes(row.values[i+8]))oldRockVertices+=6;
      const volume=N.buildVeilreachVolume(terrain,row.cx,row.cz,row.section);
      if(volume)candidates.push({volume,oldRockVertices,distance});
    }
    candidates.sort((a,b)=>a.distance-b.distance||a.volume.key.localeCompare(b.volume.key));
    const plan=N.planVeilreachVolumeBank(candidates,{atlasBytes:D.veilreachAtlasStorageBytes(vertices),triangleVertices:vertices,masked});
    const H=await import('/src/veilreach/native-volume-hybrid.mjs');
    const finish=g=>{let r;do{r=g.next()}while(!r.done);return r.value;};
    const hybridBank=hybrid?finish(H.prepareVeilreachHybridBank(terrain,rows,focus,{masked})):null;
    const entries=hybridBank?.volumes??plan.entries;
    const bank=N.packVeilreachVolumeBank(entries),canvas=document.querySelector('#volume');
    let occupiedBoundsChecks=0;
    // Independently verify each uploaded bounds word against all cell
    // nibbles, including signed world origins and patchTop preservation.
    for(const [i,v] of entries.entries()){
      const word=bank.origins[i*4+3],lo=[0,1,2].map(a=>(word>>(5+4*a))&15),hi=[0,1,2].map(a=>(word>>(17+4*a))&15);
      if((word&31)!==(v.patchTop??0))throw Error('bounds patchTop mismatch');
      const min=[16,16,16],max=[-1,-1,-1];
      for(let x=0;x<16;x++)for(let y=0;y<16;y++)for(let z=0;z<16;z++){
        if(N.veilreachVolumeSlot(v,x,y,z)){
          const p=[x,y,z];for(let a=0;a<3;a++){min[a]=Math.min(min[a],p[a]);max[a]=Math.max(max[a],p[a]);}
        }
        occupiedBoundsChecks++;
      }
      if(lo.some((n,a)=>n!==min[a]||hi[a]!==max[a]))throw Error('bounds census mismatch');
    }
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
    if(!gl)throw Error('WebGL2 required');
    const gpu=N.createVeilreachVolumeGpu(gl);
    gpu.upload(bank);
    const norm=a=>{const l=Math.hypot(...a);return a.map(n=>n/l);};
    const sub=(a,b)=>a.map((n,i)=>n-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const mul=(a,b)=>Array.from({length:16},(_,i)=>{const row=i%4,col=Math.floor(i/4);let n=0;for(let k=0;k<4;k++)n+=a[k*4+row]*b[col*4+k];return n;});
    const transform=(m,p)=>Array.from({length:4},(_,i)=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]*p[3]);
    function camera(eye,target,w,h){
      const f=norm(sub(target,eye)),right=norm(cross(f,[0,1,0])),up=cross(right,f);
      const view=[right[0],up[0],-f[0],0,right[1],up[1],-f[1],0,right[2],up[2],-f[2],0,-dot(right,eye),-dot(up,eye),dot(f,eye),1];
      const tan=Math.tan(Math.PI/6),aspect=w/h,near=.5,far=256;
      const projection=[1/(tan*aspect),0,0,0,0,1/tan,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0];
      const vp=new Float32Array(mul(projection,view));
      // Derive the independent CPU reference from the actual Float32
      // projection rows submitted to WebGL, not the pre-rounding camera.
      const R=[vp[0],vp[4],vp[8]],U=[vp[1],vp[5],vp[9]],F=[vp[3],vp[7],vp[11]];
      const ray=(x,y)=>norm(F.map((v,i)=>v+R[i]*(2*x/w-1)/dot(R,R)+U[i]*(2*y/h-1)/dot(U,U)));
      const depth=p=>{const c=transform(vp,[...p,1]);return .5+.5*c[2]/c[3];};
      return {vp,ray,depth,f};
    }
    const poses=[
      {name:'approach',eye:[31.24352078881717,127.591325553,21.535040539716967],target:[57,109,39]},
      {name:'underside',eye:[9.271,63.739,14.319],target:[45,99,30]},
      {name:'upper-side',eye:[11.319,165.271,20.713],target:[48,120,37]}
    ];
    const compile=(type,source)=>{const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;};
    const planeVS=compile(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));gl_Position=vec4(p[gl_VertexID],0,1);}');
    const planeFS=compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;uniform float uDepth;out vec4 outColor;void main(){gl_FragDepth=uDepth;outColor=vec4(0,1,1,1);}');
    const plane=gl.createProgram();gl.attachShader(plane,planeVS);gl.attachShader(plane,planeFS);gl.linkProgram(plane);
    if(!gl.getProgramParameter(plane,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(plane));
    const planeDepth=gl.getUniformLocation(plane,'uDepth');gl.deleteShader(planeVS);gl.deleteShader(planeFS);
    gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.disable(gl.DITHER);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);
    const clear=()=>{gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);};
    const read=()=>{const p=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);return p;};
    // CPU projection area estimate; identical occupied-box endpoints,
    // but independent vector math and explicit edge enumeration.
    function rectanglePixels(vp,w,h,tight){
      let total=0,fullscreen=0,empty=0;
      for(let i=0;i<entries.length;i++){
        const v=entries[i],word=bank.origins[i*4+3],lo=tight?[0,1,2].map(a=>(word>>(5+4*a))&15):[0,0,0],hi=tight?[0,1,2].map(a=>1+((word>>(17+4*a))&15)):[16,16,16];
        const clips=Array.from({length:8},(_,k)=>transform(vp,[...v.origin.map((n,a)=>n+((k>>a)&1?hi[a]:lo[a])),1]));
        const points=clips.filter(p=>p[3]>0&&p[2]+p[3]>0);
        if(!tight&&points.length!==8){total+=w*h;fullscreen++;continue;}
        if(tight)for(let a=0;a<3;a++)for(let k=0;k<8;k++){
          if(k&(1<<a))continue;
          const p=clips[k],q=clips[k|(1<<a)],f=p[2]+p[3],g=q[2]+q[3];
          if((f<0&&g>=0)||(g<0&&f>=0)){const t=f/(f-g);points.push(p.map((n,j)=>n+(q[j]-n)*t));}
        }
        if(!points.length){empty++;continue;}
        if(points.some(p=>p[3]<=.000001)){total+=w*h;fullscreen++;continue;}
        const ndc=points.map(p=>[p[0]/p[3],p[1]/p[3]]);
        const span=[w,h].map((size,a)=>Math.max(0,Math.min(1,Math.max(...ndc.map(p=>p[a]))+2/size)-Math.max(-1,Math.min(...ndc.map(p=>p[a]))-2/size))*size/2);
        const area=span[0]*span[1];total+=area;if(area===w*h)fullscreen++;if(!area)empty++;
      }
      return {estimatedPixels:Math.round(total),fullscreen,empty};
    }
    const checks=[];
    for(const pose of poses){
      if(terrain.rock(...pose.eye.map(Math.floor)))throw Error('camera begins inside native source rock');
      const {vp,ray,depth,f}=camera(pose.eye,pose.target,canvas.width,canvas.height),w=canvas.width,h=canvas.height;
      const expected=(x,y)=>{
        const direction=ray(x,y);let best=null;
        for(const [layer,v] of entries.entries()){
          const hit=N.traceVeilreachVolume(v,pose.eye,direction);
          if(hit&&(!best||hit.t<best.t-1e-8))best={...hit,layer,direction};
        }
        if(!best)return {rgb:[0,0,0],depth:1};
        const point=pose.eye.map((n,i)=>n+best.direction[i]*best.t);
        point[best.axis]=best.cell[best.axis]+Number(best.positive);
        return {rgb:[best.layer+1,best.slot,best.axis*2+Number(best.positive)+1],depth:depth(point)};
      };
      clear();const start=performance.now();gpu.draw(vp,pose.eye,1);gl.finish();const drawMs=performance.now()-start;
      const pixels=read(),oracle=[];
      clear();gpu.draw(vp,pose.eye,1,new Set(),false);const legacyPixels=read();
      let coverageMismatch=0;for(let i=0;i<pixels.length;i+=4)if(pixels.slice(i,i+4).some((n,j)=>n!==legacyPixels[i+j]))coverageMismatch++;
      const coverage={legacy:rectanglePixels(vp,w,h,false),tight:rectanglePixels(vp,w,h,true),coverageMismatch};
      // Restore tight coverage for the subsequent real depth check.
      clear();gpu.draw(vp,pose.eye,1);
      let exact=0,edge=0,mismatch=0,hits=0;
      const errors=[];
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const e=expected(x+.5,y+.5),i=(y*w+x)*4,a=[pixels[i],pixels[i+1],pixels[i+2]];
        oracle.push(e);hits+=Number(e.rgb[0]!==0);
        if(a.every((n,k)=>n===e.rgb[k]))exact++;
        else if([[-.002,0],[.002,0],[0,-.002],[0,.002],[-.002,-.002],[.002,.002]].some(([dx,dy])=>expected(x+.5+dx,y+.5+dy).rgb.every((n,k)=>n===a[k])))edge++;
        else {mismatch++;if(errors.length<8){
          const direction=ray(x+.5,y+.5);
          const hits=entries.map((v,i)=>({layer:i+1,key:v.key,hit:N.traceVeilreachVolume(v,pose.eye,direction)})).filter(h=>h.hit).sort((a,b)=>a.hit.t-b.hit.t);
          errors.push({x,y,actual:a,expected:e.rgb,hits:hits.slice(0,3)});
        }}
      }
      // Use the median actual occupied reference depth, so each camera
      // must witness both nearer and farther terrain. The previous fixed
      // 32-unit plane lay entirely ahead of the upper-side fixture.
      const occupiedDepths=oracle.filter(e=>e.rgb[0]!==0).map(e=>e.depth).sort((a,b)=>a-b);
      if(occupiedDepths.length<2)throw Error('no depth cut witnesses');
      const cut=occupiedDepths[Math.floor(occupiedDepths.length/2)];
      gl.useProgram(plane);gl.uniform1f(planeDepth,cut);gl.drawArrays(gl.TRIANGLES,0,3);const occluded=read();
      clear();gpu.draw(vp,pose.eye,1,new Set(),false);gl.useProgram(plane);gl.uniform1f(planeDepth,cut);gl.drawArrays(gl.TRIANGLES,0,3);const legacyDepth=read();
      coverage.depthParityMismatch=0;for(let i=0;i<occluded.length;i+=4)if(occluded.slice(i,i+4).some((n,j)=>n!==legacyDepth[i+j]))coverage.depthParityMismatch++;
      let depthChecks=0,depthMismatch=0,depthAmbiguous=0,planeWins=0,terrainWins=0;
      for(let i=0;i<oracle.length;i++){
        const e=oracle[i],j=i*4,actual=occluded[j]===0&&occluded[j+1]===255&&occluded[j+2]===255;
        // Only equality at the exact depth cut or a raster boundary can be
        // ambiguous; count the same pixel as an exception, never hide it.
        const x=i%w,y=Math.floor(i/w);
        const expectedPlane=e.depth>cut;
        if(Math.abs(e.depth-cut)<2e-6){depthAmbiguous++;continue;}
        if(actual!==expectedPlane){
          if([[-.002,0],[.002,0],[0,-.002],[0,.002]].some(([dx,dy])=>(expected(x+.5+dx,y+.5+dy).depth>cut)===actual)){depthAmbiguous++;continue;}
          depthMismatch++;
        }
        depthChecks++;if(expectedPlane)planeWins++;else terrainWins++;
      }
      checks.push({name:pose.name,exact,edge,mismatch,hits,drawMs,depthChecks,depthMismatch,depthAmbiguous,planeWins,terrainWins,errors,coverage});
    }
    const combined=[];let exchange=null;
    if(hybridBank){
      const vs=compile(gl.VERTEX_SHADER,'#version 300 es\nlayout(location=0) in vec3 aPosition;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aPosition,1.);}');
      const fs=compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 outColor;void main(){outColor=vec4(1.);}');
      const meshProgram=gl.createProgram();gl.attachShader(meshProgram,vs);gl.attachShader(meshProgram,fs);gl.linkProgram(meshProgram);
      if(!gl.getProgramParameter(meshProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(meshProgram));
      gl.deleteShader(vs);gl.deleteShader(fs);const vpLocation=gl.getUniformLocation(meshProgram,'uVP');
      function renderMesh(rows,vp){
        const n=rows.reduce((n,r)=>n+r.values.length/54,0),positions=new Float32Array(n*12),indices=new Uint16Array(n*6);
        if(n*4>65535)throw Error('fixture mesh exceeds indexed limit');
        let q=0;
        for(const row of rows)for(let i=0;i<row.values.length;i+=54){
          for(const [j,corner] of [0,1,2,5].entries())positions.set(row.values.slice(i+corner*9,i+corner*9+3),q*12+j*3);
          indices.set([q*4,q*4+1,q*4+2,q*4,q*4+2,q*4+3],q*6);q++;
        }
        const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();
        gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,positions,gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
        gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.useProgram(meshProgram);gl.uniformMatrix4fv(vpLocation,false,vp);
        gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
        gl.bindVertexArray(null);gl.disable(gl.CULL_FACE);gl.deleteBuffer(vb);gl.deleteBuffer(ib);gl.deleteVertexArray(vao);
        return positions.byteLength+indices.byteLength;
      }
      // Independent geometric nearest-hit oracle for every raw mixed
      // raster discrepancy. Record rather than waive the strict gate.
      function meshFaces(rows){
        const list=[];
        for(const row of rows)for(let i=0;i<row.values.length;i+=54){
          const v=row.values,p=v.slice(i,i+3),q=v.slice(i+9,i+12),r=v.slice(i+18,i+21),n=cross(sub(q,p),sub(r,p)),axis=n.findIndex(x=>x!==0);
          if(axis<0)continue;
          const uv=[0,1,2].filter(a=>a!==axis);
          list.push({key:row.key,axis,positive:n[axis]>0,plane:p[axis],uv,bounds:uv.map(a=>[Math.min(p[a],q[a],r[a]),Math.max(p[a],q[a],r[a])])});
        }
        return list;
      }
      const referenceFaces=meshFaces(hybridBank.witnesses),retainedFaces=meshFaces(hybridBank.rows);
      // Recompose the original mesh from its exact retained and removed
      // quads, without volume shaders. Distinguish draw partition effects
      // from ray-vs-raster effects while preserving the original raw gate.
      const retainedByKey=new Map(hybridBank.rows.map(r=>[r.key,r]));
      const removedRows=hybridBank.witnesses.map(r=>{
        const counts=new Map(),v=retainedByKey.get(r.key).values;
        for(let i=0;i<v.length;i+=54){const k=JSON.stringify(v.slice(i,i+54));counts.set(k,(counts.get(k)??0)+1);}
        const removed=[];
        for(let i=0;i<r.values.length;i+=54){const quad=r.values.slice(i,i+54),k=JSON.stringify(quad),n=counts.get(k)??0;if(n)counts.set(k,n-1);else removed.push(...quad);}
        if([...counts.values()].some(n=>n))throw Error('retained quad absent from witness');
        return {...r,values:removed};
      });
      function meshHit(faces,eye,d){
        let best=null;
        for(const f of faces){
          const a=f.axis;if(d[a]===0||f.positive===(d[a]>0))continue;
          const t=(f.plane-eye[a])/d[a];if(t<=0||best&&t>=best.t)continue;
          const margins=f.uv.map((u,i)=>{const p=eye[u]+d[u]*t;return Math.min(p-f.bounds[i][0],f.bounds[i][1]-p);});
          if(margins.some(n=>n<0))continue;
          best={key:f.key,axis:a,t,plane:f.plane,margins};
        }
        return best;
      }
      for(const pose of poses){
        const {vp,ray,depth,f}=camera(pose.eye,pose.target,canvas.width,canvas.height);
        const cut=depth(pose.eye.map((n,i)=>n+f[i]*48));
        const frame=(witness,occlude)=>{
          clear();const meshBytes=renderMesh(witness?hybridBank.witnesses:hybridBank.rows,vp);
          if(!witness)gpu.draw(vp,pose.eye,2);
          if(occlude){gl.useProgram(plane);gl.uniform1f(planeDepth,cut);gl.drawArrays(gl.TRIANGLES,0,3);}
          return {pixels:read(),meshBytes};
        };
        const reference=frame(true,false),candidate=frame(false,false),referenceDepth=frame(true,true),candidateDepth=frame(false,true);
        const recomposed=occlude=>{
          clear();renderMesh(hybridBank.rows,vp);renderMesh(removedRows,vp);
          if(occlude){gl.useProgram(plane);gl.uniform1f(planeDepth,cut);gl.drawArrays(gl.TRIANGLES,0,3);}
          return read();
        };
        const split=recomposed(false),splitDepth=recomposed(true);
        let partitionSilhouette=0,partitionDepth=0;
        for(let i=0;i<split.length;i+=4){
          if(split[i]!==reference.pixels[i])partitionSilhouette++;
          if(splitDepth[i]!==referenceDepth.pixels[i]||splitDepth[i+1]!==referenceDepth.pixels[i+1])partitionDepth++;
        }
        let silhouetteMismatch=0,depthMismatch=0,occupied=0;const differences=[];
        for(let i=0;i<reference.pixels.length;i+=4){
          occupied+=Number(reference.pixels[i]===255);
          const silhouette=reference.pixels[i]!==candidate.pixels[i],depthDiff=referenceDepth.pixels[i]!==candidateDepth.pixels[i]||referenceDepth.pixels[i+1]!==candidateDepth.pixels[i+1];
          if(silhouette)silhouetteMismatch++;if(depthDiff)depthMismatch++;
          if(silhouette||depthDiff)differences.push({x:i/4%canvas.width,y:Math.floor(i/4/canvas.width),reference:reference.pixels[i],candidate:candidate.pixels[i],referenceDepth:referenceDepth.pixels[i],candidateDepth:candidateDepth.pixels[i],partition:split[i],partitionDepth:splitDepth[i],silhouette,depthDiff});
        }
        for(const q of differences){
          const direction=ray(q.x+.5,q.y+.5),reference=meshHit(referenceFaces,pose.eye,direction),mesh=meshHit(retainedFaces,pose.eye,direction);
          let volume=null;
          for(const v of entries){const h=N.traceVeilreachVolume(v,pose.eye,direction);if(h&&(!volume||h.t<volume.t))volume={...h,key:v.key};}
          const nearest=mesh&&(!volume||mesh.t<=volume.t)?mesh:volume;
          const projected=hit=>hit?depth(pose.eye.map((n,i)=>n+direction[i]*hit.t)):1;
          q.analytic={reference,mesh,volume,referenceDepth:projected(reference),candidateDepth:projected(nearest),cut,
            exact:!reference&&!nearest||Boolean(reference&&nearest&&Math.abs(reference.t-nearest.t)<1e-7)};
        }
        combined.push({name:pose.name,occupied,silhouetteMismatch,depthMismatch,partitionSilhouette,partitionDepth,meshBytes:candidate.meshBytes,differences});
      }
      // Real fixed-capacity exchange; direct draw above is the independent
      // reference. No simultaneous second live atlas is allowed in the
      // eventual game; these isolated fixture resources are disposed first.
      const referencePose=poses[0],referenceCam=camera(referencePose.eye,referencePose.target,canvas.width,canvas.height);
      const directMasked=mask=>{
        clear();renderMesh(hybridBank.rows.filter(r=>!mask.has(r.key)),referenceCam.vp);
        gpu.draw(referenceCam.vp,referencePose.eye,2,mask);return read();
      };
      const directFirst=directMasked(masked),directExcluded=directMasked(new Set([...masked,hybridBank.volumes[0].key]));
      gpu.dispose();
      const X=await import('/src/veilreach/native-volume-exchange.mjs');
      const runtime=X.createVeilreachHybridExchange(gl);
      const ownerSet=new Set(rows.map(r=>r.key));let revision=1;
      const options=()=>({revision,readRevision:()=>revision,expectedOwners:ownerSet,masked});
      const fallback={rows,volumes:[]};
      const initial=runtime.commit(fallback,options());
      const before=runtime.stats();
      if(!initial.accepted)throw Error('first exchange commit: '+JSON.stringify(initial));
      // Packing does not publish or allocate another GPU bank. A canceled
      // iterator and a discarded ticket must both allow a subsequent bank.
      const canceledPack=runtime.prepare(hybridBank);canceledPack.next();canceledPack.return();
      const abandoned=finish(runtime.prepare(hybridBank));
      const abandonedResult=runtime.discardPrepared(abandoned);
      const stagedBefore=runtime.stats();
      const ticket=finish(runtime.prepare(hybridBank));
      const stagedAfter=runtime.stats();
      const forged=runtime.commitPrepared({bytes:ticket.bytes},options());
      const busy=runtime.commit(fallback,options());
      const upgraded=runtime.commitPrepared(ticket,options());
      const stagedAgain=runtime.commitPrepared(ticket,options());
      const stagedContract={abandonedResult,stagedBefore,stagedAfter,forged,busy,stagedAgain};
      if(!upgraded.accepted)throw Error('hybrid exchange commit: '+JSON.stringify(upgraded));
      const after=runtime.stats();
      const pose=poses[0],cam=camera(pose.eye,pose.target,canvas.width,canvas.height);
      const drawMesh=({ranges,stride})=>{
        gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.useProgram(meshProgram);
        gl.uniformMatrix4fv(vpLocation,false,cam.vp);
        gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride,0);
        for(const r of ranges)gl.drawElements(gl.TRIANGLES,r.count,gl.UNSIGNED_SHORT,r.first*2);
      };
      const draw=(mask=masked)=>{
        clear();const info=runtime.draw({vp:cam.vp,eye:pose.eye,masked:mask,revision,drawMesh,debug:2});
        return {info,pixels:read()};
      };
      const state=()=>[gl.getParameter(gl.CURRENT_PROGRAM),gl.getParameter(gl.VERTEX_ARRAY_BINDING),gl.getParameter(gl.ARRAY_BUFFER_BINDING),gl.getParameter(gl.ACTIVE_TEXTURE),gl.getParameter(gl.CULL_FACE_MODE),gl.getParameter(gl.FRONT_FACE),gl.isEnabled(gl.CULL_FACE)];
      const previousState=state(),first=draw(),stateRestored=state().every((v,i)=>v===previousState[i]);
      const chosen=hybridBank.volumes[0].key;
      const excluded=new Set([...masked,chosen]);
      const excludedFrame=draw(excluded);
      const protectedResult=runtime.commit(hybridBank,{...options(),masked:excluded});
      const stale=runtime.commit(fallback,{...options(),revision:0});
      // Inject a revision change after upload, forcing byte rollback.
      let reads=0;
      const rolled=runtime.commit(fallback,{...options(),readRevision:()=>++reads<3?revision:revision+1});
      const recovered=draw();
      const same=first.pixels.every((n,i)=>n===recovered.pixels[i]);
      const staleDraw=runtime.draw({vp:cam.vp,eye:pose.eye,masked,revision:2,drawMesh,debug:2});
      const restored=runtime.stats();
      // Exercise the owner-local frame driver through actual moving-camera
      // draws while a real source bank is cooperatively prepared. No game
      // host mounting or change to physical terrain is implied.
      const R=await import('/src/veilreach/native-volume-runtime.mjs');
      const driver=R.createVeilreachVolumeRuntime(runtime);
      let liveMasked=masked;
      const request=(focus)=>driver.request({terrain,rows,focus,revision,readRevision:()=>revision,readMasked:()=>liveMasked});
      const firstRequest=request(focus);
      driver.advance({maxSteps:1,maxMs:4});
      const replacement=request(focus);
      let frames=0,missing=0,finished=null,flightErrors=[],drawTimes=[];
      while(frames<1500){
        const progress=driver.advance({maxSteps:16,maxMs:4});
        const phase=Math.min(frames/100,1),eye=[pose.eye[0]+phase*4,pose.eye[1]+Math.sin(phase*Math.PI)*2,pose.eye[2]+phase*3];
        const flightCam=camera(eye,pose.target,canvas.width,canvas.height);
        const at=performance.now();clear();
        const info=driver.draw({vp:flightCam.vp,eye,masked:liveMasked,revision,debug:2,drawMesh:({ranges,stride})=>{
          gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.useProgram(meshProgram);
          gl.uniformMatrix4fv(vpLocation,false,flightCam.vp);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride,0);
          for(const r of ranges)gl.drawElements(gl.TRIANGLES,r.count,gl.UNSIGNED_SHORT,r.first*2);
        }});
        drawTimes.push(performance.now()-at);
        if(!info.drawn)missing++;frames++;
        if(!progress.pending){finished=progress.ready?{pending:false,...driver.publish()}:progress;break;}
      }
      const driverStats=driver.stats(),driverGpu=runtime.stats();
      // A world/edit revision change cancels an in-flight job and prevents
      // the stale visual bank from drawing. The host must supply new rows.
      const staleRequest=request(focus);revision++;
      const canceled=driver.advance({maxSteps:1,maxMs:4});
      const staleFlight=driver.draw({vp:cam.vp,eye:pose.eye,masked,revision,drawMesh,debug:2});
      drawTimes.sort((a,b)=>a-b);
      const flight={firstRequest,replacement,frames,missing,finished,driverStats,driverGpu,staleRequest,canceled,staleFlight,
        drawCpuP95:drawTimes[Math.floor((drawTimes.length-1)*.95)]};
      driver.dispose();
      exchange={initial,upgraded,before,after,protectedResult,stale,rolled,same,staleDraw,stateRestored,flight,stagedContract,
        directParity:first.pixels.every((n,i)=>n===directFirst[i]),excludedParity:excludedFrame.pixels.every((n,i)=>n===directExcluded[i]),
        first:first.info,excluded:excludedFrame.info,restored,disposed:runtime.stats(),capacity:X.VEILREACH_FIXED_VOLUME_CAPACITY,limit:X.VEILREACH_FIXED_GPU_BYTES};
      // Recreate standalone screenshot resources outside the exchange test.
      gl.deleteProgram(meshProgram);
    }
    gl.deleteProgram(plane);
    const gpuStats=hybridBank?{count:bank.count,bytes:bank.bytes,triangleVertices:bank.count*36}:gpu.stats(),error=gl.getError();
    // Actual projected native-volume rendering, not a game screenshot.
    canvas.width=640;canvas.height=480;const p=poses[0],cam=camera(p.eye,p.target,640,480);
    const picture=hybridBank?N.createVeilreachVolumeGpu(gl):gpu;
    if(hybridBank)picture.upload(bank);
    gl.viewport(0,0,640,480);gl.clearColor(.45,.66,.83,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);picture.draw(cam.vp,p.eye,0);gl.finish();
    window.__disposeVolume=()=>{picture.dispose();return picture.stats();};
    return {plan:{owners:entries.length,bytes:hybridBank?.bytes??plan.bytes,vertices:hybridBank?.triangleVertices??plan.vertices},gpuStats,error,checks,combined,exchange,occupiedBoundsChecks};
  },hybrid);
  Object.assign(report,result);
  await page.screenshot({path:join(out,'native-volume-actual.png')});
  report.disposed=await page.evaluate(()=>window.__disposeVolume());
  console.log(JSON.stringify(result));
  assert.deepEqual(report.errors,[]);assert.equal(report.error,0);
  assert.equal(report.gpuStats.count,hybrid?32:64);assert.equal(report.gpuStats.bytes,report.gpuStats.count*(hybrid?2384:2128));
  assert.equal(report.gpuStats.triangleVertices,report.gpuStats.count*36);
  assert.equal(report.occupiedBoundsChecks,report.gpuStats.count*4096);
  for(const c of report.checks){
    assert.equal(c.coverage.coverageMismatch,0,c.name+' tight/legacy ray parity');
    assert.equal(c.coverage.depthParityMismatch,0,c.name+' tight/legacy depth parity');
    assert.ok(c.coverage.tight.estimatedPixels<=c.coverage.legacy.estimatedPixels,c.name+' conservative coverage cost');
    assert.ok(c.hits>0,c.name+' occupied pixel witness');
    assert.equal(c.exact+c.edge+c.mismatch,128*96);
    assert.equal(c.mismatch,0,JSON.stringify(c.errors));
    assert.ok(c.exact>12000,c.name+' strict raster coverage');
    assert.equal(c.depthMismatch,0,c.name+' depth occlusion');
    assert.ok(c.depthChecks>12000&&c.terrainWins>0&&c.planeWins>0,c.name+' depth witnesses');
  }
  if(hybrid){
    const e=report.exchange;
    assert.ok(e.initial.accepted&&e.upgraded.accepted);assert.equal(e.capacity,51);assert.equal(e.limit,883440);
    assert.equal(e.after.allocatedBytes,e.limit);assert.ok(e.before.allocatedBytes<e.limit);
    assert.equal(e.first.volume.drawn,32);assert.equal(e.excluded.volume.drawn,31);
    assert.equal(e.protectedResult.reason,'protected');assert.equal(e.stale.reason,'stale');
    assert.equal(e.rolled.reason,'rolled-back');assert.ok(e.same);assert.ok(e.stateRestored&&e.directParity&&e.excludedParity);assert.equal(e.restored.rollbacks,1);
    assert.equal(e.staleDraw.drawn,false);assert.equal(e.disposed.allocatedBytes,0);
    assert.ok(e.restored.peakCpu<=2097152);
    const st=e.stagedContract;assert.ok(st.abandonedResult);
    assert.equal(st.stagedBefore.updates,st.stagedAfter.updates);
    assert.equal(st.stagedBefore.allocatedBytes,st.stagedAfter.allocatedBytes);
    assert.equal(st.forged.reason,'not-prepared');assert.equal(st.busy.reason,'preparation-busy');assert.equal(st.stagedAgain.reason,'not-prepared');
    assert.ok(st.stagedAfter.peakCpu<=2097152);
    const f=e.flight;assert.ok(f.firstRequest.accepted&&f.replacement.accepted&&f.finished?.accepted);
    assert.equal(f.missing,0);assert.ok(f.frames>1&&f.driverStats.completed===1&&f.driverStats.canceled===1);
    assert.equal(f.driverStats.last.owners,32);assert.ok(f.driverGpu.preparedCount>=3);assert.equal(f.driverGpu.allocatedBytes,e.limit);
    assert.equal(f.canceled.reason,'stale');assert.equal(f.staleFlight.drawn,false);
    assert.equal(report.combined.length,3);
    // Creator amendment #563 comment 7325784249. Raw differences remain
    // visible, and every pixel must be accounted for. No generic tolerance.
    // This acceptance applies to the authenticated fixture/camera/source
    // combination only. A new or changed discrepancy requires review and
    // independent evidence before admission; never silently enlarge the set.
    const reviewed={
      approach:[[13,3,255,0,255,0]],
      underside:[[95,6,255,255,0,255],[53,14,255,0,255,0],[16,33,255,0,255,0],[39,48,255,255,255,0],
        [18,76,255,0,0,0],[15,86,255,255,255,0],[16,86,255,255,255,0],[12,89,0,255,0,255]],
      'upper-side':[[59,1,0,255,0,255],[94,11,0,255,0,0],[92,21,0,255,0,0],[39,22,255,0,0,0],[24,28,0,255,0,0]]
    };
    let witnessed=0;
    for(const c of report.combined){
      assert.ok(c.occupied>0);assert.equal(c.partitionSilhouette,0);assert.equal(c.partitionDepth,0);
      assert.equal(c.differences.filter(d=>d.silhouette).length,c.silhouetteMismatch);
      assert.equal(c.differences.filter(d=>d.depthDiff).length,c.depthMismatch);
      assert.equal(new Set(c.differences.map(d=>d.x+','+d.y)).size,c.differences.length);
      for(const d of c.differences){
        const a=d.analytic;
        assert.ok(a?.exact,c.name+' unexplained geometry mismatch');
        assert.ok(Number.isFinite(a.referenceDepth)&&Number.isFinite(a.candidateDepth)&&Math.abs(a.referenceDepth-a.candidateDepth)<=1e-7);
        assert.equal(d.partition,d.reference);assert.equal(d.partitionDepth,d.referenceDepth);
        assert.ok(reviewed[c.name]?.some(p=>p.every((n,i)=>n===[d.x,d.y,d.reference,d.candidate,d.referenceDepth,d.candidateDepth][i])),c.name+' new raw discrepancy requires independent review');
        witnessed++;
      }
    }
    report.revisedRasterAcceptance={authorization:7325784249,referenceRun:46738933614,individuallyVerified:witnessed,unexplained:0,
      rawSilhouette:report.combined.reduce((n,c)=>n+c.silhouetteMismatch,0),rawDepth:report.combined.reduce((n,c)=>n+c.depthMismatch,0)};
  }
  assert.deepEqual(report.disposed,{count:0,bytes:0,triangleVertices:0});
  report.pass=true;
}finally{
  await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await browser.close();
}
