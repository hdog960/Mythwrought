import assert from 'node:assert/strict'
import {inspectOriginalGroundedInstitutionCourse} from './src/civilization/original-library-course.mjs'
import {traverseRetainedDescent as walk} from './src/living-underworld/retained-switchback-descent-route.mjs'
import {pack2ShapeOf,pack2RayHit} from './src/pack2-integration.mjs'
import {collides,BLOCK} from './src/voxel.mjs'
export function checkArchive({bp,source,s,to}) {
 const w=s.world,at=to([10,1,20]),access=to([10,1,19])
 const state=w.getPack2State(...at)
 assert.equal(state.rotation,0)
 const stock=pack2ShapeOf(state.id,state).boxes
 const [x,y,z]=at
 assert.equal(w.get(x,y-1,z),BLOCK.WOOD)
 assert(collides(w,x+.5,y,z+.5))
 assert(!collides(w,x+.5,y,z-.5))
 const {local}=inspectOriginalGroundedInstitutionCourse(w,bp,source,'gathering-hall','guild-ledger')
 assert.deepEqual(local[0],[12,1,13]);assert.deepEqual(local.at(-1),[10,1,19])
 const path=local.map(p=>{const [x,feet,z]=to(p);return {x,feet,z}})
 const forward=walk(w,path),reverse=walk(w,path.toReversed())
 assert(forward.ok&&reverse.ok)
 const eye=[x+.5,y+.5,z-.5],hit=pack2RayHit(state.id,state,eye,[0,0,1],at,1.5)
 assert(hit&&hit.distance>.5&&hit.distance<1.5)
 return {local,forward,reverse,at,access,stock,hit:hit.distance,floor:'wood',fixtureOccupied:true}
}
