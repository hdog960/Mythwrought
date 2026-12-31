import {construction} from './guild-source.mjs'
import {originalInstitutionPlacement,isOriginalInstitutionBlueprint,guildLedgerSpace} from './src/civilization/original-institution.mjs'
import {validateBlueprint} from './src/building-pool/roadmap-4a/schema.mjs'
import {originalGatehouseDoors} from './src/civilization/original-gatehouse-gate.mjs'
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

import {openDetachedHall} from './src/civilization/fitted-yard-source.mjs'
import {openUnifiedBuildingCatalog} from './src/building-pool/unified/catalog.mjs'
import {physical,read,hash,desk,boxes as stockGeometry} from './base.mjs'
const catalog=await openUnifiedBuildingCatalog({readJson:read})
const eq=assert.deepStrictEqual,j=read,mode=process.argv[2],info=read('stats.json')
async function run(id){
 const fp=fit.sourceProfiles.find(x=>x.canonicalId===id),p=fp,dir='holds/'+id.replaceAll(':','_')+'/',artifact='banks/'+id.replaceAll(':','_'),seed=info[id].seed,scope={seed,generator:'mythwrought-world-ascension-v120'},origin=info[id].origin??[469,17,471],to=a=>a.map((v,i)=>v+origin[i])
 const prior=read('priorContract.json'),resolveSource=s=>resolveOriginalManual14Construction(catalog,s)
 assert(!fit.profiles.includes(p));assert.throws(()=>p.profile,/hydrated/)
 if(mode==='cold'){
   const snapshot=read(artifact+'.json'),bank=new Map(snapshot.saved)
   const st={getItem:k=>bank.get(k)??null,setItem:()=>assert.fail('write on restore'),removeItem:()=>assert.fail('delete on restore')}
   const restored=await openManual14ExpandedStore(st,{...scope,resolveSource,hasWriteAuthority:()=>false})
   eq(restored.state,'current',restored.reason);eq(restored.writable,false);eq(restored.view.sources,[snapshot.source]);eq(p.profile.id,read('after.json').localBearings.id)
   console.log('cold directory verified before producing draft')
 }
 const {source,overlay,blueprint:bp,contract}=await openDetachedHall(catalog,prior,origin)
 await assert.rejects(openDetachedHall(catalog,prior,[468,18,470]))
 await assert.rejects(resolveOriginalManual14Construction({get:()=>({...catalog.get(id),sourceVersion:p.sourceVersion})},source))
 await assert.rejects(resolveOriginalManual14Construction({get:()=>catalog.get(id),inspectBlueprint:async()=>({...read('before.json'),cells:[]})},source))

 const rows=await resolveSource(source)
 eq(rows.rows.length,5);eq(await fingerprintManual14Rows(rows.rows,source),source.rowsSha256)

 const {r,c}=construction(bp,p.sourceVersion);eq(c,contract);eq(hash(r),p.stockRowsSha256)
 const original=read('before.json'),inspected=await catalog.inspectPlacementSource(id,p.previous)
 eq(inspected.blueprint,original);eq(inspected.baseFootprint,c.foundations);eq(inspected.navigation,original.navigation)
 eq(bp,read('after.json'));eq(c,read('contract.json'));eq(prior,construction(original,p.previous).c)
 const validated=validateBlueprint(bp)
 eq(validated,{...validateBlueprint(original),rooms:3,occupiedCells:1039,walkableCells:253})
 const {buildM2Next}=await import('./src/building-pool/roadmap-4a/m2-next.mjs')
 const {createPlacementContract}=await import('./src/building-pool/unified/placement.mjs')
 const sib=buildM2Next('r4:guildhall:temperate:small:02'),sh=hash(sib)
 eq(sh,'c67cd028069ab78dec0cf4d4932ddd6254e8cd9335d978d9879e1f5080bf02de')
 const {gunzipSync}=await import('node:zlib')
 const approvals=JSON.parse(gunzipSync(fs.readFileSync('assets/civilization/ordinary-desert-production/production-approvals.json.gz')))
 const siblingContract=approvals.admissions.find(t=>t.canonicalId===sib.id&&t.sourceVersion===sh).placement
 eq(siblingContract,createPlacementContract({...originalInstitutionPlacement(sib,sh).placement,orientations:[0]}))
 assert(!approvals.admissions.some(t=>t.canonicalId===id))
 eq(hash(siblingContract),'be86e2d6ea8de60eab429e8115a411ee2617f800a7784528421f13ead15b6046')
 assert(fs.readFileSync('src/civilization/ordinary-ledger-clerk.mjs','utf8').includes([sib.id,sh,hash(siblingContract)].map(t=>"'"+t+"'").join(', ')))
 const model=sib.cells.find(t=>String(t.at)==='17,1,26')
 eq(guildLedgerSpace(sib).access,[17,1,25])
 eq(bp.cells.at(-1),{...model,at:[10,1,20]})
 eq(bp.cells.slice(0,-1),original.cells);eq(bp.spaces.slice(0,-1),original.spaces)
 eq(bp.openings,original.openings);eq(bp.navigation,original.navigation.filter(t=>String(t.at)!=='10,1,20'))
 eq(guildLedgerSpace(bp).access,[10,1,19])
 eq(c,createPlacementContract(originalInstitutionPlacement(bp,p.sourceVersion).placement))
 eq({...c,sourceVersion:p.previous},prior)
 assert(isOriginalInstitutionBlueprint(bp))
 for(const bad of [{...bp,spaces:original.spaces},{...bp,cells:original.cells},{...bp,navigation:original.navigation}])
  await assert.rejects(fit.bindBlueprint(p,bad,c,r))

 for(let b of [original]){
  eq(guildLedgerSpace(b),undefined);assert(!isOriginalInstitutionBlueprint(b))
  assert.throws(()=>originalInstitutionPlacement(b,hash(b)),/Invalid original institution schema/)
 }
 await assert.rejects(openDetachedHall(catalog,{...prior,setbacks:9},origin))
 await assert.rejects(resolveSource({...source,origin:[0,11,0]}))
 await assert.rejects(fit.bindBlueprint(p,bp,c,r.slice(1)))
 await assert.rejects(fit.bindBlueprint(p,{...bp,cells:bp.cells.slice(1)},c,r))
 const {doors,staticPlacements:placements}=overlay
 eq(placements.map(t=>({...t,role:t.at[1]===0?'foundation':t.role})),r)
 eq(doors,[])
 console.log('intake',id,origin,source)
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
assert(!recovered);
return{store,port,base,world};
}const save=({port,world})=>{const z=savePack2LiveWorldWithRebuild(port,world,()=>{},{expectedGeneration:readPack2SaveGeneration(port,seed)});
assert(z.ok,z.reason)};
const player=[50,42,50],fills=contract.foundations.map(([x,z])=>to([x,-1,z])),plan={canonicalId:p.canonicalId,sourceVersion:p.sourceVersion,turns:0,origin,foundation:contract.foundations.map(([x,z])=>({x:origin[0]+x,z:origin[2]+z,fromY:origin[1]-1,toYExclusive:origin[1]})),foundationCells:fills.length,entrances:contract.entrances.map(e=>({...e,at:to(e.at)}))};
const doorCells=doors.flatMap(d=>d.cells.map(to));eq(doorCells.length,0);
let s,before,layers;
if(mode==='warm'){s=await reopen(storage);
eq(s.world.get(...player),0);
assert(s.world.placePack2(...player,61,{rotation:0}));
assert(saveWorldSafe(s.port,s.base,{select:false}).ok);
save(s);
before=storage.snapshot();
for(const x of fills)assert(s.world.get(...x)===0,"controlled ground occupied "+x);
for(const r of placements)assert(s.world.get(...to(r.at))===0,"controlled source occupied "+to(r.at));
const prepared=await s.store.prepare({sources:[source],pages:[]});
layers=mountSettlementConstruction(s.world,s.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:s.store,preparedOriginal:prepared});

 console.log('prepared',id)
 placeHouses(s.world,layers,[{overlay,plan,at:to,writePack5:false}])
 console.log('placed',id)
 assert(sourceLocalFixtureMount(s.world,layers.manual14.snapshot()))

 assert(saveWorldSafe(s.port,s.base,{select:false}).ok);save(s)
 fs.writeFileSync(artifact+'.json',JSON.stringify({source,saved:storage.snapshot(),before}))
 console.log('saved',id)
 }else{
 const packet=read(artifact+'.json');eq(source,packet.source)
 storage=memory(packet.saved);s=await reopen(storage)
 const pack3Bridge=createPack3LiveBridge(s.world,s.port);assert(!pack3Bridge.blocked)
 layers=mountSettlementConstruction(s.world,s.port,{includePack3:true,allowCompactPack1:true,expandedManual14Store:s.store,pack3Bridge})
 }
 for(const t of r)layers.registerUpperTradeCell(...to(t.at))
 for(const t of doorCells)assert(s.world.getPack2State(...t)?.open)
 const helpers=await import('./route.mjs')
 const evidence=await helpers.verify({s,layers,p,source,bp,contract,to,doorCells,r,origin,id,mode})

 const packet=read(artifact+'.json')

 eq(storage.snapshot(),packet.saved)
 if(mode==='warm'){fs.writeFileSync(artifact+'.warm',JSON.stringify(evidence));console.log('WARM',id);return}
 eq(evidence,read(artifact+'.warm'))
 const coldStorage=storage,cold=s;
 for(const row of rows.rows){
  const at=row.at
  assert.throws(()=>s.store.prepareEdits([{key:manual14ChunkKey(at),changes:[{at,row:null}]}]),/source-local window and backing protected/)
 }
 await assert.rejects(s.store.prepare({sources:[{...source,rowsSha256:p.previous}],pages:[]}),/expanded rows differ/)
 console.log('five protected tombstones and stale row hash refused')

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

 fs.writeFileSync('results/'+id.replaceAll(':','_'),JSON.stringify({id,source,seed,generator:scope.generator,previous:p.previous,contract:p.placementContractSha256,warm:hash(read(artifact+'.warm')),cold:hash(evidence),saved:hash(packet.saved),rollback,forcedRollback:test.reason,proof:evidence}))
 console.log('COLD',id)
}
import {readOriginalWallDoors} from './src/civilization/original-wall-gate-assemblies.mjs'
import {placeHouses} from './src/civilization/hearth-materializer.mjs'
for(const id of Object.keys(info).filter(i=>!process.argv[3]||i.includes(process.argv[3]))){
 try{await run(id)}catch(e){process.exitCode=1;console.log('REFUSAL',id,e.stack,e.causeStack,e.renderBudget,e.indexBudget);fs.writeFileSync(id.replaceAll(':','_')+'.'+mode+'error',JSON.stringify({id,message:e.message,section:e.sectionKey??e.key,details:e.renderBudget??e.indexBudget,stack:e.stack,cause:e.causeStack}))}
}
