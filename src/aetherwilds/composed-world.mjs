// Candidate revision 11. Uses original AW terrain, never an Overworld content generator.
import {DIMENSION,BIOMES,BOUNDS} from './provider.mjs';
import {regionalElevation,regionalCave,secondAerial,REGIONAL_FORMS} from './regional-geometry.mjs';
import {extraElevation,thirdAerial,deepAnomaly,elderFlora} from './regional-content.mjs';
import {fourthAerial,moreFlora,anomalyRoute,anomalyStair} from './content-seven.mjs';
import {alternateAnomalyRoutes,wonderGeometry,WONDER_NAMES,flora8} from './content-eight.mjs';
import {flora9,mountedElevation9,mountedCave9} from './content-nine.mjs';
import {flora10} from './content-ten.mjs';
import {treePlan,treeCell} from './verdant-trees.mjs';
import {extraFlora} from './verdant-flora.mjs';
import {verdantLandform,verdantFlora,caveVoid} from './native-geometry.mjs';
const m3=(x,n)=>((x%n)+n)%n;
const mix3=v=>{v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
const hash3=(s,x,z,k)=>mix3(s^Math.imul(x,0x9e3779b1)^Math.imul(z,0x85ebca77)^k);
const deepY=(s,i,j)=>-57+hash3(s,i,j,0x52)%25;
const frozen=Object.freeze;

export function composedVerdantArrivalAt({surface,cell},x,z){
 const p=surface(x,z),y=p.height+1;
 if(p.biome!==BIOMES[0]||surface(x+1,z).height!==p.height)return null;
 // Five-by-five native support and headroom with a separate adjacent rod cell.
 for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
  const xx=x+dx,zz=z+dz,q=surface(xx,zz),feet=q.height+1;
  if(q.biome!==BIOMES[0]||Math.abs(feet-y)>1||cell(xx,feet-1,zz)==='aw:air'||
     cell(xx,feet,zz)!=='aw:air'||cell(xx,feet+1,zz)!=='aw:air')return null;
 }
 return frozen({dimension:DIMENSION,x:x+.5,feet:y,z:z+.5,rod:frozen({dimension:DIMENSION,x:x+1,y,z})});
}

