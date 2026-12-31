import {planNativeUpperStaging as stage}from'./src/world-height-budget.mjs'
import {withVerifiedClearance}from'./src/civilization/settlement-fit.mjs'
import {createTradeFixtureContract as trade}from'./builder/tools/building-pool/fixture-placement-contracts.mjs'
import {originalInstitutionPlacement as op} from './src/civilization/original-institution.mjs'
import {evidence}from'./check.mjs'
import {worldSlotKey} from './src/seeds.mjs'
import {saveFingerprint} from './src/persistence.mjs'
import {BIOME_PROFILE_SUFFIX,readFourRegionProfile} from './src/manual-biomes/profile-storage.mjs'
import {saveM2World,openM2World,planM2WorldChoice} from './src/manual-biomes/m2-runtime-bridge.mjs'
import{createPack5LiveAdapter as pack5}from'./src/pack5-integration/live-adapter.mjs';import{fittedBearingRuntime as fit}from'./src/civilization/fitted-bearing-runtime.mjs';
import{openManual14ConstructionWorldStorage as port}from'./src/civilization/manual14-construction-world-storage.mjs'
import{Pack2LiveWorld,savePack2LiveWorld,loadPack2LiveWorld,pack2StorageKey}from'./src/pack2-world.mjs'
import{pack2WorldVertices,pack2BodyIntersects}from'./src/pack2-integration.mjs'
import{manual14ChunkKey}from'./src/builder-assets/manual14-mesh.mjs'
function pageRows(entries){
 const m=new Map()
 for(const row of entries){const key=manual14ChunkKey(row.at);if(!m.has(key))m.set(key,{key,changes:[]});m.get(key).changes.push({at:row.at,row})}
 return [...m.values()]
}
import {mountSettlementConstruction}from'./src/civilization/settlement-materializer.mjs'
import{manual14ExpandedKeys,openManual14ExpandedStore,prepareManual14Expansion}from'./src/builder-assets/manual14-expanded-store.mjs'
import {prepareManual14LegacyPages}from'./src/builder-assets/manual14-expanded-documents.mjs';import{MANUAL14_FORMAT}from'./src/builder-assets/manual14-layer.mjs'
import fs from'node:fs';import assert from'node:assert/strict'
import{VoxelWorld,BLOCK}from'./src/voxel.mjs'
import{resolveOriginalManual14Construction as resolve}from'./src/civilization/manual14-expanded-world.mjs'
import{sourceLocalProfile}from'./src/civilization/combined-source-local-registry.mjs'
import{createManual14SectionView as mount}from'./src/builder-assets/manual14-layer.mjs'
import{meshManual14Chunk as mesh}from'./src/builder-assets/manual14-mesh.mjs'
import{encodeManual14ExpandedDocument as encode,verifyManual14ExpandedDocument as verify,fingerprintManual14Rows as fingerprint}from'./src/builder-assets/manual14-expanded-documents.mjs'
import{resolveManualFivePackAsset as stock}from'./src/builder-assets/manual-five-pack.mjs'

import {createPack3LiveBridge} from './src/builder-assets/pack3-live.mjs'
import {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld} from './src/manual-biomes/profile-world.mjs'
import {originalModulePlacement as mp} from './src/civilization/original-module-placement-contract.mjs'
import {createPlacementContract as cp} from './builder/src/building-pool/unified/placement.mjs'
import {armorers} from './src/civilization/original-armorers.mjs'
import {collides} from './src/voxel.mjs'
const scope={seed:2131249359,generator:'mythwrought-world-ascension-v120'}

