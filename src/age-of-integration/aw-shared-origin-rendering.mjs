// S83 isolated production-depth projection; symbolic materials remain unregistered.
import {FS} from './aw-original-terrain-shaders.mjs';
import {SHARED_VS,bindAWSharedPatch} from './aw-shared-origin-gpu.mjs';
import {createAWSharedOriginFrame} from './aw-shared-origin.mjs';
import {createPackedSectionResidency} from './aw-packed-section-residency.mjs';
const CAP=2097152, RESERVE=65536, MESH=24576, HALO=7*7*7*2, HALO_RESERVE=4*HALO;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fields=['revision','stageRevision','primary','open','returns','room','puzzle','frontierComplete'],project=s=>Object.fromEntries(fields.map(k=>[k,s[k]]));
const D=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],F=[[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],[[0,0,1],[0,1,1],[0,1,0],[0,0,0]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[1,0,1],[1,1,1],[0,1,1],[0,0,1]],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]],K=(...p)=>p.join(',');
export function mountSharedOriginAWRendering({gl,world,bridge,controller,baseCell,materials,symbols,materialTags,verifyMaterialAuthority,verifyFrameAuthority,identity,siteId,sourceCommit,verifyCurrent,verifyWindow,patchOrigin}={}){
 if(!gl||!world||!bridge||!controller||typeof baseCell!=='function'||!Array.isArray(materials)||!Array.isArray(patchOrigin)||patchOrigin.length!==3||!patchOrigin.every(Number.isSafeInteger)||typeof verifyCurrent!=='function'||typeof verifyWindow!=='function')throw Error('Invalid AW render owner');
 if(!Array.isArray(symbols)||symbols.length>65535||!symbols.includes('aw:air')||symbols.some(s=>typeof s!=='string'))throw Error('original symbolic material census required');
 const ids=new Map([...new Set(symbols)].map((s,i)=>[s,i]));
 const tags=Object.freeze({...materialTags}), allowed=new Set([1,2,3,4,5,6,15,16,17,19]);
 if(typeof verifyFrameAuthority!=='function'||typeof verifyMaterialAuthority!=='function'||Object.keys(tags).length!==materials.length||materials.some(m=>!Object.hasOwn(tags,m.id)||!allowed.has(tags[m.id])))throw Error('Explicit opaque render tag mapping required');
 identity=Object.freeze({...identity});const origin=Object.freeze([...patchOrigin]);
 let window=null,parts=[],uploads=0,reused=0,haloCompared=0,haloChanged=0,haloReused=0;
 const colors=new Map(materials.filter(m=>m.solid===true&&/^#[0-9a-f]{6}$/i.test(m.palette?.[0])).map(m=>[m.id,[1,3,5].map(i=>parseInt(m.palette[0].slice(i,i+2),16)/255)]));
 let ticket=null,closed=false,busy=false,program=null,vertices=0,meshBytes=0,maxCombined=0,stage=null;
 const valid=t=>{try{return !closed&&world.isCurrent()===true&&!gl.isContextLost()&&!!t&&controller.pending()===null&&same(project(controller.snapshot()),t.progress)&&verifyCurrent(t)===true&&verifyWindow(t.window,t)===true&&verifyMaterialAuthority(tags,t)===true&&!closed;}catch{return false;}};
 let gpu=createPackedSectionResidency(gl,{byteCap:CAP-RESERVE,verifyCurrent:f=>ticket===f&&valid(f)});
 const release=p=>{gl.deleteBuffer(p.mesh);gl.deleteVertexArray(p.vao);};
 const clearMesh=()=>{for(const p of parts)release(p);parts=[];vertices=0;meshBytes=0;window=null;};
 const touches=(id,p)=>{const q=id.split(',').map(Number);return q.every((v,i)=>v*16<=p[i]+5&&v*16+15>=p[i]-1);};
 const purge=()=>{ticket=null;clearMesh();gpu.dispose();stage=null;if(!closed)gpu=createPackedSectionResidency(gl,{byteCap:CAP-RESERVE,verifyCurrent:f=>ticket===f&&valid(f)});};
 function dispose(){if(closed)return;closed=true;ticket=null;clearMesh();gpu.dispose();if(program)gl.deleteProgram(program);program=null;}
 function shader(type,source){const sh=gl.createShader(type);if(!sh)throw Error('shader');gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){gl.deleteShader(sh);throw Error('compile');}return sh;}
 function makeProgram(){let a,b,p;try{a=shader(gl.VERTEX_SHADER,SHARED_VS);b=shader(gl.FRAGMENT_SHADER,FS);p=gl.createProgram();for(const [i,k] of ['aPos','aColor','aUv','aMat'].entries())gl.bindAttribLocation(p,i,k);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;}catch(e){if(p)gl.deleteProgram(p);throw e;}finally{if(a)gl.deleteShader(a);if(b)gl.deleteShader(b);}}
 function sample(packed,patchOrigin){
  const [ox,oy,oz]=patchOrigin,edits=new Map();
  for(const row of packed.buffers){const [sx,sy,sz]=row.id.split(',').map(Number);if(sx*16>ox+5||sx*16+15<ox-1||sy*16>oy+5||sy*16+15<oy-1||sz*16>oz+5||sz*16+15<oz-1)continue;
   for(let i=0;i<row.data.length;i+=3){const n=row.data[i],x=sx*16+n%16,y=sy*16+Math.floor(n/16)%16,z=sz*16+Math.floor(n/256);
    if(x<ox-1||x>ox+5||y<oy-1||y>oy+5||z<oz-1||z>oz+5)continue;
    if(baseCell(x,y,z)!==packed.palette[row.data[i+1]])throw Error('source changed');edits.set(K(x,y,z),packed.palette[row.data[i+2]]);
   }}
  const read=(x,y,z)=>edits.get(K(x,y,z))??baseCell(x,y,z);
  const halo=new Uint16Array(343);let h=0;
  for(let x=ox-1;x<=ox+5;x++)for(let y=oy-1;y<=oy+5;y++)for(let z=oz-1;z<=oz+5;z++){
   const id=ids.get(read(x,y,z));if(id===undefined)throw Error('unknown halo material');halo[h++]=id;
  }
  return {halo,read};
 }
 function build({read},patchOrigin){
  const [ox,oy,oz]=patchOrigin;
  function visit(fn){let count=0;for(let x=ox;x<ox+5;x++)for(let y=oy;y<oy+5;y++)for(let z=oz;z<oz+5;z++){
   const m=read(x,y,z);if(m==='aw:air')continue;const c=colors.get(m);if(!c)throw Error('unknown or noncube material');
   for(let i=0;i<6;i++){const d=D[i];if(read(x+d[0],y+d[1],z+d[2])!=='aw:air')continue;count++;fn?.(x,y,z,i,c,tags[m]);}
  }return count;}
  const size=visit()*120;if(size>MESH)throw Error('mesh budget');const data=new Uint8Array(size),dv=new DataView(data.buffer);let i=0;
  visit((x,y,z,f,c,tag)=>{const shade=[.83,.76,1,.62,.9,.72][f];for(const j of [0,1,2,0,2,3]){const q=F[f][j];data.set([x-ox+q[0],y-oy+q[1],z-oz+q[2]],i);for(let k=0;k<3;k++)dv.setFloat32(i+4+k*4,c[k]*shade,true);const uv=f<2?[q[2],q[1]]:f<4?[q[0],q[2]]:[q[0],q[1]];data.set([...uv,tag],i+16);i+=20;}});return data;
 }
 // At most three face-adjacent, disjoint 5-cube patches; total mesh bytes
 // bounded by the SAME 24576-byte cap as S79, not per-patch multiplication.
 function windows(origins){
  if(!Array.isArray(origins)||origins.length<1||origins.length>3)return null;
  const out=[];
  for(const p of origins){if(!Array.isArray(p)||p.length!==3||!p.every(Number.isSafeInteger)||p[1]<-209||p[1]>251||p.some((v,i)=>i!==1&&Math.abs(v)>2**29)||p.some((v,i)=>(v-origin[i])%5!==0))return null;out.push(Object.freeze([...p]));}
  if(new Set(out.map(p=>K(...p))).size!==out.length)return null;
  const reached=new Set([0]);for(let i=0;i<out.length;i++)for(const j of [...reached])for(let k=0;k<out.length;k++)if(out[j].reduce((n,v,d)=>n+Math.abs(v-out[k][d]),0)===5)reached.add(k);
  return reached.size===out.length?Object.freeze(out):null;
 }
 const stats=()=>({...gpu.stats(),meshBytes,vertices,patches:parts.length,meshUploads:uploads,reusedMeshes:reused,haloCompared,haloChanged,haloReused,haloBytes:parts.length*HALO,accountedPeakBytes:maxCombined,totalGPUBytes:gpu.stats().gpuBytes+meshBytes,closed});
 async function refresh(origins=[origin]){
  if(closed||busy)return null;const requested=windows(origins);if(!requested)return null;busy=true;ticket=null;
  try{
   const first=await bridge.inspect(world);if(closed)return null;const s=controller.snapshot();
   if(!first||!same(first.record.identity,identity)||first.record.siteId!==siteId||first.record.sourceCommit!==sourceCommit||!same(first.record.progress,project(s))||controller.pending()!==null){purge();return null;}
   const f=Object.freeze({revision:s.stageRevision,canonicalRevision:first.revision,progress:JSON.parse(JSON.stringify(project(s))),identity,siteId,sourceCommit,lastRequestId:first.record.lastRequestId,sourcePeakBytes:s.peakBytes,sourceSectionPeak:s.maxSection,window:requested});
   if(!valid(f)){purge();return null;}const after=await bridge.inspect(world);if(closed)return null;if(!same(first,after)||!valid(f)){purge();return null;}
   ticket=f;if(stage===s.stageRevision&&same(window,requested)&&parts.length)return {unchanged:true,...stats()};
   const packed=controller.inspect(s);if(!packed){purge();return null;}
   // Keep only exact origins; on a new stage, every intersecting dirty
   // section (including the one-cell halo) invalidates its dependent patch.
   // Packed publish compares actual bytes and treats palette changes as dirty.
   // Release departed meshes before any new allocation. Old retained meshes
   // count against the same reserve and total mesh cap throughout publication.
   let r={uploadedBytes:0,dirty:[],readbackBytes:0,...gpu.stats()};
   if(stage!==s.stageRevision){r=gpu.publish(packed,f);if(!r){purge();return null;}stage=s.stageRevision;}
   const wanted=new Set(requested.map(p=>K(...p))), retained=[], oldMeshBytes=meshBytes;
   // Complete exact symbolic halo comparison for every intersecting dirty
   // section. At most three retained 686-byte arrays and one transient array.
   // No hash, no new persistent store or global material ID.
   // Do not release until the full comparison succeeds (purge owns all parts).
   for(const p of parts){
    if(!wanted.has(K(...p.origin)))continue;
    if(r.dirty.some(id=>touches(id,p.origin))){
     const next=sample(packed,p.origin).halo;let changed=0;
     for(let i=0;i<next.length;i++){haloCompared++;if(next[i]!==p.halo[i])changed++;}
     haloChanged+=changed;if(changed)continue;haloReused++;
    }
    retained.push(p);
   }
   const keep=new Set(retained);for(const p of parts)if(!keep.has(p))release(p);
   parts=retained;meshBytes=parts.reduce((n,p)=>n+p.vertices*20,0);vertices=parts.reduce((n,p)=>n+p.vertices,0);
   const byOrigin=new Map(parts.map(p=>[K(...p.origin),p]));
   reused+=parts.length;
   const oldBuffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING),oldVAO=gl.getParameter(gl.VERTEX_ARRAY_BINDING);
   try{
    if(!program)program=makeProgram();
    for(const p of requested){
     if(!valid(f))throw Error('revoked');
     if(byOrigin.has(K(...p)))continue;
     const sampled=sample(packed,p),data=build(sampled,p);if(meshBytes+data.byteLength>MESH)throw Error('window mesh cap');
     const mesh=gl.createBuffer(),vao=gl.createVertexArray();if(!mesh||!vao){if(mesh)gl.deleteBuffer(mesh);if(vao)gl.deleteVertexArray(vao);throw Error('allocation');}
     parts.push({mesh,vao,origin:p,vertices:data.length/20,halo:sampled.halo});gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
     for(const [i,n,type,off] of [[0,3,gl.UNSIGNED_BYTE,0],[1,3,gl.FLOAT,4],[2,2,gl.UNSIGNED_BYTE,16],[3,1,gl.UNSIGNED_BYTE,18]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,type,false,20,off);}
     if(gl.getError()!==gl.NO_ERROR||!valid(f))throw Error('mesh invalid');meshBytes+=data.byteLength;vertices+=data.length/20;uploads++;
    }
    const ordered=new Map(parts.map(p=>[K(...p.origin),p]));parts=requested.map(p=>ordered.get(K(...p)));
    window=requested;maxCombined=Math.max(maxCombined,r.peakBytes+2*Math.max(oldMeshBytes,meshBytes)+HALO_RESERVE);if(maxCombined>CAP)throw Error('combined budget');return {...r,...stats()};
   }finally{gl.bindVertexArray(oldVAO);gl.bindBuffer(gl.ARRAY_BUFFER,oldBuffer);}
  }catch{purge();return null;}finally{busy=false;}
 }
 async function draw(camera){
  if(closed||busy||!ticket||!parts.length)return false;busy=true;const f=ticket;
  try{
   const now=await bridge.inspect(world);if(closed)return false;
   if(!now||now.revision!==f.canonicalRevision||now.record.lastRequestId!==f.lastRequestId||!same(now.record.progress,f.progress)||!same(now.record.identity,identity)||!valid(f)){purge();return false;}
   if(!['eye','right','up','forward'].every(k=>Array.isArray(camera?.[k])&&camera[k].length===3&&camera[k].every(Number.isFinite))||!Number.isFinite(camera.aspect)||camera.aspect<=0||camera.aspect>8||camera.aspect<.125)return false;
   const frame=createAWSharedOriginFrame({identity,canonicalRevision:f.canonicalRevision,stageRevision:f.revision,anchor:camera.anchor,eye:camera.eye,verifyFrame:t=>valid(f)&&verifyFrameAuthority(t,f)===true});
   if(!frame||parts.some(p=>!frame.patch(p.origin))){purge();return false;}
   const old=gl.getParameter(gl.CURRENT_PROGRAM),oldVAO=gl.getParameter(gl.VERTEX_ARRAY_BINDING),depth=gl.isEnabled(gl.DEPTH_TEST),cull=gl.isEnabled(gl.CULL_FACE),depthFunc=gl.getParameter(gl.DEPTH_FUNC);
   try{gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.depthFunc(gl.LEQUAL);gl.uniform1f(gl.getUniformLocation(program,'uAspect'),camera.aspect);gl.uniform1f(gl.getUniformLocation(program,'uTan'),Math.tan(72*Math.PI/360));for(const [k,v] of [['uFog',camera.fog],['uSkyLight',camera.skyLight]]){if(!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(x)||x<0||x>1))return false;gl.uniform3fv(gl.getUniformLocation(program,k),v);}for(const [k,v] of [['uCaveHaze',camera.caveHaze],['uArtQuality',camera.artQuality]]){if(!Number.isFinite(v)||v<0||v>1)return false;gl.uniform1f(gl.getUniformLocation(program,k),v);}
    for(const p of parts){if(!bindAWSharedPatch(gl,program,frame,p.origin))throw Error('frame revoked');gl.bindVertexArray(p.vao);for(const k of ['right','up','forward'])gl.uniform3fv(gl.getUniformLocation(program,'u'+k[0].toUpperCase()+k.slice(1)),camera[k]);gl.drawArrays(gl.TRIANGLES,0,p.vertices);}if(!frame.isCurrent())throw Error('frame revoked');
    return gl.getError()===gl.NO_ERROR;
   }finally{frame.dispose();gl.useProgram(old);gl.bindVertexArray(oldVAO);gl.depthFunc(depthFunc);if(!depth)gl.disable(gl.DEPTH_TEST);if(cull)gl.enable(gl.CULL_FACE);}
  }catch{purge();return false;}finally{busy=false;}
 }
 // Bounded exact GPU mesh readback for independent seam qualification.
 // No buffer handles or mutable renderer internals escape.
 async function inspectFaces(visit){
  if(closed||busy||!ticket||typeof visit!=='function')return false;busy=true;const f=ticket;
  try{const now=await bridge.inspect(world);if(closed)return false;if(!now||now.revision!==f.canonicalRevision||now.record.lastRequestId!==f.lastRequestId||!same(now.record.identity,identity)||!same(now.record.progress,f.progress)||!valid(f)){purge();return false;}
   const old=gl.getParameter(gl.ARRAY_BUFFER_BINDING);try{
    for(const p of parts){const data=new Uint8Array(p.vertices*20);gl.bindBuffer(gl.ARRAY_BUFFER,p.mesh);gl.getBufferSubData(gl.ARRAY_BUFFER,0,data);if(gl.getError()!==gl.NO_ERROR||visit(Object.freeze([...p.origin]),data)!==true||!valid(f))return false;}
    return true;
   }finally{gl.bindBuffer(gl.ARRAY_BUFFER,old);}
  }catch{purge();return false;}finally{busy=false;}
 }
 return Object.freeze({refresh,draw,inspectFaces,stats,dispose});
}
