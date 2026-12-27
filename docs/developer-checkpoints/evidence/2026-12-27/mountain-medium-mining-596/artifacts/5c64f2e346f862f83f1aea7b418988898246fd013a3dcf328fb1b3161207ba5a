// Only authored foliage triangle materials; one bounded occlusion query per sample.
const allowed=new Map([['scene48:woodland-sapling',new Set([1])],['scene48:woodland-shrub',new Set([1])],['nonblock:d:dwarf-juniper',new Set([1,2,3])]]);
const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function observeNonblockCanopy({objects,eye,forward,pick,residentAt,serial=0}={}){
 if(!Array.isArray(objects)||!vector(eye)||!vector(forward)||typeof pick!=='function'||typeof residentAt!=='function'||!Number.isSafeInteger(serial)||serial<0)return null;
 try{
  const n=Math.min(32,objects.length);
  for(let i=0;i<n;i++){
   const o=objects[(serial+i)%n],materials=allowed.get(o?.sceneId);
   if(!materials||o.detail==='far'||!vector(o.anchor)||residentAt(...o.anchor)!==true||!o.positions||!o.materials||o.positions.length!==o.materials.length*9||o.materials.length>160)continue;
   const candidates=[];
   for(let j=0;j<o.materials.length;j++)if(materials.has(o.materials[j]))candidates.push(j);
   if(!candidates.length)continue;
   const j=candidates[serial%candidates.length]*9;
   const point=[0,1,2].map(k=>(o.positions[j+k]+o.positions[j+k+3]+o.positions[j+k+6])/3);
   const ray=point.map((v,k)=>v-eye[k]),distance=Math.hypot(...ray);
   if(!vector(point)||distance<.2||distance>5.9||ray.reduce((v,x,k)=>v+x*forward[k],0)/distance<.85||residentAt(...point.map(Math.floor))!==true)continue;
   const unit=ray.map(x=>x/distance),hit=pick(eye,unit,Math.min(6,distance+.025));
   if(hit?.instanceKey!==o.instanceKey||!Number.isFinite(hit.distance)||Math.abs(hit.distance-distance)>.025)return null;
   const material=o.materials[j/9],color=o.palette?.[material];
   if(!vector(color)||color.some(v=>v<0||v>1))return null;
   return {at:point.map((v,k)=>v-unit[k]*.035),color:[...color],visible:true,resident:true,foliage:true};
  }
 }catch{return null;}
 return null;
}
