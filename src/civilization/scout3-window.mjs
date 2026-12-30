import {scout3WindowPins as pins} from './scout3-window-pins.mjs'
import {isSettlementSizeEligible} from './settlement-catalog-offer.mjs'
import {resolveManualFivePackAsset as asset} from '../builder-assets/manual-five-pack.mjs'
import {BLOCK} from '../voxel.mjs'
const sha=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x)))),v=>v.toString(16).padStart(2,'0')).join('')
const need=v=>{if(!v)throw Error('Exact source and intact glazing surround required')}
const fixed=a=>Object.freeze(a.map(x=>Object.freeze([...x])))
const at=(s,a)=>a.map((v,i)=>v+s.origin[i])
function checkDoor(world,[x,y,z],complete){
 const panel=asset('pack2:020',{orientation:0,state:{open:true,rotation:0}})
 for(const row of [y,y+1]){
  const id=world.get(x,row,z)
  if(!complete&&id===BLOCK.AIR)continue
  const state=world.getPack2State(x,row,z)
  need(id===panel.numericId&&state?.rotation===0&&state.open===true)
 }
}
function profile(pin){
 const size=pin.id.split(':')[3];need(isSettlementSizeEligible(pin.site,size));
 const candidate=s=>s?.canonicalId===pin.id&&s.sourceVersion===pin.version
 const plan=s=>candidate(s)&&s.turns===0&&s.origin?.length===3&&s.origin.every(Number.isSafeInteger)
 const source=s=>plan(s)&&s.recipeSha256===pin.recipe&&s.count===pin.count
 async function bind(b,c,s){
  need(plan(s)&&b.id===pin.id&&await sha(b)===pin.version&&await sha(b.insetGlazing)===pin.recipe&&await sha(c)===pin.contract)
  const {insetGlazing,...prior}=b
  if(insetGlazing.aligned){
   const restored=structuredClone(prior)
   for(const [a,old] of insetGlazing.aligned){
    const p=restored.cells.find(x=>String(x.at)===String(a))
    need(p.asset==='pack4:030'&&restored.openings.some(x=>x.kind==='window'&&String(x.at)===String(a)&&x.facing===p.facing))
    p.facing=old
   }
   need(await sha(restored)===insetGlazing.predecessorPayload)
  }else if(insetGlazing.bindings||insetGlazing.reoriented){
   const restored=structuredClone(prior)
   for(const choice of insetGlazing.bindings??insetGlazing.reoriented){
    const p=restored.voxels.find(v=>String(choice.at)===[v.x,v.y,v.z].join())
    need(p.material===choice.asset&&p.orientation===choice.orientation&&p.physicalVariant===choice.variant)
    if(insetGlazing.bindings)delete p.physicalVariant
    delete p.orientation
   }
   need(await sha(restored)===insetGlazing.prior)
  }else if(b.voxels&&insetGlazing.signature){
   need(await sha(b.voxels)===insetGlazing.signature&&await sha(prior)===insetGlazing.predecessorPayload)
  }else need(await sha(prior)===insetGlazing.prior)
 }
 async function resolve(catalog,s){
  need(source(s))
  const e=catalog.get(pin.id);need(e?.sourceVersion===pin.version)
  const b=await catalog.loadBlueprint(pin.id,{version:pin.version,settlement:e.settlements?.[0]})
  await bind(b,e.placement,s)
  const overrides=new Set((b.nativeMaterialOverrides??[]).map(p=>String(p.at)))
  const rows=(b.placements??b.cells??b.voxels.map(p=>({at:[p.x,p.y,p.z],asset:p.material,orientation:p.orientation??0}))).filter(c=>/^pack[14]:/.test(c.asset)&&!overrides.has(String(c.at))).map(c=>{
   const a=asset(c.asset,{orientation:c.orientation??c.facing,numericId:c.numericId})
   return {at:at(s,c.at),asset:c.asset,numericId:a.numericId,orientation:a.orientation,...(a.sourcePack===1&&{variant:a.variant})}
  })
  need(rows.length===pin.count)
  return {rows,recipeBytes:new TextEncoder().encode(JSON.stringify(b.insetGlazing))}
 }
 const find=(s,a)=>pin.windows.find(w=>String(at(s,w.at))===String(a))
 const window=(s,r)=>source(s)&&!!find(s,r.at)
 const protect=(s,a)=>source(s)&&pin.windows.some(w=>[w.at,...w.sides,...w.adjacent??[],...w.open??[],...w.corner??[],...w.returnTo?[w.returnTo]:[]].some(l=>String(at(s,l))===String(a)))
 function mount(r,world,s,original,current){
  const w=find(s,r.at),raw=original(r.at)
  need(source(s)&&w&&current(r.at)===raw&&r.asset==='pack4:030'&&r.orientation===w.yaw&&r.numericId===159&&r.variant===null&&world.get(...r.at)===BLOCK.AIR)
  const sides=w.sides.map(a=>at(s,a)),oak=w.wall==='live:wood',joinery=w.wall==='pack2:013'
  for(const [index,a] of sides.entries()){
   const backing=w.surround?.[index]??w.wall
   if(backing.startsWith('pack1:')){
    need(current(a)&&current(a)===original(a)&&current(a).asset===backing&&world.get(...a)===BLOCK.AIR)
    continue
   }
   need(!current(a)&&!world.pack3Runtime?.get(a)&&!world.pack5Layer?.cell(a))
   need(world.get(...a)===(backing==='pack2:013'?asset(backing).numericId:BLOCK[backing.slice(5).toUpperCase()]))
  }
  for(const cell of [...w.adjacent??[],...w.open??[],...w.corner??[],...w.returnTo?[w.returnTo]:[]]){
   const a=at(s,cell),other=find(s,a)
   need(world.get(...a)===BLOCK.AIR&&!world.pack3Runtime?.get(a)&&!world.pack5Layer?.cell(a))
   if(other){const neighbor=original(a);need(neighbor&&current(a)===neighbor&&neighbor.asset==='pack4:030'&&neighbor.orientation===other.yaw)}
   else need(!current(a))
  }
  if(w.portal)checkDoor(world,at(s,w.portal),false)
  const rails=fixed([...pin.rails,...w.jamb??[]].map(b=>w.yaw%2?[b[2],b[1],b[0],b[5],b[4],b[3]]:b))
  const shape={...r.shape}
  for(const f of ['visibleBoxes','collisionBoxes','selectionBoxes'])shape[f]=fixed([...shape[f],...rails])
  return Object.freeze({...r,shape:Object.freeze(shape),supports:fixed(sides),sillFeet:rails,sillProfile:'scout3-inset-'+pin.recipe+(w.jamb?'-corner':''),sillTint:Object.freeze(oak||joinery?[.45,.25,.14]:[.57,.54,.49])})
 }
 return Object.freeze({candidate,plan,source,bind,resolve,recipe:pin.recipe,rows:pin.count,biome:pin.biome,site:pin.site,priorRoleCredit:false,priorPlacementCredit:false,window,protect,mount,fixture(world,view){need(view.sources.length===1&&source(view.sources[0]));const s=view.sources[0]
 for(const l of pin.legs??[]){
  const a=at(s,l.at),r=world.pack5Layer.cell(a)
  need(r?.symbolicId===l.asset&&r.variant===l.variant&&r.rotation===l.orientation&&String(r.anchor)===String(a))
  need(world.get(a[0],a[1]-1,a[2])===(l.floor==='live:wood'?BLOCK.WOOD:asset(l.floor).numericId))
 }
 for(const w of pin.windows){if(w.portal)checkDoor(world,at(s,w.portal),true);const a=at(s,w.at),r=world.manual14Layer.get(a);need(r?.sillProfile==='scout3-inset-'+pin.recipe+(w.jamb?'-corner':'')&&r.sillFeet.length===4+(w.jamb?.length??0)&&r.supports.every(t=>world.manual14Layer.supportsLegacyCell(t)))}return true}})
}
export const scout3WindowProfiles=Object.freeze(pins.map(profile))
