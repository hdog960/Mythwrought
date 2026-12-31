import {openNorthControl} from './src/builder-assets/scout2-north.mjs'
import {stepPlayer} from './src/physics.mjs';
import{collides}from'./src/voxel.mjs';
import{buildReviewedHearthOverlay}from'./src/civilization/reviewed-hearth-overlay.mjs';
import {placeVillageTrade} from './src/civilization/trade-materializer.mjs';
import{placeHouse}from'./src/civilization/hearth-materializer.mjs';
import{originalModuleStaticPlacements}from'./src/civilization/settlement-materializer.mjs';
import{sourceLocalFixtureMount}from'./src/civilization/combined-source-local-registry.mjs';
import{inspectOriginalBlacksmithWorkplace}from'./src/civilization/original-blacksmith-workplace.mjs';
import{familyForgeForId}from'./src/civilization/original-blacksmith-family-candidates.mjs';
import{pack2WorldVertices,pack2RayHit,pack2ShapeOf,pack2BodyIntersects}from'./src/pack2-integration.mjs';
import{UPPER_MIN_Y}from'./src/world-height.mjs';

import{raycastShapes}from'./src/voxel-shape-interactions.mjs';
import{CHUNK_SIZE}from'./src/voxel.mjs';
import{runtimeSectionForY}from'./src/world-height.mjs';

import fs from'node:fs';
import assert from'node:assert/strict';
import{createHash}from'node:crypto';
import{execFileSync}from'node:child_process';
import{FourRegionWorld,fourRegionProfile,restoreFourRegionWorld}from'./src/manual-biomes/profile-world.mjs';
import{saveWorldSafe,saveFingerprint}from'./src/persistence.mjs';
import{villagePlacementSaveKeys}from'./src/civilization/placement-save-repair.mjs';
import{prepareManual14Expansion,manual14ExpandedKeys,openManual14ExpandedStore}from'./src/builder-assets/manual14-expanded-store.mjs';
import{resolveOriginalManual14Construction}from'./src/civilization/manual14-expanded-world.mjs';
import{fingerprintManual14Rows}from'./src/builder-assets/manual14-expanded-documents.mjs';
import{openManual14ConstructionWorldStorage}from'./src/civilization/manual14-construction-world-storage.mjs';
import{mountSettlementConstruction}from'./src/civilization/settlement-materializer.mjs';
import{loadPack2LiveWorld,savePack2LiveWorldWithRebuild,readPack2SaveGeneration}from'./src/pack2-world.mjs';
import{createPack3LiveBridge}from'./src/builder-assets/pack3-live.mjs';
import{withVerifiedClearance}from'./src/civilization/settlement-fit.mjs';
import{resolveHearthCell}from'./src/civilization/hearth-materializer.mjs';
import{inventoryWorktableOverrides}from'./src/civilization/reviewed-hearth-overlay.mjs';
import{inventoryInspectionFor}from'./src/civilization/original-inventory-inspection.mjs';
import{fittedBearingRuntime as fit}from'./src/civilization/fitted-bearing-runtime.mjs';
import{meshManual14Chunk,manual14ChunkKey}from'./src/builder-assets/manual14-mesh.mjs';
import{BLOCK}from'./src/voxel.mjs';
import{traverseRetainedDescent as travel}from'./src/living-underworld/retained-switchback-descent-route.mjs';

