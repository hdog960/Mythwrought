import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { FourRegionWorld,fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { createLiveMobSession,mobSaveKey } from '../../src/mobs/live-game.mjs';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { newPlayer,stepPlayer } from '../../src/physics.mjs';
import { BLOCK,chunkCoord,collides,terrainHeight,raycast } from '../../src/voxel.mjs';
import { createCandidateScene } from '../../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { observeLivestockCareSource } from '../../src/civilization/livestock-care-source.mjs';
import { resolveV6SkyBiome } from '../../src/sky-v6-adapter.mjs';

const [output]=process.argv.slice(2);
assert.ok(output,'Pass a fresh natural livestock pasture report path');
const seed=30248,generator='mythwrought-world-ascension-v48';
const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
const terrain=JSON.stringify(world.save()),pack2=JSON.stringify(world.pack2Snapshot());
const storageMap=new Map();
const storage={getItem:key=>storageMap.get(key)??null,setItem:(key,value)=>storageMap.set(key,value)};
const scenes=new Map();
const occupied=(...cell)=>Boolean(world.getPack2State(...cell));
const sceneryDeps={storage,voxelPick:(eye,direction,range)=>raycast(world,eye,direction,range),
  blockAt(...cell){const block=world.get(...cell);return block!==BLOCK.AIR&&block!==76;},
  editedAt:(...cell)=>world.edits.has(cell.join(','))||occupied(...cell)};
let scene;
function selectScenery(x,feet,z){
  const cx=chunkCoord(x),cz=chunkCoord(z);
  const caveSection=feet<terrainHeight(Math.floor(x),Math.floor(z),seed)-2?Math.floor(feet/8):null;
  const key=[cx,cz,caveSection].join(',');
  if(!scenes.has(key))scenes.set(key,createCandidateScene(seed,generator,
    planEnvironmentalScenery(world.base,cx,cz,{occupied,caveSection}),sceneryDeps));
  scene=scenes.get(key);
}
world.stagedNonblockCollision=body=>scene?.bodyIntersects(body)??false;
const player=newPlayer(world),spawn={...player};
const pose=p=>[p.x,p.feet,p.z];
selectScenery(...pose(player));
const region=()=>[chunkCoord(player.x),chunkCoord(player.z)];
function regions(){
  const [cx,cz]=region(), result=[];
  for(let x=cx-2;x<=cx+2;x++)for(let z=cz-2;z<=cz+2;z++)result.push({cx:x,cz:z,section:0,feet:player.feet});
  return result.sort((a,b)=>(a.cx*16+8-player.x)**2+(a.cz*16+8-player.z)**2-
    ((b.cx*16+8-player.x)**2+(b.cz*16+8-player.z)**2));
}
function open(){
  return createLiveMobSession({world,seed,storage,spawnOnFirstVisit:true,sourceRevision:createMobSourceRevision(world),
    resident(x,z,section){const [cx,cz]=region();return section===0&&Math.abs(x-cx)<=2&&Math.abs(z-cz)<=2;},
    biomeAt:p=>p[1]<-3.5?'cave':resolveV6SkyBiome(world,p[0],p[2])?.name??'plains',
    skyAt:()=>({light:.96,dayPhase:'day'}),caveAt:p=>({underground:p[1]<-3.5}),
    playerAt:()=>pose(player),playerGrounded:()=>player.onGround});
}
let game=open(),frames=0;
const report={seed,generator,scope:'Native daylight ordinary spawn, stock player movement with original scenery and existing creature and care owners',spawn,walked:[]};
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const usable=([x,feet,z])=>{
  selectScenery(x+.5,feet,z+.5);
  return !collides(world,x+.5,feet,z+.5)&&collides(world,x+.5,feet-.002,z+.5);
};
const at=()=>[Math.floor(player.x),Math.round(player.feet),Math.floor(player.z)];
const coord=([x,feet,z])=>[x+.5,feet,z+.5];
const key=p=>p.join(',');
function reach(start,goal){
  const rows=[{cell:start,prior:null}],visited=new Set([key(start)]);
  for(let i=0;i<rows.length;i++){
    const row=rows[i],[x,feet,z]=row.cell;
    if(goal(row.cell)){
      const path=[];
      for(let node=row;node;node=node.prior)path.push(node.cell);
      return path.reverse();
    }
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])for(const dy of [0,1,-1]){
      const p=[x+dx,feet+dy,z+dz],id=key(p);
      if(visited.has(id)||Math.hypot(p[0]-start[0],p[2]-start[2])>26||p[1]<2||p[1]>12||!usable(p))continue;
      visited.add(id);
      rows.push({cell:p,prior:row});
    }
  }
  return null;
}
function march(path){
  for(const point of path.slice(1)){
    const [x,feet,z]=coord(point);
    let arrived=false;
    for(let frame=0;frame<125;frame++){
      const dx=x-player.x,dz=z-player.z,range=Math.hypot(dx,dz);
      if(player.onGround&&Math.abs(player.feet-feet)<.04&&range<.12){arrived=true;break;}
      if(range>.085)player.yaw=Math.atan2(dx,dz);
      selectScenery(...pose(player));
      stepPlayer(world,player,{forward:range>.085?1:0,strafe:0,jump:false},1/60);
      game.advance(1/60,regions());
      frames++;
    }
    assert.ok(arrived,JSON.stringify({point,player}));
    report.walked.push({point,actual:pose(player)});
  }
}
function sight(actor){
  const eye=[player.x,player.feet+1.55,player.z];
  const vector=actor.position.map((n,i)=>n-eye[i]);
  vector[1]+=actor.species.body.height*.55;
  const range=Math.hypot(...vector),direction=vector.map(v=>v/range);
  return {eye,direction};
}
try {
  let cow;
  for(let step=0;step<100&&!cow;step++){
    game.advance(.1,regions());
    cow=game.engine.all().find(a=>a.id==='mob-nc8-1'&&a.species.id==='cow'&&!a.juvenile&&a.homeChunk&&a.grounded);
  }
  assert.ok(cow);
  const id=cow.id;
  assert.deepEqual(cow.origin,[8.5,7,-6.5]);
  report.natural={id,origin:cow.origin,homeChunk:cow.homeChunk};
  for(let i=0;i<12;i++){
    cow=game.engine.get(id);
    assert.ok(cow?.grounded);
    if(dist(cow.position,pose(player))<1.62)break;
    const target=[...cow.position];
    const route=reach(at(),point=>dist(coord(point),target)<1.52);
    assert.ok(route,'No supported stock player approach to current cow');
    march(route.slice(0,5));
  }
  cow=game.engine.get(id);
  assert.ok(dist(cow.position,pose(player))<1.72);
  assert.equal(game.interact(),'Cow tamed');
  const keyValue=mobSaveKey(seed);
  let roster=JSON.parse(JSON.parse(storage.getItem(keyValue)).payload);
  assert.ok(roster.tamed.some(([actor,owner])=>actor===id&&owner==='player'));
  const grass=observeLivestockCareSource(world,game.query,cow,'graze');
  assert.ok(grass?.startsWith('grass:'),JSON.stringify(cow.position));
  const {eye,direction}=sight(cow);
  assert.equal(game.aimedMob(eye,direction)?.id,id);
  assert.equal(game.careForAnimal(eye,direction,'graze'),'Cow grazed on natural pasture');
  const saved=storage.getItem(keyValue);
  roster=JSON.parse(JSON.parse(saved).payload);
  const care=roster.livestockCare.find(([actor])=>actor===id);
  assert.ok(care?.[1]>0);
  game.dispose();
  game=open();
  assert.equal(storage.getItem(keyValue),saved);
  assert.deepEqual(game.engine.get(id).origin,cow.origin);
  assert.deepEqual(game.ownedAnimalCare(eye,direction),{graze:care[1],drink:care[2]});
  assert.equal(JSON.stringify(world.save()),terrain);
  assert.equal(JSON.stringify(world.pack2Snapshot()),pack2);
  Object.assign(report,{pass:true,frames,grass,care,actorPose:cow.position,coldSameOriginalActor:true,exactTerrainAndPack2:true});
} catch(error) {
  report.failure=String(error);
  report.observed={pose:pose(player),frames,roster:game.engine.all().filter(a=>a.species.id==='cow').map(a=>[a.id,a.position,a.state])};
  process.exitCode=1;
} finally {
  game.dispose();
  await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({pass:report.pass,frames,positions:report.walked.length,grass:report.grass,failure:report.failure,observed:report.observed}));
}
