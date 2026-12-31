import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readVillagePlacementSave,writeReviewedVillageSave} from './src/civilization/placement-save-repair.mjs'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),read=f=>JSON.parse(fs.readFileSync(f))
const [[id,{seed}]]=Object.entries(read('stats.json')),generator='mythwrought-world-ascension-v120',packet=read('banks/'+id.replaceAll(':','_')+'.json')
const bank=rows=>{
 const m=new Map(rows),writes=[]
 return {writes, get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>{writes.push(k);m.set(k,v)},removeItem:k=>{writes.push(k);m.delete(k)},image:()=>[...m].sort((a,b)=>a[0].localeCompare(b[0]))}
}
const target=bank(packet.saved),readOwners=t=>readVillagePlacementSave(t,seed,{includePack3:true,includeConstructionFence:true}),before=readOwners(target),staged=readOwners(bank(packet.before))
const plan={seed,generator,before,staged}
assert.equal(writeReviewedVillageSave(target,plan,{hasWriteAuthority:()=>false}),false)
assert.equal(target.writes.length,0);assert.deepEqual(target.image(),packet.saved)
const valid={hasWriteAuthority:n=>n===seed}
const bad=bank(packet.saved.map(([k,v])=>[k,v===before.pack3[0]?v+' ':v]))
assert.equal(writeReviewedVillageSave(bad,plan,valid),false);assert.equal(bad.writes.length,0)
assert(writeReviewedVillageSave(target,plan,valid));assert.deepEqual(target.image(),packet.before)
const changed=target.writes.splice(0)
assert.deepEqual([...changed].sort(),[...new Set([...packet.before,...packet.saved].map(([k])=>k))].filter(k=>new Map(packet.before).get(k)!==new Map(packet.saved).get(k)).sort())
assert(writeReviewedVillageSave(target,{...plan,before:staged,staged:before},valid));assert.deepEqual(target.image(),packet.saved)
assert(writeReviewedVillageSave(target,plan,valid));assert.deepEqual(target.image(),packet.before)
const result={id,scoutPickupUtc:null,proofCompleteUtc:new Date().toISOString(),source:packet.source.sourceVersion,seed,generator,changed,mounted:hash(packet.saved),restored:hash(target.image()),deniedWrites:0,changedRoofWrites:0,stockFencedReturnReplayReturn:true}
fs.writeFileSync('rollback.json',JSON.stringify(result));console.log(result)