export function createComposedWorld(base,{expandedMorphology=false}={}){
 const seed=base.metadata.seed,metadata=frozen({...base.metadata,compositionRevision:11,expandedMorphology:expandedMorphology===true});
 const cache=new Map(),treeCache=new Map(),deepCache=new Map(),padCache=new Map();
 const anchorSurfaces=new Map();
 function anchorSurface(x,z){
  const key=x+','+z;
  let sample=anchorSurfaces.get(key);
  if(sample===undefined){
   // Sky and cave anchors are shared by many cells in multiple vertical sections.
   sample=base.surface(x,z);
   if(anchorSurfaces.size>=64)anchorSurfaces.delete(anchorSurfaces.keys().next().value);
   anchorSurfaces.set(key,sample);
  }
  return sample;
 }
 function surface(x,z){
  const k=x+','+z;if(cache.has(k))return cache.get(k);
  const p=base.surface(x,z),f=verdantLandform(seed,x,z);
  // Fade formations with continuous regional weights, not the categorical label.
  const result=frozen({...p,height:Math.floor(p.elevation+f.delta*p.verdantWeight+regionalElevation(p,x,z)+extraElevation(p,x,z)+(expandedMorphology===true?mountedElevation9(p,x,z):0)),formation:p.biome===BIOMES[0]?f.kind:REGIONAL_FORMS[BIOMES.indexOf(p.biome)-1]});
  if(cache.size>=2048)cache.delete(cache.keys().next().value);cache.set(k,result);return result;
 }
 function treeAt(x,y,z){const i=Math.floor(x/16),j=Math.floor(z/16),k=i+','+j;if(!treeCache.has(k)){if(treeCache.size>=256)treeCache.delete(treeCache.keys().next().value);treeCache.set(k,treePlan(seed,i,j,surface));}return treeCell(treeCache.get(k),x,y,z);}
 function entrance(i,j){
  if(hash3(seed,i,j,0x8102)%4!==0)return null;
  const x=i*256+32,z=j*256+32,end=x+192,start=x-8,from=surface(start-1,z).height,to=deepY(seed,Math.floor(end/64),Math.floor(z/64))-9;
  const approach=surface(start-1,z);
  if(from<to||from-to>200||verdantFlora(seed,start-1,from+1,z,approach)||extraFlora(seed,start-1,from+1,z,approach)||elderFlora(seed,start-1,from+1,z,approach)||moreFlora(seed,start-1,from+1,z,approach)||flora8(seed,start-1,from+1,z,approach)||flora9(seed,start-1,from+1,z,approach)||flora10(seed,start-1,from+1,z,approach))return null;
  return frozen({x,z,start,end,from,to});
 }
 function ramp(x,z){
  const e=entrance(Math.floor(x/256),Math.floor(z/256));
  if(!e||x<e.start||x>e.end+3||Math.abs(z-e.z)>2)return null;
  return {floor:Math.floor(e.from+(e.to-e.from)*Math.min(200,x-e.start)/200),edge:Math.abs(z-e.z)===2&&x<=e.end};
 }
 function aerialSite(i,j){const h=hash3(seed,i,j,0x1a9d);if(h%5!==0)return null;const x=i*192+96,z=j*192+96;return frozen({x,z,biome:anchorSurface(x,z).biome,variant:(h>>>12)%2===1?1:(h>>>20)%3===0?2:(h>>>23)%2===1?3:0,top:160+(h>>>16)%25});}
 function wonderSite(i,j){const h=hash3(seed,i,j,0x1a9d);if(h%5===0||hash3(seed,i,j,0x8821)%97!==0)return null;const x=i*192+96,z=j*192+96,biome=anchorSurface(x,z).biome;return frozen({x,z,biome,name:WONDER_NAMES[BIOMES.indexOf(biome)],top:180});}
 function aerial(x,y,z){
  if(y<120||y>212)return null;
  const i=Math.floor(x/192),j=Math.floor(z/192),cx=i*192+96,cz=j*192+96,h=hash3(seed,i,j,0x1a9d);
  if(h%5!==0){const s=wonderSite(i,j);if(!s)return null;const b=BIOMES.indexOf(s.biome),m=['aw:verdant-island-turf','aw:root-island-bark','aw:fungal-island-cap','aw:dread-island-slate','aw:prism-island-crystal','aw:savannah-island-sandstone'][b];return wonderGeometry(b,x-cx,z-cz,y,s.top,m);}
  const u=x-cx,v=z-cz,biome=anchorSurface(cx,cz).biome,top=160+(h>>>16)%25;
  let q,roof,bottom,mat;
  if(biome===BIOMES[0]){q=(u/32)**2+(v/24)**2;roof=top-2*Math.floor(q*3);bottom=top-8-Math.floor(18*(1-q));mat='aw:verdant-island-turf';}
  else if(biome===BIOMES[1]){q=(u/24)**2+(v/34)**2;roof=top+Math.floor(4*Math.cos(v/9));bottom=top-9-Math.floor(22*(1-q));mat='aw:root-island-bark';}
  else if(biome===BIOMES[4]){q=Math.abs(u)/31+Math.abs(v)/31;roof=top+Math.floor(9*(1-q));bottom=top-12-Math.floor(24*(1-q));mat='aw:prism-island-crystal';}
  else if(biome===BIOMES[2]){q=Math.min(((u-12)/23)**2+(v/20)**2,((u+12)/23)**2+((v-5)/25)**2);roof=top+Math.floor(5*(1-q));bottom=top-4-Math.floor(13*(1-q));mat='aw:fungal-island-cap';}
  else if(biome===BIOMES[3]){q=(u/34)**2+(v/21)**2;roof=top+Math.floor(3*Math.sin(u/5));bottom=top-10-Math.floor(23*(1-q));mat='aw:dread-island-slate';if((h>>>12)%2===0&&(h>>>20)%3!==0&&(h>>>23)%2===0&&Math.abs(u)<3&&Math.abs(v)>7&&y>top-9)return null;}
  else if(biome===BIOMES[5]){q=Math.max(Math.abs(u)/34,Math.abs(v)/23);roof=top-3*Math.floor(q*3);bottom=top-8-Math.floor(17*(1-q));mat='aw:savannah-island-sandstone';}
  else return null;
  if((h>>>12)%2===0&&(h>>>20)%3===0)return thirdAerial(BIOMES.indexOf(biome),u,v,y,top,mat);
  if((h>>>12)%2===0&&(h>>>20)%3!==0&&(h>>>23)%2===1)return fourthAerial(BIOMES.indexOf(biome),u,v,y,top,mat);
  if((h>>>12)%2===1)return secondAerial(BIOMES.indexOf(biome),u,v,y,top,mat);
  if(q>=1||y<bottom||y>roof)return null;
  if(biome===BIOMES[4]&&q<.5&&y>bottom+3&&y<roof-3)return null;
  return y===roof?mat:'aw:sky-rock';
 }
 function deepRoute(i,j){const k=i+','+j;if(!deepCache.has(k)){if(deepCache.size>=64)deepCache.delete(deepCache.keys().next().value);const route=alternateAnomalyRoutes(seed,i,j).find(route=>!route.some(v=>{const f=ramp(v.x,v.z);return f&&v.y+3>=f.floor-20&&v.y-2<=f.floor+3;}));deepCache.set(k,route??null);}return deepCache.get(k);}
 function deepStep(x,z){return anomalyStair(deepRoute(Math.floor(x/128),Math.floor(z/128)),x,z);}
 function endpointPads(i,j){
 const key=i+','+j;if(padCache.has(key))return padCache.get(key);
 const route=deepRoute(i,j),pads=[];
 if(route)for(const v of [route[0],route.at(-1)]){
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=v.x+dx,z=v.z+dz,y=v.y;
   if(Math.floor(x/128)!==i||Math.floor(z/128)!==j||route.some(q=>q.x===x&&q.z===z))continue;
   const f=ramp(x,z);if(f&&y+3>=f.floor-20&&y-2<=f.floor+3)continue;
   const p=surface(x,z);
   const isVoid=(yy)=>caveVoid(seed,x,yy,z,p.height)||regionalCave(seed,x,yy,z,p.biome,p.height)||deepAnomaly(seed,x,yy,z)||(expandedMorphology===true&&mountedCave9(seed,x,yy,z,p.height,anchorSurface));
   // A landing must already open to a natural cave, never carve into an arbitrary solid wall.
   if(!isVoid(y+1)||!isVoid(y+2))continue;
   pads.push(frozen({x,y,z}));break;
  }
 }
 if(padCache.size>=64)padCache.delete(padCache.keys().next().value);const value=frozen(pads);padCache.set(key,value);return value;
 }
 function cell(x,y,z){
  if(!Number.isSafeInteger(y)||y<BOUNDS.minY||y>BOUNDS.maxY)throw RangeError('physical height');
  const p=surface(x,z),f=ramp(x,z);
  if(f!==null){const floor=f.floor;
   // Join fill to natural ground and extend below the known cave chamber void envelope.
   if(y>=Math.min(p.height,floor-20)&&y<=floor)return p.stone;
   if(f.edge&&y>floor&&y<=floor+2)return p.stone;
   if(!f.edge&&y>floor&&y<=floor+3)return 'aw:air';
  }
  const d=deepStep(x,z);if(d&&y>=d.y-2&&y<=d.y)return p.stone;if(d&&y>d.y&&y<=d.y+3)return 'aw:air';
  const pad=y<-20&&y>-200?endpointPads(Math.floor(x/128),Math.floor(z/128)).find(q=>q.x===x&&q.z===z):null;if(pad&&y>=pad.y-2&&y<=pad.y)return p.stone;
  if(y>p.height)return aerial(x,y,z)??treeAt(x,y,z)??verdantFlora(seed,x,y,z,p)??extraFlora(seed,x,y,z,p)??elderFlora(seed,x,y,z,p)??moreFlora(seed,x,y,z,p)??flora8(seed,x,y,z,p)??flora9(seed,x,y,z,p)??flora10(seed,x,y,z,p)??'aw:air';
  if(y===BOUNDS.minY)return 'aw:deep-aetherstone';
  return (caveVoid(seed,x,y,z,p.height)||regionalCave(seed,x,y,z,p.biome,p.height)||deepAnomaly(seed,x,y,z)||(expandedMorphology===true&&mountedCave9(seed,x,y,z,p.height,anchorSurface)))?'aw:air':y===p.height?p.top:y>=p.height-3?'aw:subsoil':p.stone;
 }
 function arrival(){
  const a=base.arrival(),ax=Math.floor(a.x),az=Math.floor(a.z);
  const terrain={surface,cell};
  for(let d=0;d<=96;d++)for(let z=-d;z<=d;z++)for(let x=-d;x<=d;x++){
   if(Math.max(Math.abs(x),Math.abs(z))!==d)continue;
   const site=composedVerdantArrivalAt(terrain,ax+x,az+z);
   if(site)return site;
  }
  throw Error('no clear composed arrival in bounded search');
 }
 return frozen({metadata,surface,cell,entrance,aerial,aerialSite,wonderSite,deepRoute,endpointPads,arrival});
}
