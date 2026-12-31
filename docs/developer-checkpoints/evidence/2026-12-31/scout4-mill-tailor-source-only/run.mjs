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
seed=1417612859,scope={seed,generator:'mythwrought-world-ascension-v120'},origin=JSON.parse(process.env.TEST_ORIGIN||JSON.stringify(({"r3:mill:mountain:small:4":[-5,13,-6],"r2:temple:mountain:small:02":[0,16,0],"r2:temple:snow:medium:02":[0,16,0],"r2:tailor:enchanted-forest:medium:01":[0,16,0],"r2:temple:snow:small:02":[0,16,0]})[id])),to=a=>a.map((v,i)=>v+origin[i])
await fit.ensureSource(p);
eq([hash(b),hash(c0),hash(bp),hash(contract),hash(placements)],[p.compiled?.payload??p.previous,p.oldContract,p.sourceVersion,p.placementContractSha256,p.stockRowsSha256])
const {localBearings,...prior}=bp;eq(prior,b)
const meta=j('s4/meta/'+dir+'.json'),control=decide(meta.e)
eq([meta.id,meta.payload,meta.version,meta.e.settlements,meta.e.placement,meta.e.size,meta.e.biome],[id,p.compiled?.payload??p.previous,p.previous,[],null,b.size,b.biome])
eq(control.controlOnly,p.classification)
assert(isSettlementSizeEligible(p.classification,b.size))
eq(sourceLocalProfile({canonicalId:id,sourceVersion:p.sourceVersion}).site,p.classification)
const catalog={get:id=>id===p.canonicalId?{canonicalId:id,sourceVersion:p.sourceVersion,placement:contract,settlements:[fp.classification]}:null,loadBlueprint:async(k,o)=>{eq([k,o.version,o.settlement],[id,p.sourceVersion,p.classification]);return structuredClone(bp)}},resolveSource=s=>resolveOriginalManual14Construction(catalog,s),source={canonicalId:p.canonicalId,sourceVersion:p.sourceVersion,recipeSha256:fp.profileSha256,origin,turns:0,count:p.manualRows},resolved=await resolveSource(source);source.rowsSha256=await fingerprintManual14Rows(resolved.rows,source);const memory=(rows=[])=>{const m=new Map(rows);return{get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(String(k))??null,setItem:(k,v)=>m.set(String(k),String(v)),removeItem:k=>m.delete(String(k)),snapshot:()=>[...m].sort((a,b)=>a[0].localeCompare(b[0]))}};let storage=memory();const keys=manual14ExpandedKeys(seed),profileKeys=villagePlacementSaveKeys(seed,{includePack3:true}).profile,profileRaw=JSON.stringify(fourRegionProfile(seed,scope.generator));for(const k of profileKeys)storage.setItem(k,JSON.stringify({version:1,raw:profileRaw,checksum:saveFingerprint(profileRaw)}));const opts={...scope,resolveSource,hasWriteAuthority:()=>true},exp=await prepareManual14Expansion(storage,opts);for(const[k,v]of Object.entries(exp.staged))storage.setItem(exp.keys[k],v);async function reopen(st){const store=await openManual14ExpandedStore(st,opts);assert(store.writable&&store.state==='current');const port=openManual14ConstructionWorldStorage(st,{...scope,constructionFence:st.getItem(keys.fence),manual14(){const{primary,previousGood}=store.currentImages();return[primary,previousGood]},hasWriteAuthority:()=>true}),raw=st.getItem(villagePlacementSaveKeys(seed,{includePack3:true}).base[0]),base=raw?restoreFourRegionWorld(JSON.parse(raw),fourRegionProfile(seed,scope.generator)):new FourRegionWorld(seed,fourRegionProfile(seed,scope.generator)),{world,recovered}=loadPack2LiveWorld(port,base);assert(!recovered);return{store,port,base,world};}const save=({port,world})=>{const z=savePack2LiveWorldWithRebuild(port,world,()=>{},{expectedGeneration:readPack2SaveGeneration(port,seed)});assert(z.ok,z.reason)};const plan={canonicalId:id,sourceVersion:p.sourceVersion,turns:0,origin,foundation:[],foundationCells:0,entrances:contract.entrances.map(e=>({...e,at:to(e.at)}))};
let s,before,layers,cleared=[];
if(mode==='warm'){
s=await reopen(storage)

for(const r of placements){const t=to(r.at),n=s.world.get(...t);if(n){assert(t[1]<20&&s.base.get(...t)===n);assert(s.base.set(...t,0));cleared.push([t,n])}}
if(fp.profile.quarryScreen){
 const taken=new Set(placements.map(v=>v.at.join()))
 for(const {at:[x,y,z]} of placements.filter(v=>v.role==='floor')){
 for(const h of [y+1,y+2]){
 if(taken.has([x,h,z].join()))continue
 const t=to([x,h,z]),n=s.world.get(...t)
 if(n){assert(t[1]<20&&s.base.get(...t)===n);assert(s.base.set(...t,0));cleared.push([t,n,'walk'])}
 }
 }
}
if(bp.cells && origin[1]===17){
 const blocked=new Set(placements.map(c=>c.at.join()))
 for(const {at:[i,h,k]} of bp.navigation.filter(v=>v.mode==='walk')){
  for(const y of [h,h+1]){
   const loc=[i,y,k],t=to(loc),n=s.world.get(...t)
   assert(!blocked.has(loc.join()))
   if(n){assert(t[1]<20&&s.base.get(...t)===n);assert(s.base.set(...t,0));cleared.push([t,n,'walk'])}
  }
 }
}
assert(saveWorldSafe(s.port,s.base,{select:false}).ok);save(s);before=storage.snapshot()
for(const r of placements)assert(s.world.get(...to(r.at))===0,'occupied '+r.at)
const prepared=await s.store.prepare({sources:[source],pages:[]})
layers=mountSettlementConstruction(s.world,s.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:s.store,preparedOriginal:prepared})
if(bp.modules){
 assert(isOriginalModuleBlueprint(bp))
 eq(originalModulePlacement(bp,p.sourceVersion,p.biome),contract)
 const staticPlacements=originalModuleStaticPlacements(bp,p.sourceVersion),doors=originalGatehouseDoors(bp,p.sourceVersion)
 eq(doors,[]);eq(staticPlacements.length,p.sourceRows)
 placeHouse(s.world,layers,{staticPlacements,doors},plan,to,[],{})
}else if(p.profile.observatory){
 const actual=originalInstitutionPlacement(bp,p.sourceVersion);eq(actual.placement,contract);assert(!actual.overlay.doors.length)
 placeHouse(s.world,layers,actual.overlay,plan,to,[],{})
}else placeVillageTrade(s.world,layers,bp,{plan,approachFill:[]},to,[])
assert(sourceLocalFixtureMount(s.world,layers.manual14.snapshot()));layers.validateUpperFurnishings();assert(saveWorldSafe(s.port,s.base,{select:false}).ok);save(s)
}
const live=placements.filter(r=>/^(builtin|live):/.test(r.asset)).map(r=>({at:to(r.at),id:{'builtin:stone':BLOCK.STONE,'builtin:wood':BLOCK.WOOD,'builtin:dirt':BLOCK.DIRT,'live:stone':BLOCK.STONE,'live:wood':BLOCK.WOOD,'live:crystal':BLOCK.CRYSTAL,'live:dirt':BLOCK.DIRT,'live:deepstone':BLOCK.DEEPSTONE}[r.asset]})),wood=placements.filter(r=>r.asset.startsWith('pack2:')).map(r=>({at:to(r.at),id:resolveHearthCell(r).numericId})),roof=placements.filter(r=>r.asset.startsWith('pack3:')).map(r=>({asset:r.asset,at:to(r.at)})),pack5=placements.filter(r=>r.asset.startsWith('pack5:')).map(r=>({asset:r.asset,at:to(r.at),variant:resolveHearthCell(r).variant}));
function verify(x,phase,alreadyMounted){let session=alreadyMounted;if(!session){const pack3Bridge=createPack3LiveBridge(x.world,x.port);assert(!pack3Bridge.blocked,phase+' exact '+pack3Bridge.blocked);session=mountSettlementConstruction(x.world,x.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:x.store,pack3Bridge});}session.validateUpperFurnishings();const layer=session.manual14.layer;eq(layer.size(),p.manualRows);eq(x.world.pack3Runtime.size(),roof.length);const brickSeats=[];let parts=0;const boxes=[],witnesses=[],meshes=new Map(),vertexKey=(x,y,z)=>[x,y,z].map(v=>Math.round(v*1000)).join(),makeVertices=arrays=>{const set=new Set();for(const [arr,stride]of arrays){if(!arr)continue;for(let i=0;i<arr.length;i+=stride)set.add(vertexKey(arr[i],arr[i+1],arr[i+2]));}return set;};
for(const f of fp.sites){const a=to(f.at),manual=/^pack[14]:/.test(f.stock.asset);let ps,stockBoxes,rayFn,verts,shape;
 if(manual){const row=layer.get(a);assert(row?.fittedParts?.length===f.parts.length);ps=row.fittedParts;stockBoxes=row.fittedStockShape.selectionBoxes;eq(row.shape.collisionBoxes.slice(-f.parts.length),f.parts);eq(row.shape.selectionBoxes.slice(-f.parts.length),f.parts);eq(row.shape.visibleBoxes.slice(-f.parts.length),f.parts);rayFn=(eye,dir)=>layer.target(eye,dir,.006);const key=[Math.floor(a[0]/CHUNK_SIZE),Math.floor(a[2]/CHUNK_SIZE),runtimeSectionForY(a[1])];verts=meshes.get(key.join());if(!verts){const mesh=meshManual14Chunk(layer,...key);verts=makeVertices([[mesh.opaque,9],[mesh.indexedOpaque?.vertices,9],[mesh.packedOpaque?.vertices,8],[mesh.indexedTransparent?.vertices,9]]);meshes.set(key.join(),verts);}}
 else if(f.stock.asset.startsWith('pack2:')){const state=x.world.getPack2State(...a);assert(state);ps=fit.pack2Parts(state,a);stockBoxes=pack2ShapeOf(state.id,state).boxes;rayFn=(eye,dir)=>{const h=pack2RayHit(state.id,state,eye,dir,a,.006);return h?{...h,cell:a}:null};verts=makeVertices([[pack2WorldVertices(state.id,state,a),9]]);}
 else if(f.stock.asset.startsWith('pack5:')){const state=x.world.pack5Layer.cell(a);assert(state);ps=fit.worldParts(x.world,a,state.symbolicId);shape=resolveHearthCell(f.stock);stockBoxes=shape.selectionBoxes;rayFn=(eye,dir)=>x.world.pack5Layer.raycast(eye,dir,.006);const mesh=x.world.pack5Layer.meshAt(a);assert(mesh);verts=makeVertices([[mesh.positions,3]]);
 if(f.seat==='brick'){
 eq(fit.seat(x.world,a,state.symbolicId),'brick');eq(state.rotation,0);eq(state.anchor,a)
 const asset=quarryAsset(state.symbolicId,state.variant),desc=adaptSeatedPack5Descriptor(state,asset.descriptor,'brick'),d=desc.parts[0],out=asset.mesh(desc,{rotation:0})
 eq(mesh.positions,Float32Array.from(out.positions,(v,i)=>v+a[i%3]));eq([...mesh.indices],[...out.indices]);eq([...mesh.colors],[...out.colors])
 eq(d.collisionBoxes,[[0,0,0,1,1,1]]);eq(d.boxes.length,42)
 for(const b of d.boxes)for(let i=0;i<8;i++)assert(verts.has(vertexKey(...a.map((v,k)=>v+b[k+3*((i>>k)&1)]))))
 const body=[...a.map(v=>v+.49),...a.map(v=>v+.51)];assert(x.world.pack5Collision(body))
 let ray
 search:for(const sign of [1,-1])for(const b of d.boxes.slice(18)){
 const side=sign===1?b[0]:b[3]
 if(side!==(sign===1?0:1))continue
 const eye=[a[0]+side-sign*.003,a[1]+(b[1]+b[4])/2,a[2]+(b[2]+b[5])/2],dir=[sign,0,0]
 const h=x.world.pack5Layer.raycast(eye,dir,.006)
 if(h&&h.cell.join()===a.join()&&Math.abs(h.distance-.003)<1e-6){ray={eye,dir,distance:h.distance};break search}
 }
 assert(ray,'Missing exposed visible brick face '+a)
 brickSeats.push({at:a,positions:hash([...mesh.positions]),vertexCount:mesh.vertexCount,visibleBoxes:d.boxes.length,ray})
 }
 }
 else if(f.stock.asset.startsWith('pack3:')){const runtime=x.world.pack3Runtime;ps=fit.worldParts(x.world,a,f.stock.asset);const boxes=runtime.readShape(...a).boxes;eq(boxes.slice(-f.parts.length),f.parts);stockBoxes=boxes.slice(0,-f.parts.length);rayFn=(eye,dir)=>runtime.target(eye,dir,.006);const key=[Math.floor(a[0]/CHUNK_SIZE),Math.floor(a[2]/CHUNK_SIZE),runtimeSectionForY(a[1])];verts=meshes.get(key.join());if(!verts){const mesh=meshManual14Chunk(layer,...key);verts=makeVertices([[mesh.opaque,9],[mesh.indexedOpaque?.vertices,9],[mesh.packedOpaque?.vertices,8],[mesh.indexedTransparent?.vertices,9]]);meshes.set(key.join(),verts);}}
 else throw Error('Unsupported fitted owner '+f.stock.asset);
 assert(ps?.length===f.parts.length);eq(ps.map(x=>x.box),f.parts);eq(ps.map(x=>x.material),f.material);assert(fit.reserved(x.world,...a));parts+=f.parts.length;boxes.push({at:a,parts:f.parts});for(const b of f.parts){const c=a.map((v,i)=>v+(b[i]+b[i+3])/2),body=[...c.map(v=>v-.0001),...c.map(v=>v+.0001)];assert(manual?x.world.manual14Collision(body):f.stock.asset.startsWith("pack3:")?!x.world.pack3Runtime.playerFits(body,{overlayOnly:true}).fits:f.stock.asset.startsWith("pack5:")?x.world.pack5Collision(body):pack2BodyIntersects(x.world.getPack2State(...a).id,x.world.getPack2State(...a),a,{x:c[0],z:c[2],feet:c[1]-.0001,radius:.0001,height:.0002}),"Missing actual fitted body collision "+a);let witness=null;for(const axis of [0,2,1])for(const sign of [1,-1])for(const spread of [.25,.5,.75]){const point=b.slice(0,3).map((v,i)=>v+(b[i+3]-v)*spread),face=sign===1?b[axis]:b[axis+3];point[axis]=face-sign*.003;if(point.some(v=>v<0||v>1))continue;const eye=point.map((v,i)=>a[i]+v),dir=[0,0,0];dir[axis]=sign;const h=rayFn(eye,dir),stock=raycastShapes(eye,dir,(x,y,z)=>[x,y,z].join()===a.join()?{boxes:stockBoxes}:null,.006);if(h&&h.cell.join()===a.join()&&Math.abs(h.distance-.003)<1e-6&&(!stock||stock.distance>h.distance+.0005)){witness={eye,dir,distance:h.distance,stockDistance:stock?.distance??null};break;}}assert(witness,'No actual fitted pad-distinct stock selection ray '+a.join()+' '+JSON.stringify(b));for(let i=0;i<8;i++){const corner=a.map((v,k)=>v+b[k+3*((i>>k)&1)]);assert(verts.has(vertexKey(...corner)),'Missing actual composed fitted vertex '+corner.join());}witnesses.push({at:a,box:b,owner:f.stock.asset,ray:witness,visibleCorners:8});}}
