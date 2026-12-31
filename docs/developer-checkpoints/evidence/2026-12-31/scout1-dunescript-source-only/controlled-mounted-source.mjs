import {withVerifiedClearance}from'./src/civilization/settlement-fit.mjs'
import {createTradeFixtureContract as trade}from'./builder/tools/building-pool/fixture-placement-contracts.mjs'
import {originalInstitutionPlacement as op} from './src/civilization/original-institution.mjs'
import {evidence}from'./p11.mjs'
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
import{VoxelWorld}from'./src/voxel.mjs'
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
for(let i of process.argv.slice(3))try{
const dir='input/'+i+'/',read=f=>JSON.parse(fs.readFileSync(dir+f+'.json')),b=read('after'),c=read('contract'),origin=JSON.parse(fs.readFileSync('bearing.json'))[i].origin,s={canonicalId:c.canonicalId,sourceVersion:c.sourceVersion,origin,turns:0},p=sourceLocalProfile(s)
if(c.canonicalId!==b.id)assert.equal(sourceLocalProfile({...s,canonicalId:b.id}),undefined)
Object.assign(s,{count:p.rows,recipeSha256:p.recipe})

const pin=fit.candidate(s),priorOwner=null,inst={overlay:{doors:b.openings.filter(t=>t.type==='entrance'&&t.doorSymbol).map(({x,y,z})=>({asset:'pack2:020',cells:[[x,y,z],[x,y+1,z]],yaw:b.localBearings.west?3:0}))}}
const contract=(z,sourceVersion)=>trade(z,{sourceVersion,turns:0,maxFoundationCells:z.voxels.filter(t=>t.kind==='foundation').length*4})
const matrix=JSON.parse(fs.readFileSync('classes'))[b.biome+','+b.size]
assert(p.site&&p.site===matrix.selected&&pin.biome===b.biome)
assert.equal(pin.previous,read('oldContract').sourceVersion)
const rawC=contract(b,s.sourceVersion);assert.deepEqual(cp({...rawC,entrances:rawC.entrances.map(t=>({...t,facing:'west'}))}),c)
assert.deepEqual(contract(read('before'),pin.previous),read('oldContract'))
const catalog={get:id=>id===c.canonicalId?{canonicalId:id,sourceVersion:s.sourceVersion,placement:c,settlements:[p.site]}:undefined,loadBlueprint:async(id,o)=>{assert.equal(id,c.canonicalId);assert.equal(o.settlement,p.site);assert.equal(o.version,c.sourceVersion);return read('after')}}
const wrongClass=p.site==='town'?'village':'town'
await assert.rejects(()=>getBad())
async function getBad(){return resolve({...catalog,get:id=>({...catalog.get(id),settlements:[wrongClass]})},s)}
function originalRows(rows){
 const changes=new Map(b.localBearings.oriented.map(([j])=>[atOriginal(b.voxels[j]),0]))
 function atOriginal({x,y,z}){return [x,y,z].map((v,i)=>v+origin[i]).join()}
 return rows.map(r=>changes.has(r.at.join())?{...r,orientation:changes.get(r.at.join())}:r)
}
const get=x=>resolve(catalog,x),file=i+'.save',cold=process.argv[2]==='cold'
const prefix=(process.env.RUN??'out')+'-'+i+'/',keys=manual14ExpandedKeys(scope.seed)
fs.mkdirSync(prefix,{recursive:true})
const pristine=()=>Object.fromEntries(fs.readdirSync(prefix).filter(n=>decodeURIComponent(n).startsWith('mythwrought')).map(n=>[decodeURIComponent(n),fs.readFileSync(prefix+n,'utf8')]))
const path=k=>prefix+encodeURIComponent(k)
const storage={getItem:k=>fs.existsSync(path(k))?fs.readFileSync(path(k),'utf8'):null,setItem(k,v){fs.writeFileSync(path(k),v)},removeItem(k){fs.rmSync(path(k),{force:true})}}
if(!cold){
 assert.deepEqual(pristine(),{})
 storage.setItem('mythwrought.private.other','untouched')
 fs.writeFileSync(prefix+'original',JSON.stringify(pristine()))
 let data=await get(s);s.rowsSha256=await fingerprint(data.rows,s)
 const legacy=JSON.stringify({format:MANUAL14_FORMAT,seed:scope.seed,entries:originalRows(data.rows)})
 for(let key of Object.values(keys))storage.removeItem(key)
 if(data.rows.length<=2048)storage.setItem(keys.primary,legacy)
 let {staged}=await prepareManual14Expansion(storage,scope)
 if(data.rows.length>2048){const raw=encode(scope,0,{sources:[],pages:pageRows(originalRows(data.rows))});staged={...staged,primary:raw,previousGood:raw}}
 fs.writeFileSync(prefix+'prior',JSON.stringify(staged))
 for(let k of Object.keys(keys))storage.setItem(keys[k],staged[k])
 storage.setItem(keys.primary,encode(scope,1,{sources:[s],pages:[]}))
}
const reopen=()=>openManual14ExpandedStore(storage,{...scope,resolveSource:get})
let store=await reopen();assert.equal(store.state,'current',store.reason)

const target=port(storage,{...scope,hasWriteAuthority:()=>fs.existsSync(prefix+'prior'),constructionFence:storage.getItem(keys.fence),manual14:[storage.getItem(keys.primary),storage.getItem(keys.previousGood)]})
let view=store.view,world
if(!cold){
 const raw=JSON.stringify(fourRegionProfile(scope.seed,scope.generator))
 for(const end of ['-journal',''])storage.setItem(worldSlotKey(scope.seed)+BIOME_PROFILE_SUFFIX+end,JSON.stringify({version:1,checksum:saveFingerprint(raw),raw}))
 world=new FourRegionWorld(scope.seed,readFourRegionProfile(target,scope.seed).profile)
}else{
 const saved=openM2World(target,planM2WorldChoice(String(scope.seed)))
 assert.equal(saved.source,'primary');assert(saved.world.base instanceof FourRegionWorld)
 world=saved.world.base
}
const rows=read('rows').map(r=>({orientation:0,...r})),at=v=>v.at.map((n,i)=>n+origin[i])
const cleared=new Map();for(const t of rows){
 const pos=at(t)
 if(t.asset.startsWith('live:')){const v={'live:wood':4,'live:stone':3,'live:crystal':5}[t.asset];if(!cold&&world.get(...pos)!==v)assert(world.set(...pos,v));assert.equal(world.get(...pos),v)}
 else if(!cold&&world.get(...pos)!==0){
 if(t.asset.startsWith('pack3:')){const k=world.naturalAndLandmarkBlock(...pos);assert.equal(world.get(...pos),k);cleared.set(pos.join(),k)}
 assert(world.set(...pos,0))}
}
const headroom=[]
const occupied=new Set(rows.map(r=>r.at.join()))
for(let r of rows.filter(t=>t.role==='floor'))for(let j of [1,2]){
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
 const adapter=pack5(world,{storage:target})
 if(!adapter.layer.count())for(const x of rows.filter(v=>v.asset.startsWith('pack5:'))){
  const r=stock(x.asset,{orientation:x.orientation,variant:x.variant})
  const put=adapter.layer.place(x.asset,at(x),r.orientation,x.variant);assert(put.ok,JSON.stringify(put))
 }
 if(adapter.layer.count())adapter.save()
}else{const loaded=loadPack2LiveWorld(target,base);assert(!loaded.recovered);world=loaded.world;assert(!createPack3LiveBridge(world,target).blocked)}

let checks=[]
for(let e of b.localBearings.mounts.map((x,j)=>({...x,asset:pin.sites[j].stock.asset,extra:x.parts})).filter(t=>/^pack[25]:/.test(t.asset))){
 const cell=at(e),st=world.getPack2State(...cell)
 if(e.asset.startsWith('pack2:'))checks.push({e,cell,st,stock:pack2WorldVertices(st.id,st,cell)})
 else checks.push({e,cell,stock:pack5(world,{storage}).layer.meshAt(cell)})
}
const roofkeys=[...new Set(pin.sites.filter(t=>t.stock.asset.startsWith('pack3:')).map(r=>manual14ChunkKey(at(r))))]
const countRoof=w=>roofkeys.reduce((n,k)=>n+mesh(w.manual14Layer,...k.split(',').map(Number)).vertices,0)
const priorRoof=countRoof(world)
const layers=mountSettlementConstruction(world,target,{allowCompactPack1:false,expandedManual14Store:store});let layer=world.manual14Layer,n=0;for(const r of rows)layers.registerUpperTradeCell(...at(r))
for(const t of inst.overlay.doors)for(const a of t.cells)layers.registerUpperTradeCell(...at({at:a}))
layers.registerRoofPlacements(rows.filter(x=>x.asset.startsWith('pack3:')).map(x=>({at:at(x)})))
const budgets=layers.validateUpperFurnishings()
fs.writeFileSync('measured-'+i+'-'+process.argv[2],JSON.stringify(budgets))
for(const {cell,st,e,stock:prior}of checks){
 if(st){assert.equal(pack2WorldVertices(st.id,st,cell).length-prior.length,e.extra.length*324);assert.deepEqual(fit.pack2Parts(st,cell).map(p=>p.box),e.extra);for(const [x,y,z,X,Y,Z]of e.extra)assert(pack2BodyIntersects(st.id,st,cell,{x:cell[0]+(x+X)/2,z:cell[2]+(z+Z)/2,feet:cell[1]+y+.01,height:.05,radius:.01}))}
 else{let a=world.pack5Layer.meshAt(cell);assert.equal(a.vertexCount-prior.vertexCount,e.extra.length*36);assert.deepEqual(a.positions.slice(0,prior.positions.length),prior.positions);for(let box of e.extra)assert(world.pack5Layer.collidesPack5(box.map((x,j)=>x+cell[j%3]+(j<3?.0001:-.0001))))}
}
for(let r of layer.entries())if(r.asset==='pack4:030'){
 let t=stock(r.asset,{orientation:r.orientation})
 assert.deepEqual(r.shape.visibleBoxes.slice(0,5),t.visibleBoxes);assert.deepEqual(r.shape.selectionBoxes,t.selectionBoxes)
 const pads=r.fittedParts.map(t=>t.box)
 assert.deepEqual(r.shape.collisionBoxes,[...t.collisionBoxes,...pads]);assert.deepEqual(r.shape.visibleBoxes,[...t.visibleBoxes,...pads])
 const idx=r.orientation%2?2:0,flat=t=>[t[idx],t[1],t[idx+3],t[4]]
 assert.deepEqual(pads.slice(0,4).map(flat),[[0,0,1,.045],[0,.955,1,1],[0,.045,.045,.955],[.955,.045,1,.955]])
 n++
}
for(let r of layer.entries())if(r.asset==='pack4:032'){
 const t=stock(r.asset,{orientation:r.orientation}),pads=r.fittedParts.map(t=>t.box)
 assert.deepEqual(r.shape.selectionBoxes,t.selectionBoxes)
 assert.deepEqual(r.shape.collisionBoxes,[...t.collisionBoxes,...pads]);assert.deepEqual(r.shape.visibleBoxes,[...t.visibleBoxes,...pads])
}
assert.equal(n,(b.localBearings.glazing?.rows??b.localBearings.mounts.map((x,j)=>({...x,asset:pin.sites[j].stock.asset,extra:x.parts})).filter(x=>x.asset==='pack4:030')).length)
const pages=view.count>2048?pageRows(originalRows([...view.directory.keys()].flatMap(k=>view.readRows(k)))):prepareManual14LegacyPages(JSON.stringify({format:MANUAL14_FORMAT,seed:scope.seed,entries:originalRows([...view.directory.keys()].flatMap(k=>view.readRows(k)))}),scope)
const original=encode(scope,0,{sources:[],pages})
const back=await verify(original,scope,get),old=mount(world,{...back,generation:0},{allowCompactPack1:false})
const rawCurrent=[...view.directory.keys()].flatMap(k=>view.readRows(k))
const plainPage=await verify(encode(scope,0,{sources:[],pages:pageRows(rawCurrent)}),scope,get)
const glass=mount(world,{...plainPage,generation:0},{allowCompactPack1:false})
let compact=[],vertices=0,added=0
for(let k of view.directory.keys()){
 const key=k.split(',').map(Number),m=mesh(layer,...key),o=mesh(old,...key)
 assert.deepEqual(m.transparent,mesh(glass,...key).transparent)
 if(!b.localBearings.oriented.length)assert.deepEqual(m.transparent,o.transparent)
 if(m.compactPack1)compact.push(k);vertices+=m.vertices;added+=m.vertices-o.vertices
}
assert.equal(added,pin.sites.filter(t=>t.stock.asset.startsWith('pack4:')).reduce((a,t)=>a+t.parts.length*36,0))
for(let change of [{sourceVersion:b.localBearings.source},{rowsSha256:'0'.repeat(64)},{recipeSha256:'0'.repeat(64)},{origin:[129,48,128]}])
 await assert.rejects(async()=>verify(encode(scope,2,{sources:[{...view.sources[0],...change}],pages:[]}),scope,get))
assert.equal(compact.length,0)
assert.equal(countRoof(world)-priorRoof,fit.roofRows(world).reduce((a,r)=>a+36*r.parts.length,0))
const stats={count:world.pack5Layer.count(),vertices:0,refs:0,maxBytes:0}
for(const row of world.pack5Layer.list()){
 const m=world.pack5Layer.meshAt(row.anchor)
 stats.vertices+=m.vertexCount;stats.refs+=m.indices.length;stats.maxBytes=Math.max(stats.maxBytes,m.indices.length*36)
 assert(m.indices.length*36<=384*1024)
}
assert.equal(stats.count,rows.filter(t=>t.asset.startsWith('pack5:')).length)
const proof=evidence(world,rows,origin,b,priorOwner,c)
const {inspect,pack5TerrainVertices}=await import('./cpu.mjs')
const all=new Set,details=[]
for(const point of [[4,3,28],[26,3,10],[24,3,29],[66,3,32]]){
const eye=origin.map((v,j)=>v+point[j])
const layer5=world.pack5Layer, plan=inspect(layer5,eye,{includeRecord:r=>r.anchor[1]<20})
const selected=new Set(plan.chosen.map(p=>p.key))
const check=plan.pages.map(p=>{
 const actual=p.items.reduce((s,r)=>s+pack5TerrainVertices(layer5.meshAt(r.anchor)).byteLength,0)
 return {page:p.key,count:p.items.length,chosen:selected.has(p.key),reserved:p.bytes,actual,refused:actual!==p.bytes||actual>393216}
})
const summary={eye,pages:check.length,failed:check.filter(p=>p.refused).length,selected:selected.size,failedSelected:check.filter(p=>p.chosen&&p.refused).length,excess:check.filter(p=>p.actual>393216).length,budgetExcluded:plan.budgetExcluded}
assert.equal(check.length&&summary.failed,0)
assert.equal(plan.oversizedInstances,0)
assert.equal(plan.budgetExcluded,0)
assert.equal(plan.chosen.reduce((n,p)=>n+p.items.length,0),plan.visibleCandidates)
for(let p of plan.chosen)for(let a of p.items)all.add(a.anchor.join())
assert(plan.chosen.reduce((n,p)=>n+p.bytes,0)<=20*1024*1024&&plan.chosen.length<=80)
details.push({summary,check})
}
assert.equal(all.size,stats.count)
fs.writeFileSync('page-'+(cold?'cold':'warm')+'.json',JSON.stringify({covered:[...all],details}))
let standard=true
try{const plain=mount(world,{...view,generation:1},{allowCompactPack1:false});for(let k of view.directory.keys())mesh(plain,...k.split(',').map(Number))}catch(e){if(!/budget/.test(e.message))throw e;standard=e.message}
if(!cold)fs.writeFileSync(prefix+'after',JSON.stringify(pristine()))
if(cold){
 assert.deepEqual(pristine(),JSON.parse(fs.readFileSync(prefix+'after')))
 const prior=readPrior()
 const others=()=>fs.readdirSync(prefix).filter(k=>k!==encodeURIComponent(keys.primary)).sort().map(k=>[k,fs.readFileSync(prefix+k,'utf8')])
 const untouched=others()
 function readPrior(){return JSON.parse(fs.readFileSync(prefix+'prior'))}
 assert.equal(prior.primary,original)
 storage.setItem(keys.primary,prior.primary)
 for(let k of Object.keys(keys))assert.equal(storage.getItem(keys[k]),prior[k])
 assert.equal((await reopen()).state,'current')
 const restored=await verify(storage.getItem(keys.primary),scope,get)
 assert.equal(restored.raw,original)
 const undo=loadPack2LiveWorld(port(storage,{...scope,constructionFence:storage.getItem(keys.fence),manual14:[storage.getItem(keys.primary),storage.getItem(keys.previousGood)]}),base).world;mountSettlementConstruction(undo,storage,{allowCompactPack1:false,expandedManual14Store:await reopen()});for(const {cell,st,stock:prior}of checks){if(st)assert.deepEqual(pack2WorldVertices(st.id,undo.getPack2State(...cell),cell),prior);else assert.deepEqual(undo.pack5Layer.meshAt(cell).positions,prior.positions)}
 const baseline=mount(world,{...restored,generation:2},{allowCompactPack1:false})
 assert.equal(fit.roofRows(undo).length,0);assert.deepEqual(others(),untouched);for(let r of baseline.entries())if(r.asset==='pack4:030')assert.equal(r.shape.collisionBoxes.length,5)
 const before=JSON.parse(fs.readFileSync(prefix+'original'))
 const installed=JSON.parse(fs.readFileSync(prefix+'after'))
 const changes=Object.keys(installed).filter(k=>installed[k]!==before[k])
 for(const k of changes)if(k!==keys.primary)assert.equal(storage.getItem(k),installed[k])
 for(const k of changes)if(before[k]===undefined)storage.removeItem(k);else storage.setItem(k,before[k])
 assert.deepEqual(pristine(),before)
}
console.log(JSON.stringify({i,id:c.canonicalId,producer:b.id,version:s.sourceVersion,n,vertices,added,pack5:stats,classTestOnly:p.site,wrongClass,headroom:JSON.parse(fs.readFileSync(prefix+'headroom')),standard,proof,compact,budgets:budgets.length,cold,fixtures:checks.length}))
}catch(e){console.error(i,e.renderBudget,e.sectionKey,e.stack.slice(0,560));process.exitCode=1}
