import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const [checkout,input,output]=process.argv.slice(2);
const source=pathToFileURL(`${checkout}/src/`);
const [{FourRegionWorld,fourRegionProfile},{Pack2LiveWorld},{planEnvironmentalScenery},{createCandidateScene},
  {collides,BLOCK,raycast},{stepPlayer,waterImmersion},{traverseRetainedDescent}]=await Promise.all([
  import(new URL('manual-biomes/profile-world.mjs',source)),import(new URL('pack2-world.mjs',source)),
  import(new URL('nonblock/staged-habitats.mjs',source)),import(new URL('nonblock/candidate-scene.mjs',source)),
  import(new URL('voxel.mjs',source)),import(new URL('physics.mjs',source)),
  import(new URL('living-underworld/retained-switchback-descent-route.mjs',source)),
]);
const {seed,generator,west,exactTerrainAndPack2}=JSON.parse(await readFile(input,'utf8'));
assert.ok(exactTerrainAndPack2&&west.ownership.length===2);
const origins=west.ownership.map(animal=>animal.origin),relevant=[...origins,west.observer];
const bounds={
  x:[Math.floor(Math.min(...relevant.map(point=>point[0])))-24,Math.floor(Math.max(...relevant.map(point=>point[0])))+24],
  z:[Math.floor(Math.min(...relevant.map(point=>point[2])))-24,Math.floor(Math.max(...relevant.map(point=>point[2])))+24],
  feet:[1,13],
};
const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator)),world=new Pack2LiveWorld(base);
const before=JSON.stringify({terrain:world.save(),pack2:world.pack2Snapshot()});
const storage={getItem:()=>null,setItem(){throw Error('Read-only original habitat');}};
const occupied=(...cell)=>Boolean(world.getPack2State(...cell));
const deps={storage,voxelPick:(...args)=>raycast(world,...args),
  blockAt(...cell){const block=world.get(...cell);return block!==BLOCK.AIR&&block!==76;},
  editedAt:(...cell)=>world.edits.has(cell.join(','))||occupied(...cell)};
const scenes=new Map();
let scene;
world.stagedNonblockCollision=body=>scene?.bodyIntersects(body)??false;
function select(x,z){
  const cx=Math.floor(x/16),cz=Math.floor(z/16),key=[cx,cz].join(',');
  if(!scenes.has(key))scenes.set(key,createCandidateScene(seed,generator,planEnvironmentalScenery(base,cx,cz,{occupied}),deps));
  scene=scenes.get(key);
}
const points=new Map();
for(let x=bounds.x[0];x<=bounds.x[1];x++)for(let z=bounds.z[0];z<=bounds.z[1];z++){
  select(x+.5,z+.5);
  for(let feet=bounds.feet[0];feet<=bounds.feet[1];feet++){
    const pose={x:x+.5,feet,z:z+.5};
    if(!collides(world,pose.x,feet,pose.z)&&collides(world,pose.x,feet-.002,pose.z)&&!waterImmersion(world,pose))
      points.set([x,feet,z].join(','),{x,feet,z});
  }
}
const controller={collides,stepPlayer(world,player,input,seconds){select(player.x,player.z);return stepPlayer(world,player,input,seconds);}};
const connections={};
for(const [key,point] of points){
  const neighbors=connections[key]=[];
  for(const [dx,dz] of [[0,1],[1,0]])for(const dy of [0,1,-1]){
    const id=[point.x+dx,point.feet+dy,point.z+dz].join(','),neighbor=points.get(id);
    if(!neighbor)continue;
    select(point.x+.5,point.z+.5);
    const forward=traverseRetainedDescent(world,[point,neighbor],controller);
    if(!forward.ok)continue;
    select(neighbor.x+.5,neighbor.z+.5);
    if(traverseRetainedDescent(world,[neighbor,point],controller).ok)neighbors.push(id);
  }
}
for(const [key,neighbors] of Object.entries(connections))for(const neighbor of [...neighbors]){
  if(!connections[neighbor].includes(key))connections[neighbor].push(key);
}
assert.equal(JSON.stringify({terrain:world.save(),pack2:world.pack2Snapshot()}),before);
const entries=Object.entries(connections),edges=entries.reduce((total,[,neighbors])=>total+neighbors.length,0)/2;
const report={seed,generator,origins,bounds,positions:points.size,edges,connections,exactTerrainAndPack2:true,
  sha256:createHash('sha256').update(JSON.stringify(connections)).digest('hex')};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({seed,positions:points.size,edges,sha256:report.sha256}));