for(const r of pack5){const st=x.world.pack5Layer.cell(r.at);assert(st?.symbolicId===r.asset&&st.variant===r.variant);}
for(const r of live)eq(x.world.get(...r.at),r.id);for(const r of wood)eq(x.world.get(...r.at),r.id);for(const r of roof)eq(x.world.pack3Runtime.get(r.at).asset,r.asset);
const west=!!p.profile.west;assert(contract.entrances.every(e=>e.facing===(bp.modules?'south':west?"west":"north")))
const Y=contract.entrances[0].at[1],ground=new Set(placements.filter(v=>v.at[1]===Y-1).map(v=>[v.at[0],v.at[2]].join()))
const entrances=contract.entrances.map(e=>e.at)
const free=([i,k])=>{const [u,v,w]=to([i,Y,k]),a=u+(west?.5:.6),c=w+(west?.4:.5);return !collides(x.world,a,v,c)&&collides(x.world,a,v-.04,c)}
const q=entrances.slice(0,1).map(([a,y,z])=>[a,z]),seen=new Set(),near=([u,z])=>[[u+1,z],[u-1,z],[u,z+1],[u,z-1]]
for(const v of q)if(ground.has(v.join())&&!seen.has(v.join())&&free(v)){seen.add(v.join());q.push(...near(v))}
if(fp.profile.quarryScreen){const expected=new Set(placements.filter(r=>r.role==='floor').map(r=>[r.at[0],r.at[2]].join()))
 for(const {at:[i,j,k]} of placements)if(j===Y||j===Y+1)expected.delete([i,k].join())
 console.log('floor',expected.size,seen.size,'absent',[...expected].filter(a=>!seen.has(a)).slice(0,20),'extra',[...seen].filter(a=>!expected.has(a)).slice(0,20),'preclear',cleared.filter(t=>t.length>2))}
