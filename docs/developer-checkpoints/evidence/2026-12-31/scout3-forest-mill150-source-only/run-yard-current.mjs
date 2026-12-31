import {moduleRows} from './module-rows.mjs'
import {placeVillageTrade,readOriginalTradeRouteTargets} from './src/civilization/trade-materializer.mjs'
import {originalMarketRows} from './src/civilization/scout3-market-rows.mjs'
import {readOriginalMarketFixtures} from './src/civilization/original-trade-shop-fixtures.mjs'
import{collides}from'./src/voxel.mjs';import{buildReviewedHearthOverlay}from'./src/civilization/reviewed-hearth-overlay.mjs';import{placeHouse}from'./src/civilization/hearth-materializer.mjs';import{originalModuleStaticPlacements}from'./src/civilization/settlement-materializer.mjs';import{sourceLocalFixtureMount}from'./src/civilization/combined-source-local-registry.mjs';import{inspectOriginalBlacksmithWorkplace}from'./src/civilization/original-blacksmith-workplace.mjs';import{familyForgeForId}from'./src/civilization/original-blacksmith-family-candidates.mjs';import{pack2WorldVertices,pack2RayHit,pack2ShapeOf,pack2BodyIntersects}from'./src/pack2-integration.mjs';import{UPPER_MIN_Y}from'./src/world-height.mjs';
import{raycastShapes}from'./src/voxel-shape-interactions.mjs';import{CHUNK_SIZE}from'./src/voxel.mjs';import{runtimeSectionForY}from'./src/world-height.mjs';
import fs from'node:fs';import assert from'node:assert/strict';import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';import{FourRegionWorld,fourRegionProfile,restoreFourRegionWorld}from'./src/manual-biomes/profile-world.mjs';import{saveWorldSafe,saveFingerprint}from'./src/persistence.mjs';import{villagePlacementSaveKeys}from'./src/civilization/placement-save-repair.mjs';import{prepareManual14Expansion,manual14ExpandedKeys,openManual14ExpandedStore}from'./src/builder-assets/manual14-expanded-store.mjs';import{resolveOriginalManual14Construction}from'./src/civilization/manual14-expanded-world.mjs';import{fingerprintManual14Rows}from'./src/builder-assets/manual14-expanded-documents.mjs';import{openManual14ConstructionWorldStorage}from'./src/civilization/manual14-construction-world-storage.mjs';import{mountSettlementConstruction}from'./src/civilization/settlement-materializer.mjs';import{loadPack2LiveWorld,savePack2LiveWorldWithRebuild,readPack2SaveGeneration}from'./src/pack2-world.mjs';import{createPack3LiveBridge}from'./src/builder-assets/pack3-live.mjs';import{withVerifiedClearance}from'./src/civilization/settlement-fit.mjs';import{resolveHearthCell}from'./src/civilization/hearth-materializer.mjs';import{inventoryWorktableOverrides}from'./src/civilization/reviewed-hearth-overlay.mjs';import{inventoryInspectionFor}from'./src/civilization/original-inventory-inspection.mjs';import{fittedBearingRuntime as fit}from'./src/civilization/fitted-bearing-runtime.mjs';import{meshManual14Chunk,manual14ChunkKey}from'./src/builder-assets/manual14-mesh.mjs';import{BLOCK}from'./src/voxel.mjs';import{traverseRetainedDescent as travel}from'./src/living-underworld/retained-switchback-descent-route.mjs';

const i=process.argv[2],mode=process.argv[3],dir='out-current/'+i+'/',read=n=>JSON.parse(fs.readFileSync(dir+n+'.json')),write=(n,x)=>fs.writeFileSync(dir+n+'.json',JSON.stringify(x))
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),eq=assert.deepStrictEqual
const guardEpoch=JSON.parse(fs.readFileSync('candidate-map.json')),guardSet=JSON.parse(fs.readFileSync('q'+process.env.ROOT_CURRENT_Q+'-six-pins.json')),guardSha=b=>createHash('sha256').update(b).digest('hex');assert(process.env.ROOT_PRIVATE_CPU_GO==='SCOUT3-ROW150-SOURCE-ONLY'&&guardSet.head===guardEpoch.head&&Number(process.env.ROOT_CURRENT_Q)===guardSet.rev&&process.env.ROOT_CURRENT_OP_SHA===guardSet.pins[5].sha256&&guardSet.pins.every(p=>guardSha(fs.readFileSync(p.path))===p.sha256)&&execFileSync('git',['-C','D:/MW-CIV-Root-q1447-Canonical','rev-parse','HEAD']).toString().trim()===guardSet.head&&process.argv[2]==='150'&&['warm','cold','rollback'].includes(process.argv[3])&&process.argv.slice(4,7).join(',')==='85,8,182','Root exact current source-only GO required');