import{originalModuleStaticPlacements as positions}from './src/civilization/settlement-materializer.mjs'
import{smallBarracksSource as allowed}from './src/civilization/small-barracks-sources.mjs'
import{createHash}from 'node:crypto'
const sha=b=>createHash('sha256').update(JSON.stringify(b)).digest('hex'),read=f=>JSON.parse(fs.readFileSync(f+'.json'))
const b=read('after'),d=read('before'),c=read('contract'),site=JSON.parse(fs.readFileSync('classes'))[b.biome+','+b.size].selected
const origin=[131,13,131],cold=process.argv[2]==='cold',i=37
assert.equal(site,'village')
assert.equal(b.id,'r3:barracks:enchanted-forest:small:2')
assert.equal(sha(b),'2f688bdeb66f263b1e3749668a8ec3ca0f582038cfaaa7c9c4165e48f58a40d1')
assert.equal(sha(d),'38ada84875abc66e3df08ef5b679f64c19cc8084c120ad471e760640e04cd961')
assert.throws(()=>positions({...b,biome:'snow'},sha(b)))
assert.throws(()=>positions({...b,id:d.id.replace('forest','forest-x')},sha(b)))
const reverted=structuredClone(b)
for(const [index,row]of read('removed'))reverted.modules[4].cells.splice(index,0,row)
reverted.architecture.sourceCellCount+=6
assert.equal(sha(reverted),sha(d))
for(const [x,u]of [[b,c],[d,read('oldContract')]]){
 assert.equal(allowed(x.id,sha(x),x.biome),x===d)
 assert.deepEqual(cp(mp(x,sha(x),x.biome)),u)
}
assert(!allowed(b.id,sha(b),'snow')&&!allowed(b.id,'0'.repeat(64),b.biome))
assert.throws(()=>positions(d,sha(b)));assert.throws(()=>positions(b,sha(d)))
assert.deepEqual({...c,sourceVersion:sha(d)},read('oldContract'))
const rows=JSON.parse(JSON.stringify(positions(b,sha(b)))),prior=read('prior')
assert.deepEqual(rows,read('rows'))
const mask=new Set(read('removed').map(([,t])=>t.slice(0,3).join()))
assert.deepEqual(prior.filter(x=>!mask.has(x.at.join())),rows)
const a=new Map(b.modules.flatMap(m=>m.cells.map(x=>[x.slice(0,3).join(),m.role])))
for(const row of rows){
 row.role=a.get(row.at.join())
 row.orientation=typeof row.orientation==='number'?row.orientation:['north','east','south','west'].indexOf(row.orientation??'north');assert(row.orientation>=0)
}
const at=t=>t.at.map((x,j)=>x+origin[j]),inst={overlay:{doors:[]}}
const prefix=(process.env.RUN??'out')+'-'+i+'/',keys=manual14ExpandedKeys(scope.seed)
fs.mkdirSync(prefix,{recursive:true})
const pristine=()=>Object.fromEntries(fs.readdirSync(prefix).filter(n=>decodeURIComponent(n).startsWith('mythwrought')).map(n=>[decodeURIComponent(n),fs.readFileSync(prefix+n,'utf8')]))
const path=k=>prefix+encodeURIComponent(k)
const storage={getItem:k=>fs.existsSync(path(k))?fs.readFileSync(path(k),'utf8'):null,setItem(k,v){fs.writeFileSync(path(k),v)},removeItem(k){fs.rmSync(path(k),{force:true})}}
if(!cold){
 assert.deepEqual(pristine(),{})
 storage.setItem('mythwrought.private.other','untouched')
 fs.writeFileSync(prefix+'original',JSON.stringify(pristine()))
}
const target=storage
let world; if(!cold){
 const raw=JSON.stringify(fourRegionProfile(scope.seed,scope.generator))
 for(const end of ['-journal',''])storage.setItem(worldSlotKey(scope.seed)+BIOME_PROFILE_SUFFIX+end,JSON.stringify({version:1,checksum:saveFingerprint(raw),raw}))
 world=new FourRegionWorld(scope.seed,readFourRegionProfile(target,scope.seed).profile)
}else{
 const saved=openM2World(target,planM2WorldChoice(String(scope.seed)))
 assert.equal(saved.source,'primary');assert(saved.world.base instanceof FourRegionWorld)
 world=saved.world.base
}
if(!cold){const check=new Map(rows.map(r=>[at(r).join(),at(r)]));for(const {x,y,z,width,height,depth}of b.clearances)for(let u=x;u<x+width;u++)for(let v=z;v<z+depth;v++)for(let k=0;k<height;k++){const t=at({at:[u,y+k,v]});check.set(t.join(),t)}const blocked=[];let clearCount=0;for(const t of check.values()){const val=world.get(...t);if(val!==BLOCK.AIR){if(val!==world.naturalAndLandmarkBlock(...t)||val===BLOCK.WATER)blocked.push({at:t,val});else clearCount++}}fs.writeFileSync(prefix+'terrain-source-preflight.json',JSON.stringify({authority:false,sourceOnly:true,checked:check.size,clearCount,blocked}),{flag:'wx'});assert.equal(blocked.length,0,'Source-only terrain control blocked')}
const cleared=new Map();for(const t of rows){
 const pos=at(t)
 if(t.asset.startsWith('builtin:')){const v={'builtin:wood':4,'builtin:stone':3,'builtin:crystal':5}[t.asset];if(!cold&&world.get(...pos)!==v)assert(world.set(...pos,v));assert.equal(world.get(...pos),v)}
 else if(!cold&&world.get(...pos)!==0){
 if(t.asset.startsWith('pack3:')){const k=world.naturalAndLandmarkBlock(...pos);assert.equal(world.get(...pos),k);cleared.set(pos.join(),k)}
 assert(world.set(...pos,0))}
}
const headroom=[]
const occupied=new Set(rows.map(r=>r.at.join()))
for(let r of rows.filter(t=>t.role==='floor'))for(let j of [1,2,3]){
 const a=[r.at[0],r.at[1]+j,r.at[2]]
 if(occupied.has(a.join()))continue
 const q=at({at:a})
 if(!cold&&world.get(...q)!==0){
  headroom.push([a,world.get(...q)])
  assert(world.set(...q,0))
 }
 if(cold&&!inst.overlay.doors.some(d=>d.cells.some(u=>u.join()===a.join())))assert.equal(world.get(...q),0)
}
if(!cold)fs.writeFileSync(prefix+'headroom',JSON.stringify(headroom))
const base=world
if(!cold){
 
 world=new Pack2LiveWorld(base)
 for(const x of rows.filter(v=>v.asset.startsWith('pack2:'))){
  const r=stock(x.asset,{orientation:x.orientation})
  assert(world.placePack2(...at(x),r.numericId,{rotation:r.orientation}))
 }
 for(let d of inst.overlay.doors)for(let a of d.cells){
   const r=stock(d.asset,{orientation:d.yaw,state:{rotation:d.yaw,open:true}})
   assert(world.placePack2(...at({at:a}),r.numericId,{rotation:d.yaw,open:true}))
 }
 const report=saveM2World(target,world,{select:false});assert(report.ok,JSON.stringify(report))
 const roof=rows.filter(v=>v.asset.startsWith('pack3:')).map(v=>({at:at(v),asset:v.asset,orientation:v.orientation,authoredRoof:true}))
 if(roof.length){const result=createPack3LiveBridge(world,target).placeMany(withVerifiedClearance(roof,cleared),{allowAuthoredRoofs:true,allowCleared:cleared.size>0});assert(result.ok,JSON.stringify(result))}
 const layers=mountSettlementConstruction(world,target,{allowCompactPack1:false})
 let raw=rows.filter(t=>t.asset==='pack4:057').map(t=>({at:at(t),asset:t.asset,numericId:stock(t.asset).numericId,orientation:t.orientation}))
 let put=layers.manual14.placeMany(raw);assert(put.ok,JSON.stringify(put))
 for(const r of rows.filter(t=>t.asset.startsWith('pack5:'))){
  let q=layers.pack5.layer.place(r.asset,at(r),r.orientation,r.variant);assert(q.ok,JSON.stringify(q))
 }
 layers.pack5.save()
}else{const loaded=loadPack2LiveWorld(target,base);assert(!loaded.recovered);world=loaded.world}
const layers=mountSettlementConstruction(world,target,{allowCompactPack1:false})
for(const r of rows)layers.registerUpperTradeCell(...at(r))
layers.registerRoofPlacements(rows.filter(t=>t.asset.startsWith('pack3:')).map(t=>({at:at(t)})))
const sections=layers.validateUpperFurnishings()
const measured=[...layers.manual14.layer.sectionKeys()].map(k=>{const m=mesh(layers.manual14.layer,...k.split(',').map(Number));assert(!m.compactPack1);return [k,m.vertices]})
const schedule=stage(sections.map(({key:section,bytes})=>({section,bytes})))
assert(schedule)
if(!cold)fs.writeFileSync(prefix+'actual-mounted-raw-bank.json',JSON.stringify(pristine()),{flag:'wx'});
const result=evidence(world,rows,origin,b)
if(!cold){assert.deepEqual(JSON.parse(fs.readFileSync(prefix+'actual-mounted-raw-bank.json')),pristine());fs.writeFileSync(prefix+'after',JSON.stringify(pristine()),{flag:'wx'})}
else{
 const before=JSON.parse(fs.readFileSync(prefix+'original')),after=JSON.parse(fs.readFileSync(prefix+'after'))
 assert.deepEqual(pristine(),after)
 for(let k of Object.keys(after))if(after[k]!==before[k]){assert.equal(storage.getItem(k),after[k]);if(before[k]===undefined)storage.removeItem(k);else storage.setItem(k,before[k])}
 assert.deepEqual(pristine(),before)
}
const output={authority:false,sourceOnly:true,id:b.id,version:sha(b),contract:sha(c),site,origin,cold,schedule,sections,measured,result};fs.writeFileSync(prefix+(cold?'current-cold.json':'current-warm.json'),JSON.stringify(output),{flag:'wx'});console.log(JSON.stringify(output))