import {openStructuralIntake} from './src/civilization/fitted-yard-source.mjs'
import {openUnifiedBuildingCatalog} from './src/building-pool/unified/catalog.mjs'
import {physical,read,get,hash,desk,boxes as stockGeometry} from './base.mjs'
const catalog=await openUnifiedBuildingCatalog({readJson:read})
const eq=assert.deepStrictEqual,j=read,mode=process.argv[2],info=read('stats.json')
async function run(id){
 const fp=fit.sourceProfiles.find(x=>x.canonicalId===id),p=fp,dir='',artifact='banks/'+id.replaceAll(':','_'),seed=1417612859,scope={seed,generator:'mythwrought-world-ascension-v120'},origin=info[id].origin??[469,17,471],to=a=>a.map((v,i)=>v+origin[i])
 const prior=j(dir+'priorContract.json'),{source,resolveSource,blueprint:bp,contract}=await openStructuralIntake(catalog,prior,origin)
 await assert.rejects(openStructuralIntake(catalog,prior,[origin[0],18,origin[2]]));eq(bp,j(dir+'after.json'));eq(contract,j(dir+'contract.json'));eq(hash(prior),p.oldContract)
 await assert.rejects(openStructuralIntake(catalog,{...prior,setbacks:999},origin))
 await assert.rejects(resolveSource({...source,origin:[0,0,0]}))
 console.log('Authenticated',p.sourceVersion);const {r,c}=await get(bp,p.sourceVersion,id);eq(c,contract)
 const {validateBlueprint}=await import('./src/building-pool/roadmap-2a/schema.mjs')
 validateBlueprint(bp);validateBlueprint(j('before.json'));eq(hash(bp),p.sourceVersion)
 eq(hash(r),p.stockRowsSha256)
 await assert.rejects(fit.bindBlueprint(p,bp,c,r.slice(1)))
 const contacts={}
 for(const k of ['visible','collision']){
  const q=physical(r,k,new Map(p.sites.map(x=>[String(x.at),x.parts])))
  if(q.missing.length)console.log('LOOSE',id,k,q.missing.length,JSON.stringify(q.missing.slice(0,4)));eq(q.missing.length,0);contacts[k]={parts:q.parts,rooted:q.rooted,geometry:q.geometry,links:q.links,contacts:q.contacts}
 }
const top=t=>['curio-arcade-stack','festival-curio-stack'].includes(t.variant)&&t.at[1]===3;
for(const t of r.filter(top)){
 const [x,y,z]=t.at,low=r.find(q=>q.at.join()===[x,2,z].join());eq(low.variant,t.variant);eq(low.orientation,t.orientation);
 eq(resolveHearthCell(low).occupiedOffsets,[[0,0,0],[0,1,0]]);
}
const authored={original:bp,staticPlacements:r.filter(t=>!top(t)),doors:[]};
const portalCells=bp.openings.filter(q=>q.type!=='window').sort((a,b)=>Number(b.type==='entrance')-Number(a.type==='entrance')).map(q=>({at:[q.x,q.y,q.z]})),floor=r.filter(t=>t.role==='floor').map(t=>[t.at[0],2,t.at[2]]),filled=new Set(r.map(t=>String(t.at)))
const walk=floor.filter(([x,y,z])=>![y,y+1].some(h=>filled.has([x,h,z].join())))
const placements=authored.staticPlacements;
 eq((await get(j(dir+'before.json'),p.previous,id)).c,prior);
 const rec=await import('./src/civilization/original-trade-shop-fixtures.mjs');
 if(bp.routeTargets?.length)eq(rec.readTradeShopFixtures(bp,t=>t.material==='pack5:086'?'ledger-service':'curio-arcade'),p.profile.scout4Choices.filter(t=>t.asset.startsWith('pack5:')));

eq(placements.length+r.filter(top).length,p.sourceRows);
assert(authored.doors.length===0);
const memory=(rows=[])=>{const m=new Map(rows);
return{get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(String(k))??null,setItem:(k,v)=>m.set(String(k),String(v)),removeItem:k=>m.delete(String(k)),snapshot:()=>[...m].sort((a,b)=>a[0].localeCompare(b[0]))}};
let storage=memory();
const keys=manual14ExpandedKeys(seed),profileKeys=villagePlacementSaveKeys(seed,{includePack3:true}).profile,profileRaw=JSON.stringify(fourRegionProfile(seed,scope.generator));
for(const k of profileKeys)storage.setItem(k,JSON.stringify({version:1,raw:profileRaw,checksum:saveFingerprint(profileRaw)}));
const opts={...scope,resolveSource,hasWriteAuthority:()=>true},exp=await prepareManual14Expansion(storage,opts);
for(const[k,v]of Object.entries(exp.staged))storage.setItem(exp.keys[k],v);
async function reopen(st){const store=await openManual14ExpandedStore(st,opts);
assert(store.writable&&store.state==='current');
const port=openManual14ConstructionWorldStorage(st,{...scope,constructionFence:st.getItem(keys.fence),manual14(){const{primary,previousGood}=store.currentImages();
return[primary,previousGood]},hasWriteAuthority:()=>true}),raw=st.getItem(villagePlacementSaveKeys(seed,{includePack3:true}).base[0]),base=raw?restoreFourRegionWorld(JSON.parse(raw),fourRegionProfile(seed,scope.generator)):new FourRegionWorld(seed,fourRegionProfile(seed,scope.generator)),{world,recovered}=loadPack2LiveWorld(port,base);
assert(!recovered);await openNorthControl(world,j('before.json'),prior,origin);
return{store,port,base,world};
}const save=({port,world})=>{const z=savePack2LiveWorldWithRebuild(port,world,()=>{},{expectedGeneration:readPack2SaveGeneration(port,seed)});
assert(z.ok,z.reason)};
const player=[50,42,50],fills=contract.foundations.map(([x,z])=>to([x,-1,z])),plan={canonicalId:p.canonicalId,sourceVersion:p.sourceVersion,turns:0,origin,foundation:contract.foundations.map(([x,z])=>({x:origin[0]+x,z:origin[2]+z,fromY:origin[1]-1,toYExclusive:origin[1]})),foundationCells:fills.length,entrances:contract.entrances.map(e=>({...e,at:to(e.at)}))};
const doorCells=bp.openings.filter(q=>q.type==='entrance').flatMap(q=>[to([q.x,q.y,q.z]),to([q.x,q.y+1,q.z])]);
let s,before,layers;
if(mode==='warm'){s=await reopen(storage);
eq(s.world.get(...player),0);
assert(s.world.placePack2(...player,61,{rotation:0}));
assert(saveWorldSafe(s.port,s.base,{select:false}).ok);
save(s);
before=storage.snapshot();
for(const x of fills)assert(s.world.get(...x)===0,"controlled ground occupied "+x);
for(const r of placements)assert(s.world.get(...to(r.at))===0,"controlled source occupied "+to(r.at));
console.log("prepare");const prepared=await s.store.prepare({sources:[source],pages:[]});
layers=mountSettlementConstruction(s.world,s.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:s.store,preparedOriginal:prepared});
console.log("mount");const mounted=placeVillageTrade(s.world,layers,bp,{plan,approachFill:[]},to);
console.log("mounted");eq(mounted.fixtureChoices,p.profile.scout4Choices);
eq(mounted.doorCells,doorCells);
assert(sourceLocalFixtureMount(s.world,layers.manual14.snapshot()));

assert(saveWorldSafe(s.port,s.base,{select:false}).ok);
save(s);
}const live=placements.filter(r=>/^(builtin|live):/.test(r.asset)).map(r=>({at:to(r.at),id:{'builtin:stone':BLOCK.STONE,'builtin:wood':BLOCK.WOOD,'builtin:dirt':BLOCK.DIRT,'live:stone':BLOCK.STONE,'live:wood':BLOCK.WOOD,'live:crystal':BLOCK.CRYSTAL,'live:dirt':BLOCK.DIRT,'live:deepstone':BLOCK.DEEPSTONE}[r.asset]})),wood=placements.filter(r=>r.asset.startsWith('pack2:')).map(r=>({at:to(r.at),id:resolveHearthCell(r).numericId})),roof=placements.filter(r=>r.asset.startsWith('pack3:')).map(r=>({asset:r.asset,at:to(r.at)})),pack5=placements.filter(r=>r.asset.startsWith('pack5:')).map(r=>({asset:r.asset,at:to(r.at),variant:resolveHearthCell(r).variant}));

