import {biome130Block} from './src/biome130-registry.mjs'
import fs from 'node:fs'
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
const read=f=>JSON.parse(globalThis.__pinnedRead(f))
export {read,physical,boxes,hash,fs,assert}
