import {physicalRegionAt,runtimeMeshKey,runtimeSectionBounds,runtimeSectionForY,UPPER_SECTION_COUNT,upperOccupancy} from '../world-height.mjs';
import {UPPER_SECTION_BYTES,UPPER_RESIDENT_BYTES,UPPER_STAGE_BYTES,terrainGpuChunkBytes,upperGpuStats,validateUpperSectionGeometry} from '../world-height-budget.mjs';
import {GpuUploadRetry,uploadPackedOpaqueTerrain} from '../gpu-recovery.mjs';
import {pack3RoofInstanceBytes} from '../builder-assets/pack3-roof-instancing.mjs';
import {deleteExactBrickRoof} from '../pack5-integration/exact-brick-roof-gpu.mjs';
import {deletePack3RoofInstances} from '../builder-assets/pack3-roof-instance-gpu.mjs';
import {veilreachProductionVP} from './native-volume-appearance.mjs';
import {veilreachSideFrustum,veilreachOutsideSideFrustum,veilreachUploadedBounds} from './native-volume-frustum.mjs';
import {raycast} from '../voxel.mjs';

// Exact visual buffers share the original upper GPU byte ceiling with the
// physics stream, whose 25 / 8 owner and per-section limits still apply.
const range=4, radius=80, warmRadius=48;
const stride=28;
const axisDistance=(v,min,max)=>Math.max(min-v,0,v-max);
const viewColumns=27, viewRows=17, viewSamples=viewColumns*viewRows;

function bounds(cx,cz,section,last=section){
  return [cx*16-1,runtimeSectionBounds(section).minY-1,cz*16-1,
    cx*16+17,runtimeSectionBounds(last).maxY+2,cz*16+17];
}

function viewRank(camera,planes,padded,box){
  if(!box)return Infinity;
  const distance=Math.hypot(...camera.eye.map((value,i)=>axisDistance(value,box[i],box[i+3])));
  if(distance>radius)return Infinity;
  if(!veilreachOutsideSideFrustum(planes,box))return distance;
  if(distance<=warmRadius||!veilreachOutsideSideFrustum(padded,box))return radius+distance;
  return Infinity;
}

// Admit the actual surfaces across the view before filling surrounding
// geometry. A staggered sample order covers all parts of the viewport early.
// This affects order only. A surface between samples is still eligible.
function* survey(world,player,camera){
  const {eye,forward,right,up,aspect,tan}=camera;
  const cx=Math.floor(player.x/16),cz=Math.floor(player.z/16),section=runtimeSectionForY(player.feet);
  const minY=runtimeSectionBounds(Math.max(1,section-range)).minY;
  for(let i=0;i<viewSamples;i++){
    const sample=(Math.floor(viewSamples/2)+i*97)%viewSamples;
    const u=(2*(sample%viewColumns)+1)/viewColumns-1;
    const v=(2*Math.floor(sample/viewColumns)+1)/viewRows-1;
    const vector=forward.map((value,j)=>value+tan*(u*aspect*right[j]+v*up[j]));
    const toFloor=vector[1]<0?(eye[1]-minY)*Math.hypot(...vector)/-vector[1]:radius;
    const hit=raycast(world,eye,vector,Math.min(radius,Math.max(0,toFloor)));
    const owner=hit&&physicalRegionAt(...hit.hit);
    if(owner?.kind==='upper'&&Math.max(Math.abs(owner.cx-cx),Math.abs(owner.cz-cz),Math.abs(owner.section+1-section))<=range){
      yield {key:owner.key,x:owner.cx,z:owner.cz,section:owner.section+1,rank:hit.distance-radius};
    }else yield null;
  }
}

