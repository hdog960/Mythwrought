import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {observeLivestockCareSource} from '../../src/civilization/livestock-care-source.mjs';
import {FourRegionWorld,fourRegionProfile} from '../../src/manual-biomes/profile-world.mjs';
import {createLiveMobSession,mobSaveKey} from '../../src/mobs/live-game.mjs';
import {getSpecies} from '../../src/mobs/species.mjs';
import {Pack2LiveWorld} from '../../src/pack2-world.mjs';
import {waterImmersion} from '../../src/physics.mjs';
import {resolveV6SkyBiome} from '../../src/sky-v6-adapter.mjs';
import {collides} from '../../src/voxel.mjs';
const [output,witness]=process.argv.slice(2);
assert.ok(output&&witness,'Pass a fresh original water report and authenticated native stances');
const {seed,generator,originalDrinkingStances}=JSON.parse(await readFile(witness,'utf8'));
const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
const original=JSON.stringify(world.save()),originalPack2=JSON.stringify(world.pack2Snapshot());
const saved=new Map();
const storage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
const species=getSpecies('cow');
let playerPosition=originalDrinkingStances[0].point;
const session=createLiveMobSession({world,seed,storage,resident:()=>true,physicalSections:true,
  biomeAt:p=>p[1]<-3.5?'cave':resolveV6SkyBiome(world,p[0],p[2])?.name??'plains',
  skyAt:()=>({light:.96,dayPhase:'day'}),caveAt:p=>({underground:p[1]<-3.5}),
  playerAt:()=>playerPosition,playerGrounded:()=>true});
const {query}=session;
const candidates=originalDrinkingStances.flatMap(({point,waterId})=>{
  if(observeLivestockCareSource(world,query,{species,position:point},'drink')!==waterId)return [];
  const [x,feet,z]=point;
  const target=[x,feet+species.body.height*.58,z];
  return [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]].flatMap(([dx,dz])=>{
    const pose={x:x+dx,feet,z:z+dz};
    const approach=[pose.x,pose.feet,pose.z],eye=[pose.x,pose.feet+1.55,pose.z];
    if(collides(world,...approach)||!collides(world,pose.x,pose.feet-.002,pose.z)||waterImmersion(world,pose)!==0||
      !query.lineOfSight(eye,target))return [];
    return [{approach,eye,point,waterId,target}];
  });
});
const stance=candidates[0];
assert.ok(stance,'No existing original dry player and cow stances beside this water');
playerPosition=stance.approach;
session.advance(1/60,[]);
const actorId=session.engine.spawn('cow',stance.point);
assert.ok(actorId);
assert.equal(session.interact(),'Cow tamed');
const heading=stance.target.map((value,axis)=>value-stance.eye[axis]);
const length=Math.hypot(...heading),forward=heading.map(value=>value/length);
assert.equal(session.companionOrder('stay',{aim:{eye:stance.eye,forward}}),'Cow ordered to stay');
const rosterKey=mobSaveKey(seed);
const preparedRoster=saved.get(rosterKey);
assert.ok(preparedRoster);
assert.deepEqual(session.ownedAnimalCare(stance.eye,forward),{graze:0,drink:0});
assert.equal(session.careForAnimal(stance.eye,forward,'drink'),'Cow drank from a natural water source');
assert.deepEqual(session.ownedAnimalCare(stance.eye,forward),{graze:0,drink:120000});
const wateredRoster=saved.get(rosterKey);
assert.equal(session.careForAnimal(stance.eye,forward,'drink'),'Cow has recently drunk');
assert.equal(saved.get(rosterKey),wateredRoster);
assert.equal(JSON.stringify(world.save()),original);
assert.equal(JSON.stringify(world.pack2Snapshot()),originalPack2);
const report={scope:'Original natural generated oasis with one prepared owned cow and physically supported player stance',
  seed,generator,stance,actorId,rosterKey,preparedRoster,wateredRoster,terrainAndPack2Exact:true,pass:true};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({actorId,stance,pass:true}));
session.dispose();
