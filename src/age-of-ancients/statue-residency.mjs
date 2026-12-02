import {createPackedStatues,expandPacked} from './statue-packed.mjs';
// Isolated CPU typed-buffer residency; callers must release leases and not retain mesh buffers thereafter. No GPU or live renderer.
function createResidency(pack,expand,limit=512*1024){
 if(!Number.isSafeInteger(limit)||limit<0)throw TypeError("byte limit");
 const sourceBytes=pack.atlas.byteLength+pack.entries.reduce((n,e)=>n+e.codes.byteLength,0);
 if(sourceBytes>limit)throw RangeError("packed source exceeds budget");
 const source=new Map(pack.entries.map(e=>[e.statueId,e])),cache=new Map();let bytes=sourceBytes,clock=0,closed=false,highWater=bytes;
 const result=(reason)=>Object.freeze({ok:false,reason});
 function acquire(id){
  if(closed)return result("closed");
  const src=source.get(id);if(!src)return result("unknown");
  let item=cache.get(id);
  if(!item){
   const cost=src.codes.length*152;if(sourceBytes+cost>limit)return result("budget");
   const evict=[...cache.entries()].filter(([,v])=>v.pins===0).sort((a,b)=>a[1].last-b[1].last);
   let projected=bytes+cost,need=[];for(const [key,value] of evict){if(projected<=limit)break;projected-=value.cost;need.push(key)}
   if(projected>limit)return result("pinned-budget");
   for(const key of need){bytes-=cache.get(key).cost;cache.delete(key)}
   let mesh;try{mesh=expand(pack,src)}catch{return result("expand-failed")}
   const actual=["positions","normals","uv","awakenedEmission","indices"].reduce((n,k)=>n+mesh[k].byteLength,0);
   if(actual!==cost)throw Error("expanded ABI byte mismatch");
   item={mesh,cost,pins:0,last:0};cache.set(id,item);bytes+=cost;highWater=Math.max(highWater,bytes);
  }
  item.pins++;item.last=++clock;let released=false;
  return Object.freeze({ok:true,mesh:item.mesh,release(){if(released)return false;released=true;item.pins--;if(closed&&item.pins===0){cache.delete(id);bytes-=item.cost}return true}})
 }
 function stats(){return Object.freeze({bytes,sourceBytes,limit,highWater,entries:cache.size,pinned:[...cache.values()].filter(v=>v.pins>0).length,closed,ids:Object.freeze([...cache.keys()])})}
 function close(){closed=true;for(const [id,v] of cache)if(v.pins===0){cache.delete(id);bytes-=v.cost}return stats()}
 return Object.freeze({acquire,stats,close})
}
export const createStatueResidency=(limit)=>createResidency(createPackedStatues(),expandPacked,limit);
