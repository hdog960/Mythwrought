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
seed=1417612859,scope={seed,generator:'mythwrought-world-ascension-v120'},origin=j('audit/grass.json')[id][0],to=a=>a.map((v,i)=>v+origin[i])
eq([hash(b),hash(c0),hash(bp),hash(contract),hash(placements)],[p.compiled?.payload??p.previous,p.oldContract,p.sourceVersion,p.placementContractSha256,p.stockRowsSha256])
const {localBearings,...prior}=bp;eq({...prior,voxels:prior.voxels.slice(0,-45)},b)
const meta=j('s4/meta/'+dir+'.json'),control=decide(meta.e)
eq([meta.id,meta.payload,meta.version,meta.e.settlements,meta.e.placement,meta.e.size,meta.e.biome],[id,p.compiled?.payload??p.previous,p.previous,[],null,b.size,b.biome])
eq(control.controlOnly,p.classification)
assert(isSettlementSizeEligible(p.classification,b.size))
eq(sourceLocalProfile({canonicalId:id,sourceVersion:p.sourceVersion}).site,p.classification)
const catalog={get:id=>id===p.canonicalId?{canonicalId:id,sourceVersion:p.sourceVersion,placement:contract,settlements:[fp.classification]}:null,loadBlueprint:async(k,o)=>{eq([k,o.version,o.settlement],[id,p.sourceVersion,p.classification]);return structuredClone(bp)}},resolveSource=s=>resolveOriginalManual14Construction(catalog,s),source={canonicalId:p.canonicalId,sourceVersion:p.sourceVersion,recipeSha256:fp.profileSha256,origin,turns:0,count:p.manualRows},resolved=await resolveSource(source);source.rowsSha256=await fingerprintManual14Rows(resolved.rows,source);const memory=(rows=[])=>{const m=new Map(rows);return{get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(String(k))??null,setItem:(k,v)=>m.set(String(k),String(v)),removeItem:k=>m.delete(String(k)),snapshot:()=>[...m].sort((a,b)=>a[0].localeCompare(b[0]))}};let storage=memory();const keys=manual14ExpandedKeys(seed),profileKeys=villagePlacementSaveKeys(seed,{includePack3:true}).profile,profileRaw=JSON.stringify(fourRegionProfile(seed,scope.generator));for(const k of profileKeys)storage.setItem(k,JSON.stringify({version:1,raw:profileRaw,checksum:saveFingerprint(profileRaw)}));const opts={...scope,resolveSource,hasWriteAuthority:()=>true},exp=await prepareManual14Expansion(storage,opts);for(const[k,v]of Object.entries(exp.staged))storage.setItem(exp.keys[k],v);async function reopen(st){const store=await openManual14ExpandedStore(st,opts);assert(store.writable&&store.state==='current');const port=openManual14ConstructionWorldStorage(st,{...scope,constructionFence:st.getItem(keys.fence),manual14(){const{primary,previousGood}=store.currentImages();return[primary,previousGood]},hasWriteAuthority:()=>true}),raw=st.getItem(villagePlacementSaveKeys(seed,{includePack3:true}).base[0]),base=raw?restoreFourRegionWorld(JSON.parse(raw),fourRegionProfile(seed,scope.generator)):new FourRegionWorld(seed,fourRegionProfile(seed,scope.generator)),{world,recovered}=loadPack2LiveWorld(port,base);assert(!recovered);return{store,port,base,world};}const save=({port,world})=>{const z=savePack2LiveWorldWithRebuild(port,world,()=>{},{expectedGeneration:readPack2SaveGeneration(port,seed)});assert(z.ok,z.reason)};const plan={canonicalId:id,sourceVersion:p.sourceVersion,turns:0,origin,foundation:[],foundationCells:0,entrances:contract.entrances.map(e=>({...e,at:to(e.at)}))};
let s,before,layers,cleared=[];
if(mode==='warm'){
s=await reopen(storage);await openNorthControl(s.world,bp,contract,origin)
const terrain=new Map(placements.map(r=>[to(r.at).join(),to(r.at)])); const occupied=new Set(placements.map(r=>r.at.join()));for(const {at:[x,y,z]} of placements.filter(v=>v.role==='floor'))for(const h of [y+1,y+2,y+3])if(!occupied.has([x,h,z].join())){const t=to([x,h,z]);terrain.set(t.join(),t)} const blocked=[];let naturalClearCount=0;for(const t of terrain.values()){const n=s.world.get(...t);if(n!==BLOCK.AIR){if(n===BLOCK.WATER||n!==s.base.naturalAndLandmarkBlock(...t)||t[1]>=20)blocked.push({at:t,n});else naturalClearCount++}}fs.writeFileSync(artifact+'.terrain-preflight',JSON.stringify({authority:false,sourceOnly:true,checked:terrain.size,naturalClearCount,blocked}),{flag:'wx'});assert(!blocked.length,'Private source terrain control obstructed');

for(const r of placements){const t=to(r.at),n=s.world.get(...t);if(n){assert(t[1]<20&&s.base.get(...t)===n);assert(s.base.set(...t,0));cleared.push([t,n])}}
if(bp.voxels){
 const taken=new Set(placements.map(v=>v.at.join()))
 for(const {at:[x,y,z]} of placements.filter(v=>v.role==='floor')){
 for(const h of [y+1,y+2,y+3]){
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
assert(sourceLocalFixtureMount(s.world,layers.manual14.snapshot()));layers.validateUpperFurnishings();assert(saveWorldSafe(s.port,s.base,{select:false}).ok);save(s);fs.writeFileSync(artifact+".mounted-raw",JSON.stringify({authority:false,sourceOnly:true,source,saved:storage.snapshot(),before,cleared}),{flag:"wx"})
}
const live=placements.filter(r=>/^(builtin|live):/.test(r.asset)).map(r=>({at:to(r.at),id:{'builtin:stone':BLOCK.STONE,'builtin:wood':BLOCK.WOOD,'builtin:dirt':BLOCK.DIRT,'live:stone':BLOCK.STONE,'live:wood':BLOCK.WOOD,'live:crystal':BLOCK.CRYSTAL,'live:dirt':BLOCK.DIRT,'live:deepstone':BLOCK.DEEPSTONE}[r.asset]})),wood=placements.filter(r=>r.asset.startsWith('pack2:')).map(r=>({at:to(r.at),id:resolveHearthCell(r).numericId})),roof=placements.filter(r=>r.asset.startsWith('pack3:')).map(r=>({asset:r.asset,at:to(r.at)})),pack5=placements.filter(r=>r.asset.startsWith('pack5:')).map(r=>({asset:r.asset,at:to(r.at),variant:resolveHearthCell(r).variant}));
function verify(x,phase,alreadyMounted){let session=alreadyMounted;if(!session){const pack3Bridge=createPack3LiveBridge(x.world,x.port);assert(!pack3Bridge.blocked,phase+' exact '+pack3Bridge.blocked);session=mountSettlementConstruction(x.world,x.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:x.store,pack3Bridge});}session.validateUpperFurnishings();const layer=session.manual14.layer;eq(layer.size(),p.manualRows);eq(x.world.pack3Runtime.size(),roof.length);const brickSeats=[];let parts=0;const boxes=[],witnesses=[],meshes=new Map(),vertexKey=(x,y,z)=>[x,y,z].map(v=>Math.round(v*1000)).join(),makeVertices=arrays=>{const set=new Set();for(const [arr,stride]of arrays){if(!arr)continue;for(let i=0;i<arr.length;i+=stride)set.add(vertexKey(arr[i],arr[i+1],arr[i+2]));}return set;};
const tested=fp.sites.flatMap(t=>t.pairedAt?[t,{...t,at:t.pairedAt}]:[t])
for(const f of tested){if(tested.indexOf(f)%200===0)console.log(phase,tested.indexOf(f),tested.length);const a=to(f.at),manual=/^pack[14]:/.test(f.stock.asset);let ps,stockBoxes,rayFn,verts,shape;
 if(manual){const row=layer.get(a);assert(row?.fittedParts?.length===f.parts.length);ps=row.fittedParts;stockBoxes=row.fittedStockShape.selectionBoxes;eq(row.shape.collisionBoxes.slice(-f.parts.length),f.parts);eq(row.shape.selectionBoxes.slice(-f.parts.length),f.parts);eq(row.shape.visibleBoxes.slice(-f.parts.length),f.parts);rayFn=(eye,dir)=>layer.target(eye,dir,.006);const key=[Math.floor(a[0]/CHUNK_SIZE),Math.floor(a[2]/CHUNK_SIZE),runtimeSectionForY(a[1])];verts=meshes.get(key.join());if(!verts){const mesh=meshManual14Chunk(layer,...key);verts=makeVertices([[mesh.opaque,9],[mesh.transparent,9],[mesh.indexedOpaque?.vertices,9],[mesh.packedOpaque?.vertices,8],[mesh.indexedTransparent?.vertices,9]]);meshes.set(key.join(),verts);}}
 else if(f.stock.asset.startsWith('pack2:')){const state=x.world.getPack2State(...a);assert(state);ps=fit.pack2Parts(state,a);stockBoxes=pack2ShapeOf(state.id,state).boxes;rayFn=(eye,dir)=>{const h=pack2RayHit(state.id,state,eye,dir,a,.006);return h?{...h,cell:a}:null};verts=makeVertices([[pack2WorldVertices(state.id,state,a),9]]);}
 else if(f.stock.asset.startsWith('pack5:')){const state=x.world.pack5Layer.cell(a);assert(state);ps=fit.worldParts(x.world,a,state.symbolicId);shape=resolveHearthCell(f.stock);stockBoxes=shape.selectionBoxes;
 if(f.pairedAt){
 const anchor=to(f.stock.at)
 eq(state.anchor,anchor)
 eq(state.variant,'oak-stall-divider')
 const stock=quarryAsset(state.symbolicId,state.variant)
 const direct=stock.mesh(stock.descriptor,{rotation:state.rotation}),actual=x.world.pack5Layer.meshAt(a)
 eq(actual.vertexCount,direct.vertexCount+4*36)
 eq(actual.positions.slice(0,direct.positions.length),Float32Array.from(direct.positions,(v,i)=>v+anchor[i%3]))
 eq([...actual.indices.slice(0,direct.indices.length)],[...direct.indices]);eq([...actual.colors.slice(0,direct.colors.length)],[...direct.colors])
 stockBoxes=stock.descriptor.parts[0].boxes
 const base=[a[0],a[1]-1,a[2]]
 assert(fit.reserved(x.world,...base));eq(x.world.set(...base,0),false)
 }
 rayFn=(eye,dir)=>x.world.pack5Layer.raycast(eye,dir,.006);const mesh=x.world.pack5Layer.meshAt(a);assert(mesh);verts=makeVertices([[mesh.positions,3]]);
 if(f.seat==='brick'){
 eq(fit.seat(x.world,a,state.symbolicId),'brick');eq(state.rotation,0);eq(state.anchor,a)
 const asset=quarryAsset(state.symbolicId,state.variant),desc=adaptSeatedPack5Descriptor(state,asset.descriptor,'brick'),d=desc.parts[0],out=asset.mesh(desc,{rotation:0})
 eq(mesh.positions,Float32Array.from(out.positions,(v,i)=>v+a[i%3]));eq([...mesh.indices],[...out.indices]);eq([...mesh.colors],[...out.colors])
 eq(d.collisionBoxes,[[0,0,0,1,1,1]]);eq(d.boxes.length,42)
 for(const b of d.boxes)for(let i=0;i<8;i++)assert(verts.has(vertexKey(...a.map((v,k)=>v+b[k+3*((i>>k)&1)]))))
 const body=[...a.map(v=>v+.49),...a.map(v=>v+.51)];assert(x.world.pack5Collision(body))
 // Between the stock .019 return and .020 backing. This ray cannot hit any old box.
 const eye=[a[0]+.0195,a[1]+d.boxes[25][1]-.003,a[2]+.3],dir=[0,1,0]
 assert(asset.descriptor.parts[0].boxes.every(q=>q[0]>.0195||q[3]<.0195||q[2]>.3||q[5]<.3||q[1]>.277||q[4]<.271))
 const hit=x.world.pack5Layer.raycast(eye,dir,.006)
 const ray=hit&&hit.cell.join()===a.join()&&Math.abs(hit.distance-.003)<1e-6?{eye,dir,distance:hit.distance}:null
 assert(ray,'Missing exposed visible brick face '+a)
 brickSeats.push({at:a,positions:hash([...mesh.positions]),vertexCount:mesh.vertexCount,visibleBoxes:d.boxes.length,ray})
 }
 }
 else if(f.stock.asset.startsWith('pack3:')){const runtime=x.world.pack3Runtime;ps=fit.worldParts(x.world,a,f.stock.asset);const boxes=runtime.readShape(...a).boxes;eq(boxes.slice(-f.parts.length),f.parts);stockBoxes=boxes.slice(0,-f.parts.length);rayFn=(eye,dir)=>runtime.target(eye,dir,.006);const key=[Math.floor(a[0]/CHUNK_SIZE),Math.floor(a[2]/CHUNK_SIZE),runtimeSectionForY(a[1])];verts=meshes.get(key.join());if(!verts){const mesh=meshManual14Chunk(layer,...key);verts=makeVertices([[mesh.opaque,9],[mesh.transparent,9],[mesh.indexedOpaque?.vertices,9],[mesh.packedOpaque?.vertices,8],[mesh.indexedTransparent?.vertices,9]]);meshes.set(key.join(),verts);}}
 else throw Error('Unsupported fitted owner '+f.stock.asset);
 assert(ps?.length===f.parts.length);eq(ps.map(x=>x.box),f.parts);eq(ps.map(x=>x.material),f.material);assert(fit.reserved(x.world,...a));parts+=f.parts.length;boxes.push({at:a,parts:f.parts});for(const b of f.parts){const c=a.map((v,i)=>v+(b[i]+b[i+3])/2),body=[...c.map(v=>v-.0001),...c.map(v=>v+.0001)];assert(manual?x.world.manual14Collision(body):f.stock.asset.startsWith("pack3:")?!x.world.pack3Runtime.playerFits(body,{overlayOnly:true}).fits:f.stock.asset.startsWith("pack5:")?x.world.pack5Collision(body):pack2BodyIntersects(x.world.getPack2State(...a).id,x.world.getPack2State(...a),a,{x:c[0],z:c[2],feet:c[1]-.0001,radius:.0001,height:.0002}),"Missing actual fitted body collision "+a);let witness=null;witnessSearch:for(const axis of [0,2,1])for(const sign of [1,-1])for(const spread of [.25,.5,.75]){const point=b.slice(0,3).map((v,i)=>v+(b[i+3]-v)*spread),face=sign===1?b[axis]:b[axis+3];point[axis]=face-sign*.003;if(point.some(v=>v<0||v>1))continue;const eye=point.map((v,i)=>a[i]+v),dir=[0,0,0];dir[axis]=sign;const h=rayFn(eye,dir),stock=stockBoxes.map(box=>raycastShapes(eye,dir,(x,y,z)=>[x,y,z].join()===a.join()?{boxes:[box]}:null,.006)).filter(Boolean).sort((u,v)=>u.distance-v.distance)[0];if(h&&(!f.pairedAt||h.anchor.join()===to(f.stock.at).join())&&h.cell.join()===a.join()&&Math.abs(h.distance-.003)<1e-6&&(!stock||stock.distance>h.distance+.0005)){witness={eye,dir,distance:h.distance,stockDistance:stock?.distance??null};break witnessSearch;}}assert(witness,'No actual fitted pad-distinct stock selection ray '+a.join()+' '+JSON.stringify(b));for(let i=0;i<8;i++){const corner=a.map((v,k)=>v+b[k+3*((i>>k)&1)]);assert(verts.has(vertexKey(...corner)),'Missing actual composed fitted vertex '+corner.join());}witnesses.push({at:a,box:b,owner:f.stock.asset,ray:witness,visibleCorners:8});}}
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
const approach=[]
if(bp.voxels){
 eq(BODY_RADIUS,.28);const first=entrances[0][0]
 for(const [i,h,j] of entrances){
  let samples=0
  for(let n=-32;n<=112;n++){
   const [a,b,c]=to([i+.6,h,j+.5+n/16])
   assert(!collides(x.world,a,b,c),'full-radius approach '+[i,n])
   assert(collides(x.world,a,b-.025,c),'floor '+[i,n])
   samples++
  }
  assert(x.base.get(...to([i,1,j-1]))===BLOCK.GRASS);approach.push({allSupported:true,lane:i+.6,from:-1.5,to:7.5,samples,radius:BODY_RADIUS})
 }
 for(const d of bp.openings.filter(o=>o.type==='internal-doorway')){
 const [a,b,c]=to([d.x,d.y,d.z]),east=true
 for(let n=-16;n<=16;n++){
 const u=a+.6+(east?n/16:0),w=c+.5+(east?0:n/16)
 assert(!collides(x.world,u,b,w)&&collides(x.world,u,b-.025,w),'interior '+[d.x,d.z,n])
 }
 approach.push({allSupported:true,at:[d.x,d.y,d.z],axis:east?'x':'z',samples:33,radius:BODY_RADIUS})
 }
 for(const r of placements.filter(t=>t.asset==='pack4:035')){
 const loc=to(r.at),lamp=layer.get(loc)
 eq(lamp.supports,[[loc[0],loc[1]-1,loc[2]]])
 eq(lamp.orientation,0)
 for(const k of ['visibleBoxes','collisionBoxes','selectionBoxes'])eq(lamp.shape[k],resolveHearthCell(r)[k])
 }
 for(const r of placements.filter(v=>v.role==='fixture')){
 const [i,h,j]=r.at,aisle=near([i,j]).find(p=>seen.has(p.join()))
 assert(aisle);routes.push(aisle)
 }
}
for(const {asset,role,at:[u,y,z]} of placements)if(role==='fixture'&&!(bp.category==='temple'&&asset==='pack1:002')&&!(bp.category==='theater'&&asset==='pack2:013'))assert(near([u,z]).some(a=>seen.has(a.join())),'fixture '+[u,y,z])
for(const r of placements.filter(v=>/^pack[14]:/.test(v.asset))){
const cell=layer.get(to(r.at));assert(cell?.asset===r.asset)
if(r.asset==='pack4:030'||r.asset==='pack4:032'){
 const original=resolveHearthCell(r)
 for(const key of ['selectionBoxes','visibleBoxes','collisionBoxes'])eq(cell.shape[key].slice(0,r.asset==='pack4:032'?-5:-4),original[key])
}
}
for(const r of placements.filter(v=>v.asset.startsWith('pack5:'))){
const st=x.world.pack5Layer.cell(to(r.at));eq(st.rotation,resolveHearthCell(r).orientation)
}
if(fp.profile.quarryScreen)eq(brickSeats.length,16);return {phase,approach,...(brickSeats.length&&{brickSeats}),routes,reachable:seen.size,walkSha:hash([...seen].sort()),parts,boxes:hash(boxes),witnesses}

}
if(mode==='warm'){
const warm=verify(s,mode,layers)
eq(storage.snapshot(),j(artifact+'.mounted-raw').saved);fs.writeFileSync(artifact+'.packet',JSON.stringify({saved:storage.snapshot(),before,warm,cleared}),{flag:'wx'})
console.log('warm',id,warm.parts)
}else{
const packet=j(artifact+'.packet');storage=memory(packet.saved)
const cold=await reopen(storage);await openNorthControl(cold.world,bp,contract,origin);const result=verify(cold,mode)
eq({...result,phase:'warm'},packet.warm)
const doors=[]
for(const {at:[i,h,j]} of contract.entrances){
 const [a,b,c]=to([i,h,j]),cells=[[a,b,c],[a,b+1,c]]
 const update=open=>{for(const t of cells){
 const st=cold.world.getPack2State(...t)
 eq(st.id,67);eq(st.rotation,0);eq(st.open,!open)
 assert(fit.hingeAt(cold.world,...t));assert(!cold.world.set(...t,0));assert(cold.world.updatePack2State(...t,{...st,open}))
 }}
 const blocked=()=>collides(cold.world,a+.6,b,c+.5)
 assert(!blocked());update(false);assert(blocked());update(true);assert(!blocked())
 doors.push({cells,closedBlocks:true,reopenedClear:true,protectedHinge:true})
}
for(const [k] of storage.snapshot())if(!packet.before.some(([key])=>key===k))storage.removeItem(k)
for(const [k,v] of packet.before)storage.setItem(k,v)
eq(storage.snapshot(),packet.before)
const off=await reopen(storage),bridge=createPack3LiveBridge(off.world,off.port),reset=mountSettlementConstruction(off.world,off.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:off.store,pack3Bridge:bridge})
eq(reset.manual14.layer.size(),0);eq(off.world.pack3Runtime.size(),0)
for(const a of placements){const t=to(a.at);eq(off.world.get(...t),0);assert(!off.world.pack5Layer.cell(t)&&!fit.reserved(off.world,...t))}
fs.writeFileSync(artifact+'.json',JSON.stringify({doors,source,control,classification:p.classification,airTestEdits:packet.cleared,previous:p.previous,contract:p.placementContractSha256,baseline:hash(packet.before),saved:hash(packet.saved),rollback:hash(storage.snapshot()),warm:hash(packet.warm),cold:result}))
console.log('cold',id,result.parts)
}
