/**
 * Pack 5 source-authored indexed triangles -> production Mythwrought nine-float
 * terrain shader vertices: x,y,z,r,g,b,u,v,material. No cube substitution.
 * Material 0 deliberately preserves authored colors without applying the
 * special grass/stone/timber procedural shader to furniture.
 */
import {uploadChunkBuffer,MAX_CHUNK_UPLOAD_BYTES,GpuUploadRetry,uploadPackedOpaqueTerrain,drawPackedOpaqueTerrain} from '../gpu-recovery.mjs';
import {MAX_INDEXED_TERRAIN_VERTICES} from '../indexed-terrain-geometry.mjs';
import {resolvePack5BuilderAsset} from './catalog.mjs';
export const PACK5_DRAW_INSTANCE_BUDGET=2560;
export const PACK5_MESH_REFERENCE_LIMIT=1000000;
export const PACK5_DRAW_DISTANCE=48;
const finite=v=>Number.isFinite(v);
const clamp=n=>Math.max(0,Math.min(1,n));

export function pack5TerrainVertices(mesh){
  if(!mesh||!mesh.positions||!mesh.colors||!mesh.indices||
      mesh.positions.length%3!==0||mesh.colors.length!==mesh.positions.length/3*4||
      mesh.indices.length%3!==0||mesh.indices.length>PACK5_MESH_REFERENCE_LIMIT)
    throw Error('Invalid Pack 5 shaped mesh buffer');
  const vertices=mesh.positions.length/3;
  if(!Number.isInteger(vertices)||vertices<3)throw Error('Empty Pack 5 mesh');
  if(mesh.indices.length*36>MAX_CHUNK_UPLOAD_BYTES)throw Error('Pack 5 mesh staging budget exceeded');
  const output=new Float32Array(mesh.indices.length*9);
  for(let i=0;i<mesh.indices.length;i++){
    const n=mesh.indices[i];
    if(!Number.isSafeInteger(n)||n<0||n>=vertices)throw Error('Pack 5 triangle index outside mesh');
    const p=n*3,c=n*4,o=i*9;
    const x=mesh.positions[p],y=mesh.positions[p+1],z=mesh.positions[p+2];
    const r=mesh.colors[c],g=mesh.colors[c+1],b=mesh.colors[c+2],a=mesh.colors[c+3];
    if(![x,y,z,r,g,b,a].every(finite)||a<0||a>1)throw Error('Non-finite Pack 5 vertex');
    output[o]=x;output[o+1]=y;output[o+2]=z;
    output[o+3]=clamp(r);output[o+4]=clamp(g);output[o+5]=clamp(b);
    // Material 0 has no texture/material family: neutral authored pigments.
    output[o+6]=x-Math.floor(x);output[o+7]=z-Math.floor(z);
    output[o+8]=0;
  }
  return output;
}

/**
 * Paged Pack 5 renderer: bounded resident GPU bytes, at most 80 draws and
 * one staged page upload per refresh. No fixed 16-object visibility cutoff.
 *
 * Only the nearest pages that fit the byte budget are resident. Full scenes
 * remain in the independent sidecar and retain exact collisions/picking even
 * when a far page is not rendered. No schema-1 changes or new numeric IDs.
 */
export const PACK5_GPU_RESIDENT_BYTES=20*1024*1024;
export const PACK5_GPU_MAX_PAGES=80;
export const PACK5_GPU_PAGE_BYTES=384*1024;
export const PACK5_GPU_PAGE_INSTANCES=12;
const byCell=(a,b)=>a.anchor[0]-b.anchor[0]||
  a.anchor[1]-b.anchor[1]||a.anchor[2]-b.anchor[2];
