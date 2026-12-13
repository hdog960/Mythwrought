import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const [checkout,gatewayPath,expeditionPath,windcutPath,output]=process.argv.slice(2);
const root=pathToFileURL(`${checkout}/src/`);
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const [gateway,expedition,windcut]=await Promise.all([gatewayPath,expeditionPath,windcutPath].map(async path=>
  JSON.parse(await readFile(path,'utf8'))));
const {seed,generator}=gateway;
assert.deepEqual([expedition.seed,expedition.generator,windcut.seed,windcut.generator],[seed,generator,seed,generator]);
assert.ok(gateway.nativeForward.ok&&gateway.nativeBackward.ok&&windcut.forward.ok&&windcut.reverse.ok);
assert.equal(hash(gateway.route),gateway.routeSha256);
assert.equal(hash(windcut.route),windcut.routeSha256);
assert.deepEqual(windcut.route[0],gateway.route[0]);
const [{ FourRegionWorld,fourRegionProfile },{ Pack2LiveWorld },{ mountClosedV41Entrance },{ stepPlayer },
  { BLOCK,collides,terrainHeight,raycast },{ planEnvironmentalScenery },{ createCandidateScene },
  { traverseRetainedDescent },{ observeFrontierUpdraft }] = await Promise.all([
  'manual-biomes/profile-world.mjs','pack2-world.mjs','forgotten-depths/closed-v41-entrance.mjs','physics.mjs',
  'voxel.mjs','nonblock/staged-habitats.mjs','nonblock/candidate-scene.mjs','living-underworld/retained-switchback-descent-route.mjs',
  'veilreach-expansion/windcut-lift.mjs',
].map(file=>import(new URL(file,root))));
const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
assert.equal(base.aetherwildsGatewaySite.id,gateway.gateway);
const live=new Pack2LiveWorld(base);
for(const [x,y,z,material] of expedition.mined){
  assert.equal(material,BLOCK.AIR);
  assert.notEqual(live.get(x,y,z),BLOCK.AIR);
  assert.equal(live.set(x,y,z,material),true);
}
const terrain=JSON.stringify(live.save()),pack2=JSON.stringify(live.pack2Snapshot());
const storage={getItem:()=>null,setItem(){throw Error('Original connected route is read-only');},removeItem(){throw Error('Original connected route is read-only');}};
const world=mountClosedV41Entrance(live,storage);
let scene;
const scenes=new Map(),occupied=(...cell)=>Boolean(world.getPack2State(...cell));
const deps={storage,voxelPick:(...args)=>raycast(world,...args),
  blockAt(...cell){const block=world.get(...cell);return block!==BLOCK.AIR&&block!==76;},
  editedAt:(...cell)=>world.edits.has(cell.join(','))||occupied(...cell)};
world.stagedNonblockCollision=body=>scene?.bodyIntersects(body)??false;
function select(x,feet,z){
  const cx=Math.floor(x/16),cz=Math.floor(z/16),section=feet<terrainHeight(Math.floor(x),Math.floor(z),seed)-2?Math.floor(feet/8):null;
  const key=[cx,cz,section].join(',');
  if(!scenes.has(key))scenes.set(key,createCandidateScene(seed,generator,planEnvironmentalScenery(base,cx,cz,{occupied,caveSection:section}),deps));
  scene=scenes.get(key);
}
const controller={collides,stepPlayer(world,player,input,seconds){select(player.x,player.feet,player.z);stepPlayer(world,player,input,seconds);}};
function walk(route){
  const [x,feet,z]=route[0];select(x+.5,feet,z+.5);
  return traverseRetainedDescent(world,route.map(([x,feet,z])=>({x,feet,z})),controller);
}
const [x,y,z]=[gateway.route.at(-1)[0],gateway.route.at(-1)[1],base.aetherwildsGatewaySite.origin.z];
const returned=[x,y,z-2];
const connector=[returned,[x+1,y,z-2],[x+1,y,z-1],[x+1,y,z],[x+1,y,z+1],[x,y,z+2]];
assert.deepEqual(connector.at(-1),gateway.route.at(-1));
const back=gateway.route.toReversed();
const positions=[...connector,...back.slice(1),...windcut.route.slice(1)];
const forward=walk(positions),reverse=walk(positions.toReversed());
assert.ok(forward.ok&&reverse.ok,JSON.stringify({forward,reverse}));
const [endX,endFeet,endZ]=positions.at(-1);
const approach={x:endX+.5,z:endZ+.5,feet:endFeet,onGround:true};
assert.deepEqual(observeFrontierUpdraft(world,approach,()=>true),{id:'windcut-updraft',point:[Math.floor(approach.x),endFeet,Math.floor(approach.z)]});
assert.deepEqual([approach.x,approach.feet,approach.z],[windcut.approach.x,windcut.approach.lower,windcut.approach.z]);
assert.equal(JSON.stringify(live.save()),terrain);
assert.equal(JSON.stringify(live.pack2Snapshot()),pack2);
const report={seed,generator,returned,connector,positions,windcut:windcut.approach,digest:hash(positions),
  sourceRoutes:[gateway.routeSha256,windcut.routeSha256],forward,reverse,originalFiveOreEdits:expedition.mined,
  originalTerrainAndPack2Exact:true};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({seed,generator,positions:positions.length,forward,reverse,digest:report.digest}));
