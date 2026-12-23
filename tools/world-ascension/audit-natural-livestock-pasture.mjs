import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { FourRegionWorld,fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { createLiveMobSession,mobSaveKey } from '../../src/mobs/live-game.mjs';
import { findRoute } from '../../src/mobs/navigation.mjs';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { newPlayer,stepPlayer } from '../../src/physics.mjs';
import { BLOCK,chunkCoord,collides,terrainHeight,raycast } from '../../src/voxel.mjs';
import { createCandidateScene } from '../../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { observeLivestockCareSource } from '../../src/civilization/livestock-care-source.mjs';
import { resolveV6SkyBiome } from '../../src/sky-v6-adapter.mjs';

const [output,mode,routePath]=process.argv.slice(2);
assert.ok(!mode||mode==='--follow-and-stay'||mode==='--west-cow-pair'||mode==='--west-cows-together');
const followAndStay=mode==='--follow-and-stay';
const westCowsTogether=mode==='--west-cows-together';
const westCowPair=mode==='--west-cow-pair'||westCowsTogether;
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
let followWitness;
const report={seed,generator,scope:followAndStay?'Native ordinary spawn, natural cow pasture and stock Follow and Stay with exact roster reopen':
  'Native daylight ordinary spawn, stock player movement with original scenery and existing creature and care owners',spawn,walked:[]};
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const usable=([x,feet,z])=>{
  selectScenery(x+.5,feet,z+.5);
  return !collides(world,x+.5,feet,z+.5)&&collides(world,x+.5,feet-.002,z+.5);
};
const at=()=>[Math.floor(player.x),Math.round(player.feet),Math.floor(player.z)];
const coord=([x,feet,z])=>[x+.5,feet,z+.5];
const key=p=>p.join(',');
function reach(start,goal,extra=()=>true){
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
      if(visited.has(id)||Math.hypot(p[0]-start[0],p[2]-start[2])>26||p[1]<2||p[1]>12||!usable(p)||!extra(p,row.cell))continue;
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
      if(followWitness){
        const actor=game.engine.get(followWitness.id);
        assert.ok(actor&&game.query.residentAt(actor.position));
        const position=[...actor.position];
        followWitness.maximumFrameDistance=Math.max(followWitness.maximumFrameDistance,dist(followWitness.last,position));
        followWitness.last=position;
        followWitness.samples++;
      }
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
function bringWestCowsTogether(){
  const [first,second]=report.west.ownership;
  const steer=mode=>{
    const {eye,direction}=sight(game.engine.get(second.id));
    assert.equal(game.aimedMob(eye,direction)?.id,second.id);
    assert.equal(game.companionOrder(mode,{aim:{eye,forward:direction}}),'Cow ordered to '+mode);
  };
  steer('follow');
  const positions=second.approach.toReversed();
  const steps=report.together={guide:[],originalPasture:[]};
  function guide(path){
    for(const [index,point] of path.slice(1).entries()){
      march([path[index],point]);
      let waited=0;
      for(;waited<100&&dist(game.engine.get(second.id).position,pose(player))>1.85;waited++)game.advance(1/60,regions());
      steps.guide.push({point,player:pose(player),second:game.engine.get(second.id).position,waited});
    }
  }
  guide(positions);
  const nearby=reach(at(),point=>dist(coord(point),first.position)<.5);
  assert.ok(nearby,'The original first cow needs a connected pasture stance');
  guide(nearby);
  let distance=Infinity;
  for(let frame=0;frame<240;frame++){
    distance=dist(game.engine.get(first.id).position,game.engine.get(second.id).position);
    if(distance<=2.4)break;
    game.advance(1/60,regions());
  }
  assert.ok(distance<=2.4,JSON.stringify({distance,player:pose(player),second:game.engine.get(second.id).position}));
  steer('stay');
  const saved=storage.getItem(mobSaveKey(seed));
  const message=game.breedNearby({requireOwnership:true,gestation:true,survival:true});
  assert.equal(message,'Graze and water both adults before breeding');
  assert.equal(storage.getItem(mobSaveKey(seed)),saved);
  steps.distance=distance;
  steps.breedingRefusal=message;
  steps.originalPasture=[first,second].map(({id})=>({id,position:[...game.engine.get(id).position]}));
}
function verifyWestCowPair(west){
  assert.deepEqual([west.seed,west.generator,west.route[0]],[seed,generator,at()]);
  assert.ok(west.forward.ok&&west.reverse.ok&&west.terrainSaveExact);
  assert.equal(createHash('sha256').update(JSON.stringify(west.route)).digest('hex'),west.routeSha256);
  const cattle=()=>game.engine.all().filter(actor=>actor.species.id==='cow'&&!actor.juvenile&&actor.homeChunk&&
    actor.grounded&&['idle','active'].includes(actor.state)&&game.query.residentAt(actor.position));
  march(west.route);
  report.west={observer:pose(player),groundedStops:report.walked.length,original:[],ownership:[]};
  let pair;
  for(let elapsed=0;elapsed<600&&!pair;elapsed++){
    game.advance(.1,regions());
    const actors=cattle().sort((a,b)=>dist(a.position,pose(player))-dist(b.position,pose(player)));
    for(const [index,first] of actors.entries()){
      const second=actors.slice(index+1).find(actor=>dist(first.position,actor.position)<15);
      if(second){pair=[first,second];break;}
    }
  }
  assert.ok(pair,'No two grounded original cows came within the checked 15-block approach');
  report.west.original=pair.map(({id,origin,homeChunk,position})=>({id,origin,homeChunk,position}));
  const keyValue=mobSaveKey(seed);
  const closeEnough=(point,actor)=>{
    const position=coord(point),distance=dist(position,actor.position);
    return distance<1.55&&game.engine.all().every(other=>other.id===actor.id||other.state==='dormant'||
      dist(other.position,position)>distance+.08);
  };
  for(const {id,origin} of pair){
    const start=at(),firstStop=report.walked.length;
    for(let attempt=0;attempt<20&&(!game.engine.get(id)||!closeEnough(at(),game.engine.get(id)));attempt++){
      const actor=game.engine.get(id);
      assert.ok(actor&&['idle','active'].includes(actor.state)&&actor.grounded,JSON.stringify({id,actual:actor?.state}));
      const route=reach(at(),point=>closeEnough(point,actor));
      assert.ok(route,'No original supported approach to '+id);
      march(route.slice(0,5));
    }
    const actor=game.engine.get(id);
    assert.ok(actor&&closeEnough(at(),actor));
    assert.equal(game.interact(),'Cow tamed');
    const {eye,direction}=sight(actor);
    assert.equal(game.aimedMob(eye,direction)?.id,id);
    assert.equal(game.companionOrder('stay',{aim:{eye,forward:direction}}),'Cow ordered to stay');
    const grass=observeLivestockCareSource(world,game.query,actor,'graze');
    const graze=grass?game.careForAnimal(eye,direction,'graze'):null;
    if(grass)assert.equal(graze,'Cow grazed on natural pasture');
    report.west.ownership.push({id,origin,position:[...actor.position],grass,graze,
      approach:[start,...report.walked.slice(firstStop).map(row=>row.point)]});
  }
  if(westCowsTogether)bringWestCowsTogether();
  const saved=storage.getItem(keyValue),roster=JSON.parse(JSON.parse(saved).payload);
  for(const {id} of report.west.ownership){
    assert.ok(roster.tamed.some(([actor,owner])=>actor===id&&owner==='player'));
    assert.ok(roster.stayingTames.includes(id));
  }
  game.dispose();
  game=open();
  assert.equal(storage.getItem(keyValue),saved);
  for(const {id,origin,position} of report.west.ownership){
    assert.deepEqual(game.engine.get(id).origin,origin);
    const stationed=report.together?.originalPasture.find(actor=>actor.id===id)?.position??position;
    assert.deepEqual(game.engine.get(id).position,stationed);
  }
  assert.equal(JSON.stringify(world.save()),terrain);
  assert.equal(JSON.stringify(world.pack2Snapshot()),pack2);
  Object.assign(report,{pass:true,frames,coldExactRoster:true,exactTerrainAndPack2:true});
}
function verifyOriginalCow(){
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
  if(followAndStay){
    const originalCare=JSON.parse(JSON.parse(storage.getItem(keyValue)).payload).livestockCare.find(([actor])=>actor===id);
    assert.deepEqual(originalCare,[id,120000,0]);
    const command=mode=>{
      const {eye,direction}=sight(game.engine.get(id));
      assert.equal(game.aimedMob(eye,direction)?.id,id);
      assert.equal(game.companionOrder(mode,{aim:{eye,forward:direction}}),'Cow ordered to '+mode);
    };
    command('follow');
    const startPosition=[...cow.position];
    followWitness={id,from:startPosition,last:startPosition,maximumFrameDistance:0,samples:0};
    const admit=(point,prior)=>{
      const from=coord(prior),to=coord(point);
      return from[1]===to[1]&&findRoute(game.query,cow.species,from,to,{quota:10,radius:2}).status==='complete';
    };
    const route=reach(at(),point=>dist(coord(point),startPosition)>7,admit);
    assert.ok(route,'No longer original same-level player and cow link');
    const sampleFollow=()=>{
      const current=[...game.engine.get(id).position];
      followWitness.maximumFrameDistance=Math.max(followWitness.maximumFrameDistance,dist(followWitness.last,current));
      followWitness.last=current;
      followWitness.samples++;
    };
    report.follow={route,approachStops:report.walked.length,start:startPosition,visited:[]};
    for(let index=1;index<route.length;index++){
      march(route.slice(index-1,index+1));
      let waited=0;
      for(;waited<100&&dist(game.engine.get(id).position,pose(player))>1.85;waited++){
        game.advance(1/60,regions());
        sampleFollow();
      }
      report.follow.visited.push({point:route[index],player:pose(player),cow:[...game.engine.get(id).position],waited});
    }
    report.follow.samples=followWitness.samples;
    report.follow.maximumFrameDistance=followWitness.maximumFrameDistance;
    followWitness=undefined;
    cow=game.engine.get(id);
    report.follow.end=[...cow.position];
    report.follow.player=pose(player);
    assert.ok(cow.grounded&&dist(cow.position,startPosition)>5&&dist(cow.position,pose(player))<2.15,JSON.stringify(report.follow));
    assert.ok(report.follow.maximumFrameDistance<.25,JSON.stringify(report.follow));
    command('stay');
    const stationed=[...cow.position];
    const leave=reach(at(),point=>dist(coord(point),stationed)>4,admit);
    assert.ok(leave);
    march(leave);
    for(let frame=0;frame<60;frame++)game.advance(1/60,regions());
    assert.ok(dist(game.engine.get(id).position,stationed)<.15);
    assert.ok(dist(pose(player),stationed)>3.75);
    report.stay={route:leave,stationed,player:pose(player),actor:[...game.engine.get(id).position]};
    march(leave.toReversed());
    assert.ok(game.save());
  }
  const saved=storage.getItem(keyValue);
  roster=JSON.parse(JSON.parse(saved).payload);
  const care=roster.livestockCare.find(([actor])=>actor===id);
  assert.ok(care?.[1]>0);
  game.dispose();
  game=open();
  assert.equal(storage.getItem(keyValue),saved);
  assert.deepEqual(game.engine.get(id).origin,cow.origin);
  if(followAndStay){
    const reopened=game.engine.get(id);
    assert.deepEqual(reopened.position,report.stay.actor);
    assert.ok(roster.stayingTames.includes(id));
    const aim=sight(reopened);
    assert.deepEqual(game.ownedAnimalCare(aim.eye,aim.direction),{graze:care[1],drink:care[2]});
  }else assert.deepEqual(game.ownedAnimalCare(eye,direction),{graze:care[1],drink:care[2]});
  assert.equal(JSON.stringify(world.save()),terrain);
  assert.equal(JSON.stringify(world.pack2Snapshot()),pack2);
  Object.assign(report,{pass:true,frames,grass,care,actorPose:cow.position,coldSameOriginalActor:true,exactTerrainAndPack2:true});
}
try {
  if(westCowPair){
    assert.ok(routePath);
    verifyWestCowPair(JSON.parse(await readFile(routePath,'utf8')));
  }else{
    verifyOriginalCow();
  }
} catch(error) {
  report.failure=String(error);
  report.observed={pose:pose(player),frames,roster:game.engine.all().filter(a=>a.species.id==='cow').map(a=>[a.id,a.position,a.state])};
  process.exitCode=1;
} finally {
  game.dispose();
  await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({pass:report.pass,frames,positions:report.walked.length,grass:report.grass,failure:report.failure,observed:report.observed}));
}
