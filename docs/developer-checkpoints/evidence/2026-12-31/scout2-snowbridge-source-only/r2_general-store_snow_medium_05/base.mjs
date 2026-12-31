import {scoutTradeRows} from './src/civilization/scout4-trade-rows.mjs'
import {biome130Block} from './src/biome130-registry.mjs'
import {prepareBankDoors,readBankFixtures} from './src/civilization/bank-source.mjs'
import {intrinsicHearthContract} from './tools/civilization/qualify-residential-building-family.mjs'
import {inventoryWorktableOverrides} from './src/civilization/reviewed-hearth-overlay.mjs'
import fs from 'node:fs'
import {originalModuleStaticPlacements as rows} from './src/civilization/settlement-materializer.mjs'
import {originalModulePlacement as place} from './src/civilization/original-module-placement-contract.mjs'
import {createPlacementContract as contract} from './src/building-pool/unified/placement.mjs'
import {createHearthFixtureContract as hearth,createTradeFixtureContract as trade} from './tools/building-pool/fixture-placement-contracts.mjs'
import {prepareReviewedGeneralStore as prep,reviewedGeneralStorePlacement as shop} from './src/civilization/original-general-store.mjs'
import {bankPlacement} from './src/civilization/bank-source.mjs'
import {bankStructuralChoices,bankLanternSupport} from './src/civilization/bank-lantern-support.mjs'
import {resolveManualFivePackAsset as resolve} from './src/builder-assets/manual-five-pack.mjs'
import {resolveAuthoredPack3Asset as roof} from './src/builder-assets/pack3.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex')
const cache=new Map()
import {orientedParts} from './src/block-packs/pack-5/fixture.mjs'
import {resolvePack5BuilderAsset} from './src/pack5-integration/catalog.mjs'
function boxes({asset:a,orientation:o,variant:v,at},k){
 if(['curio-arcade-stack','festival-curio-stack'].includes(v)){
  const p=orientedParts(resolvePack5BuilderAsset(a,v).descriptor,o).find(part=>part.cell[1]===at[1]-2)
  return p[k==='visible'?'boxes':'collisionBoxes']
 }
if(a.startsWith("local:"))return []
if(o==='none'||o==null)o='north'
let key=[a,o,v,k].join();if(cache.has(key))return cache.get(key)
let t
if(a.startsWith('biome130:'))t=biome130Block(a).boxes;else if(/^(builtin|live):/.test(a))t=[[0,0,0,1,1,1]]
else if(a.startsWith('pack3:')){let x=roof(a,o);t=k==='visible'?x.parts.map(p=>p.box):x.shape.boxes}
else t=resolve(a,{orientation:o,variant:v})[k+'Boxes']
cache.set(key,t);return t}
async function get(b,v,id){
let c,r,opts={sourceVersion:v,turns:0},surface=b.biome
if(b.cells){let s=inst(b,v); c=contract(s.placement);r=s.overlay.staticPlacements.map(x=>x.at[1]===0?{...x,role:"foundation"}:x);assert(!s.overlay.doors.length)}else
if(b.modules){
let roles=b.modules.flatMap(m=>m.cells.map(()=>m.role))
r=rows(b,v).map((x,i)=>({...x,role:roles[i]}));c=contract(place(b,v,surface))
}else if(b.placements){r=structuredClone(b.placements);for(let [i,o] of inventoryWorktableOverrides(b,v))Object.assign(r[i],o);c=intrinsicHearthContract(b,v,0,hearth,contract)}
else if(b.category==='general-store'){
 c=trade(b,{...opts,maxFoundationCells:b.voxels.filter(x=>x.kind==='foundation').length*4})
 r=[...scoutTradeRows(b,b.localBearings?.scout4Choices??[]),...(b.localBearings?.lanternArm??[])]
}else{
let bank=b.category==='bank',stock=trade(b,{...opts,maxFoundationCells:bank?3000:b.voxels.filter(x=>x.kind==='foundation').length*4})
let g=bank?{choices:bankStructuralChoices(b,stock),supports:[bankLanternSupport(b,stock)],skip:[],moves:[]}:await prep(b,v)
c=bank?await bankPlacement(b,stock,contract):await shop(b,v,stock,contract)
assert(g&&c);if(bank){let p={...c,turns:0};assert(await prepareBankDoors(b,p));g.choices.push(...readBankFixtures(b,p))}
let choices=new Map(g.choices.map(x=>[x.at.join(),x]))
r=b.voxels.flatMap(({x,y,z,material:asset,kind:role,orientation,physicalVariant})=>{
let key=[x,y,z].join(),f=choices.get(key)
return g.skip.some(a=>a.join()===key)?[]:[{at:g.moves.find(m=>m.from.join()===key)?.to??[x,y,z],asset,role,orientation:f?.orientation??orientation,variant:f?.variant??physicalVariant}]
}).concat(g.supports.map(x=>({at:x.at,asset:'builtin:wood',role:'support'})))}
return {c,r}}
import {adaptSeatedPack5Descriptor} from './src/pack5-integration/seated-stock-descriptor.mjs'
function desk(row,k){
 const d=resolvePack5BuilderAsset(row.asset,row.variant).descriptor
 return adaptSeatedPack5Descriptor({rotation:0,symbolicId:row.asset,variant:row.variant},d,'desk').parts[0][k==='visible'?'boxes':'collisionBoxes']
}
export {desk}
function physical(r,k,pads){
const cells=new Map(),q=[],adj=[],owners=[],world=[],links=[],min=1e-8
function connect(i,j){
let a=world[i],b=world[j],positive=0
for(let d=0;d<3;d++){
let span=Math.min(a[d+3],b[d+3])-Math.max(a[d],b[d])
if(span< -min)return
if(span>min)positive++}
if(positive<2)return
links.push([i,j])
let y=owners[i].at[1],h=owners[j].at[1]
if(y<=h)adj[i].push(j)
if(h<=y)adj[j].push(i)}
for(let row of r){
let key=row.at.join(),indices=[];assert(!cells.has(key))
let all=[...(row.asset==="pack5:091"&&pads.has(key)?desk(row,k):boxes(row,k)),...pads.get(key)??[]];assert(all.length)
for(let b of all){
let i=world.length;world.push(b.map((x,d)=>x+row.at[d%3]));owners.push(row);adj.push([])
if(row.role==='foundation'&&world[i][1]===0)q.push(i)
for(let j of indices)connect(j,i)
indices.push(i)}
cells.set(key,indices)}
for(let row of r)for(let d=0;d<3;d++){
let a=row.at.slice();a[d]++
let near=cells.get(a.join());if(near)for(let i of cells.get(row.at.join()))for(let j of near)connect(i,j)}
let rooted=new Set(q)
for(let i of rooted)for(let j of adj[i])rooted.add(j)
let missing=owners.flatMap((o,i)=>rooted.has(i)?[]:[{asset:o.asset,at:o.at,box:world[i]}])
return {owners,world,adj,seen:rooted,parts:world.length,rooted:rooted.size,contacts:links.length,geometry:hash(world),links:hash(links),missing}}
import {originalInstitutionPlacement as inst} from './src/civilization/original-institution.mjs'
import {allowsNewAlphaBuilding} from './src/civilization/alpha-building-scope.mjs'
const read=f=>JSON.parse(globalThis.__pinnedRead(f))
export {read,get,physical,boxes,hash,fs,assert}