const rowKey=r=>r.anchor.join(',')+'/'+r.symbolicId+'/'+r.rotation+'/'+(r.variant??'');
function rowSize(record,cache){
  const key=record.symbolicId+'/'+record.rotation+'/'+(record.variant??'');
  if(!cache.has(key)){
    const {descriptor,mesh}=resolvePack5BuilderAsset(record.symbolicId,record.variant);
    const m=mesh(descriptor,{rotation:record.rotation});
    if(!m||!m.indices||!Number.isInteger(m.indices.length)||m.indices.length<3||
      m.indices.length%3!==0)throw Error('Invalid source-authored Pack 5 size');
    cache.set(key,m.indices.length*36); // same nine floats as production shader
  }
  return cache.get(key);
}
// Material zero and UVs are identical to the original nine-float path.
export function pack5IndexedPartition(geometry,{exactWords=false}={}){
  const dense=pack5TerrainVertices(geometry),rows=[],lookup=new Map();
  const indices=new Uint16Array(dense.length/9);
  const words=exactWords?new Uint32Array(dense.buffer):null;
  for(let i=0;i<indices.length;i++){
    const vertex=dense.subarray(i*9,i*9+8),key=(words?words.subarray(i*9,i*9+8):vertex).join(',');
    let index=lookup.get(key);
    if(index===undefined){
      index=rows.length/8;
      if(index>=MAX_INDEXED_TERRAIN_VERTICES)throw Error('Pack 5 partition index overflow');
      lookup.set(key,index);
      rows.push(...vertex);
    }
    indices[i]=index;
  }
  return {vertices:new Float32Array(rows),indices};
}

// Called only for a bounded complete stock page, never to change its members.
function pack5CompleteIndexedPage(page,layer){
  const meshes=[],references=page.denseBytes/36;
  let vertices=0,count=0;
  for(const record of page.items){
    const mesh=layer.meshAt(record.anchor);
    if(!mesh||mesh.positions.length%3||mesh.colors.length!==mesh.positions.length/3*4||
       mesh.indices.length%3)throw Error('Invalid Pack 5 page source');
    const sourceVertices=mesh.positions.length/3;
    if(mesh.indices.some(i=>!Number.isSafeInteger(i)||i<0||i>=sourceVertices))throw Error('Invalid Pack 5 page element');
    vertices+=sourceVertices;count+=mesh.indices.length;
    if(count>references||vertices>references||vertices>MAX_INDEXED_TERRAIN_VERTICES)throw Error('Pack 5 page source extent exceeds its reservation');
    meshes.push(mesh);
  }
  if(count!==references)throw Error('Pack 5 page source geometry changed');
  const positions=new Float32Array(vertices*3),colors=new Float32Array(vertices*4),indices=new Uint16Array(count);
  let v=0,e=0;
  for(const mesh of meshes){
    positions.set(mesh.positions,v*3);colors.set(mesh.colors,v*4);
    for(const index of mesh.indices)indices[e++]=v+index;
    v+=mesh.positions.length/3;
  }
  return pack5IndexedPartition({positions,colors,indices},{exactWords:true});
}

// Source-backed CPU selection only. An existing explicit owner keeps priority.
export function pack5PartitionSelector(layer,explicit){
  return explicit??layer.sundriedPartition?.()??null;
}