const p=read('pin'),id=p.canonicalId,bp=read('after'),contract=read('after-contract'),fp=fit.sourceProfiles.find(t=>t.canonicalId===id)
await fit.ensureSource(fp);eq(p,fp);assert(!fit.profiles.some(q=>q.canonicalId===p.canonicalId));eq(hash(bp),p.sourceVersion);eq(hash(contract),p.placementContractSha256)
const seed=1417612859,scope={seed,generator:'mythwrought-world-ascension-v120'},origin=process.argv.slice(4).map(Number),to=a=>a.map((v,i)=>v+origin[i])
assert.equal(origin.length,3)
const storage=globalThis.localStorage,snapshot=()=>Array.from({length:storage.length},(_,i)=>storage.key(i)).filter(k=>k.includes(String(seed))).sort().map(k=>[k,storage.getItem(k)])
const catalog={get:id=>id===p.canonicalId?{canonicalId:id,sourceVersion:p.sourceVersion,placement:contract,settlements:[fp.classification]}:null,loadBlueprint:async()=>structuredClone(bp)},resolveSource=s=>resolveOriginalManual14Construction(catalog,s),source={canonicalId:p.canonicalId,sourceVersion:p.sourceVersion,recipeSha256:fp.profileSha256,origin,turns:0,count:p.manualRows},resolved=await resolveSource(source);source.rowsSha256=await fingerprintManual14Rows(resolved.rows,source);const market=false,authored={staticPlacements:moduleRows(bp,p.sourceVersion),doors:[]},placements=authored.staticPlacements
eq(hash(placements),p.stockRowsSha256);eq(placements.length,p.sourceRows)
const old={...bp};delete old.localBearings;old.modules=structuredClone(old.modules);for(const [j,k,c] of p.profile.restack){assert.deepEqual(old.modules[j].cells[k],[c[0],6,c[2]-2,'pack4:057']);old.modules[j].cells[k]=c}for(const [j,k] of p.profile.divider??[])assert.deepEqual(old.modules[j].cells[k].pop(),{orientation:'east'});for(const [j,k] of [...p.profile.pairedFloor,...(p.profile.platform??[])])assert.deepEqual(old.modules[j].cells[k].pop(),{orientation:'north',variant:'paired-stone-slab'});eq(hash(old),p.previous)
const keys=manual14ExpandedKeys(seed),profileKeys=villagePlacementSaveKeys(seed,{includePack3:true}).profile,profileRaw=JSON.stringify(fourRegionProfile(seed,scope.generator));
const opts={...scope,resolveSource,hasWriteAuthority:()=>true}
if(mode==='warm'){
 assert.equal(snapshot().length,0)
for(const k of profileKeys)storage.setItem(k,JSON.stringify({version:1,raw:profileRaw,checksum:saveFingerprint(profileRaw)}));const exp=await prepareManual14Expansion(storage,opts);for(const[k,v]of Object.entries(exp.staged))storage.setItem(exp.keys[k],v);
}
async function reopen(st){const store=await openManual14ExpandedStore(st,opts);assert(store.writable&&store.state==='current');const port=openManual14ConstructionWorldStorage(st,{...scope,constructionFence:st.getItem(keys.fence),manual14(){const{primary,previousGood}=store.currentImages();return[primary,previousGood]},hasWriteAuthority:()=>true}),raw=st.getItem(villagePlacementSaveKeys(seed,{includePack3:true}).base[0]),base=raw?restoreFourRegionWorld(JSON.parse(raw),fourRegionProfile(seed,scope.generator)):new FourRegionWorld(seed,fourRegionProfile(seed,scope.generator)),{world,recovered}=loadPack2LiveWorld(port,base);assert(!recovered);return{store,port,base,world};}const save=({port,world})=>{const z=savePack2LiveWorldWithRebuild(port,world,()=>{},{expectedGeneration:readPack2SaveGeneration(port,seed)});assert(z.ok,z.reason)};
const player=[50,42,50],fills=[],plan={canonicalId:id,sourceVersion:p.sourceVersion,turns:0,origin,foundation:[],foundationCells:0,entrances:contract.entrances.map(e=>({...e,at:to(e.at)}))}
let s=await reopen(storage),layers
assert(s.base instanceof FourRegionWorld)
if(mode==='warm'){
 eq(s.world.get(...player),0)
 assert(s.world.placePack2(...player,61,{rotation:0}))
 assert(saveWorldSafe(s.port,s.base,{select:false}).ok);save(s)
 write('before-keys',snapshot())
for(const r of placements)eq(s.world.get(...to(r.at)),0);const prepared=await s.store.prepare({sources:[source],pages:[]});layers=mountSettlementConstruction(s.world,s.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:s.store,preparedOriginal:prepared});if(market)placeVillageTrade(s.world,layers,bp,{plan,approachFill:[]},to)
else placeHouse(s.world,layers,authored,plan,to,[],{});assert(sourceLocalFixtureMount(s.world,layers.manual14.snapshot()));layers.validateUpperFurnishings();assert(saveWorldSafe(s.port,s.base,{select:false}).ok);save(s);}const live=placements.filter(r=>/^(builtin|live):/.test(r.asset)).map(r=>({at:to(r.at),id:{'builtin:stone':BLOCK.STONE,'builtin:wood':BLOCK.WOOD,'builtin:dirt':BLOCK.DIRT,'live:stone':BLOCK.STONE,'live:wood':BLOCK.WOOD,'live:crystal':BLOCK.CRYSTAL,'live:dirt':BLOCK.DIRT,'live:deepstone':BLOCK.DEEPSTONE}[r.asset]})),wood=placements.filter(r=>r.asset.startsWith('pack2:')).map(r=>({at:to(r.at),id:resolveHearthCell(r).numericId})),roof=placements.filter(r=>r.asset.startsWith('pack3:')).map(r=>({asset:r.asset,at:to(r.at)})),pack5=placements.filter(r=>r.asset.startsWith('pack5:')).map(r=>({asset:r.asset,at:to(r.at),variant:resolveHearthCell(r).variant}));
function verify(x,phase,alreadyMounted){let fault=false,activated=false;let session=alreadyMounted;if(!session){const pack3Bridge=createPack3LiveBridge(x.world,x.port);assert(!pack3Bridge.blocked,phase+' exact '+pack3Bridge.blocked);session=mountSettlementConstruction(x.world,x.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:x.store,pack3Bridge,rebuildManual14(){if(fault){activated=true;fault=false;throw Error('controlled rebuild failure')}}});}session.validateUpperFurnishings();const layer=session.manual14.layer;eq(layer.size(),p.manualRows);eq(x.world.pack3Runtime.size(),roof.length);eq(x.world.get(...player),61);let parts=0;const boxes=[],witnesses=[],meshes=new Map(),vertexKey=(x,y,z)=>[x,y,z].map(v=>Math.round(v*1000)).join(),makeVertices=arrays=>{const set=new Set();for(const [arr,stride]of arrays){if(!arr)continue;for(let i=0;i<arr.length;i+=stride)set.add(vertexKey(arr[i],arr[i+1],arr[i+2]));}return set;};
for(const f of fp.sites){const a=to(f.at),manual=/^pack[14]:/.test(f.stock.asset);let ps,stockBoxes,rayFn,verts,shape;
 if(manual){const row=layer.get(a);assert(row?.fittedParts?.length===f.parts.length);ps=row.fittedParts;stockBoxes=row.fittedStockShape.selectionBoxes;eq(row.shape.collisionBoxes.slice(-f.parts.length),f.parts);eq(row.shape.selectionBoxes.slice(-f.parts.length),f.parts);eq(row.shape.visibleBoxes.slice(-f.parts.length),f.parts);rayFn=(eye,dir)=>layer.target(eye,dir,.006);const key=[Math.floor(a[0]/CHUNK_SIZE),Math.floor(a[2]/CHUNK_SIZE),runtimeSectionForY(a[1])];verts=meshes.get(key.join());if(!verts){const mesh=meshManual14Chunk(layer,...key);verts=makeVertices([[mesh.opaque,9],[mesh.indexedOpaque?.vertices,9],[mesh.packedOpaque?.vertices,8],[mesh.indexedTransparent?.vertices,9]]);meshes.set(key.join(),verts);}}
 else if(f.stock.asset.startsWith('pack2:')){const state=x.world.getPack2State(...a);assert(state);ps=fit.pack2Parts(state,a);stockBoxes=pack2ShapeOf(state.id,state).boxes;rayFn=(eye,dir)=>{const h=pack2RayHit(state.id,state,eye,dir,a,.006);return h?{...h,cell:a}:null};verts=makeVertices([[pack2WorldVertices(state.id,state,a),9]]);}
 else if(f.stock.asset.startsWith('pack3:')){
  const roof=x.world.pack3Runtime
  ps=fit.worldParts(x.world,a,f.stock.asset)
  stockBoxes=resolveHearthCell(f.stock).selectionBoxes
  eq(roof.readShape(...a).boxes.slice(-ps.length),f.parts)
  rayFn=(eye,dir)=>roof.target(eye,dir,.006)
  const key=manual14ChunkKey(a)
  verts=meshes.get(key)
  if(!verts){const mesh=meshManual14Chunk(layer,...key.split(',').map(Number))
   verts=makeVertices([[mesh.opaque,9],[mesh.indexedOpaque?.vertices,9],[mesh.packedOpaque?.vertices,8]])
   meshes.set(key,verts)}
 }
 else if(f.stock.asset.startsWith('pack5:')){const state=x.world.pack5Layer.cell(a);assert(state);ps=fit.worldParts(x.world,a,state.symbolicId);shape=resolveHearthCell(f.stock);stockBoxes=shape.selectionBoxes;rayFn=(eye,dir)=>x.world.pack5Layer.raycast(eye,dir,.006);const mesh=x.world.pack5Layer.meshAt(a);assert(mesh);verts=makeVertices([[mesh.positions,3]]);}
 else throw Error('Unsupported fitted owner '+f.stock.asset);
 assert(ps?.length===f.parts.length);eq(ps.map(x=>x.box),f.parts);eq(ps.map(x=>x.material),f.material);assert(fit.reserved(x.world,...a));parts+=f.parts.length;boxes.push({at:a,parts:f.parts});for(const b of f.parts){const c=a.map((v,i)=>v+(b[i]+b[i+3])/2),body=[...c.map(v=>v-.0001),...c.map(v=>v+.0001)];assert(manual?x.world.manual14Collision(body):f.stock.asset.startsWith('pack3:')?!x.world.pack3Runtime.playerFits(body,{overlayOnly:true}).fits:f.stock.asset.startsWith("pack5:")?x.world.pack5Collision(body):pack2BodyIntersects(x.world.getPack2State(...a).id,x.world.getPack2State(...a),a,{x:c[0],z:c[2],feet:c[1]-.0001,radius:.0001,height:.0002}),"Missing actual fitted body collision "+a);let witness=null;for(const axis of [0,2,1])for(const sign of [1,-1])for(const spread of [.25,.5,.75]){const point=b.slice(0,3).map((v,i)=>v+(b[i+3]-v)*spread),face=sign===1?b[axis]:b[axis+3];point[axis]=face-sign*.003;if(point.some(v=>v<0||v>1))continue;const eye=point.map((v,i)=>a[i]+v),dir=[0,0,0];dir[axis]=sign;const h=rayFn(eye,dir),stock=raycastShapes(eye,dir,(x,y,z)=>[x,y,z].join()===a.join()?{boxes:stockBoxes}:null,.006);if(h&&h.cell.join()===a.join()&&Math.abs(h.distance-.003)<1e-6&&(!stock||stock.distance>h.distance+.0005)){witness={eye,dir,distance:h.distance,stockDistance:stock?.distance??null};break;}}assert(witness,'No actual fitted pad-distinct stock selection ray '+a.join()+' '+JSON.stringify(b));for(let i=0;i<8;i++){const corner=a.map((v,k)=>v+b[k+3*((i>>k)&1)]);assert(verts.has(vertexKey(...corner)),'Missing actual composed fitted vertex '+corner.join());}witnesses.push({at:a,box:b,owner:f.stock.asset,ray:witness,visibleCorners:8});}}