async function verify(x,phase,alreadyMounted){let session=alreadyMounted;
if(!session){const pack3Bridge=createPack3LiveBridge(x.world,x.port);
assert(!pack3Bridge.blocked,phase+' exact '+pack3Bridge.blocked);
session=mountSettlementConstruction(x.world,x.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:x.store,pack3Bridge});
for(const at of [...doorCells,...fills,...r.map(v=>to(v.at))])session.registerUpperTradeCell(...at);}const sections=session.validateUpperFurnishings().sort((a,b)=>a.key.localeCompare(b.key));
console.log("composed",sections.length);const layer=session.manual14.layer;
eq(layer.size(),p.manualRows);
eq(x.world.pack3Runtime.size(),roof.length);
eq(x.world.get(...player),61);
let parts=0;
const boxes=[],witnesses=[],meshes=new Map(),vertexKey=(x,y,z)=>[x,y,z].map(v=>Math.round(v*1000)).join(),makeVertices=arrays=>{const set=new Set();
for(const [arr,stride]of arrays){if(!arr)continue;
for(let i=0;
i<arr.length;
i+=stride)set.add(vertexKey(arr[i],arr[i+1],arr[i+2]));
}return set;
};

const pins=p.profile.hingePair.flatMap(h=>[0,1].map(d=>({...h,at:[h.at[0],2+d,h.at[2]],stock:{asset:"pack2:020"}})))
for(const f of [...pins,...fp.sites]){const a=to(f.at),manual=/^pack[14]:/.test(f.stock.asset);
let ps,stockBoxes,rayFn,verts,shape;

 if(f.stock.asset.startsWith('pack3:')||f.stock.asset.startsWith('biome130:')){
const runtime=x.world.pack3Runtime;
ps=fit.worldParts(x.world,a,f.stock.asset);
stockBoxes=stockGeometry(f.stock,'collision');
if(f.stock.asset.startsWith('pack3:'))eq(runtime.readShape(...a).boxes,[...stockBoxes,...f.parts]);else eq(fit.biomeParts(x.world,a),ps);
rayFn=(eye,dir)=>runtime.target(eye,dir,.006);
const key=[Math.floor(a[0]/CHUNK_SIZE),Math.floor(a[2]/CHUNK_SIZE),runtimeSectionForY(a[1])];
verts=meshes.get(key.join());
if(!verts){const mesh=meshManual14Chunk(layer,...key);verts=makeVertices([[mesh.opaque,9],[mesh.transparent,9],[mesh.indexedOpaque?.vertices,9],[mesh.packedOpaque?.vertices,8],[mesh.indexedTransparent?.vertices,9]]);meshes.set(key.join(),verts)}
}
else if(manual){const row=layer.get(a);
assert(row?.fittedParts?.length===f.parts.length);
ps=row.fittedParts;
stockBoxes=row.fittedStockShape.selectionBoxes;
eq(row.shape.collisionBoxes.slice(-f.parts.length),f.parts);
eq(row.shape.selectionBoxes.slice(-f.parts.length),f.parts);
eq(row.shape.visibleBoxes.slice(-f.parts.length),f.parts);
rayFn=(eye,dir)=>layer.target(eye,dir,.006);
const key=[Math.floor(a[0]/CHUNK_SIZE),Math.floor(a[2]/CHUNK_SIZE),runtimeSectionForY(a[1])];
verts=meshes.get(key.join());
if(!verts){const mesh=meshManual14Chunk(layer,...key);
verts=makeVertices([[mesh.opaque,9],[mesh.transparent,9],[mesh.indexedOpaque?.vertices,9],[mesh.packedOpaque?.vertices,8],[mesh.indexedTransparent?.vertices,9]]);
meshes.set(key.join(),verts);
}}
 else if(f.stock.asset.startsWith('pack2:')){const state=x.world.getPack2State(...a);
assert(state);
ps=fit.pack2Parts(state,a);
stockBoxes=pack2ShapeOf(state.id,state).boxes;
rayFn=(eye,dir)=>{const h=pack2RayHit(state.id,state,eye,dir,a,.006);
return h?{...h,cell:a}:null};
verts=makeVertices([[pack2WorldVertices(state.id,state,a),9]]);
}
 else if(f.stock.asset.startsWith('pack5:')){const state=x.world.pack5Layer.cell(a);
assert(state);
ps=fit.worldParts(x.world,a,state.symbolicId);
shape=resolveHearthCell(f.stock);
stockBoxes=['curio-arcade-stack','festival-curio-stack'].includes(f.stock.variant)?stockGeometry(f.stock,'visible'):shape.selectionBoxes;
rayFn=(eye,dir)=>x.world.pack5Layer.raycast(eye,dir,.006);
const mesh=x.world.pack5Layer.meshAt(a);
assert(mesh);
verts=makeVertices([[mesh.positions,3]]);
if(f.seat==='desk'){
 eq(fit.seat(x.world,a,state.symbolicId),'desk');
 for(const b of desk(f.stock,'visible').slice(6,13)){
  const corner=a.map((v,j)=>v+b[j]);assert(verts.has(vertexKey(...corner)),'Desk vertex '+corner);
  const c=a.map((v,i)=>v+(b[i]+b[i+3])/2);c[1]=a[1]+b[1]+.0003;if(b[2]===.27)c[2]=a[2]+.285;
  assert(x.world.pack5Collision([...c.map(n=>n-.0001),...c.map(n=>n+.0001)]));
  const ray=rayFn([a[0]+b[0]-.002,c[1],c[2]],[1,0,0]);assert(ray&&ray.cell.join()===a.join()&&Math.abs(ray.distance-.002)<1e-6,'Desk ray '+JSON.stringify([b,ray]));
 }
}

}
 else throw Error('Unsupported fitted owner '+f.stock.asset);

 assert(ps?.length===f.parts.length);
eq(ps.map(x=>x.box),f.parts);
eq(ps.map(x=>x.material),f.material);
if(f.stock.asset==='pack2:020')assert(fit.hingeAt(x.world,...a))
else assert(fit.reserved(x.world,...a));
parts+=f.parts.length;
boxes.push({at:a,parts:f.parts});
for(const b of f.parts){const c=a.map((v,i)=>v+(b[i]+b[i+3])/2),body=[...c.map(v=>v-.0001),...c.map(v=>v+.0001)];
assert(f.stock.asset.startsWith('biome130:')?!x.world.pack3Runtime.playerFits(body).fits:f.stock.asset.startsWith("pack3:")?!x.world.pack3Runtime.playerFits(body,{overlayOnly:true}).fits:manual?x.world.manual14Collision(body):f.stock.asset.startsWith("pack5:")?x.world.pack5Collision(body):pack2BodyIntersects(x.world.getPack2State(...a).id,x.world.getPack2State(...a),a,{x:c[0],z:c[2],feet:c[1]-.0001,radius:.0001,height:.0002}),"Missing actual fitted body collision "+a);
let witness=null;probe:
for(const axis of [0,2,1])for(const sign of [1,-1])for(const spread of (f.stock.asset.startsWith('biome130:')?(p.biome==='snow'?[.01,.99,.07,.93,.5]:[.01,.99,.07,.93,.5,.25,.75,.15,.85,.32,.68]):[.25,.5,.75])){const point=b.slice(0,3).map((v,i)=>v+(b[i+3]-v)*spread),face=sign===1?b[axis]:b[axis+3];
point[axis]=face-sign*.003;
if(point.some(v=>v<0||v>1))continue;
const eye=point.map((v,i)=>a[i]+v),dir=[0,0,0];
dir[axis]=sign;
const h=rayFn(eye,dir),stock=stockBoxes.map(box=>raycastShapes(eye,dir,(x,y,z)=>[x,y,z].join()===a.join()?{boxes:[box]}:null,.006)).filter(Boolean).sort((a,b)=>a.distance-b.distance)[0];
if(h&&h.cell.join()===a.join()&&Math.abs(h.distance-.003)<1e-6&&(!stock||stock.distance>h.distance+.0005)){witness={eye,dir,distance:h.distance,stockDistance:stock?.distance??null};
break probe;
}}assert(witness,'No actual fitted pad-distinct stock selection ray '+a.join()+' '+JSON.stringify(b));
for(let i=0;
i<8;
i++){const corner=a.map((v,k)=>v+b[k+3*((i>>k)&1)]);
assert(verts.has(vertexKey(...corner)),'Missing actual composed fitted vertex '+corner.join());
}witnesses.push({at:a,box:b,owner:f.stock.asset,ray:witness,visibleCorners:8});
}}
for(const at of doorCells){
 const door=x.world.getPack2State(...at);
 assert(door?.open&&door.rotation===0&&door.id===resolveHearthCell({asset:'pack2:020'}).numericId);
 assert(pack2WorldVertices(door.id,door,at).length>0&&pack2ShapeOf(door.id,door).boxes.length>0);
}
for(const r of pack5){const st=x.world.pack5Layer.cell(r.at);
assert(st?.symbolicId===r.asset&&st.variant===r.variant);
}
for(const r of live)eq(x.world.get(...r.at),r.id);
for(const r of wood)eq(x.world.get(...r.at),r.id);
for(const r of roof)eq(x.world.pack3Runtime.get(r.at).asset,r.asset);
const hingeChecks=[]
for(const open of [false,true])for(const a of doorCells){
 const w=x.world,prior=w.getPack2State(...a)
 assert(!w.updatePack2State(...a,{...prior,rotation:1}))
 assert(w.updatePack2State(...a,{...prior,open}))
 const state=w.getPack2State(...a),pin=fit.pack2Parts(state,a)[0].box
 eq(state.open,open)
 const boxes=pack2ShapeOf(state.id,state).boxes
 assert(boxes.every(b=>[pin,...boxes.filter(t=>t!==b)].some(t=>[0,1,2].every(d=>Math.min(b[d+3],t[d+3])-Math.max(b[d],t[d])>0))))
 assert(boxes.some(t=>[0,1,2].every(d=>Math.min(pin[d+3],t[d+3])-Math.max(pin[d],t[d])>0)))
 assert(pin[1]===0&&pin[4]===1);hingeChecks.push([a,open,hash(boxes)])
}
const a=x.world,b=bp,test={hingeChecks}
 const here=v=>{const [x,feet,z]=to(v);return{x:x+((v[0]===28||v[0]===29)&&v[2]<=1?.635:.5),feet,z:z+.5}}
 const free=({x,feet,z})=>!collides(a,x,feet,z)&&collides(a,x,feet-.04,z)
 const around=([x,y,z])=>[[x,y,z+1],[x,y,z-1],[x-1,y,z],[x+1,y,z]]
 const occ=new Set(r.filter(t=>[2,3].includes(t.at[1])).map(t=>[t.at[0],2,t.at[2]].join()))
 const full=r.filter(t=>t.role==='floor').map(t=>[t.at[0],2,t.at[2]]).filter(v=>!occ.has(v.join()))
 const blocked=full.filter(v=>!free(here(v))),can=new Set(full.filter(v=>free(here(v))).map(t=>t.join()))
 test.grid={full:full.length,blocked,walk:[]}
 for(const door of b.openings.filter(t=>t.type==='entrance')){
  const start=[door.x,door.y,door.z];if(!can.has(start.join()))continue
  const queue=[start],m=new Map([[start.join(),null]])
  for(const v of queue) next:for(const u of around(v)){
    if(!can.has(u.join())||m.has(u.join()))continue
    const p=here(v),q=here(u)
    for(let i=1;i<=4;i++)if(!free({x:p.x+(q.x-p.x)*i/4,feet:p.feet,z:p.z+(q.z-p.z)*i/4}))continue next
    queue.push(u);m.set(u.join(),v)
  }
  const log={start,reached:m.size,unreachable:full.filter(v=>!m.has(v.join())),routes:[]}
  const targets=b.rooms.map(t=>[t.name,[t.access[0],2,t.access[1]]])
  for(const f of b.voxels.filter(t=>t.kind==='fixture')){
   const ns=around([f.x,2,f.z]);for(const i of [0,1,2,3])if(i===0||can.has(ns[i].join()))targets.push([f.role+'-'+['+z','-z','-x','+x'][i],ns[i]])
  }
  for(const [name,v] of targets){
   if(!m.has(v.join())){log.routes.push({name,v,error:'NO STANDING PATH'});continue}
   const path=[]
   for(let t=v;t;t=m.get(t.join())){const p=here(t);path.unshift({x:p.x-.5,feet:p.feet,z:p.z-.5})}
   const fw=travel(a,path),rv=travel(a,path.toReversed())
   log.routes.push({name,v,digest:hash(path),points:path.length,fw,rv})
  }
  test.grid.walk.push(log)
 }
 test.requiredAccess=test.grid.walk.length===2&&test.grid.walk.every(l=>l.routes.every(t=>t.fw?.ok&&t.rv?.ok))?'No jump from both open thresholds to room points and fixture aisles on this trial. Exterior approach not assessed.':'HOLD'
 test.optionalJump='None tested'
 console.log('grid',test.grid.full,blocked.length,test.grid.walk.map(t=>[t.reached,t.routes.filter(v=>!v.fw?.ok||!v.rv?.ok).map(r=>r.name)]))