export function createPack5GpuStream(gl,layer,{
  maxInstances=PACK5_DRAW_INSTANCE_BUDGET,maxDistance=PACK5_DRAW_DISTANCE,
  maxBytes=PACK5_GPU_RESIDENT_BYTES,maxPages=PACK5_GPU_MAX_PAGES,
  pageBytes=PACK5_GPU_PAGE_BYTES,pageInstances=PACK5_GPU_PAGE_INSTANCES,
  uploadsPerRefresh=1,includeRecord=()=>true,selectPartition=null,indexNewDensePages=false
}={}){
  if(!gl||typeof gl.createBuffer!=='function'||typeof gl.deleteBuffer!=='function'||
    !layer||typeof layer.list!=='function'||typeof layer.meshAt!=='function'||
    !Number.isSafeInteger(maxInstances)||maxInstances<1||maxInstances>4096||
    !finite(maxDistance)||maxDistance<=0||maxDistance>128||
    !Number.isSafeInteger(maxBytes)||maxBytes<1024||maxBytes>PACK5_GPU_RESIDENT_BYTES||
    !Number.isSafeInteger(maxPages)||maxPages<1||maxPages>2*PACK5_GPU_MAX_PAGES||
    !Number.isSafeInteger(pageBytes)||pageBytes<1024||pageBytes>maxBytes||pageBytes>MAX_CHUNK_UPLOAD_BYTES||
    !Number.isSafeInteger(pageInstances)||pageInstances<1||pageInstances>64||
    !Number.isSafeInteger(uploadsPerRefresh)||uploadsPerRefresh<1||uploadsPerRefresh>2)
    throw Error('Invalid Pack 5 paged GPU budget');
  const fittings=new WeakMap();
  const meshKey=r=>rowKey(r)+(fittings.has(r)?'/'+fittings.get(r).key:'');
  const sizes=new Map(),retry=new GpuUploadRetry();
  const partitionMeshes=new Map();
  // Metadata only. Keep at most one measurement per current stock page key.
  const densePlans=new Map();
  const discard=entry=>{
    gl.deleteBuffer(entry.buffer);
    if(entry.index)gl.deleteBuffer(entry.index);
  };
  let resident=new Map(),desired=[],pendingPages=0,visibleCandidates=0,
    budgetExcluded=0,oversizedInstances=0,uploadCount=0,uploadFailures=0,lastError='',
    lastDrawCalls=0,totalUploadedBytes=0,maxUploadedPageBytes=0,lastDrawWitness=null;
  function choose(eye){
    const max2=maxDistance*maxDistance;
    const nearby=layer.list().filter(includeRecord).map(record=>{
      const fit=layer.pageFitting?.(record);
      if(fit)fittings.set(record,fit);else fittings.delete(record);
      // Dense houses and caves have multiple vertical floors. Prioritize
      // genuinely nearby *3D* furniture, not distant upstairs items sharing
      // the same horizontal cell as the player.
      const dx=record.anchor[0]+.5-eye[0],
        dy=record.anchor[1]+.5-eye[1],
        dz=record.anchor[2]+.5-eye[2];
      return {record,d:dx*dx+dy*dy+dz*dz};
    }).filter(o=>o.d<=max2)
      .sort((a,b)=>a.d-b.d||byCell(a.record,b.record));
    visibleCandidates=nearby.length;
    const select=pack5PartitionSelector(layer,selectPartition);
    if(select){
      for(const item of nearby)item.partition=select(item.record,eye)===true;
      const active=new Set(nearby.filter(item=>item.partition).map(item=>meshKey(item.record)));
      for(const key of partitionMeshes.keys())if(!active.has(key))partitionMeshes.delete(key);
      nearby.sort((a,b)=>Number(b.partition)-Number(a.partition)||a.d-b.d||byCell(a.record,b.record));
    }
    oversizedInstances=0;
    const buckets=new Map();
    for(const {record,d,partition} of nearby.slice(0,maxInstances)){
      const tile=partition?'partition':[Math.floor(record.anchor[0]/12),
        Math.floor(record.anchor[1]/8),Math.floor(record.anchor[2]/12)].join(',');
      if(!buckets.has(tile))buckets.set(tile,[]);
      buckets.get(tile).push({record,d});
    }
    const pages=[];
    for(const [tile,rows] of buckets){
      const partition=tile==='partition';
      rows.sort((a,b)=>byCell(a.record,b.record));
      let items=[],bytes=0,near=Infinity,index=0;
      const flush=()=>{
        if(!items.length)return;
        pages.push({key:tile+'#'+index++,items,bytes,near,partition,
          signature:items.map(meshKey).join('|')+'#'+bytes});
        items=[];bytes=0;near=Infinity;
      };
      for(const {record,d} of rows){
        let cost;
        if(partition){
          const key=meshKey(record);
          if(!partitionMeshes.has(key))partitionMeshes.set(key,pack5IndexedPartition(layer.meshAt(record.anchor)));
          const mesh=partitionMeshes.get(key);
          cost=mesh.vertices.byteLength+mesh.indices.byteLength;
        }else cost=rowSize(record,sizes)+(fittings.get(record)?.bytes??0)+(layer.fittedExtraBytes?.(record)??0);
        // A single large authored mesh must never bypass the page upload
        // cap; its stored physical collision and picking remain unchanged.
        if(cost>pageBytes){oversizedInstances++;continue;}
        if(items.length&&(items.length>=pageInstances||bytes+cost>pageBytes))
          flush();
        // A single unusually complex source model is its own bounded page.
        items.push(record);bytes+=cost;near=Math.min(near,d);
      }
      flush();
    }
    pages.sort((a,b)=>Number(b.partition)-Number(a.partition)||a.near-b.near||a.key.localeCompare(b.key));
    const chosen=[];let used=0;
    if(indexNewDensePages){
      const current=new Map(pages.map(page=>[page.key,page.signature]));
      for(const [key,plan] of densePlans)
        if(current.get(key)!==plan.signature)densePlans.delete(key);
    }
    for(const page of pages){
      if(chosen.length===maxPages)break;
      if(indexNewDensePages&&!page.partition){
        page.denseBytes=page.bytes;
        const old=resident.get(page.key);
        if(old?.signature===page.signature){
          // Keep the existing buffer, whichever exact representation it uses.
          page.bytes=old.bytes;
        }else{
          let plan=densePlans.get(page.key);
          if(!plan){
            let indexedBytes=0;
            try{
              const {vertices,indices}=pack5CompleteIndexedPage(page,layer);
              const measured=vertices.byteLength+indices.byteLength;
              if(measured<page.denseBytes&&measured<=pageBytes)indexedBytes=measured;
            }catch{} // The original dense path owns source errors and fallbacks.
            plan={signature:page.signature,indexedBytes};
            densePlans.set(page.key,plan);
          }
          if(plan.indexedBytes){page.indexedDense=true;page.bytes=plan.indexedBytes;}
        }
      }
      if(page.bytes+used>maxBytes)continue;
      chosen.push(page);used+=page.bytes;
    }
    budgetExcluded=visibleCandidates-chosen.reduce((n,p)=>n+p.items.length,0);
    return chosen;
  }
  const api={
    stats(){
      let bytes=0,instances=0,vertices=0,readyPages=0;
      for(const entry of resident.values())bytes+=entry.bytes;
      for(const page of desired){
        const entry=resident.get(page.key);
        if(entry&&entry.signature===page.signature){
          instances+=entry.instances;vertices+=entry.count;readyPages++;
        }
      }
      return {vertices,instances,bytes,hasBuffer:readyPages>0,
        pages:readyPages,drawCalls:lastDrawCalls,pendingPages,visibleCandidates,
        budgetExcluded,oversizedInstances,maxResidentBytes:maxBytes,maxPages,uploads:uploadCount,
        uploadFailures,totalUploadedBytes,maxUploadedPageBytes,lastError};
    },
    refresh(eye,now=Date.now()){
      if(!Array.isArray(eye)||eye.length!==3||!eye.every(finite)||
        !finite(now))throw Error('Invalid Pack 5 view position/time');
      const next=choose(eye),wanted=new Map(next.map(p=>[p.key,p.signature]));
      let changed=false;
      for(const [key,entry] of resident){
        if(wanted.get(key)!==entry.signature){
          // The old page is never drawable once its signature changes.
          // Evict BEFORE uploading to enforce the actual resident cap even
          // at the transient replacement peak, not only in the final stats.
          discard(entry);resident.delete(key);
          if(!wanted.has(key))retry.success(key);
          changed=true;
        }
      }
      desired=next;
      let uploaded=0;
      for(const page of desired){
        if(uploaded>=uploadsPerRefresh)break;
        const existing=resident.get(page.key);
        if(existing?.signature===page.signature)continue;
        if(!retry.ready(page.key,now))continue;
        try{
          let uploadedPage;
          if(page.partition){
            const parts=page.items.map(row=>partitionMeshes.get(meshKey(row)));
            const sum=key=>parts.reduce((n,part)=>n+part[key].length,0);
            const vertices=new Float32Array(sum('vertices')),indices=new Uint16Array(sum('indices'));
            let v=0,e=0;
            for(const part of parts){
              if(v/8+part.vertices.length/8>MAX_INDEXED_TERRAIN_VERTICES)throw Error('Pack 5 partition page index overflow');
              vertices.set(part.vertices,v);
              for(const index of part.indices)indices[e++]=index+v/8;
              v+=part.vertices.length;
            }
            if(vertices.byteLength+indices.byteLength!==page.bytes)throw Error('Pack 5 partition bytes changed');
            uploadedPage=uploadPackedOpaqueTerrain(gl,{vertices,indices});
          }else if(page.indexedDense){
            const packed=pack5CompleteIndexedPage(page,layer);
            if(packed.vertices.byteLength+packed.indices.byteLength!==page.bytes||
               page.bytes>pageBytes||[...resident.values()].reduce((sum,row)=>sum+row.bytes,0)+page.bytes>maxBytes)
              throw Error('Pack 5 indexed page exceeds exact reservation');
            // The generic uploader leaves both bindings on the current VAO.
            // A new ordinary page must not change the next stock pass's state.
            const array=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
            const elements=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);
            try{uploadedPage=uploadPackedOpaqueTerrain(gl,packed);}
            finally{
              gl.bindBuffer(gl.ARRAY_BUFFER,array);
              gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
            }
          }else{
            const blocks=page.items.map(row=>pack5TerrainVertices(layer.meshAt(row.anchor)));
            const total=blocks.reduce((sum,b)=>sum+b.length,0);
            if(total*4!==page.bytes||total*4>pageBytes)
              throw Error('Pack 5 source geometry exceeds single-page upload budget');
            const vertices=new Float32Array(total);
            let at=0;for(const block of blocks){vertices.set(block,at);at+=block.length;}
            uploadedPage={buffer:uploadChunkBuffer(gl,vertices),count:total/9};
          }
          resident.set(page.key,{...uploadedPage,bytes:page.bytes,instances:page.items.length,signature:page.signature,
            ...(page.indexedDense&&{indexedDense:true})});
          uploadCount++;totalUploadedBytes+=page.bytes;
          maxUploadedPageBytes=Math.max(maxUploadedPageBytes,page.bytes);
          retry.success(page.key);lastError='';changed=true;uploaded++;
        }catch(error){
          uploadFailures++;lastError=String(error);
          // No dual allocation. Next refresh re-reserves this exact signature
          // at its dense cost before attempting the legacy dense upload.
          if(page.indexedDense)densePlans.set(page.key,{signature:page.signature,indexedBytes:0});
          retry.fail(page.key,now,error);
          // Never render stale geometry if a placement changed but upload failed.
          break;
        }
      }
      pendingPages=desired.reduce((n,page)=>{
        const entry=resident.get(page.key);
        return n+(entry?.signature===page.signature?0:1);
      },0);
      return changed;
    },
    draw({atPos,atColor,atUv,atMat,captureWitness=false}){
      for(const loc of [atPos,atColor,atUv,atMat])
        if(!Number.isInteger(loc)||loc<0)throw Error('Missing Pack 5 terrain attribute');
      let drawn=0;lastDrawCalls=0;lastDrawWitness=null;const witness=captureWitness?[]:null;
      for(const page of desired){
        const entry=resident.get(page.key);
        if(!entry||entry.signature!==page.signature)continue;
        if(entry.index){
          if(entry.indexedDense){
            const array=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
            const elements=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);
            try{drawPackedOpaqueTerrain(gl,entry,{atPos,atColor,atUv,atMat});}
            finally{
              gl.bindBuffer(gl.ARRAY_BUFFER,array);
              gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
            }
          }else drawPackedOpaqueTerrain(gl,entry,{atPos,atColor,atUv,atMat});
        }else{
          gl.bindBuffer(gl.ARRAY_BUFFER,entry.buffer);
          gl.vertexAttribPointer(atPos,3,gl.FLOAT,false,36,0);
          gl.vertexAttribPointer(atColor,3,gl.FLOAT,false,36,12);
          gl.vertexAttribPointer(atUv,2,gl.FLOAT,false,36,24);
          gl.vertexAttribPointer(atMat,1,gl.FLOAT,false,36,32);
          gl.drawArrays(gl.TRIANGLES,0,entry.count);
        }
        drawn+=entry.count;lastDrawCalls++;if(witness)for(const row of page.items)witness.push(rowKey(row));
      }
      if(witness)lastDrawWitness=witness;return drawn;
    },
    drawWitness(){return lastDrawWitness?[...lastDrawWitness]:null;},
    invalidate(){
      // Lost WebGL contexts invalidate the old buffers; don't deleteBuffer.
      resident=new Map();desired=[];pendingPages=0;lastDrawCalls=0;lastDrawWitness=null;
      retry.clear();partitionMeshes.clear();densePlans.clear();lastError='';
    },
    dispose(){
      for(const entry of resident.values())discard(entry);
      api.invalidate();
    }
  };
  return Object.freeze(api);
}
