import {isSettlementSizeEligible} from './src/civilization/settlement-catalog-offer.mjs'
import {originalMarketRows,choicesFor} from './choices.mjs'
import {createTradeFixtureContract} from '../builder/tools/building-pool/fixture-placement-contracts.mjs'
import {resolveManualFivePackAsset as stock} from './src/builder-assets/manual-five-pack.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {scout2FishingHarborProfiles as others} from './src/civilization/scout2-fishing-harbor-bearing-pins.mjs'
const read=f=>JSON.parse(fs.readFileSync(f)),write=(f,x)=>fs.writeFileSync(f,JSON.stringify(x)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const assignments=read('../audit/input.json').rows,held=read('../../scout3-q1684-remaining.json').rows

assert(!held.some(r=>others.some(p=>p.canonicalId===r.id)))
let pins=[]
for(let i of process.argv.slice(2).map(Number)){try{
 const dir='out/'+i+'/',{o,b}=read('../audit/'+i+'.json'),entry=assignments[i]
 assert(held.some(r=>r.index===i&&r.id===entry.id&&entry.version===o.version))
 assert.equal(hash(b),o.version)
 const market=['market-square','jeweler'].includes(b.category);assert(market)
 const c=market?createTradeFixtureContract(b,{sourceVersion:o.version,turns:0,maxFoundationCells:b.voxels.filter(t=>t.kind==='foundation').length*4}):read('../audit/native/'+i+'/before-contract.json');assert.equal(c.sourceVersion,o.version)
 const a=structuredClone(b),roofLaps=[],atMap=new Map(b.voxels.map(t=>[[t.x,t.y,t.z].join(),t]))
 for(const [j,r]of b.voxels.entries()){
  const {x,y,z,kind,material,roofProfile}=r
  if(kind!=='roof'||!material.startsWith('pack3:')||atMap.has([x,y-1,z].join()))continue
  if(![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{
    const n=atMap.get([x+dx,y-1,z+dz].join())
    return n?.kind===kind&&n.material===material&&(n.roofProfile===roofProfile||i===110)
  }))continue
  if(i===110&&!read('ties.json').includes(j))continue
  roofLaps.push(j);a.voxels.push({...r,y:y-1})
 }
 const rows=market?originalMarketRows(a):b.placements.map(({at,asset,role,orientation,variant})=>({at,asset,role,orientation,variant}))
 assert.equal(rows.filter(r=>r.asset.startsWith('pack5:')&&!r.variant).length,0)
 const lookup=new Map(rows.map(x=>[String(x.at),x]))
 const sites=[]
 function add(t,parts,kind){
  const neighbors=[0,1,2].flatMap(j=>[-1,1].map(d=>{const at=t.at.map((x,k)=>x+(j===k?d:0));return {at,row:lookup.get(String(at))??null}}))
  sites.push({at:t.at,stock:t,parts,material:parts.map(()=>kind),neighbors})
 }
 for(let t of rows.filter(t=>t.asset==='pack4:030')){
  let parts=[[0,0,.42,.045,1,.58],[.955,0,.42,1,1,.58],[.045,0,.42,.955,.045,.58],[.045,.955,.42,.955,1,.58]]
  if([1,3,'east','west'].includes(t.orientation))parts=parts.map(([a,b,c,x,y,z])=>[c,b,a,z,y,x])
  add(t,parts,i===6||market?'oak':'stone')
 }
 if(market){
  const blocks={'pack3:025':[.39,.21875,.58,.61,1,.78],'pack3:023':[.020625,.25,.545625,.229375,1,.765625],'pack3:026':[.23922222222222222,.28125,.045625,.3163333333333333,1,.265625]}
  for(const t of rows.filter(t=>t.asset.startsWith('pack3:'))){
    const [x,y,z]=t.at
    if(lookup.get([x,y+1,z].join())?.role==='roof')add(t,[blocks[t.asset]],t.asset==='pack3:025'?'stone':'oak')
  }
  for(const t of rows.filter(t=>t.asset==='pack2:015')){

   const [x,y,z]=t.at
   const sockets=[[.06,0,.42,.14,.2,.58],[.86,0,.42,.94,.2,.58]]
   for(const d of [-1,1]){
    const pane=lookup.get([x,y,z+d].join())
    if(!t.orientation&&pane?.orientation===1&&(pane.role==='window'||i===117&&x===20&&z===15&&d===-1&&y===4))
     sockets.push(d<0?[.4,0,0,.6,1,.26]:[.4,0,.74,.6,1,1])
   }
   if(lookup.has([x,y+1,z].join()))sockets.push([.06,.8,.42,.14,1,.58],[.86,.8,.42,.94,1,.58])
   for(const d of [-1,1]){
    const pane=lookup.get([x+d,y,z].join())
    if(t.orientation===1&&pane&&!pane.orientation&&pane.role==='window')
     sockets.push(d<0?[.4,0,0,.6,1,.26]:[.4,0,.74,.6,1,1])
   }
   add(t,t.orientation===1?sockets.map(([a,b,c,d,e,f])=>[c,b,a,f,e,d]):sockets,'oak')
  }
  for(const t of rows.filter(t=>t.asset==='pack4:032')){let parts=[[0,0,.4,.035,1,.6],[.965,0,.4,1,1,.6],[.035,0,.4,.965,.035,.6],[.035,.965,.4,.965,1,.6]];add(t,t.orientation===1?parts.map(([a,b,c,d,e,f])=>[c,b,a,f,e,d]):parts,'oak')}
  for(const t of rows.filter(t=>t.asset==='pack2:022')){
   const [x,y,z]=t.at
   const sides=[-1,1].filter(dx=>['pack4:032','pack4:030'].includes(lookup.get([x+dx,y,z].join())?.asset))
   if(!sides.length)continue
   assert.equal(sides.length,1)
   const parts=[[0,0,.42,.23,.14,.58],[0,.14,.42,.33,.86,.58],[0,.86,.42,.27,1,.58]]
   add(t,sides[0]===-1?parts:parts.map(([a,b,c,d,e,f])=>[1-d,b,c,1,e,f]),'oak')
  }
  for(const t of rows.filter(t=>t.asset.startsWith('pack5:'))){
   const s=stock(t.asset,t),lo=Math.min(...s.collisionBoxes.map(v=>v[1]))
   const feet=s.collisionBoxes.filter(v=>v[1]===lo)
   assert.equal(feet.length,4);assert(lo>0&&lo<=.04)
   add(t,feet.map(([x,y,z,a,b,c])=>[x,0,z,a,y,c]),'oak')
  }
 }
 const at=c.entrances[0].at,sill=lookup.get([at[0],1,at[2]].join())
 const doorHinge={at,sill,parts:[[0,0,.42,.05,1,.58],[.05,.19,.45,.07,.23,.55],[.05,.71,.45,.07,.75,.55]],material:['oak','blackiron','blackiron']}
 const profile={doorHinge,roofLaps,...(market?{scout4Choices:choicesFor(b)}:{}),id:b.id,source:o.version,stock:hash(rows),mounts:sites.map(({at,parts,material})=>({at,parts,material}))}
 const next={...a,localBearings:profile},v=hash(next),contract={...c,sourceVersion:v}
 const p={canonicalId:o.canonicalId,producerId:b.id,previous:o.version,sourceVersion:v,oldContract:hash(c),placementContractSha256:hash(contract),biome:b.biome,classification:['village','town','city'].find(k=>isSettlementSizeEligible(k,b.size)),profile,profileSha256:hash(profile),sourceRows:rows.length,manualRows:rows.filter(t=>/^pack[14]:/.test(t.asset)).length,stockRowsSha256:hash(rows),sites,sitesSha256:hash(sites)}
 pins.push(p);fs.mkdirSync(dir,{recursive:true})
 for(let [k,x] of Object.entries({producer:o,before:b,after:next,'before-contract':c,'after-contract':contract,pin:p}))write(dir+k+'.json',x)
 console.log(i,b.id,v,sites.length)}catch(e){console.error(i,e.stack.slice(0,285))}
}
