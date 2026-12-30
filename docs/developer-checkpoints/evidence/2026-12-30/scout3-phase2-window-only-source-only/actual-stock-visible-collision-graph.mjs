import assert from 'node:assert/strict'
import {meshPack3PhysicalAsset} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/builder-assets/pack3-runtime.mjs'
import {pack2WorldVertices} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/pack2-integration.mjs'
import {resolveManualFivePackAsset as stock} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/builder-assets/manual-five-pack.mjs'
import {pack4BuilderAsset} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/block-packs/pack-4/builder-handoff.mjs'
import {meshManual14Chunk,manual14ChunkKey} from 'file:///D:/MW-CIV-Bank-Dispatcher-Private-q1659/stage-q1665/src/builder-assets/manual14-mesh.mjs'
import {createHash} from 'node:crypto'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const cube=[[0,0,0,1,1,1]],axes=[0,1,2],dirs=axes.flatMap(i=>[-1,1].map(n=>axes.map(j=>i===j?n:0))),add=(a,d)=>a.map((x,i)=>x+d[i])
function rectangles(v,stride=9,origin=[0,0,0]){
 let out=[]
 assert(v.length%(6*stride)===0)
 for(let k=0;k<v.length;k+=stride*6){
  const pts=Array.from({length:6},(_,j)=>axes.map(i=>v[k+j*stride+i]-origin[i]))
  const lo=axes.map(i=>Math.min(...pts.map(p=>p[i]))),hi=axes.map(i=>Math.max(...pts.map(p=>p[i])))
  const [u,w]=axes.filter(i=>hi[i]>lo[i])
  if(w===undefined)continue
  for(let j of [0,3]){
   let [a,b,c]=pts.slice(j,j+3)
   assert(Math.abs(Math.abs((a[u]-b[u])*(a[w]-c[w])-(a[w]-b[w])*(a[u]-c[u]))-(hi[u]-lo[u])*(hi[w]-lo[w]))<1e-6)
  }
  assert.equal(new Set(pts.map(String)).size,4)
  out.push([...lo,...hi])
 }
 return out
}
function touches(a,b,d){
 const i=d.findIndex(x=>x),j=(i+1)%3,k=(i+2)%3
 return a.some(x=>b.some(y=>Math.abs(x[i+(d[i]>0?3:0)]-y[i+(d[i]>0?0:3)]-d[i])<1e-7&&[j,k].every(q=>Math.min(x[q+3],y[q+3])-Math.max(x[q],y[q])>1e-7)))
}
export function verify(b,view){
 const map=new Map(),types=new Map(),windows=[],fixtures=[],structure=[]
 for(const p of b.placements){
  const name=p.asset+'/'+p.orientation+(p.role==='window'?view.get(p.at).sillProfile:'')
  let geo=types.get(name)
  if(!geo){
   const yaw=p.orientation==='none'?0:p.orientation
   let draw=cube,solid=cube
   if(!p.asset.startsWith('live:')){
    const s=stock(p.asset,{orientation:yaw});solid=s.collisionBoxes
    if(s.sourcePack===3)draw=rectangles(meshPack3PhysicalAsset(p.asset,yaw).vertices)
    if(s.sourcePack===2)draw=rectangles(pack2WorldVertices(s.numericId,{rotation:s.orientation},[0,0,0])).filter(r=>axes.some(i=>r[i]===r[i+3]&&(r[i]===0||r[i]===1)))
    if(s.sourcePack===4){
     const a=view.get(p.at),v=pack4BuilderAsset(p.asset,{candidateId:s.numericId,rotation:s.orientation}).previewMesh
     solid=a.shape.collisionBoxes;draw=[...rectangles(v.opaque,10),...rectangles(v.translucent,10)]
     if(p.role==='window'){
      let layer={world:view.world,entries:()=>[a]},chunk=meshManual14Chunk(layer,...manual14ChunkKey(a.at).split(',').map(Number))
      assert.equal(chunk.opaque.length,a.sillFeet.length*36*9)
      const trim=rectangles(chunk.opaque,9,a.at)
      assert.equal(trim.length,a.sillFeet.length*6)
      const u=s.orientation%2?2:0,z=2-u
      for(let i=0;i<4;i++){
       const box=a.sillFeet[i],faces=trim.slice(i*6,i*6+6)
       for(let j of axes){
        assert(Math.abs(Math.min(...faces.map(f=>f[j]))-box[j])<5e-6)
        assert(Math.abs(Math.max(...faces.map(f=>f[j+3]))-box[j+3])<5e-6)
       }
       const axis=i<2?u:1,transverse=i<2?1:u,edge=i%2?.955:.045
       assert(draw.some(f=>Math.abs(f[axis]-edge)<1e-6&&f[axis]===f[axis+3]&&Math.min(f[z+3],box[z+3])>Math.max(f[z],box[z])&&Math.min(f[transverse+3],box[transverse+3])>Math.max(f[transverse],box[transverse])))
      }
      draw.push(...trim.map(f=>f.map(x=>Math.abs(x)<5e-6?0:Math.abs(x-1)<5e-6?1:x)))
     }
    }
   }
   geo={draw,solid};types.set(name,geo)
  }
  const c={...p,...geo,struct:!['window','furnishing','fixture'].includes(p.role)}
  assert(!map.has(String(c.at)));map.set(String(c.at),c)
  ;(c.struct?structure:p.role==='window'?windows:fixtures).push(c)
 }
 const results={}
 for(let mode of ['draw','solid']){
  const grounded=structure.filter(c=>c.role==='foundation'&&c.at[1]===0&&c[mode].some(f=>f[1]===0))
  assert(grounded.length>0)
  const seen=new Set(grounded)
  for(let a of seen)for(let d of dirs){let n=map.get(String(add(a.at,d)));if(n?.struct&&!seen.has(n)&&touches(a[mode],n[mode],d))seen.add(n)}
  assert.equal(seen.size,structure.length,mode+' structure')
  for(let c of [...windows,...fixtures]){
   const supports=c.role==='window'?view.get(c.at).supports:[add(c.at,[0,-1,0])]
   for(let a of supports){let n=map.get(String(a));assert(seen.has(n)&&touches(c[mode],n[mode],a.map((v,i)=>v-c.at[i])),mode+' contact '+c.at)}
  }
  results[mode]={grounded:grounded.length,connected:seen.size,windowContacts:windows.reduce((n,p)=>n+view.get(p.at).supports.length,0),fixtures:fixtures.length,faces:hash([...types].map(([k,v])=>[k,v[mode]]))}
 }
 return results
}
