import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const [checkout,reference,output]=process.argv.slice(2);
const source=pathToFileURL(`${checkout}/src/`);
const [{FourRegionWorld,fourRegionProfile},{Pack2LiveWorld},{getSpecies},{createM7MobCollisionReader},
  {createWorldQuery},{runtimeSectionForY},{observeLivestockCareSource}]=await Promise.all([
  'manual-biomes/profile-world.mjs','pack2-world.mjs','mobs/species.mjs','mobs/ecosystem-world-geometry.mjs',
  'mobs/world-query.mjs','world-height.mjs','civilization/livestock-care-source.mjs',
].map(path=>import(new URL(path,source))));
const {seed,generator,centers,originalWaterSourceCells}=JSON.parse(await readFile(reference,'utf8'));
assert.deepEqual(originalWaterSourceCells,[]);
const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator)),world=new Pack2LiveWorld(base);
const original=JSON.stringify([world.save(),world.pack2Snapshot()]);
const query=createWorldQuery(createM7MobCollisionReader(world),{resident:()=>true,sectionAt:runtimeSectionForY});
const cow=getSpecies('cow');
function distances(x,z){return centers.map(center=>Math.hypot(x-center[0],z-center[2]));}
const maximum=1800;
const minX=Math.floor((Math.min(...centers.map(center=>center[0]))-maximum)/16);
const maxX=Math.floor((Math.max(...centers.map(center=>center[0]))+maximum)/16);
const minZ=Math.floor((Math.min(...centers.map(center=>center[2]))-maximum)/16);
const maxZ=Math.floor((Math.max(...centers.map(center=>center[2]))+maximum)/16);
const ring=[128,256,512,768,1024,1280,1540,1800];
const chunkCounts=ring.map(()=>0),sources=[];
for(let cx=minX;cx<=maxX;cx++)for(let cz=minZ;cz<=maxZ;cz++){
  const nearest=Math.min(...centers.map(([x,,z])=>Math.hypot(Math.max(cx*16-x,0,x-(cx+1)*16),Math.max(cz*16-z,0,z-(cz+1)*16))));
  const band=ring.findIndex(radius=>nearest<=radius);
  if(band<0)continue;
  chunkCounts[band]++;
  for(const [key,state] of world.pack2WaterSectionEntries(cx,cz,0)){
    const cell=key.split(',').map(Number);
    const [x,y,z]=cell;
    const distance=Math.min(...distances(x+.5,z+.5));
    if(distance>maximum||!state.source||world.naturalAndLandmarkBlock(...cell)!==state.id||!world.getPack2State(...cell)?.source)continue;
    sources.push({cell,distance});
  }
}
sources.sort((a,b)=>a.distance-b.distance);
assert.ok(!sources.some(source=>source.distance<=128));
const closest=sources[0]??null;
const candidates=sources.filter(source=>source.distance<=(closest?.distance??0)+96);
const stances=new Map();
for(const {cell:[x,y,z]} of candidates)for(const dx of [-1,0,1])for(const dz of [-1,0,1]){
  if(!dx&&!dz)continue;
  for(const sx of [.24,.5,.76])for(const sz of [.24,.5,.76]){
    const position=[x+dx+sx,y+1,z+dz+sz];
    const key=position.join(',');
    if(stances.has(key)||query.medium([position[0],position[1]+.18,position[2]])==='water')continue;
    const actor={species:cow,position};
    const water=observeLivestockCareSource(world,query,actor,'drink');
    if(!water)continue;
    stances.set(key,{position,water,grass:observeLivestockCareSource(world,query,actor,'graze'),distance:Math.min(...distances(position[0],position[2]))});
  }
}
assert.equal(JSON.stringify([world.save(),world.pack2Snapshot()]),original);
const report={seed,generator,centers,maximum,ring,chunkCounts,sources,closest,stances:[...stances.values()],exactTerrainAndPack2:true};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({seed,maximum,chunks:chunkCounts.reduce((a,b)=>a+b,0),sources:sources.length,closest,stances:stances.size,simultaneousGraze:[...stances.values()].filter(row=>row.grass).length}));