if(bp.modules){
 for(const opening of bp.openings){
 const {x:u,y,z,width,height}=opening;eq([width,height],[2,3])
 for(let j=0;j<width;j++){
  assert(seen.has([u+j,z].join()))
  for(let h=0;h<height;h++){
   const t=to([u+j,y+h,z]);assert(!x.world.get(...t)&&!layer.get(t)&&!x.world.pack3Runtime.get(t))
  }
  for(let i=-1;i<=1;i+=.125){const [a,b,c]=to([u+j,y,z]);assert(!collides(x.world,a+.5,b,c+.5+i),'gate sweep')}
 }
 }
}
if(!bp.modules&&!p.profile.observatory)for(const [u,y,z] of entrances){
for(let h=0;h<2;h++){const state=x.world.getPack2State(...to([u,y+h,z]));assert(state?.open&&state.rotation===(west?3:0))}
assert(seen.has([u,z].join()),'entry '+[u,z])
for(let t=-1;t<=1;t+=.125){const [a,b,c]=to([u,y,z]);assert(!collides(x.world,a+(west?.5+t:.6),b,c+(west?.4:.5+t)),'door sweep '+[u,z,t])}
}
const routes=bp.modules?bp.navigation.nodes.map(n=>{eq(n.y,Y);return[n.x,n.z]}):p.profile.observatory?[...bp.navigation.filter(v=>v.mode==='walk'),...bp.openings.filter(v=>v.kind!=='window')].map(({at:[i,h,k]})=>{eq(h,Y);return [i,k]}):[...(bp.routeTargets??bp.openings.filter(o=>o.type!=='window')).map(t=>[t.x,t.z]),...p.profile.scout4Choices.filter(c=>c.aisle).map(({aisle:[u,y,z]})=>[u,z])]
if(bp.voxels&&!bp.routeTargets){
 if(bp.rooms.every(r=>r.access)){
 for(const r of bp.rooms)routes.push(r.access)
 for(const d of bp.openings.filter(o=>o.type!=='window')){
 assert(d.clearHeightCells===3)
 const t=to([d.x,d.y+2,d.z]);assert(!x.world.get(...t)&&!layer.get(t)&&!x.world.pack3Runtime.get(t))
 }
 }else{
 const doors=bp.openings.filter(o=>o.type!=='window')
 for(const edge of bp.circulation){
  const endpoint=edge.via.match(/(\d+),(\d+)$/)
  const first=doors.find(o=>o.x===+endpoint[1]&&o.z===+endpoint[2])
  assert(first&&first.clearHeightCells===3)
  assert(doors.some(o=>o!==first&&o.intendedFacing===first.intendedFacing&&Math.abs(o.x-first.x)+Math.abs(o.z-first.z)===1))
 }
 for(const room of bp.rooms){const {x0,x1,z0,z1}=room.bounds
  const inside=[...seen].map(a=>a.split(',').map(Number)).find(([u,z])=>u>x0&&u<x1&&z>z0&&z<z1)
  assert(inside,room.name);routes.push(inside)
 }
}
}
for(const target of routes)assert(seen.has(target.join()),'route '+target)
if(bp.category==='tailor'){
 const old=to([20,2,3]),seat=to([20,6,3]),roof=to([20,7,3])
 assert(!layer.get(old)&&!x.world.get(...old));assert(seen.has('20,3'))
 const banner=layer.get(seat);eq(banner.asset,'pack4:061')
 eq(x.world.pack3Runtime.get(roof).asset,'pack3:026')
 eq(banner.shape.supportOffsets,[[0,1,0]])
 assert(banner.shape.visibleBoxes.some(q=>q[4]===1)&&banner.shape.collisionBoxes.some(q=>q[4]===1))
 eq(x.world.pack3Runtime.readShape(...roof).boxes[0],[0,0,0,1,.125,1])
 for(const o of bp.openings.filter(t=>t.type==='internal-doorway')){
 assert(seen.has([o.x,o.z].join()));const [u,y,z]=to([o.x,o.y,o.z])
 for(let j=-8;j<=8;j++)assert(!collides(x.world,u+.5,y,z+.5+j/8)&&collides(x.world,u+.5,y-.03,z+.5+j/8))
 }
}
if(p.compiled){
 eq(meta.s.versionBasis,'compiled-cells-and-source')
 eq(hash(b.voxels),meta.s.signature);eq(hash(b),p.compiled.payload)
 eq(createHash('sha256').update(meta.s.sourceBlob+'\n'+meta.s.signature).digest('hex'),p.previous)
 for(const choice of fp.profile.scout4Choices.filter(t=>t.asset==='pack2:015'))eq(x.world.getPack2State(...to(choice.at)).rotation,1)
 for(const o of bp.openings.filter(t=>t.type!=='window')){
  assert(seen.has([o.x,o.z].join()))
  const [u,y,z]=to([o.x,o.y,o.z]),alongX=o.z===17
  for(let j=-8;j<=8;j++){
   const i=u+(o.type==="entrance"?.6:.5)+(alongX?j/8:0),k=z+.5+(alongX?0:j/8)
   assert(!collides(x.world,i,y,k)&&(k<origin[2]||collides(x.world,i,y-.025,k)),'passage '+[o.x,o.z,j])
  }
 }
 assert(seen.has('15,29'))
 const eye=to([15.5,3.60,29.5]),norm=Math.hypot(.8,1),hit=x.world.pack5Layer.raycast(eye,[0,-.8/norm,1/norm],2)
 assert(hit&&hit.distance<1.8,'reliquary not reachable');eq(hit.cell,to([15,2,30]))
}else if(bp.category==='temple'){
 for(const o of bp.openings.filter(t=>t.type!=='window')){
   assert(seen.has([o.x,o.z].join()))
   const [u,y,z]=to([o.x,o.y,o.z]),alongX=bp.biome==='snow'?o.z===12:o.x===17
   for(let j=-8;j<=8;j++){
    const i=u+.6+(alongX?j/8:0),k=z+.5+(alongX?0:j/8)
    assert(!collides(x.world,i,y,k)&&(k<origin[2]||collides(x.world,i,y-.025,k)),'door '+[o.x,o.z,j])
   }
 }
 const snow=bp.biome==='snow',podium=bp.voxels.filter(v=>v.role==='raised-apse-dais');eq(podium.length,snow?14:0)
 for(const r of podium){const [a,b,c]=to([r.x,r.y,r.z]);const cell=layer.get([a,b,c]);eq(cell.asset,'pack1:002');eq(cell.shape.collisionBoxes,[[0,0,0,1,1,1]])}
 assert(seen.has(snow?'14,27':'22,34'))
 const eye=to(snow?[14.5,3.60,27.5]:[22.5,3.60,34.5]),dy=snow?.15:-.85,norm=Math.hypot(dy,1),hit=x.world.pack5Layer.raycast(eye,[0,dy/norm,-1/norm],2)
 assert(hit&&hit.distance<1.8,'altar top not reachable')
 if(snow)eq(layer.get(to([14,2,26])).asset,'pack1:002')
 eq(hit?.cell,to(snow?[14,3,26]:[22,2,33]))
}
if(bp.category==='theater'){
 for(const o of bp.openings.filter(t=>t.type!=='window')){
  assert(seen.has([o.x,o.z].join()))
  const [u,y,z]=to([o.x,o.y,o.z])
  for(let j=-8;j<=8;j++)assert(!collides(x.world,u+.6,y,z+.5+j/8)&&(o.z===0&&j< -4||collides(x.world,u+.6,y-.025,z+.5+j/8)),'opening '+[o.x,o.z,j])
 }
 const floor=bp.voxels.filter(r=>r.role==='raised-stage-floor');eq(floor.length,78)
 for(const r of floor){const [a,y,z]=to([r.x,r.y+1,r.z]);assert(!collides(x.world,a+.5,y,z+.5)&&collides(x.world,a+.5,y-.04,z+.5))}
 for(const r of bp.voxels.filter(v=>v.role==='symbolic-stage-ramp')){
 const dir=r.x===15?1:-1
 assert(seen.has([r.x-dir,r.z].join()))
 const [a,b,c]=to([r.x,r.y,r.z])
 const ramp=layer.get([a,b,c]);assert.equal(ramp.asset,'pack1:008')
 eq(ramp.orientation,dir===1?3:1)
 for(let tick=-16;tick<=48;tick++){
 const k=tick/32,u=a+.5+dir*(k-.5),height=k+BODY_RADIUS>.5?1:k+BODY_RADIUS>0?.5:0
 assert(!collides(x.world,u,b+height,c+.5),'stair blocked '+[u,b+height,c+.5])
 assert(collides(x.world,u,b+height-.025,c+.5),'stair gap '+[u,b+height,c+.5])
 }
 }
}
for(const {asset,role,at:[u,y,z]} of placements)if(role==='fixture'&&!(bp.category==='temple'&&asset==='pack1:002')&&!(bp.category==='theater'&&asset==='pack2:013'))assert(near([u,z]).some(a=>seen.has(a.join())),'fixture '+[u,y,z])
for(const r of placements.filter(v=>/^pack[14]:/.test(v.asset))){
const cell=layer.get(to(r.at));assert(cell?.asset===r.asset)
if(r.asset==='pack4:030'||r.asset==='pack4:032'){
 const original=resolveHearthCell(r)
 for(const key of ['selectionBoxes','visibleBoxes','collisionBoxes'])eq(cell.shape[key].slice(0,-4),original[key])
}
}
for(const r of placements.filter(v=>v.asset.startsWith('pack5:'))){
const st=x.world.pack5Layer.cell(to(r.at));eq(st.rotation,resolveHearthCell(r).orientation)
}
if(fp.profile.quarryScreen)eq(brickSeats.length,16);return {phase,...(brickSeats.length&&{brickSeats}),routes,reachable:seen.size,walkSha:hash([...seen].sort()),parts,boxes:hash(boxes),witnesses}

}
if(mode==='warm'){
const warm=verify(s,mode,layers)
fs.writeFileSync(artifact+'.packet',JSON.stringify({saved:storage.snapshot(),before,warm,cleared}))
console.log('warm',id,warm.parts)
}else{
const packet=j(artifact+'.packet');storage=memory(packet.saved)
const cold=await reopen(storage),result=verify(cold,mode)
eq({...result,phase:'warm'},packet.warm)
for(const [k] of storage.snapshot())if(!packet.before.some(([key])=>key===k))storage.removeItem(k)
for(const [k,v] of packet.before)storage.setItem(k,v)
eq(storage.snapshot(),packet.before)
const off=await reopen(storage),bridge=createPack3LiveBridge(off.world,off.port),reset=mountSettlementConstruction(off.world,off.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:off.store,pack3Bridge:bridge})
eq(reset.manual14.layer.size(),0);eq(off.world.pack3Runtime.size(),0)
for(const a of placements){const t=to(a.at);eq(off.world.get(...t),0);assert(!off.world.pack5Layer.cell(t)&&!fit.reserved(off.world,...t))}
fs.writeFileSync(artifact+'.json',JSON.stringify({source,control,classification:p.classification,airTestEdits:packet.cleared,previous:p.previous,contract:p.placementContractSha256,baseline:hash(packet.before),saved:hash(packet.saved),rollback:hash(storage.snapshot()),warm:hash(packet.warm),cold:result}))
console.log('cold',id,result.parts)
}
