// Isolated runtime-ready exchange: fixed GPU capacity, no second atlas.
// The caller owns the frame boundary, physical owner snapshot and shared
// terrain program. Never mount this prototype before raster qualification.
import {createVeilreachVolumeGpu,packVeilreachVolumeBank,VEILREACH_HYBRID_OWNER_BYTES,
  VEILREACH_VOLUME_ATLAS_BYTES,VEILREACH_VOLUME_TRIANGLE_VERTICES} from './native-volume.mjs';

import {veilreachSideFrustum,veilreachOutsideSideFrustum} from './native-volume-frustum.mjs';

const maxFaces=VEILREACH_VOLUME_TRIANGLE_VERTICES/6,meshBytes=maxFaces*4*28,indexBytes=maxFaces*6*2;
export const VEILREACH_FIXED_VOLUME_CAPACITY=Math.floor((VEILREACH_VOLUME_ATLAS_BYTES-meshBytes-indexBytes)/VEILREACH_HYBRID_OWNER_BYTES);
export const VEILREACH_FIXED_GPU_BYTES=meshBytes+indexBytes+VEILREACH_FIXED_VOLUME_CAPACITY*VEILREACH_HYBRID_OWNER_BYTES;
const stagingLimit=2097152;
const corners=[0,1,2,5];
const repairGuards=bank=>[...bank.volumes,...bank.rows.filter(r=>r.nativeRepair)].map(({key,cx,cz})=>({key,cx,cz}));
function* pack(rows,volumes,retainedBytes){
  const owners=[],keys=new Set(),volKeys=new Set(volumes.map(v=>v.key));
  if(volKeys.size!==volumes.length||volumes.length>VEILREACH_FIXED_VOLUME_CAPACITY)throw Error('invalid volume owners');
  let count=0;
  for(const r of rows){
    if(keys.has(r.key)||r.values.length%54||Boolean(r.nativeVolume)!==volKeys.has(r.key))throw Error('invalid mesh-volume ownership');
    keys.add(r.key);owners.push({key:r.key,first:count,count:r.values.length/9});count+=r.values.length/9;
  }
  if([...volKeys].some(k=>!keys.has(k))||count+volumes.length*36>VEILREACH_VOLUME_TRIANGLE_VERTICES)throw Error('hybrid triangle cap');
  const bounds=new Float32Array(owners.length*6);
  const payload=count/6*112+volumes.length*VEILREACH_HYBRID_OWNER_BYTES+bounds.byteLength;
  if(retainedBytes+payload>stagingLimit)throw Error('hybrid staging cap');
  const data=new Uint8Array(count/6*112),floats=new Float32Array(data.buffer),shorts=new Uint16Array(data.buffer);
  let offset=0,quads=0;
  for(const [rowIndex,{values:v}] of rows.entries()){
    const b=rowIndex*6;bounds.fill(Infinity,b,b+3);bounds.fill(-Infinity,b+3,b+6);
    for(let i=0;i<v.length;i+=54){
    if(quads++%128===0)yield;
    for(const c of corners){
    const start=i+c*9,p=offset/4;
    for(let j=0;j<9;j++)if(!Number.isFinite(v[start+j]))throw Error('nonfinite vertex');
    floats[p]=v[start];floats[p+1]=v[start+1];floats[p+2]=v[start+2];floats[p+3]=v[start+6];floats[p+4]=v[start+7];
    for(let a=0;a<3;a++){bounds[b+a]=Math.min(bounds[b+a],floats[p+a]);bounds[b+3+a]=Math.max(bounds[b+3+a],floats[p+a]);}
    for(let k=0;k<3;k++)data[offset+20+k]=Math.round(Math.max(0,Math.min(1,v[start+3+k]))*255);
    shorts[(offset+24)/2]=v[start+8];offset+=28;
    }
    }
  }
  yield;
  const volume=volumes.length?packVeilreachVolumeBank(volumes):null;
  return {owners,keys,volKeys,data,volume,bounds,guards:repairGuards({rows,volumes}),triangleVertices:count+volumes.length*36,bytes:data.byteLength+(volume?.bytes??0)+bounds.byteLength};
}
function sameSet(a,b){return a.size===b.size&&[...a].every(k=>b.has(k));}
function ranges(owners,masked,planes=null,bounds=null){
  const out=[];let culled=0,culledVertices=0;
  for(const [i,o] of owners.entries()){
    if(masked.has(o.key)||!o.count)continue;
    if(planes&&veilreachOutsideSideFrustum(planes,bounds,i*6)){culled++;culledVertices+=o.count;continue;}
    const last=out.at(-1);
    if(last&&last.first+last.count===o.first)last.count+=o.count;
    else out.push({first:o.first,count:o.count});
  }
  return {ranges:out,culled,culledVertices};
}
// Only the production adapter is allowed to request this narrower state
// contract: its mesh callback changes program and VAO attributes, but
// never texture bindings, cull mode/front face, pixel store or depth.
export function withVeilreachProductionDrawState(gl,hasVolume,fn){
  const program=gl.getParameter(gl.CURRENT_PROGRAM),vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING),
    array=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
  let active=null,cull=false,bindings=[];
  const targets=[gl.TEXTURE_2D_ARRAY,gl.TEXTURE_2D_ARRAY,gl.TEXTURE_2D];
  if(hasVolume){
    active=gl.getParameter(gl.ACTIVE_TEXTURE);cull=gl.isEnabled(gl.CULL_FACE);
    for(let i=0;i<3;i++){gl.activeTexture(gl.TEXTURE0+i);bindings.push(gl.getParameter(i===2?gl.TEXTURE_BINDING_2D:gl.TEXTURE_BINDING_2D_ARRAY));}
  }
  try{return fn();}
  finally{
    if(hasVolume){
      for(let i=0;i<3;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(targets[i],bindings[i]);}
      gl.activeTexture(active);if(cull)gl.enable(gl.CULL_FACE);else gl.disable(gl.CULL_FACE);
    }
    gl.useProgram(program);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,array);
  }
}
export function createVeilreachHybridExchange(gl){
  // Preserve the shared caller's state even on upload failure.
  function isolated(fn){
    const active=gl.getParameter(gl.ACTIVE_TEXTURE),program=gl.getParameter(gl.CURRENT_PROGRAM),
      vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING),array=gl.getParameter(gl.ARRAY_BUFFER_BINDING),
      unpack=gl.getParameter(gl.UNPACK_ALIGNMENT),cull=gl.isEnabled(gl.CULL_FACE),
      cullMode=gl.getParameter(gl.CULL_FACE_MODE),front=gl.getParameter(gl.FRONT_FACE),bindings=[];
    for(let i=0;i<3;i++){gl.activeTexture(gl.TEXTURE0+i);bindings.push([gl.getParameter(gl.TEXTURE_BINDING_2D),gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY)]);}
    try{return fn();}
    finally{
      for(let i=0;i<3;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,bindings[i][0]);gl.bindTexture(gl.TEXTURE_2D_ARRAY,bindings[i][1]);}
      gl.activeTexture(active);gl.useProgram(program);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,array);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT,unpack);gl.cullFace(cullMode);gl.frontFace(front);if(cull)gl.enable(gl.CULL_FACE);else gl.disable(gl.CULL_FACE);
    }
  }
  let mesh,index,vao,gpu,current=null,token=null,closed=false,failed=false,updates=0,rollbacks=0,peakCpu=0,uploadedBytes=0;
  let staged=null,packing=false,preparedCount=0;
  const check=(phase)=>{if(gl.isContextLost())throw Error('hybrid context lost: '+phase);const error=gl.getError();if(error!==gl.NO_ERROR)throw Error('hybrid GL '+error+' at '+phase);};
  function cleanup(){
    if(!gl.isContextLost()){if(mesh)gl.deleteBuffer(mesh);if(index)gl.deleteBuffer(index);if(vao)gl.deleteVertexArray(vao);}
    gpu?.dispose();
    mesh=index=vao=gpu=null;
  }
  try{isolated(()=>{
    mesh=gl.createBuffer();index=gl.createBuffer();vao=gl.createVertexArray();
    if(!mesh||!index||!vao)throw Error('hybrid GPU allocation failed');
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferData(gl.ARRAY_BUFFER,meshBytes,gl.DYNAMIC_DRAW);
    const indices=new Uint16Array(maxFaces*6);
    for(let i=0;i<maxFaces;i++)indices.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    gpu=createVeilreachVolumeGpu(gl,{fixedCapacity:VEILREACH_FIXED_VOLUME_CAPACITY});check('allocation');
  });check('allocation state restore');}catch(e){cleanup();throw e;}
  function upload(bank){
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,bank.data);check('mesh upload');
    uploadedBytes+=bank.data.byteLength;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    if(bank.volume)gpu.upload(bank.volume);else gpu.clear();
    check('volume upload');
    uploadedBytes+=bank.volume?.bytes??0;
  }
  function guard(guards,{revision,readRevision,masked=new Set(),protectedOwners=new Set(),editedTiles=new Set()}){
    if(closed||failed)return {accepted:false,reason:'unavailable'};
    if(typeof readRevision!=='function'||readRevision()!==revision)return {accepted:false,reason:'stale'};
    for(const v of guards)if(masked.has(v.key)||protectedOwners.has(v.key)||[[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([x,z])=>editedTiles.has((v.cx+x)+','+(v.cz+z))))return {accepted:false,reason:'protected'};
    return null;
  }
  // One private packing transaction, no GPU writes. Opaque ticket cannot
  // be forged or mutate the packed vertex/texture arrays.
  function* prepare(bank){
    if(closed||failed||packing||staged)throw Error('hybrid preparation unavailable');
    packing=true;
    try{
      const next=yield* pack(bank.rows,bank.volumes,current?.bytes??0);
      if(closed||failed)throw Error('hybrid preparation canceled');
      const ticket=Object.freeze({bytes:next.bytes});
      staged={ticket,next};preparedCount++;
      peakCpu=Math.max(peakCpu,(current?.bytes??0)+next.bytes);
      return ticket;
    }finally{packing=false;}
  }
  function discardPrepared(ticket){
    if(staged&&staged.ticket===ticket){staged=null;return true;}
    return false;
  }
  function commitPrepared(ticket,options){
    if(!staged||staged.ticket!==ticket)return {accepted:false,reason:'not-prepared'};
    const next=staged.next;staged=null;
    const denied=guard(next.guards,options);if(denied)return denied;
    return commitPacked(next,options);
  }
  function commit(bank,options){
    const denied=guard(repairGuards(bank),options);if(denied)return denied;
    if(packing||staged)return {accepted:false,reason:'preparation-busy'};
    const iter=pack(bank.rows,bank.volumes,current?.bytes??0);let result;
    do{result=iter.next();}while(!result.done);
    return commitPacked(result.value,options);
  }
  function commitPacked(next,{revision,readRevision,expectedOwners}){
    if(!(expectedOwners instanceof Set)||!sameSet(expectedOwners,next.keys))return {accepted:false,reason:'owner-set'};
    const staged=(current?.bytes??0)+next.bytes;
    if(staged>stagingLimit)return {accepted:false,reason:'staging-cap'};
    if(readRevision()!==revision)return {accepted:false,reason:'stale'};
    peakCpu=Math.max(peakCpu,staged);
    try{
      isolated(()=>{
        upload(next);
        if(readRevision()!==revision)throw Error('revision changed during upload');
      });check('commit state restore');
    }catch(e){
      if(current&&!gl.isContextLost()){
        try{isolated(()=>upload(current));check('rollback state restore');rollbacks++;}catch{failed=true;}
      }else failed=true;
      return {accepted:false,reason:failed?'unavailable':'rolled-back',error:String(e.message??e)};
    }
    current=next;token=revision;updates++;return {accepted:true};
  }
  function draw({vp,eye,masked=new Set(),revision,drawMesh,debug=0,appearance=null,productionState=false,deferDrawValidation=false}){
    if(closed||failed||!current||revision!==token)return {drawn:false};
    if(typeof drawMesh!=='function')throw Error('mesh draw callback required');
    const start=performance.now(),upstreamGlError=deferDrawValidation?gl.NO_ERROR:gl.getError(),
      upstreamMs=deferDrawValidation?0:performance.now()-start;
    const planes=productionState?veilreachSideFrustum(vp):null;
    const meshSelection=ranges(current.owners,masked,planes,current.bounds);
    let volumeMask=masked,volumeCulled=0;
    if(planes&&current.volume){
      const {origins,keys,count}=current.volume;
      volumeMask=new Set(masked);
      for(let i=0;i<count;i++){
        if(masked.has(keys[i]))continue;
        const x=origins[i*4],y=origins[i*4+1],z=origins[i*4+2];
        // The immutable packed word encodes the exact occupied voxel AABB.
        // Expand it by a cell to retain the shader's padded projection and
        // boundary uncertainty; no physical mask or owner is changed.
        const word=origins[i*4+3],lo=a=>(word>>>(5+a*4))&15,hi=a=>1+((word>>>(17+a*4))&15);
        if(veilreachOutsideSideFrustum(planes,[x+lo(0)-1,y+lo(1)-1,z+lo(2)-1,x+hi(0)+1,y+hi(1)+1,z+hi(2)+1])){volumeMask.add(keys[i]);volumeCulled++;}
      }
    }
    const hasVolume=Boolean(current.volume?.keys.some(k=>!volumeMask.has(k)));
    const scoped=productionState?fn=>withVeilreachProductionDrawState(gl,hasVolume,fn):isolated;
    const stateStart=performance.now();let meshMs=0,volumeMs=0;
    const result=scoped(()=>{
      gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
      const meshRanges=meshSelection.ranges;
      const m=performance.now();drawMesh({gl,mesh,index,vao,ranges:meshRanges,stride:28});meshMs=performance.now()-m;
      let volume={calls:0,drawn:0};
      if(hasVolume){const v=performance.now();gl.bindVertexArray(vao);gl.disable(gl.CULL_FACE);volume=gpu.draw(vp,eye,debug,volumeMask,true,appearance)??volume;volumeMs=performance.now()-v;}
      return {drawn:true,meshRanges:meshRanges.length,volume};
    });
    if(!deferDrawValidation)check('draw state restore');
    return {...result,upstreamGlError,upstreamMs,meshMs,volumeMs,stateMs:Math.max(0,performance.now()-stateStart-meshMs-volumeMs),meshCulled:meshSelection.culled,meshCulledVertices:meshSelection.culledVertices,volumeCulled};
  }
  return {commit,prepare,commitPrepared,discardPrepared,draw,stats:()=>({updates,rollbacks,failed,peakCpu,uploadedBytes,preparedCount,allocatedBytes:closed?0:meshBytes+indexBytes+(gpu?.allocatedBytes()??0),triangleVertices:current?.triangleVertices??0}),
    dispose(){if(closed)return;closed=true;current=null;staged=null;token=null;cleanup();}};
}
