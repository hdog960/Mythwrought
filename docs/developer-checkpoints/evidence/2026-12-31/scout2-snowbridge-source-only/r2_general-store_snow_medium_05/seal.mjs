// Independent stock emitter and seal test. The combined mounted section tests are in verify.mjs.
import {biome130Block} from './src/biome130-registry.mjs'
import {resolveManualFivePackAsset as resolve} from './src/builder-assets/manual-five-pack.mjs'
import {meshManual14Chunk,manual14ChunkKey} from './src/builder-assets/manual14-mesh.mjs'
import {fittedBearingRuntime as fit} from './src/civilization/fitted-bearing-runtime.mjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
export function seals({x:session,source:s,id,p,session:layers,to}){
 let integral=0
 const sum=createHash('sha256')
 let edgeChecks=0,transoms=0,panes=0,tiles=0,triangles=0
 for(let x of p.sites){
  const transom=x.stock.asset==='pack4:032';if(!transom&&x.stock.asset!=='pack4:030')continue
  const at=x.at.map((v,j)=>v+s.origin[j]),asset=x.stock.asset,shape=resolve(asset,{orientation:x.stock.orientation})
  const raw={at,asset,numericId:shape.numericId,orientation:shape.orientation},base={...raw,sourcePack:4,shape}
  
  const row=layers.manual14.layer.get(at)
  assert(row!==base)
  const mesh=q=>meshManual14Chunk({entries:()=>[q]},...manual14ChunkKey(at).split(',').map(Number))
  const a=mesh(base),b=mesh(row)
  if(transom){
   assert.equal(b.transparent.length-a.transparent.length,36*9)
   for(let i=a.transparent.length;i<b.transparent.length;i+=9)assert(Math.abs(b.transparent[i+8]-20.27)<.00001)
   transoms++
  }else assert(a.transparent.length>0)
  assert.deepEqual(a.transparent,b.transparent.slice(0,a.transparent.length))
  assert.deepEqual(a.opaque,b.opaque.slice(0,a.opaque.length))
  assert.equal(b.opaque.length-a.opaque.length,4*36*9)
  triangles+=b.transparent.length/27
  sum.update(b.transparent);sum.update(b.opaque)
  const u=shape.orientation%2===0?0:2,normal=2-u
  for(let k of ['visible','collision','selection']){
   const all=row.shape[k+'Boxes']
   assert.deepEqual(all.slice(0,-x.parts.length),shape[k+'Boxes'])
   assert.deepEqual(all.slice(-x.parts.length),x.parts)
   // Each side must have complete, positive-depth contact with a real fitted neighbor or solid wall.
   for(const axis of [u,1])for(const sign of [-1,1]){
    const target=x.at.slice();target[axis]+=sign;
    const next=x.neighbors.find(r=>r.at.join()===target.join()).row,nr=layers.manual14.layer.get(to(target))
    const checks=[[all,sign<0?0:1]]
    if(next){
     assert(nr&&nr.asset===next.asset)
     checks.push([nr.shape[k+'Boxes'],sign<0?1:0])
    }else{
     assert(!nr&&sign===-1&&axis===u&&[3,4].includes(x.at[1]))
     const [i,y,j]=x.at
     assert(i===3&&j===0||i===0&&j===4)
     const post=u===0?[0,0,.36,.14,1,1]:[.36,0,0,1,1,.14]
     for(let h=2;h<=5;h++){
      const member=layers.manual14.layer.get(to([i,h,j]))
      if(h===2||h===5){assert.equal(member.asset,'pack1:002');assert(member.shape[k+'Boxes'].some(b=>b.every((v,l)=>l<3?v<=post[l]:v>=post[l])))}
      else assert.deepEqual(member.fittedParts[0].box,post)
     }
     integral++
    }
    const along=axis===u?1:u;
    for(const [boxes,edge] of checks){
     const contact=boxes.filter(t=>t[axis+3*edge]===edge&&t[normal]<.5&&t[normal+3]>.5).sort((a,b)=>a[along]-b[along]);
     let end=0;
     for(const b of contact){assert(b[along]<=end+1e-9);end=Math.max(end,b[along+3])}
     assert(end>=1-1e-9,JSON.stringify({id,target,axis,edge,k,end}));
    }
    edgeChecks++;
   }
   // Exact rectangular partition of the opening at its midplane, including all pane edges.
   const cuts=d=>[...new Set([0,1,...all.flatMap(b=>[b[d],b[d+3]])])].sort((a,b)=>a-b)
   const xs=cuts(u),ys=cuts(1)
   for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
    assert(all.some(t=>t[normal]<.5&&t[normal+3]>.5&&t[u]<=xs[i-1]&&t[u+3]>=xs[i]&&t[1]<=ys[j-1]&&t[4]>=ys[j]))
    tiles++
   }
  }
  if(!transom)panes++
 }
 assert.equal(panes,8);assert.equal(transoms,8);assert.equal(edgeChecks,192);assert.equal(integral,0);return {panes,transoms,edgeChecks,integral,tiles,triangles,mesh:sum.digest('hex')}
}
