// Candidate revision 3. Uses original AW terrain, never an Overworld content generator.
import {DIMENSION,BIOMES,BOUNDS} from './provider.mjs';
import {verdantLandform,verdantFlora,caveVoid} from './native-geometry.mjs';
const m3=(x,n)=>((x%n)+n)%n;
const mix3=v=>{v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
const hash3=(s,x,z,k)=>mix3(s^Math.imul(x,0x9e3779b1)^Math.imul(z,0x85ebca77)^k);
const deepY=(s,i,j)=>-57+hash3(s,i,j,0x52)%25;
const frozen=Object.freeze;
export function createComposedWorld(base){
 const seed=base.metadata.seed,metadata=frozen({...base.metadata,compositionRevision:3});
 const cache=new Map();
 function surface(x,z){
  const k=x+','+z;if(cache.has(k))return cache.get(k);
  const p=base.surface(x,z),f=verdantLandform(seed,x,z);
  // Fade formations with continuous regional weights, not the categorical label.
  const result=frozen({...p,height:Math.floor(p.elevation+f.delta*p.verdantWeight),formation:p.verdantWeight>0?f.kind:null});
  if(cache.size>=2048)cache.delete(cache.keys().next().value);cache.set(k,result);return result;
 }
 function entrance(i,j){
  if(hash3(seed,i,j,0x8102)%4!==0)return null;
  const x=i*256+32,z=j*256+32,end=x+192,from=surface(x,z).height,to=deepY(seed,Math.floor(end/64),Math.floor(z/64))-1;
  if(from<to||from-to>192)return null;
  return frozen({x,z,end,from,to});
 }
 function ramp(x,z){
  const e=entrance(Math.floor(x/256),Math.floor(z/256));
  if(!e||x<e.x||x>e.end||Math.abs(z-e.z)>1)return null;
  return Math.floor(e.from+(e.to-e.from)*(x-e.x)/192);
 }
 function aerial(x,y,z){
  if(y<120||y>212)return null;
  const i=Math.floor(x/192),j=Math.floor(z/192),cx=i*192+96,cz=j*192+96,h=hash3(seed,i,j,0x1a9d);
  if(h%5!==0)return null;
  const u=x-cx,v=z-cz,biome=base.surface(cx,cz).biome,top=160+(h>>>16)%25;
  let q,roof,bottom,mat;
  if(biome===BIOMES[0]){q=(u/32)**2+(v/24)**2;roof=top-2*Math.floor(q*3);bottom=top-8-Math.floor(18*(1-q));mat='aw:verdant-island-turf';}
  else if(biome===BIOMES[1]){q=(u/24)**2+(v/34)**2;roof=top+Math.floor(4*Math.cos(v/9));bottom=top-9-Math.floor(22*(1-q));mat='aw:root-island-bark';}
  else if(biome===BIOMES[4]){q=Math.abs(u)/31+Math.abs(v)/31;roof=top+Math.floor(9*(1-q));bottom=top-12-Math.floor(24*(1-q));mat='aw:prism-island-crystal';}
  else return null;
  if(q>=1||y<bottom||y>roof)return null;
  if(biome===BIOMES[4]&&q<.5&&y>bottom+3&&y<roof-3)return null;
  return y===roof?mat:'aw:sky-rock';
 }
 function cell(x,y,z){
  if(!Number.isSafeInteger(y)||y<BOUNDS.minY||y>BOUNDS.maxY)throw RangeError('physical height');
  const p=surface(x,z),f=ramp(x,z);
  if(f!==null){if(y>=f-1&&y<=f)return p.stone;if(y>f&&y<=f+3)return 'aw:air';}
  if(y>p.height)return aerial(x,y,z)??verdantFlora(seed,x,y,z,p)??'aw:air';
  if(y===BOUNDS.minY)return 'aw:deep-aetherstone';
  return caveVoid(seed,x,y,z,p.height)?'aw:air':y===p.height?p.top:y>=p.height-3?'aw:subsoil':p.stone;
 }
 function arrival(){
  const a=base.arrival(),ax=Math.floor(a.x),az=Math.floor(a.z);
  for(let d=0;d<=96;d++)for(let z=-d;z<=d;z++)for(let x=-d;x<=d;x++){
   if(Math.max(Math.abs(x),Math.abs(z))!==d)continue;
   const xx=ax+x,zz=az+z,p=surface(xx,zz),y=p.height+1;
   if(p.biome!==BIOMES[0])continue;
   // Five-by-five walkable support/headroom and a separate adjacent rod cell.
   let ok=true;
   for(let dz=-2;dz<=2&&ok;dz++)for(let dx=-2;dx<=2;dx++){
    const q=surface(xx+dx,zz+dz),fy=q.height+1;
    if(q.biome!==BIOMES[0]||Math.abs(fy-y)>1||cell(xx+dx,fy-1,zz+dz)==='aw:air'||cell(xx+dx,fy,zz+dz)!=='aw:air'||cell(xx+dx,fy+1,zz+dz)!=='aw:air'){ok=false;break;}
   }
   if(ok&&surface(xx+1,zz).height===p.height)return frozen({dimension:DIMENSION,x:xx+.5,feet:y,z:zz+.5,rod:frozen({dimension:DIMENSION,x:xx+1,y,z:zz})});
  }
  throw Error('no clear composed arrival in bounded search');
 }
 return frozen({metadata,surface,cell,entrance,aerial,arrival});
}