// Reuse vertices within each native triangle pair. Float positions, UVs,
// materials and the triangle order are kept. Normalized RGB is the same
// representation already used by the former visual atlas.
function* pack(vertices,sourceBytes){
  const count=vertices.length/9;
  const packed=new ArrayBuffer(count*stride);
  const floats=new Float32Array(packed), colors=new Uint8ClampedArray(packed);
  const indices=new Uint16Array(count);
  let unique=0;
  function equal(a,b){
    for(let i=0;i<9;i++)if(vertices[a*9+i]!==vertices[b*9+i])return false;
    return true;
  }
  for(let vertex=0;vertex<count;vertex++){
    if(vertex%768===0)yield sourceBytes*2;
    const pair=vertex-vertex%6;
    let match=pair;
    while(match<vertex&&!equal(match,vertex))match++;
    if(match<vertex){indices[vertex]=indices[match];continue;}
    const i=vertex*9, j=unique*(stride/4), byte=unique*stride;
    floats[j]=vertices[i];
    floats[j+1]=vertices[i+1];
    floats[j+2]=vertices[i+2];
    floats[j+3]=vertices[i+6];
    floats[j+4]=vertices[i+7];
    floats[j+5]=vertices[i+8];
    for(let color=0;color<3;color++)colors[byte+24+color]=Math.round(vertices[i+3+color]*255);
    indices[vertex]=unique++;
  }
  return {vertices:new Uint8Array(packed,0,unique*stride),indices,count,bounds:veilreachUploadedBounds(vertices)};
}

