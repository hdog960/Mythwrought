import {openNorthControl}from'./src/builder-assets/scout2-north.mjs'
import {adaptSeatedPack5Descriptor} from './src/pack5-integration/seated-stock-descriptor.mjs'
import {resolvePack5BuilderAsset as quarryAsset} from './src/pack5-integration/catalog.mjs'
import {originalModuleStaticPlacements,isOriginalModuleBlueprint} from './src/civilization/settlement-materializer.mjs'
import {originalModulePlacement} from './src/civilization/original-module-placement-contract.mjs'
import {originalGatehouseDoors} from './src/civilization/original-gatehouse-gate.mjs'
import {decide} from './eligibility.mjs'
import {isSettlementSizeEligible} from './src/civilization/settlement-catalog-offer.mjs'
import {sourceLocalProfile} from './src/civilization/combined-source-local-registry.mjs'
import {originalInstitutionPlacement} from './src/civilization/original-institution.mjs'
import{collides,BODY_RADIUS}from'./src/voxel.mjs';import{placeHouse}from'./src/civilization/hearth-materializer.mjs';import{sourceLocalFixtureMount}from'./src/civilization/combined-source-local-registry.mjs';import{pack2WorldVertices,pack2RayHit,pack2ShapeOf,pack2BodyIntersects}from'./src/pack2-integration.mjs';
import{raycastShapes}from'./src/voxel-shape-interactions.mjs';import{CHUNK_SIZE}from'./src/voxel.mjs';import{runtimeSectionForY}from'./src/world-height.mjs';
import fs from'node:fs';import assert from'node:assert/strict';import{createHash}from'node:crypto';import{FourRegionWorld,fourRegionProfile,restoreFourRegionWorld}from'./src/manual-biomes/profile-world.mjs';import{saveWorldSafe,saveFingerprint}from'./src/persistence.mjs';import{villagePlacementSaveKeys}from'./src/civilization/placement-save-repair.mjs';import{prepareManual14Expansion,manual14ExpandedKeys,openManual14ExpandedStore}from'./src/builder-assets/manual14-expanded-store.mjs';import{resolveOriginalManual14Construction}from'./src/civilization/manual14-expanded-world.mjs';import{fingerprintManual14Rows}from'./src/builder-assets/manual14-expanded-documents.mjs';import{openManual14ConstructionWorldStorage}from'./src/civilization/manual14-construction-world-storage.mjs';import{mountSettlementConstruction}from'./src/civilization/settlement-materializer.mjs';import{loadPack2LiveWorld,savePack2LiveWorldWithRebuild,readPack2SaveGeneration}from'./src/pack2-world.mjs';import{createPack3LiveBridge}from'./src/builder-assets/pack3-live.mjs';import{resolveHearthCell}from'./src/civilization/hearth-materializer.mjs';import{fittedBearingRuntime as fit}from'./src/civilization/fitted-bearing-runtime.mjs';import{meshManual14Chunk,manual14ChunkKey}from'./src/builder-assets/manual14-mesh.mjs';import{BLOCK}from'./src/voxel.mjs';
import {placeVillageTrade} from './src/civilization/trade-materializer.mjs'
const id=process.argv[2],mode=process.argv[3]||'warm',dir=id.replaceAll(':','_'),artifact='s4/results/'+dir,
j=f=>JSON.parse(fs.readFileSync(f)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),eq=assert.deepStrictEqual,
p=fit.sourceProfiles.find(x=>x.canonicalId===id),fp=p,{bp,b,before:c0,after:contract,rows:placements}=j('s4/input/'+dir+'.json'),
seed=1417612859,scope={seed,generator:'mythwrought-world-ascension-v120'},origin=j(artifact+".json").source.origin,to=a=>a.map((v,i)=>v+origin[i])
eq([hash(b),hash(c0),hash(bp),hash(contract),hash(placements)],[p.compiled?.payload??p.previous,p.oldContract,p.sourceVersion,p.placementContractSha256,p.stockRowsSha256])
const {localBearings,...prior}=bp;eq({...prior,voxels:prior.voxels.slice(0,-45)},b)
const meta=j('s4/meta/'+dir+'.json'),control=decide(meta.e)
eq([meta.id,meta.payload,meta.version,meta.e.settlements,meta.e.placement,meta.e.size,meta.e.biome],[id,p.compiled?.payload??p.previous,p.previous,[],null,b.size,b.biome])
eq(control.controlOnly,p.classification)
assert(isSettlementSizeEligible(p.classification,b.size))
eq(sourceLocalProfile({canonicalId:id,sourceVersion:p.sourceVersion}).site,p.classification)
const catalog={get:id=>id===p.canonicalId?{canonicalId:id,sourceVersion:p.sourceVersion,placement:contract,settlements:[fp.classification]}:null,loadBlueprint:async(k,o)=>{eq([k,o.version,o.settlement],[id,p.sourceVersion,p.classification]);return structuredClone(bp)}},resolveSource=s=>resolveOriginalManual14Construction(catalog,s),source={canonicalId:p.canonicalId,sourceVersion:p.sourceVersion,recipeSha256:fp.profileSha256,origin,turns:0,count:p.manualRows},resolved=await resolveSource(source);source.rowsSha256=await fingerprintManual14Rows(resolved.rows,source);const memory=(rows=[])=>{const m=new Map(rows);return{get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(String(k))??null,setItem:(k,v)=>m.set(String(k),String(v)),removeItem:k=>m.delete(String(k)),snapshot:()=>[...m].sort((a,b)=>a[0].localeCompare(b[0]))}};let storage=memory();const keys=manual14ExpandedKeys(seed),profileKeys=villagePlacementSaveKeys(seed,{includePack3:true}).profile,profileRaw=JSON.stringify(fourRegionProfile(seed,scope.generator));for(const k of profileKeys)storage.setItem(k,JSON.stringify({version:1,raw:profileRaw,checksum:saveFingerprint(profileRaw)}));const opts={...scope,resolveSource,hasWriteAuthority:()=>true},exp=await prepareManual14Expansion(storage,opts);for(const[k,v]of Object.entries(exp.staged))storage.setItem(exp.keys[k],v);async function reopen(st){const store=await openManual14ExpandedStore(st,opts);assert(store.writable&&store.state==='current');const port=openManual14ConstructionWorldStorage(st,{...scope,constructionFence:st.getItem(keys.fence),manual14(){const{primary,previousGood}=store.currentImages();return[primary,previousGood]},hasWriteAuthority:()=>true}),raw=st.getItem(villagePlacementSaveKeys(seed,{includePack3:true}).base[0]),base=raw?restoreFourRegionWorld(JSON.parse(raw),fourRegionProfile(seed,scope.generator)):new FourRegionWorld(seed,fourRegionProfile(seed,scope.generator)),{world,recovered}=loadPack2LiveWorld(port,base);assert(!recovered);return{store,port,base,world};}const save=({port,world})=>{const z=savePack2LiveWorldWithRebuild(port,world,()=>{},{expectedGeneration:readPack2SaveGeneration(port,seed)});assert(z.ok,z.reason)};const plan={canonicalId:id,sourceVersion:p.sourceVersion,turns:0,origin,foundation:[],foundationCells:0,entrances:contract.entrances.map(e=>({...e,at:to(e.at)}))};
import {composeTerrainMesh,prepareOwnedUpperSource,combineTerrainVertices} from './src/terrain-mesh-composition.mjs'
import {meshChunk} from './src/voxel.mjs'
import {composeIndexedTransparentStream} from './src/indexed-transparent-stream.mjs'
import {pack2WaterSectionVertices} from './src/pack2-integration.mjs'
import {runtimeMeshKey} from './src/world-height.mjs'
import {validateUpperSectionGeometry} from './src/world-height-budget.mjs'
const packet=j(artifact+'.packet'),saved=j(artifact+'.json')
eq(saved.source,source);eq(hash(packet.saved),saved.saved)
storage=memory(packet.saved)
const x=await reopen(storage),w=x.world;await openNorthControl(w,bp,contract,origin);const pack3Bridge=createPack3LiveBridge(w,x.port)
assert(!pack3Bridge.blocked)
const session=mountSettlementConstruction(w,x.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:x.store,pack3Bridge})
session.validateUpperFurnishings()
const entries=placements.map(r=>({...r,at:to(r.at)})),roof=w.pack3Runtime,sectionKeys=new Set()
let tiles=0
for(const r of entries){
 const [i,h,k]=r.at
 sectionKeys.add([i>>4,k>>4,runtimeSectionForY(h)].join())
 if(r.asset.startsWith('pack3:')){
 const cell=roof.get(r.at)
 eq(cell.asset,r.asset);eq(cell.yaw,typeof r.orientation==='string'?['north','east','south','west'].indexOf(r.orientation):r.orientation??0)
 eq(roof.readShape(...r.at).boxes.length>0,true)
 tiles++
 }
}
eq(tiles,roof.size())
const sections=[]
for(const key of sectionKeys){
 const [cx,cz,h]=key.split(',').map(Number),rk=runtimeMeshKey(cx,cz,h)
 const idx=roof.chunkNeedsIndex(cx,cz,h)
 let original=meshChunk(w,cx,cz,h)
 const f=meshManual14Chunk(session.manual14.layer,cx,cz,h,{beforeUpperOpaque(count){if(!idx)original=prepareOwnedUpperSource(original,count,{allowExpandedCpuScratch:h>0})}})
 const u=h>0?w.pack5Layer.upperSection(rk):null
 const {vertices,indices,roofInstances,indexedRoofSelectors,styledOpaque}=composeTerrainMesh(original,roof,f.opaque,u?.dense??null,cx,cz,h,f.packedOpaque,f.indexedOpaque,{reuseSurfaceSource:true,retainedTransparent:f.indexedTransparent??f.transparent})
 let bytes
 if(h>0||roofInstances){
 const water=pack2WaterSectionVertices(w,cx,cz,h)
 const combined=idx&&roofInstances&&(f.packedOpaque||f.indexedOpaque)?water:f.indexedTransparent?composeIndexedTransparentStream(water,f.indexedTransparent):combineTerrainVertices(water,f.transparent)
 bytes=validateUpperSectionGeometry(vertices,combined,indices,f.packedOpaque,roofInstances,indexedRoofSelectors,styledOpaque,undefined,rk,u?.brickRoof)
 }
 sections.push({key,bytes,vertices:vertices.length,indices:indices?.length,instances:!!roofInstances})
}
eq(storage.snapshot(),packet.saved)
fs.writeFileSync('audit/'+dir+'.sections',JSON.stringify({id,source,tiles,sections}))
console.log(id,tiles,sections.length)
import {BODY_HEIGHT} from './src/voxel.mjs'
const shop=!!bp.voxels,Y=shop?2:1,dx=shop?.6:.5,full=new Set(),atRows=new Map(placements.map(v=>[v.at.join(),v]))
for(const s of p.sites)if(s.pairedAt)atRows.set(s.pairedAt.join(),s.stock)
const occupied=(i,k)=>atRows.has([i,Y,k].join())||atRows.has([i,Y+1,k].join())
const panels=new Set(shop?contract.entrances.map(({at:[i,h,k]})=>[i,k].join()):[])
for(const r of placements){
 const [i,h,k]=r.at
 if(h!==Y-1||r.role!=='floor'||occupied(i,k))continue
 const cell=to(r.at)
 eq(r.asset,'pack2:013')
 const slab=w.getPack2State(...cell)
 eq(slab.id,resolveHearthCell(r).numericId)
 eq(pack2ShapeOf(slab.id,slab).boxes,[[0,0,0,1,1,1]])
 for(const dy of [1,2]){
 const pos=[cell[0],cell[1]+dy,cell[2]]
 if(panels.has([i,k].join())){
 const st=w.getPack2State(...pos)
 eq(st.id,67);assert(st.open)
 assert(pack2ShapeOf(st.id,st).boxes.every(b=>b[3]<dx-BODY_RADIUS))
 }else eq(w.get(...pos),0)
 assert(!session.manual14.layer.get(pos)&&!w.pack5Layer.cell(pos)&&!roof.get(pos))
 }
 full.add([i,k].join())
}
assert(dx-BODY_RADIUS>0&&dx+BODY_RADIUS<1&&BODY_RADIUS<.5&&BODY_HEIGHT<2)
const [I,H,K]=contract.entrances[0].at
eq(H,Y)
const queue=[[I,K]],via=new Map([[[I,K].join(),null]])
assert(full.has(queue[0].join()))
for(const [i,k]of queue){
 for(const [u,v]of [[0,1],[1,0],[0,-1],[-1,0]]){
 const dest=[i+u,k+v],key=dest.join()
 if(!full.has(key)||via.has(key)||(u&&(panels.has([i,k].join())||panels.has(key))))continue
 via.set(key,[i,k]);queue.push(dest)
 }
}
const targets=[...saved.cold.routes,...full.values()].map(p=>Array.isArray(p)?p:p.split(',').map(Number))
for(const p of targets)assert(via.has(p.join()),'unreachable '+p)
const edges=new Set(),paths=[]
let samples=0,turns=0
for(const dst of targets){
 let t=dst,axis=null,chain=[t]
 while(via.get(t.join())){
 const prev=via.get(t.join()),nextAxis=prev[0]===t[0]?2:0
 if(axis!==null&&axis!==nextAxis){turns++;chain.push(t)}
 axis=nextAxis
 if(!edges.has(t.join())){
 edges.add(t.join())
 for(let k=0;k<=16;k++){
 const [ax,ay,az]=to([t[0]+dx+(prev[0]-t[0])*k/16,Y,t[1]+.5+(prev[1]-t[1])*k/16])
 assert(!collides(w,ax,ay,az)&&collides(w,ax,ay-.025,az))
 samples++
 }
 }
 t=prev
 }
 if(paths.length<saved.cold.routes.length)paths.push([t,...chain.reverse()])
}
assert(turns>0)
console.log({turns,edges:edges.size,targets:targets.length,samples})
fs.writeFileSync('audit/'+dir+'.turns',JSON.stringify({id,radius:BODY_RADIUS,height:BODY_HEIGHT,dx,dz:.5,Y,start:[I,K],full:full.size,continuousReach:via.size,targets:targets.length,edges:edges.size,samples,turns,paths,treeHash:hash([...via])}))
import {pack2AuthoredMesh} from './src/pack2-integration.mjs'
const doors=[]
function contact(a,b){
 const spans=[0,1,2].map(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i]))
 return Math.min(...spans)>-1e-8&&spans.filter(x=>x>1e-8).length>=2
}
for(const h of p.profile.hingePair??[p.profile.doorHinge]){
 const originCell=to(h.at),sill=to(h.sill.at)
 const floor=w.getPack2State(...sill)
 eq(h.sill.asset,'pack2:013')
 eq(floor.id,resolveHearthCell(h.sill).numericId)
 eq(pack2ShapeOf(floor.id,floor).boxes,[[0,0,0,1,1,1]])
 assert(contact([0,-1,0,1,0,1],h.parts[0]))
 assert(fit.reserved(w,...sill))
 for(const open of [true,false,true]){
  const graph=[[0,-1,0,1,0,1]],evidence=[]
  for(const dy of [0,1]){
   const cell=originCell.map((v,i)=>i===1?v+dy:v)
   const prev=w.getPack2State(...cell)
   assert(fit.hingeAt(w,...cell)&&!w.set(...cell,0))
   if(prev.open!==open)assert(w.updatePack2State(...cell,{...prev,open}))
   const st=w.getPack2State(...cell),shape=pack2ShapeOf(st.id,st),mesh=pack2AuthoredMesh(st.id,st)
   eq(st.open,open);eq(st.id,67);eq(st.rotation,0)
   eq(shape.parts.map(a=>a.box),shape.boxes)
   const q=fit.pack2Parts(st,cell).map(t=>t.box)
   eq(q,h.parts)
   const verts=pack2WorldVertices(67,st,cell)
   const faces=[]
   for(let n=0;n<mesh.positions.length;n+=12){
    const vs=Array.from(mesh.positions.slice(n,n+12)),coord=i=>vs.filter((v,k)=>k%3===i)
    const bounds=[0,1,2].map(i=>[Math.min(...coord(i)),Math.max(...coord(i))])
    if(Math.abs(bounds[0][0]-.07)<1e-6&&Math.abs(bounds[0][1]-.07)<1e-6)faces.push([.07,bounds[1][0],bounds[2][0],.07,bounds[1][1],bounds[2][1]])
   }
   assert(q.length===1&&shape.boxes.some(b=>contact(q[0],b)))
   assert(faces.some(face=>contact(q[0],face)),'hinge must touch stock leaf face')
   for(const b of q){
    const c=b.slice(0,3).map((v,i)=>cell[i]+(v+b[i+3])/2)
    assert(pack2BodyIntersects(67,st,cell,{x:c[0],z:c[2],feet:c[1]-.0001,radius:.0001,height:.0002}))
    let ray
    for(const axis of [0,2])for(const sign of [-1,1])for(const f of [.1,.5,.9]){
     const eye=cell.map((t,k)=>t+b[k]+f*(b[k+3]-b[k])),dir=[0,0,0]
     eye[axis]=cell[axis]+b[axis+(sign<0?3:0)]-.003*sign
     dir[axis]=sign
     const hit=pack2RayHit(67,st,eye,dir,cell,.006),original=pack2RayHit(67,{...st},eye,dir,cell,.006)
     if(hit&&Math.abs(hit.distance-.003)<1e-6&&!original)ray={eye,dir,distance:hit.distance}
    }
    assert(ray,'hinge has no distinct selection ray '+JSON.stringify([open,shape.boxes,q]))
    faces.push(ray)
   }
   assert(verts.length===mesh.indices.length*9+q.length*36*9)
   graph.push(...shape.boxes.concat(q).map(b=>b.map((v,i)=>i%3===1?v+dy:v)))
   evidence.push({cell,stock:shape.boxes,hinge:q,mesh:hash([...verts]),faces})
  }
  const reached=new Set([0])
  for(const i of reached)for(let j=0;j<graph.length;j++)if(contact(graph[i],graph[j]))reached.add(j)
  eq(reached.size,graph.length)
  eq(!collides(w,originCell[0]+.6,originCell[1],originCell[2]+.5),open)
  doors.push({sill,open,evidence,rooted:reached.size-1})
 }
}
fs.writeFileSync('audit/'+dir+'.doors',JSON.stringify(doors))
import {pack5TerrainVertices,PACK5_GPU_MAX_PAGES as maxPages,PACK5_GPU_PAGE_BYTES as cap,PACK5_GPU_PAGE_INSTANCES as per,PACK5_GPU_RESIDENT_BYTES as maxBytes,PACK5_DRAW_INSTANCE_BUDGET as maxCount} from './src/pack5-integration/terrain-buffer.mjs'
const groups=new Map(),sizes={},all=w.pack5Layer.list()
let bytes=0,billed=0,pages=0,maxMesh=0,drift=0
for(const r of all){
 const {anchor:a,symbolicId:id,variant:v,rotation:o}=r, k=[Math.floor(a[0]/12),Math.floor(a[1]/8),Math.floor(a[2]/12)].join()
 const m=w.pack5Layer.meshAt(a),data=pack5TerrainVertices(m),n=data.byteLength
 const asset=quarryAsset(id,v),charge=(sizes[v]??=asset.mesh(asset.descriptor,{rotation:o}).indices.length*36)+w.pack5Layer.fittedExtraBytes(r)
 if(charge!==n)drift++
 maxMesh=Math.max(maxMesh,n)
 assert(n<=cap)
 bytes+=n;billed+=charge
 if(!groups.has(k))groups.set(k,[])
 groups.get(k).push({a,n,charge})
}
for(const list of groups.values()){
 let size=0,count=0
 for(const {a,n,charge} of list.sort(({a:x},{a:y})=>x[0]-y[0]||x[1]-y[1]||x[2]-y[2])){
 if(size+charge>cap||count===per){size=0;count=0}
 if(!count++)pages++
 size+=charge
 }
}
assert.equal(all.length,placements.filter(v=>v.asset.startsWith('pack5:')).length)
const cpu={individualMeshes:all.length,maxCount,maxMesh,perPage:cap,bytes,billed,maxBytes,pages,maxPages,drift,sizes}
fs.writeFileSync('audit/'+dir+'.budget',JSON.stringify(cpu))
assert(cpu.drift===0&&cpu.bytes===cpu.billed&&cpu.pages<=maxPages&&cpu.bytes<=maxBytes&&cpu.individualMeshes<=maxCount);console.log(cpu)
