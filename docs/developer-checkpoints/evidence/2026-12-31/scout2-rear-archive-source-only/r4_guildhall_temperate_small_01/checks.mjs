import {assert,hash,boxes} from './base.mjs'
import {traverseRetainedDescent as travel} from './src/living-underworld/retained-switchback-descent-route.mjs'
import {meshManual14Chunk,manual14ChunkKey} from './src/builder-assets/manual14-mesh.mjs'
import {collides} from './src/voxel.mjs'
export async function checks(ctx,sections){
 const {bp,r,origin,to,s,layers,p,contract}=ctx,w=s.world,nodes=new Map(bp.navigation.map(t=>[String(t.at),t.at])),first=contract.entrances[0].at
 const pose=t=>{let [x,feet,z]=to(t);return {x,feet,z}}
 const near=([x,y,z])=>[[x+1,y,z],[x-1,y,z],[x,y,z+1],[x,y,z-1]].filter(a=>nodes.has(String(a)))
 const seen=new Map([[String(first),null]]),Q=[first],edges=[]
 for(let u of Q){
  assert(nodes.has(String(u)))
  let {x,feet,z}=pose(u)
  assert(!collides(w,x+.5,feet,z+.5)&&collides(w,x+.5,feet-.002,z+.5),'walking '+u)
  for(let v of near(u))if(!seen.has(String(v))){seen.set(String(v),u);Q.push(v);edges.push([u,v])}
 }
 assert.equal(Q.length,bp.navigation.length)
 const targets=[...bp.openings.filter(o=>o.kind!=='window').map(t=>t.at),...bp.spaces.map(t=>t.access)]
 const fixtureApproaches=[]
 for(let t of r.filter(t=>t.role==='fixture')){
  const cells=near(t.at);assert(cells.length);fixtureApproaches.push({at:t.at,aisles:cells});targets.push(...cells)
 }
 const routes=[]
 for(const t of targets){
  assert(seen.has(String(t)),'missing access '+t)
  let path=[];for(let a=t;a;a=seen.get(String(a)))path.unshift(pose(a))
  const fw=travel(w,path),rv=travel(w,path.toReversed());assert(fw.ok&&rv.ok,JSON.stringify({t,fw,rv}))
  routes.push({t,fw,rv})
 }
 console.log('routes',routes.length,Q.length)
 const actual=await (await import('./actual.mjs')).actual(ctx)
 const seals=await (await import('./seal.mjs')).seals(ctx)
 return {archive:await (await import('./archive.mjs')).checkArchive(ctx),sections,routes,fixtureApproaches,walkable:Q.length,walkHash:hash(Q),seals,...actual}
}