assert.equal(test.grid.full,2117);assert.equal(test.grid.blocked.length,0)
assert.equal(test.grid.walk.length,2);for(const t of test.grid.walk){assert.equal(t.reached,2117);assert.equal(t.routes.length,20);for(const w of t.routes)assert(w.fw.ok&&w.rv.ok)}
const more=await (await import('./extra.mjs')).extra({x,session,p,source,bp,r,to,doorCells,origin,id,contract})
return{...more,phase,doorCells,sections,rows:layer.size(),live:live.length,posts:wood.length,roof:roof.length,pack5:pack5.length,fittedParts:parts,fittedSha:hash(boxes),actualRayMeshWitnesses:witnesses,actualRayMeshCount:witnesses.length,...test,playerRetained:true};

}
if(mode==='warm'){
 const saved=storage.snapshot()
fs.writeFileSync('trial.json',JSON.stringify({source,saved,before}))
const warm=await verify(s,'warm',layers)
 fs.writeFileSync(artifact+'.json',JSON.stringify({source,warm,saved,before}))
 console.log('WARM',id)
}else{
 const packet=j('trial.json');eq(packet.source,source)
const coldStorage=memory(packet.saved),cold=await reopen(coldStorage),coldProof=await verify(cold,'cold');
console.log('independent restore checked')
for(let i=0;i<180&&!fs.existsSync(artifact+'.json');i++)await new Promise(done=>setTimeout(done,1000))
const checked=j(artifact+'.json')
eq(checked.saved,packet.saved);eq(checked.source,packet.source);eq(checked.before,packet.before);packet.warm=checked.warm
eq({...packet.warm,phase:'cold'},coldProof);
eq(coldStorage.snapshot(),packet.saved);
for(const bad of [{...source,recipeSha256:fp.previous},{...source,count:p.manualRows-1},{...source,turns:1},{...source,sourceVersion:fp.previous},{...source,canonicalId:'wrong'}])await assert.rejects(cold.store.prepare({sources:[bad],pages:[]}));
const denied=await openManual14ExpandedStore(coldStorage,{...opts,hasWriteAuthority:()=>false});
assert(!denied.writable);
eq(coldStorage.snapshot(),packet.saved);
const rollbackStorage=memory(packet.before),off=await reopen(rollbackStorage),offMount=mountSettlementConstruction(off.world,off.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:off.store});
eq(offMount.manual14.layer.size(),0);
eq(off.world.pack3Runtime.size(),0);
eq(off.world.get(...player),61);
eq(rollbackStorage.snapshot(),packet.before);


 const rollback=hash(packet.before),test=off.store.publish(await off.store.prepare({sources:[source],pages:[]}),{afterWrite(){throw Error('forced rollback')}})
 assert(!test.ok&&test.reason.includes('forced rollback'));eq(rollbackStorage.snapshot(),packet.before)
 fs.writeFileSync('results/'+id.replaceAll(':','_'),JSON.stringify({id,source,classification:p.classification,previous:p.previous,contract:p.placementContractSha256,origin,contacts,windows:fp.sites.filter(f=>f.stock.asset==='pack4:030').length,warm:hash(packet.warm),cold:hash({...coldProof,phase:'warm'}),saved:hash(packet.saved),rollback,proof:coldProof}))
 console.log('COLD',id)
}}
for(let id of Object.keys(info).filter(i=>i.match(process.argv[3]??'.')&&(mode==='cold'||mode==='warm')&&!fs.existsSync('results/'+i.replaceAll(':','_'))).sort((a,b)=>info[a].n-info[b].n)){
 try{await run(id)}catch(e){process.exitCode=1;console.log('FAIL',id,e.stack.slice(0,1750),e.sectionKey,e.renderBudget,e.causeStack)}
}
