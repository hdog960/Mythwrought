import {physical,boxes,hash,fs,get,read,assert} from './base.mjs'
import {pack2ShapeOf} from './src/pack2-integration.mjs'
const b=read('after.json'),v=hash(b),{r,c}=await get(b,v,b.id)
assert.deepEqual(c,read('contract.json'))
const proof={id:b.id,version:hash(read('before.json')),successor:v,scoutPickupUtc:null,contacts:[]}
const {hingePair,mounts}=b.localBearings
for(const open of [true,false])for(const k of ['visible','collision']){
 const pads=new Map(mounts.map(x=>[x.at.join(),x.parts])),rows=[...r]
 for(const h of hingePair){
  assert.deepEqual(h.sill,r.find(t=>t.at.join()===h.sill.at.join()))
  for(let d=0;d<2;d++){
   const [x,y,z]=h.at,at=[x,y+d,z]
   const stock=pack2ShapeOf(67,{rotation:0,open}).boxes
   assert.deepEqual(stock,pack2ShapeOf(67,{rotation:0,open,variant:'standard'}).boxes)
   rows.push({asset:'local:leaf',role:'door',at})
   pads.set(at.join(),[...stock,...h.parts])
  }
 }
 const {rooted,parts,geometry,links,contacts,missing}=physical(rows,k,pads)
 assert.equal(missing.length,0,JSON.stringify(missing.slice(0,2)))
 proof.contacts.push({kind:k,open,parts,rooted,geometry,links,contacts})
}
const pads=new Map(mounts.map(x=>[x.at.join(),x.parts]))
const scenarios=[
 ['roof',x=>x.asset==='pack3:025'],['arm',x=>x.asset==='pack2:015'],['trim',x=>x.role==='window'],['furniture',x=>x.asset.startsWith('pack5:')]]
proof.removal=[]
for(const [name,cut]of scenarios){
 const test=new Map(pads)
 for(const row of r)if(cut(row))test.delete(row.at.join())
 const {missing}=physical(r,'visible',test)
 assert(missing.length>0)
 proof.removal.push({removed:name,disconnected:missing.length,example:missing[0]})
}
proof.proofCompleteUtc=new Date().toISOString()
fs.writeFileSync('joint.json',JSON.stringify(proof))
