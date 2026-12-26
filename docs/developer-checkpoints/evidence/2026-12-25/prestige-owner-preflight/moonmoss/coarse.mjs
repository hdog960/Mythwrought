import {planMountainV8RegisteredTerrain} from '../moon/src/manual-biomes/mountain-v8-runtime-terrain.mjs';
import {VoxelWorld,baseBlock,terrainHeight,chunkCoord,CHUNK_SIZE} from '../moon/src/voxel.mjs';
import {voxelLandmarksForChunk} from '../moon/src/voxel-landmarks.mjs';
import {settlementBiomeAt,settlementRegionAt} from '../moon/src/civilization/site-discovery.mjs';
import {keepLegacyGroveTree,planEnvironmentalColumn} from '../moon/src/manual-biomes/environment-v7.mjs';
const [seedS,biome,cxS,czS,wS,dS,dist='200']=process.argv.slice(2),seed=+seedS,cx=+cxS,cz=+czS,w=+wS,d=+dS,start=performance.now();
const base=new VoxelWorld(seed),{regionX:rx,regionZ:rz}=settlementRegionAt(cx,cz);
const reach=+dist, x0=cx-reach,z0=cz-reach,size=reach*2+1,stride=size+1;
const mark=new Uint8Array(size*size);
const tag=([x,,z],i)=>{let u=x-x0,v=z-z0;if (u>=0&&u<size&&v>=0&&v<size)mark[v*size+u]|=i;};
const districts=new Set();
for(let b=chunkCoord(z0);b<=chunkCoord(z0+size-1);b++)for(let a=chunkCoord(x0);a<=chunkCoord(x0+size-1);a++) {
 districts.add(base.liveDistrictAt(a*CHUNK_SIZE,b*CHUNK_SIZE));
 for(const key of voxelLandmarksForChunk(a,b,seed,{heightAt:terrainHeight,baseAt:baseBlock}).blocks.keys())tag(key.split(',').map(Number),1);
}
for(const district of districts) {
 for(const kind of ['court','rotunda','rotundaApproach','twinwood','canopyGate','archwood','fallenGiant'])
  for(const cell of district[kind]?.cells??[])tag(cell,1);
 for(const tree of district.trees) if(keepLegacyGroveTree(seed,tree)) for(const cell of tree.cells)tag(cell,2);
}
const marks=new Uint32Array(stride*stride),groves=new Uint32Array(stride*stride);
const sum=(table,l,t,r,b)=>table[b*stride+r]-table[b*stride+l]-table[t*stride+r]+table[t*stride+l];
for(let v=0;v<size;v++)for(let u=0;u<size;u++) {
 const i=(v+1)*stride+u+1,x=x0+u,z=z0+v,k=mark[v*size+u];
 marks[i]=marks[i-1]+marks[i-stride]-marks[i-stride-1]+Number((k&1)||Math.floor(x/768)!==rx||Math.floor(z/768)!==rz||u%4===0&&v%4===0&&settlementBiomeAt(x,z,seed)!==biome);
 groves[i]=groves[i-1]+groves[i-stride]-groves[i-stride-1]+Number(Boolean(k&2));
}
const choices=[],margin=2;
for(let v=margin;v+d+margin<=size;v++)for(let u=margin;u+w+margin<=size;u++){
 if(sum(marks,u-margin,v-margin,u+w+margin,v+d+margin))continue;
 const x=x0+u+Math.floor(w/2),z=z0+v+Math.floor(d/2),trees=sum(groves,u-margin,v-margin,u+w+margin,v+d+margin);
 let room=0;for(let m=4;m<=18;m+=2){if(Math.min(u,v,size-u-w,size-v-d)<m||sum(marks,u-m,v-m,u+w+m,v+d+m))break;room=m;}
 choices.push({x,z,trees,room,distance:Math.round(Math.hypot(x-cx,z-cz))});
}
choices.sort((a,b)=>a.trees-b.trees||b.room-a.room||a.distance-b.distance);
const picks=[]; const steps=Array.from({length:13},(_,i)=>i/6-1);
for(const p of choices){
 if(picks.some(q=>Math.max(Math.abs(q.x-p.x),Math.abs(q.z-p.z))<24))continue;
 const ys=[];
 for(const a of steps)for(const b of steps){
  let x=p.x+Math.round(a*w/2),z=p.z+Math.round(b*d/2);
  const read=(a,b,c)=>base.naturalAndLandmarkBlock(a,b,c);
  const m7=()=>planEnvironmentalColumn(x,z,seed,read);
  const col=biome==='mountain'?planMountainV8RegisteredTerrain(x,z,seed,read,
      (a,b,c)=>read(a,b,c)!==baseBlock(a,b,c,seed)||read(a,b,c)===0&&b<=terrainHeight(a,c,seed),m7)??m7():m7();
  ys.push(Math.max(terrainHeight(x,z,seed),...col.keys()));
 }
 const dev=ys.reduce((s,y)=>s+y*y,0)/ys.length-(ys.reduce((s,y)=>s+y,0)/ys.length)**2;
 const low=Math.min(...ys),high=Math.max(...ys); const pad=Math.max(high-5,Math.min(low+10,ys.reduce((s,y)=>s+y,0)/ys.length)); const score=Math.round((ys.reduce((s,y)=>s+Math.abs(y-pad),0)/ys.length+Math.max(high-low-13,0)*2+Math.max(0,5-p.room)*.2)*100)/100; Object.assign(p,{score,dev:Math.round(dev*100)/100,low:Math.min(...ys),high:Math.max(...ys)});
 picks.push(p);if(picks.length>=22)break;
}
console.log(JSON.stringify({seed,biome,center:[cx,cz],region:[rx,rz],w,d,reach,choices:choices.length,picks:picks.sort((a,b)=>a.trees-b.trees||a.score-b.score||b.room-a.room).slice(0,14),authority:'advisory only, no native terrain or permission',ms:Math.round(performance.now()-start)}));
