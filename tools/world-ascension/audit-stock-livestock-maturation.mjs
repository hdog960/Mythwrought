import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {VoxelWorld} from '../../src/voxel.mjs';
import {MobEngine} from '../../src/mobs/engine.mjs';
import {createWorldQuery} from '../../src/mobs/world-query.mjs';
import {AnimalInteractions} from '../../src/mobs/animal-interactions.mjs';
import {CompanionManager} from '../../src/mobs/companion.mjs';
import {MobCombat} from '../../src/mobs/combat.mjs';
import {BehaviorController} from '../../src/mobs/behavior.mjs';
import {restoreRoster,serializeRoster} from '../../src/mobs/roster-persistence.mjs';
import {createLiveMobSession,mobSaveKey} from '../../src/mobs/live-game.mjs';

const seed=179,rosterKey=mobSaveKey(seed);
const [output]=process.argv.slice(2);
const species=process.env.GESTATION_SPECIES??'cow';
assert.ok(output,'Pass a fresh native maturation report path');
assert.ok(['cow','horse'].includes(species),'Set GESTATION_SPECIES to cow or horse');
const world=new VoxelWorld(seed),terrain=JSON.stringify(world.save());
const query=createWorldQuery(world,{resident:()=>true});
const engine=new MobEngine(query,seed);
const parents=[engine.spawn(species,[-12.5,7,-10.5]),engine.spawn(species,[-11.5,7,-10.5])];
assert.ok(parents.every(Boolean));
// Start from a previously cared-for herd. The native care test provides
// the physical pasture and water witness; this test exercises the stock menu.
const animals=AnimalInteractions.fromCheckpoint(engine,query,parents.map(id=>[id,'player']),[],parents,
  parents.map(id=>[id,120000,120000]));
const combat=new MobCombat(engine,query,new BehaviorController(engine,query));
const companions=new CompanionManager(engine,query,combat);
const roster=serializeRoster({engine,animals,companions});
function prepareOriginalOffspringCare(closedBytes,id){
  const state=decodeRoster(closedBytes);
  const restored=restoreRoster(closedBytes,query);
  const originalCare=state.livestockCare??[];
  assert.ok(state.tamed.some(([actor,owner])=>actor===id&&owner==='player'));
  assert.ok(state.engine.entities.some(actor=>actor.id===id&&actor.juvenile&&actor.scaledJuvenile));
  assert.ok(!originalCare.some(([actor])=>actor===id));
  const preparedCare=[...originalCare,[id,120000,120000]];
  const owned=AnimalInteractions.fromCheckpoint(restored.engine,query,state.tamed,state.breedingCooldowns??[],
    state.stayingTames??[],preparedCare,state.gestations??[]);
  const raw=serializeRoster({...restored,animals:owned});
  assert.deepEqual(decodeRoster(raw),{...state,livestockCare:preparedCare});
  return raw;
}


const decodeRoster=raw=>JSON.parse(JSON.parse(raw).payload);
const saves=new Map([[rosterKey,roster]]);
const storage={getItem:key=>saves.get(key)??null,setItem:(key,value)=>saves.set(key,value)};
const player=[-11.5,7,-11.5];
const open=()=>createLiveMobSession({world,seed,storage,resident:()=>true,playerAt:()=>player,
  playerGrounded:()=>true,allowLivestockGrowth:()=>true,
  biomeAt:()=> 'plains',skyAt:()=>({dayPhase:'day',light:1}),caveAt:()=>({underground:false})});
let game=open();
for(let frame=0;frame<4;frame++)game.advance(1/60,[]);
assert.match(game.breedNearby({requireOwnership:true,gestation:true}),/pair is expecting offspring/);
for(let frame=0;frame<5430;frame++)game.advance(1/60,[]);
assert.ok(game.save());
const born=saves.get(rosterKey);
const young=decodeRoster(born).engine.entities.find(actor=>actor.juvenile&&actor.scaledJuvenile);
assert.ok(young);
const priorBody=game.engine.get(young.id).species.body;
game.dispose();
const prepared=prepareOriginalOffspringCare(born,young.id);
saves.set(rosterKey,prepared);
game=open();
for(let frame=0;frame<900;frame++)game.advance(1/60,[]);
assert.ok(game.save());
const partial=saves.get(rosterKey),partialCare=decodeRoster(partial).livestockCare.find(([id])=>id===young.id);
assert.ok(partialCare[3]>0&&partialCare[3]<60000);
game.dispose();
game=open();
for(let frame=0;frame<3630;frame++)game.advance(1/60,[]);
assert.ok(game.save());
const adult=game.engine.get(young.id);
assert.ok(adult?.grounded&&!adult.juvenile&&!adult.scaledJuvenile);
assert.deepEqual(adult.species.body,game.engine.get(parents[0]).species.body);
assert.deepEqual(adult.origin,young.origin);
assert.equal(JSON.stringify(world.save()),terrain);
const mature=saves.get(rosterKey);
game.dispose();
game=open();
assert.equal(saves.get(rosterKey),mature);
assert.ok(!game.engine.get(young.id).juvenile&&!game.engine.get(young.id).scaledJuvenile);
const report={scope:'Native real simulation gestation then maturation of the same original legacy youngster with staged prior care',
  seed,species,parents,young:young.id,priorBody,partialCare,adultBody:adult.species.body,origin:adult.origin,terrainExact:true,exactColdAdult:true,pass:true};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));
game.dispose();