export function createVeilreachNearbyTerrain(gl,{uploadInstancedRoof,uploadBrickRoof}={}){
  const entries=new Map(), empty=new Set(), retry=new GpuUploadRetry();
  const tooLarge=new Map(), witnessed=new Map();
  let bytes=0, available=0, job=null, source=null, focus='', desired=[], ranks=new Map(), probes=[], failures=0,
    lastFailure=null,peakBytes=0,peakCombinedBytes=0,look=null,needPlan=false,revision=0;

  function remove(key){
    const entry=entries.get(key);
    if(!entry)return;
    if(!gl.isContextLost()){
      for(const part of [entry.opaque,entry.packedOpaque,entry.water]){
        if(part?.buffer)gl.deleteBuffer(part.buffer);
        if(part?.index)gl.deleteBuffer(part.index);
      }
      if(entry.instancedRoof)deletePack3RoofInstances(gl,entry.instancedRoof);
      if(entry.brickRoof)deleteExactBrickRoof(gl,entry.brickRoof);
    }
    entries.delete(key);bytes-=entry.bytes;revision++;
  }
  function cancel(){
    job?.work.return();
    job=null;
  }
  function clear(){
    for(const key of entries.keys())remove(key);
    cancel();empty.clear();tooLarge.clear();witnessed.clear();retry.clear();focus='';ranks.clear();desired=[];probes=[];
    look=null;needPlan=false;
    source=null;
  }
  function invalidate(keys){
    for(const key of keys){
      remove(key);empty.delete(key);tooLarge.delete(key);retry.success(key);
      if(job?.key===key)cancel();
    }
    needPlan=true;
  }
  function plan(world,player,camera){
    const cx=Math.floor(player.x/16),cz=Math.floor(player.z/16);
    const section=runtimeSectionForY(player.feet)??0;
    const min=Math.max(1,section-range),max=Math.min(UPPER_SECTION_COUNT,section+range);
    const planes=veilreachSideFrustum(veilreachProductionVP(camera));
    const padded=veilreachSideFrustum(veilreachProductionVP({...camera,tan:camera.tan*1.18}));
    const sky=world.base??world;
    desired=[];probes=[];
    for(let x=cx-range;x<=cx+range;x++){
      for(let z=cz-range;z<=cz+range;z++){
        const rank=viewRank(camera,planes,padded,bounds(x,z,min,max));
        if(!Number.isFinite(rank))continue;
        const mask=sky.skyIslandSectionMask(x,z,true);
        if(mask===undefined){
          probes.push({x,z,rank});
          continue;
        }
        for(let y=min;y<=max;y++){
          const key=runtimeMeshKey(x,z,y);
          if(!(mask&1<<(y-1))&&!upperOccupancy(world,key,{natural:false}))continue;
          const rank=viewRank(camera,planes,padded,bounds(x,z,y));
          if(Number.isFinite(rank))desired.push({key,x,z,section:y,rank});
        }
      }
    }
    for(const item of desired)if(witnessed.has(item.key))item.rank=witnessed.get(item.key).rank;
    for(const item of witnessed.values())if(!desired.some(v=>v.key===item.key))desired.push(item);
    desired.sort((a,b)=>a.rank-b.rank);
    probes.sort((a,b)=>a.rank-b.rank);
    ranks=new Map(desired.map(item=>[item.key,item.rank]));
    for(const [key,entry] of entries){
      if(Math.max(Math.abs(entry.x-cx),Math.abs(entry.z-cz),Math.abs(entry.section-section))>range)remove(key);
      else if(entry.opaque?.bounds||entry.packedOpaque?.bounds||entry.instancedRoof?.bounds||entry.brickRoof?.bounds){
        const rank=Math.min(viewRank(camera,planes,padded,entry.opaque?.bounds),
          viewRank(camera,planes,padded,entry.packedOpaque?.bounds),viewRank(camera,planes,padded,entry.instancedRoof?.bounds),viewRank(camera,planes,padded,entry.brickRoof?.bounds));
        if(ranks.has(key)&&!witnessed.has(key))ranks.set(key,Number.isFinite(rank)?rank:radius*2);
      }
    }
    for(const key of empty)if(!ranks.has(key))empty.delete(key);
    for(const key of tooLarge.keys())if(!ranks.has(key))tooLarge.delete(key);
    retry.keepOnly(ranks.keys());
    if(job&&!ranks.has(job.key))cancel();
    revision++;
  }
  function prepare(item,mesh){
    return (function*(){
      const {vertices,indices,water,packedOpaque,roofInstances,indexedRoofSelectors,brickRoof}=yield*mesh(item.x,item.z,item.section);
      // Island repacking stores colours as bytes; exact indexed Manual 1/4 transparency stays on the stock owner.
      if(!(water instanceof Float32Array))throw Error('Nearby terrain cannot carry an indexed transparent stream');
      const packedBytes=packedOpaque?packedOpaque.vertices.byteLength+packedOpaque.indices.byteLength:0;
      const instanceBytes=roofInstances?pack3RoofInstanceBytes(roofInstances,indexedRoofSelectors)+indices.byteLength:0;
      const originalBytes=(roofInstances||brickRoof)?validateUpperSectionGeometry(vertices,water,indices,packedOpaque,roofInstances,indexedRoofSelectors,undefined,undefined,item.key,brickRoof):
        vertices.byteLength+water.byteLength+(indices?.byteLength??0)+packedBytes;
      if(originalBytes>UPPER_SECTION_BYTES)throw Error('Nearby terrain section exceeds the original mesh budget');
      const opaque=indices?{vertices,indices,count:indices.length,bounds:veilreachUploadedBounds(vertices),exact:true}:
        yield*pack(vertices,originalBytes);
      const transparent=yield*pack(water,originalBytes);
      const size=opaque.vertices.byteLength+opaque.indices.byteLength+transparent.vertices.byteLength+transparent.indices.byteLength+packedBytes+instanceBytes+(brickRoof?.geometryBytes??0);
      if(originalBytes*2>UPPER_STAGE_BYTES||size>UPPER_SECTION_BYTES)
        throw Error('Nearby terrain staging exceeds the renderer budget');
      return {opaque,transparent,packedOpaque,roofInstances,indexedRoofSelectors,brickRoof,size};
    })();
  }
  function upload(cpu){
    if(!cpu.count)return null;
    const buffer=gl.createBuffer(),index=gl.createBuffer();
    try{
      if(!buffer||!index)throw Error('Nearby terrain GPU allocation failed');
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,cpu.vertices,gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,cpu.indices,gl.STATIC_DRAW);
      if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Nearby terrain GPU upload failed');
      return {buffer,index,count:cpu.count,bounds:cpu.bounds,exact:cpu.exact};
    }catch(error){
      if(buffer)gl.deleteBuffer(buffer);
      if(index)gl.deleteBuffer(index);
      throw error;
    }
  }
  function retirement(key,size){
    if(bytes+size<=available)return [];
    const rank=ranks.get(key);
    const retired=[];
    let projected=bytes+size;
    const candidates=[...entries].filter(([id])=>(ranks.get(id)??Infinity)>rank)
      .sort((a,b)=>(ranks.get(b[0])??Infinity)-(ranks.get(a[0])??Infinity));
    for(const [id,entry] of candidates){
      retired.push(id);projected-=entry.bytes;
      if(projected<=available)break;
    }
    return projected<=available?retired:null;
  }
  function register(key,entry){
    entries.set(key,entry);
    bytes+=entry.bytes;revision++;
    peakBytes=Math.max(peakBytes,bytes);
    peakCombinedBytes=Math.max(peakCombinedBytes,UPPER_RESIDENT_BYTES-available+bytes);
  }
  function canQueue(item){
    const blocked=tooLarge.get(item.key);
    if(!blocked)return true;
    if(blocked.revision===revision)return false;
    if(retirement(item.key,blocked.size))return true;
    blocked.revision=revision;
    return false;
  }
  function sampleView(deadline){
    if(!look)return;
    let changed=false;
    do{
      const {value,done}=look.next();
      if(done){look=null;break;}
      if(!value)continue;
      const current=witnessed.get(value.key);
      if(!current||value.rank<current.rank){
        witnessed.set(value.key,value);
        ranks.set(value.key,value.rank);
        changed=true;
      }
    }while(performance.now()<deadline);
    if(changed){
      const queue=new Map(desired.map(item=>[item.key,item]));
      for(const [key,item] of witnessed)queue.set(key,item);
      desired=[...queue.values()].sort((a,b)=>a.rank-b.rank);
      revision++;
    }
  }
  function buildNext(deadline){
    const item=job;
    try{
      let part;
      do{part=item.work.next();}while(!part.done&&performance.now()<deadline);
      if(!part.done){item.stagedBytes=part.value;return false;}
      job=null;
      const {opaque,transparent,packedOpaque,roofInstances,indexedRoofSelectors,brickRoof,size}=part.value;
      if(!size){empty.add(item.key);return true;}
      const retired=retirement(item.key,size);
      if(!retired){tooLarge.set(item.key,{size,revision});return true;}
      let solid=null,packed=null,instancedRoof=null,installedBrick=null,water=null;
      try{
        solid=upload(opaque);
        if(packedOpaque){
          packed=uploadPackedOpaqueTerrain(gl,packedOpaque);
          packed.bounds=veilreachUploadedBounds(packedOpaque.vertices,8);
        }
        if(roofInstances)instancedRoof=uploadInstancedRoof(roofInstances,opaque.indices.byteLength,indexedRoofSelectors);
        if(brickRoof)installedBrick=uploadBrickRoof(brickRoof);
        water=upload(transparent);
        for(const key of retired)remove(key);
        register(item.key,{x:item.x,z:item.z,section:item.section,opaque:solid,packedOpaque:packed,instancedRoof,brickRoof:installedBrick,water,bytes:size});
        tooLarge.delete(item.key);retry.success(item.key);
      }catch(error){
        for(const item of [solid,packed,water])if(item){gl.deleteBuffer(item.buffer);gl.deleteBuffer(item.index);}
        if(instancedRoof)deletePack3RoofInstances(gl,instancedRoof);
        if(installedBrick)deleteExactBrickRoof(gl,installedBrick);
        throw error;
      }
    }catch(error){
      cancel();failures++;lastFailure={key:item.key,reason:error.message};
      retry.fail(item.key,performance.now(),error.message);
    }
    return true;
  }
  function step(world,player,camera,chunks,mesh,started){
    if(source!==world){clear();source=world;}
    // The lower world keeps the ordinary draw window. There are no distant
    // island images, even when there is spare budget.
    if(!world.base?.upperSourceProfile||player.feet<32){if(focus)clear();return;}
    const signature=[...camera.eye.map(v=>Math.floor(v/4)),runtimeSectionForY(player.feet),
      ...camera.forward.map(v=>Math.round(v*6)),Math.round(camera.aspect*8)].join(',');
    if(focus!==signature){
      witnessed.clear();look=survey(world,player,camera);
      focus=signature;needPlan=true;
    }
    if(needPlan){plan(world,player,camera);needPlan=false;}
    fit(upperGpuStats(chunks).bytes);
    const elapsed=performance.now()-started;
    if(elapsed>12)return;
    const begin=performance.now(), deadline=begin+Math.min(6,12-elapsed);
    sampleView(begin+1.5);
    if(job&&chunks.has(job.key))cancel();
    for(let completed=0;completed<2;completed++){
      if(!job){
        const now=performance.now();
        const next=desired.find(item=>!chunks.has(item.key)&&!entries.has(item.key)&&!empty.has(item.key)&&
          canQueue(item)&&retry.ready(item.key,now));
        if(probes.length&&(!next||probes[0].rank<next.rank)){
          const {x,z}=probes.shift();
          world.base.skyIslandSectionMask(x,z);
          needPlan=true;
          return;
        }
        if(!next)return;
        job={...next,work:prepare(next,mesh)};
      }
      if(!buildNext(deadline)||performance.now()>=deadline)return;
    }
  }
  function draw(part,attributes){
    if(!part.index)return false;
    const {atPos,atColor,atUv,atMat}=attributes;
    gl.bindBuffer(gl.ARRAY_BUFFER,part.buffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,part.index);
    if(part.exact){
      gl.vertexAttribPointer(atPos,3,gl.FLOAT,false,36,0);
      gl.vertexAttribPointer(atColor,3,gl.FLOAT,false,36,12);
      gl.vertexAttribPointer(atUv,2,gl.FLOAT,false,36,24);
      gl.vertexAttribPointer(atMat,1,gl.FLOAT,false,36,32);
    }else{
      gl.vertexAttribPointer(atPos,3,gl.FLOAT,false,stride,0);
      gl.vertexAttribPointer(atColor,3,gl.UNSIGNED_BYTE,true,stride,24);
      gl.vertexAttribPointer(atUv,2,gl.FLOAT,false,stride,12);
      gl.vertexAttribPointer(atMat,1,gl.FLOAT,false,stride,20);
    }
    gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_SHORT,0);
    return true;
  }
  function retain(key,chunk){
    const size=terrainGpuChunkBytes(chunk);
    if(chunk.section<=0||!size||entries.has(key)||!ranks.has(key))return false;
    const retired=retirement(key,size);
    if(!retired)return false;
    for(const id of retired)remove(id);
    const {x,z,section,buffer,count,indexBuffer,indexCount,packedOpaque,instancedRoof,brickRoof,waterBuffer,waterCount,waterIndexBuffer,waterIndexCount,visualBounds,waterVisualBounds}=chunk;
    register(key,{x,z,section,bytes:size,
      opaque:buffer?{buffer,count:indexBuffer?indexCount:count,index:indexBuffer,exact:Boolean(indexBuffer),bounds:visualBounds}:null,
      packedOpaque,instancedRoof,brickRoof,
      water:waterBuffer?{buffer:waterBuffer,count:waterIndexBuffer?waterIndexCount:waterCount,
        index:waterIndexBuffer,exact:Boolean(waterIndexBuffer),bounds:waterVisualBounds}:null});
    return true;
  }
  function fit(physicalBytes){
    const remaining=UPPER_RESIDENT_BYTES-physicalBytes;
    if(available!==remaining){available=remaining;revision++;}
    if(bytes>available){
      const ranked=[...entries.keys()].sort((a,b)=>(ranks.get(b)??Infinity)-(ranks.get(a)??Infinity));
      for(const key of ranked){
        remove(key);
        if(bytes<=available)break;
      }
    }
    peakCombinedBytes=Math.max(peakCombinedBytes,physicalBytes+bytes);
  }
  function reserveStaging(byteCount){
    if(job&&(job.stagedBytes??0)+byteCount>UPPER_STAGE_BYTES)cancel();
  }
  return {clear,invalidate,step,draw,retain,remove,fit,reserveStaging,entries,
    stats:()=>({bytes,peakBytes,peakCombinedBytes,owners:entries.size,failures,lastFailure}),
    debug:()=>({job:job?.key,probes:probes.length,wanted:desired.map(item=>item.key),blocked:[...tooLarge.keys()],empty:[...empty]})};
}
