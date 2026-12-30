import {yardView} from './desert-view.mjs'
import {fittedBearingRuntime as fit} from './fitted-bearing-runtime.mjs'
import {adaptSeatedPack5Descriptor} from '../pack5-integration/seated-stock-descriptor.mjs'
import {desertOwnerLease} from './desert-owner-lease.mjs'
import {resolvePack5BuilderAsset} from '../pack5-integration/catalog.mjs'
import {PACK5_DRAW_INSTANCE_BUDGET as cap,
 PACK5_GPU_MAX_PAGES as pages,PACK5_GPU_PAGE_BYTES as pageBytes,PACK5_GPU_RESIDENT_BYTES as budget,
 pack5IndexedPartition} from '../pack5-integration/terrain-buffer.mjs'
import {deleteExactBrickRoof,drawExactBrickRoof,uploadExactBrickRoof} from '../pack5-integration/exact-brick-roof-gpu.mjs'

const id='pack5:080',variant='hearth-running-bond'
function template(){
 const {descriptor,mesh}=resolvePack5BuilderAsset(id,variant)
 const art=adaptSeatedPack5Descriptor({symbolicId:id,variant,rotation:0},descriptor,'brick')
 return pack5IndexedPartition(mesh(art,{rotation:0}),{exactWords:true})
}
export function desertStream(gl,world,manualLayer,layer,shader,ordinary,readRevision){
 const owner=fit.desertOwner(world)
 if(!owner||manualLayer?.snapshot()!==owner.view||layer.count()!==owner.cells.length)return ordinary()
 const revision=layer.desertRevision
 if(!Number.isSafeInteger(revision)||layer.seed!==world.seed)throw Error('Wrong Desert layer')
 const cells=owner.cells
 for(const a of cells){
  const r=layer.cell(a)
  if(r?.symbolicId!==id||r.rotation!==0||r.variant!==variant||String(r.anchor)!==String(a)||
    fit.seat(world,a,id)!=='brick'||a[1]>=20)throw Error('Changed Desert brick')
 }
 const {vertices,indices}=template()
 const anchors=new Int32Array(3*cap),bytes=vertices.byteLength+indices.byteLength+anchors.byteLength
 if(bytes>Math.min(pageBytes,budget)||pages<1)throw Error('Desert packet too large')
 let page=null,selected=[],visible=0,drawn=false,uploads=0,total=0,failures=0,witness=null,other=null
 const lease=desertOwnerLease({world,manualLayer,pack5Layer:layer,owner,readOwner:fit.desertOwner,readRevision});
 const current=()=>lease.published()||lease.staged()
 function clear(lost){
  if(page&&!lost)deleteExactBrickRoof(gl,page)
  last=null;page=null;selected=[];drawn=false;witness=null
 }
 let needed=0,last=null
 function refresh(eye,now=Date.now(),camera=null){
  last=null
  if(!Array.isArray(eye)||eye.length!==3||!eye.every(Number.isFinite)||!Number.isFinite(now))throw Error('Invalid Desert view')
  if(other||!current()){
   clear(false)
   other??=ordinary()
   return other.refresh(eye,now)
  }
  const {next,count,visible:inside}=yardView(cells,eye,camera)
  visible=count;needed=inside
  if(!next.length){const had=!!page;clear(false);return had}
  if(page&&next.length===selected.length&&next.every((a,i)=>a===selected[i]))return false
  const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
  next.forEach((a,i)=>{
   anchors.set(a,3*i)
   for(let k=0;k<3;k++){bounds[k]=Math.min(bounds[k],a[k]);bounds[k+3]=Math.max(bounds[k+3],a[k]+1)}
  })
  try{
   if(!page){
    page=uploadExactBrickRoof(gl,shader(),{geometryBytes:bytes,vertexCount:indices.length*next.length,bounds,
     groups:[{vertices,indices,anchors}]})
    total+=bytes
   }else{
    const buffer=page.groups[0].buffers[2],data=anchors.subarray(0,3*next.length)
    const oldBinding=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    try{gl.bufferSubData(gl.ARRAY_BUFFER,0,data)}finally{gl.bindBuffer(gl.ARRAY_BUFFER,oldBinding)}
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Desert anchor upload failed')
    total+=data.byteLength
   }
   page.groups[0].instances=next.length;page.vertexCount=next.length*indices.length;page.bounds=bounds
   selected=next;drawn=false;witness=null;uploads++;return true
  }catch(e){failures++;clear(gl.isContextLost());other=ordinary();return true}
 }
 return Object.freeze({refresh,
  refreshView(camera){
   const {eye,forward,right,up,tan,aspect}=camera
   const key=[...eye,...forward,...right,...up,tan,aspect]
   if(key.length!==14||!key.every(Number.isFinite)||tan<=0||aspect<=0)throw Error('Invalid camera')
   if(current()&&last&&key.every((v,i)=>v===last[i]))return false
   const result=refresh(eye,Date.now(),camera)
   if(!other)last=key
   return result
  },
  stats(){return other?.stats()??{instances:selected.length,bytes:page?.bytes??0,vertices:page?.vertexCount??0,
   pages:Number(!!page),hasBuffer:!!page,pendingPages:0,drawCalls:Number(drawn),visibleCandidates:visible,
   frustumCandidates:needed,frustumOverflow:Math.max(0,needed-cap),frustumCulled:visible-needed,budgetExcluded:needed-selected.length,oversizedInstances:0,maxResidentBytes:budget,maxPages:pages,
   uploads,uploadFailures:failures,totalUploadedBytes:total,maxUploadedPageBytes:uploads?bytes:0,
   brickInstancedAnchors:selected.length,brickInstancedDrawn:drawn,brickInstancedBytes:page?.bytes??0}},
  draw(attrs,terrain,uniforms){
   witness=null;drawn=false
   if(other)return other.draw(attrs,terrain,uniforms)
   if(!page)return 0
   if(!lease.published()||!last){clear(false);return 0}
   drawExactBrickRoof(gl,shader(),page,terrain,uniforms)
   if(attrs.captureWitness){
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Desert draw witness refused')
    witness=selected.map(a=>a.join(',')+'/'+id+'/0/'+variant)
   }
   drawn=true;return page.vertexCount
  },
  drawWitness(){return other?other.drawWitness?.():witness?.slice()??null},
  invalidate(){clear(true);other?.invalidate()},
  dispose(){clear(false);other?.dispose()}
 })
}
