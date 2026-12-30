import {PACK5_DRAW_DISTANCE as radius,PACK5_DRAW_INSTANCE_BUDGET as cap} from '../pack5-integration/terrain-buffer.mjs'
const order=(p,q)=>p.a[0]-q.a[0]||p.a[1]-q.a[1]||p.a[2]-q.a[2]
// Conservative box vs stock side planes. Do not reject by center or near plane.
export function yardView(cells,eye,camera){
 const planes=[]
 if(camera){
  for(const axis of ['right','up'])for(const sign of [-1,1]){
   const n=camera.forward.map((v,k)=>v*camera.tan*(axis==='up'?1:camera.aspect)+sign*camera[axis][k])
   planes.push([...n,-.501*(Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2]))])
  }
 }
 const near=[]
 let count=0
 for(const a of cells){
  const x=a[0]+.5-eye[0],y=a[1]+.5-eye[1],z=a[2]+.5-eye[2],d=x*x+y*y+z*z
  if(d>radius*radius)continue
  let outside=0
  for(const p of planes)if(x*p[0]+y*p[1]+z*p[2]<p[3]){outside=1;break}
  count++
  if(!outside)near.push({a,d})
 }
 const visible=near.length
 if(visible>cap){
  near.sort((p,q)=>p.d-q.d||order(p,q))
  near.length=cap
 }
 return {count,visible,next:near.sort(order).map(p=>p.a)}
}
