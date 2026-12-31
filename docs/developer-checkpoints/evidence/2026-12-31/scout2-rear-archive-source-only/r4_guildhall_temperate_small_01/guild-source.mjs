import {validateBlueprint} from './src/building-pool/roadmap-4a/schema.mjs'
import {createPlacementContract} from './src/building-pool/unified/placement.mjs'
import {describePlacementSource} from './src/building-pool/unified/placement-source.mjs'
import {createHash}from'node:crypto'
import assert from'node:assert/strict'
export const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export function construction(b,v){
 const a=validateBlueprint(b),d=describePlacementSource(b,'roadmap-4a')
 assert.equal(hash(b),v);assert.equal(a.occupiedCells,b.localBearings?1039:1038);assert.equal(a.walkableCells,b.localBearings?253:254)
 assert.equal(b.id,'r4:guildhall:temperate:small:01');assert.equal(d.entrances.length,1)
 const [x,y,z]=d.entrances[0].at;assert.equal(d.entrances[0].facing,'south')
 const nav=new Set(d.navigation.map(t=>String(t.at)))
 let road=z;while(road>0&&nav.has([x,y,road-1].join()))road--
 assert.equal(road,0);assert(b.openings.every(o=>!o.plannedClosure))
 const c=createPlacementContract({canonicalId:b.id,sourceVersion:v,dimensions:b.bounds,orientations:[0,1,2,3],foundations:d.baseFootprint,entrances:[{at:[x,y,road],facing:'north',road:true}],surfaceKinds:[b.biome],setbacks:1,maxFoundationDepth:4,maxFoundationCells:4*d.baseFootprint.length,maxSurfaceRise:4})
 const r=b.cells.map(t=>({...t,orientation:t.facing,role:t.at[1]===0?'foundation':t.role,asset:t.asset.replace('base:','live:')}))
 assert(r.filter(t=>t.role==='foundation').every(t=>t.asset==='live:wood'||t.asset==='live:stone'))
 return {r,c}
}
