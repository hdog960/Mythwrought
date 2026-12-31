import {createPlacementContract} from '../builder/src/building-pool/unified/placement.mjs'
import {describePlacementSource} from '../builder/src/building-pool/unified/placement-source.mjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
for(const i of process.argv.slice(2).map(Number)){
 const {o,b}=JSON.parse(fs.readFileSync('../audit/'+i+'.json')),a=structuredClone(b),dir='out/'+i+'/'
 fs.mkdirSync(dir,{recursive:true})
 assert.equal(hash(b),o.version)
 const {entrances,foundations}=describePlacementSource(b,'roadmap-1b')
 const c=createPlacementContract({canonicalId:b.id,sourceVersion:o.version,dimensions:o.dimensions,foundations,entrances:entrances.map(({at})=>({at,facing:'north',road:true})),orientations:[0],surfaceKinds:[b.biome==="enchanted-forest"?"enchanted":b.biome],setbacks:1,maxFoundationDepth:4,maxFoundationCells:4*foundations.length,maxSurfaceRise:4})
 const index=new Map(a.placements.map((t,j)=>[String(t.at),j])),underlaps=[]
 for(let j=0;j<b.placements.length;j++){
  const t=a.placements[j],{asset,role,at:[x,y,z]}=t
  if(role!=='roof'||!['pack3:023','pack3:025','live:wood','live:stone'].includes(asset)||index.has(String([x,y-1,z])))continue
  const same=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{
   const n=a.placements[index.get(String([x+dx,y-1,z+dz]))]
   return n?.role==='roof'&&n.asset===asset&&n.roofProfile===t.roofProfile
  })
  if(!same)continue
  const at=[x,y-1,z]
  underlaps.push(j)
  a.placements.push({...t,at})
 }
 assert(underlaps.length)
 const [x,u,z]={2:[35,36,34],53:[5,1,35],58:[5,2,35]}[i]
 const find=c=>b.placements.findIndex(t=>String(t.at)===[c,2,z].join())
 const ji=find(x),jw=find(u),pane=a.placements[ji],wood=a.placements[jw]
 assert(pane.role==='window'&&wood.role==='wall'&&wood.asset==='live:wood'&&pane.orientation===(u<x?'west':'east'))
 const candidates=underlaps.map((k,n)=>[n,b.placements[k]]).filter(([n,r])=>r.asset==='live:wood').sort(([,r],[,t])=>dist(r)-dist(t))
 function dist(r){return Math.abs(r.at[0]-u)+Math.abs(r.at[2]-z)+r.at[1]}
 const [n]=candidates[0],seat=a.placements.splice(b.placements.length+n,1)[0],removed=underlaps.splice(n,1)[0]
 const sashSeat={pane:ji,wood:jw,from:pane.at,wall:wood.at,seat:seat.at,under:removed}
 pane.at=wood.at;wood.at=seat.at
 const rows=a.placements.map(({at,asset,role,orientation,variant})=>({at,asset,role,orientation,variant})),map=new Map(rows.map(r=>[String(r.at),r])),sites=[]
 for(const t of rows.filter(r=>r.asset==='pack4:030')){
  const at=t.at
  let parts=[[0,0,.42,.045,1,.58],[.955,0,.42,1,1,.58],[.045,0,.42,.955,.045,.58],[.045,.955,.42,.955,1,.58]]
  if(t.role==='roof'){
   assert(t.orientation==='none')
   const [x,y,z]=at
   for(const j of [0,1]){
    const outside=map.get([x+(j?1:-1),y,z].join())?.asset!=='pack4:030'
    if(!outside)continue
    for(const d of [-1,1]){
     const side=map.get([x,y,z+d].join())
     if(side?.asset==='pack4:030'&&side.role==='roof')parts[j][d===-1?2:5]=d===-1?0:1
    }
   }
  }
  if(['east','west'].includes(t.orientation))parts=parts.map(([x,y,z,a,b,c])=>[z,y,x,c,b,a])
  const neighbors=[0,1,2].flatMap(j=>[-1,1].map(d=>{const at=t.at.map((v,k)=>k===j?v+d:v);return {at,row:map.get(String(at))??null}}))
  sites.push({at,stock:t,neighbors,parts,material:parts.map(()=>'oak')})
 }
 for(const t of rows.slice(b.placements.length)){
  if(t.asset.startsWith("live:"))continue
  const at=t.at,parts=t.asset==="pack3:025"?[[.39,.21875,.58,.61,1,.78]]:[[.020625,.25,.545625,.229375,1,.765625]]
  assert(['none','north'].includes(t.orientation))
  const neighbors=[0,1,2].flatMap(j=>[-1,1].map(d=>{const at=t.at.map((v,k)=>k===j?v+d:v);return {at,row:map.get(String(at))??null}}))
  sites.push({at,stock:t,neighbors,parts,material:[t.asset==='pack3:025'?'stone':'oak']})
 }
 const profile=a.localBearings={id:a.id,source:o.version,underlaps,sashSeat,stock:hash(rows),mounts:sites.map(({at,parts,material})=>({at,parts,material}))}
 const v=hash(a),contract={...c,sourceVersion:v}
 const pin={canonicalId:o.canonicalId,producerId:b.id,previous:o.version,sourceVersion:v,oldContract:hash(c),placementContractSha256:hash(contract),biome:b.biome,classification:b.size==='large'?'town':'village',profile,profileSha256:hash(profile),sites,sitesSha256:hash(sites),sourceRows:rows.length,stockRowsSha256:hash(rows),manualRows:rows.filter(t=>/^pack[14]:/.test(t.asset)).length}
 for(const [k,v] of Object.entries({before:b,after:a,pin,'before-contract':c,'after-contract':contract,producer:o}))fs.writeFileSync(dir+k+'.json',JSON.stringify(v))
}
