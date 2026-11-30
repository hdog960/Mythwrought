import {ancientCatalog,palette} from './catalog.mjs';
// Original procedural RGBA texels and exact bounded collision boxes. No renderer registration.
function makeStatueAssets(catalog,palette){
 const materials=Object.freeze(Object.fromEntries(Object.entries(palette).map(([name,colors],i)=>{
  const [low,high]=colors.map(s=>[1,3,5].map(p=>parseInt(s.slice(p,p+2),16)));
  const rgba=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++){const h=((x*29+y*47+i*31+x*y*11)%23)/22;const t=(name==="wood"?((x+y%2)%4)/3:name==="steel"?.25+.5*(y%3)/2:h);rgba.push(...low.map((v,k)=>Math.round(v+(high[k]-v)*t)),255)}
  return [name,Object.freeze({width:8,height:8,rgba:Object.freeze(rgba),emissive:Object.freeze(["gold","jade","amethyst","ruby","ivory"].includes(name)?high:[0,0,0])})]
 })));
 const entries=catalog.map(d=>{
  const occupied=new Map(d.microvoxels),remaining=new Set(occupied.keys()),boxes=[];
  const key=(x,y,z)=>x+16*y+256*z;
  for(const k of occupied.keys()){
   if(!remaining.has(k))continue;
   const x=k%16,y=(k>>4)%16,z=k>>8;let X=x+1,Y=y+1,Z=z+1;
   while(X<16&&remaining.has(key(X,y,z)))X++;
   while(Y<16&&Array.from({length:X-x},(_,i)=>remaining.has(key(x+i,Y,z))).every(Boolean))Y++;
   while(Z<16&&Array.from({length:(X-x)*(Y-y)},(_,i)=>remaining.has(key(x+i%(X-x),y+Math.floor(i/(X-x)),Z))).every(Boolean))Z++;
   for(let a=x;a<X;a++)for(let b=y;b<Y;b++)for(let c=z;c<Z;c++)remaining.delete(key(a,b,c));
   boxes.push(Object.freeze([x,y,z,X,Y,Z].map(v=>v/16)));
  }
  const faces=[];const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  for(const [k,mat] of occupied){const x=k%16,y=(k>>4)%16,z=k>>8;dirs.forEach(([dx,dy,dz],side)=>{const a=x+dx,b=y+dy,c=z+dz;if(a>=0&&a<16&&b>=0&&b<16&&c>=0&&c<16&&occupied.has(key(a,b,c)))return;faces.push(Object.freeze([x,y,z,side,mat]));})}
  return Object.freeze({statueId:d.statueId,collisionBoxes:Object.freeze(boxes),exposedFaces:Object.freeze(faces),dormantEmission:0,awakenedEmission:d.emission.awakened,textureScale:8});
 });
 return Object.freeze({materials,entries:Object.freeze(entries)});
}
export const statueAssets=makeStatueAssets(ancientCatalog,palette);