for(const r of pack5){const st=x.world.pack5Layer.cell(r.at);assert(st?.symbolicId===r.asset&&st.variant===r.variant);}
for(const r of live)eq(x.world.get(...r.at),r.id);for(const r of wood)eq(x.world.get(...r.at),r.id);for(const r of roof)eq(x.world.pack3Runtime.get(r.at).asset,r.asset);const portals=bp.openings.map(({x,y,z,facing})=>({at:[x,y,z],from:'outside',facing}))
eq(portals.map(({at,facing})=>({at,facing,road:true})),contract.entrances)
const entry=portals.find(v=>v.from==='outside').at,near=([x,y,z])=>[[x+1,y,z],[x-1,y,z],[x,y,z+1],[x,y,z-1]],pose=v=>{const [x,feet,z]=to(v);return{x:x+.5+(market&&v[0]===entry[0]&&v[2]<=entry[2]+1?.1:0),feet,z:z+.5}},free=v=>{const p=pose(v);return !collides(x.world,p.x,p.feet,p.z)&&collides(x.world,p.x,p.feet-.04,p.z)};const allowed=new Map()
const routeExtras=[]
for(const t of bp.navigation.nodes)routeExtras.push([t.x,t.y,t.z])
for(const t of bp.clearances)for(let dx=0;dx<t.width;dx++)for(let dz=0;dz<t.depth;dz++){
 const v=[t.x+dx,t.y,t.z+dz]
 assert(free(v),'Clearance blocked '+v)
}
 for(const t of placements.filter(v=>v.role==='floor')){
  const [a,h,c]=t.at,v=[a,h+1,c]
  if(free(v))allowed.set(v.join(),v)
 }

assert(allowed.has(entry.join()))
for(const v of allowed.values())assert(free(v),'Actual original walk cell unsupported/blocked '+v);const queue=[entry],prior=new Map([[entry.join(','),null]]);for(const v of queue)for(const n of near(v)){if(market&&v===entry&&n[0]!==v[0])continue;if(!allowed.has(n.join(','))||prior.has(n.join(',')))continue;const a=pose(v),b=pose(n);for(let i=1;i<=4;i++){const t=i/4;assert(!collides(x.world,a.x+(b.x-a.x)*t,a.feet,a.z+(b.z-a.z)*t),'Actual walk edge blocked '+v+' '+n);}prior.set(n.join(','),v);queue.push(n);}
const fixtures=[]
for (const m of bp.modules.filter(m=>m.cells.some(c=>["pack4:056","pack4:057"].includes(c[3]))||/grind|axle|stream-bearing|quern|wind-casing|beam-stacks|hauling-ramp|stock-reserve|barrel platform/.test(m.role))){
 const footprint=m.cells.filter(v=>v[1]===2).map(v=>v.slice(0,3))
 if(!footprint.length)continue
 const visits=footprint.flatMap(near).filter(v=>prior.has(v.join()))
 assert(visits.length,'No outside access to fixture bank '+m.role)
 routeExtras.push(visits[0],visits.at(-1))
}
for(const f of bp.features.filter(f=>f.assetRef&&f.position[1]===2)){
 const v=[f.position,...near(f.position)].find(a=>prior.has(a.join()));assert(v,'Unreachable feature '+f.name);routeExtras.push(v)
}
const access=fixtures.map(r=>near(r.at).find(v=>prior.has(v.join())))
assert(access.every(Boolean))
const targets=[...portals.map(p=>p.at),...routeExtras,...access],routes=[];for(const t of targets){assert(prior.has(t.join(',')));let a=t,path=[];while(a){const p=pose(a);path.push({x:p.x-.5,feet:p.feet,z:p.z-.5});a=prior.get(a.join(','))}path.reverse();const fw=travel(x.world,path),rv=travel(x.world,path.toReversed());assert(fw.ok&&rv.ok,JSON.stringify({t,fw,rv}));routes.push({t,points:path.length,fw,rv});}if(phase==='cold'){
 const {world,store}=x,manual=session.manual14
 function measure(){
 assert(sourceLocalFixtureMount(world,manual.snapshot()))
 const cells=[]
 for(const r of placements){
  const at=to(r.at)
  if(['builtin:stone','builtin:wood'].includes(r.asset)){eq(world.get(...at),r.asset==='builtin:stone'?BLOCK.STONE:BLOCK.WOOD);cells.push(r);continue}
  const d=resolveHearthCell(r)
  session.registerUpperTradeCell(...at)
  if(/^pack[14]:/.test(r.asset)){
   const v=layer.get(at)
   eq(v.asset,r.asset);eq(v.numericId,d.numericId);
   if(r.variant==='paired-stone-slab'){
    eq(v.variant,r.variant);if(r.at[1]===1)eq(world.get(at[0],at[1]-1,at[2]),BLOCK.STONE)
    else {eq(r.role,'flour export barrel platform');eq(layer.get([at[0],at[1]-1,at[2]]).variant,'paired-stone-slab');eq(layer.get([at[0],at[1]+1,at[2]]).asset,'pack1:007')}
    eq(v.shape.collisionBoxes,[[0,0,0,1,1,1]])
   }
eq(v.orientation,d.orientation)
   if(r.asset==='pack4:030'){
    const render=t=>meshManual14Chunk({world,entries:()=>[t]},...manual14ChunkKey(at).split(',').map(Number))
    const a=render(v),b=render({...v,fittedParts:undefined,shape:v.fittedStockShape})
    assert(a.transparent.length);eq(a.transparent,b.transparent)
   }
  }else if(r.asset.startsWith('pack2:')){
   const v=world.getPack2State(...at);eq(v.id,d.numericId);eq(v.rotation,d.orientation)
  }else if(r.asset.startsWith('pack3:')){
   const v=world.pack3Runtime.get(at);eq(v.asset,r.asset);eq(v.yaw,d.orientation)
  }else{
   const v=world.pack5Layer.cell(at);eq(v.symbolicId,r.asset);eq(v.rotation,d.orientation);eq(v.variant,r.variant)
  }
  cells.push(r)
 }
 eq(hash(cells),p.stockRowsSha256)
 session.registerRoofPlacements(placements.filter(r=>r.asset.startsWith('pack3:')).map(r=>({at:to(r.at)})))
 const sections=session.validateUpperFurnishings().sort((a,b)=>a.key.localeCompare(b.key))
 return {sections,stock:hash(cells),owners:cells.length,originalTransparent:cells.filter(r=>r.asset==='pack4:030').length,revision:store.revision,disk:hash(snapshot()),profile:p.profileSha256}
}
const before=measure()
const probe=placements.filter(t=>t.role==='floor').map(t=>to(t.at)).map(([x,y,z])=>[x,y+1,z]).find(a=>!world.get(...a)&&!layer.get(a)&&!world.pack5Layer.cell(a)&&!world.pack3Runtime.get(a)&&!fit.reserved(world,...a))
assert(probe)
fault=true
const failed=manual.placeMany([{asset:'pack4:057',numericId:170,at:probe,orientation:0}])
assert(!failed.ok&&activated&&/controlled rebuild failure/.test(failed.reason),failed.reason)
eq(layer.get(probe),null);eq(snapshot(),read('saved'));eq(measure(),before)
write('guard',{...before,probe,failed,activated,pid:process.pid})
console.log(i,'guard PASS')

}
return{phase,rows:layer.size(),live:live.length,posts:wood.length,roof:roof.length,pack5:pack5.length,fittedParts:parts,fittedSha:hash(boxes),actualRayMeshWitnesses:witnesses,actualRayMeshCount:witnesses.length,walkable:prior.size,routeTargets:routes,playerRetained:true};}
if(mode==='warm'){
 const warm=verify(s,'warm',layers)
 write('saved',snapshot());write('warm',{pid:process.pid,source,origin,warm,save:hash(snapshot())})
}else if(mode==='cold'){
 const packet=read('warm');eq(packet.origin,origin);eq(packet.source,source);eq(snapshot(),read('saved'));assert.notEqual(packet.pid,process.pid)
 const cold=verify(s,'cold');eq({...packet.warm,phase:'cold'},cold);eq(snapshot(),read('saved'))
 for(const bad of [{...source,recipeSha256:fp.previous},{...source,count:p.manualRows-1},{...source,turns:1},{...source,sourceVersion:fp.previous},{...source,canonicalId:'wrong'}])await assert.rejects(s.store.prepare({sources:[bad],pages:[]}));const denied=await openManual14ExpandedStore(storage,{...opts,hasWriteAuthority:()=>false});assert(!denied.writable);
 eq(snapshot(),read('saved'))
 write('cold',{pid:process.pid,cold,save:hash(snapshot()),negativeBindings:6})
 const old=new Map(read('before-keys'))
 for(const [k] of snapshot())if(!old.has(k))storage.removeItem(k)
 for(const [k,v] of old)storage.setItem(k,v)
 eq(snapshot(),read('before-keys'))
}else if(mode==='rollback'){
 eq(snapshot(),read('before-keys'))
 const off=mountSettlementConstruction(s.world,s.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:s.store})
 eq(off.manual14.layer.size(),0);eq(s.world.pack3Runtime.size(),0);eq(s.world.pack5Layer.count(),0);eq(s.world.get(...player),61)
 for(const r of placements)eq(s.world.get(...to(r.at)),0)
 eq(snapshot(),read('before-keys'));write('rollback',{pid:process.pid,base:hash(snapshot()),checked:placements.length,player:true})
}else throw Error('Unknown phase')
console.log(i,mode,'PASS')
