import assert from 'node:assert/strict';
import test from 'node:test';
import {reachGraph} from '../src/forgotten-depths/graph.mjs';
import {applyPuzzle,initialPuzzleState} from '../src/forgotten-depths/puzzles.mjs';
import {advanceTrap,initialTrapState} from '../src/forgotten-depths/traps.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as lowerGenerator} from '../src/environment-ground.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {BLOCK,collides,VoxelWorld,worldKey} from '../src/voxel.mjs';
import {archipelagoDungeons,observeArchipelagoDungeonReward,openArchipelagoDungeon} from '../src/veilreach-expansion/frontier-archipelago-dungeons.mjs';

const terrain={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
const seed=27206;
const native=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,lowerGenerator)));

test('twenty-three native dungeons expose one hundred thirty-eight rooms and distinct guarded progression',()=>{
  assert.equal(archipelagoDungeons.length,23);
  let multiLevel=0;
  let hiddenRooms=0;
  const puzzles=new Set(),traps=new Set(),rooms=new Set(),rewards=new Set();
  for(const spec of archipelagoDungeons){
    const source=openArchipelagoDungeon(seed,native,spec.id);
    const plan=source.dungeon;
    assert.ok(plan,spec.id);
    assert.equal(plan.rooms.length,6,spec.id);
    assert.equal(reachGraph(plan).rooms.size,6-plan.secretRooms.length,spec.id);
    hiddenRooms+=plan.secretRooms.length;
    if(new Set(plan.rooms.map(room=>room.y)).size>1)multiLevel++;
    assert.equal(reachGraph(plan,{revealSecrets:true}).rooms.size,6,spec.id);
    assert.equal(reachGraph(plan,{start:plan.secret,revealSecrets:true}).rooms.size,6,spec.id);
    for(const row of plan.rooms)rooms.add(row.id);
    rewards.add(plan.reward.item);
    puzzles.add(plan.puzzle.kind);
    traps.add(plan.trap.family);

    let released=new Set();
    const world=new class extends VoxelWorld{
      naturalAndLandmarkBlock(x,y,z){
        return released.has(worldKey(x,y,z))?BLOCK.AIR:source.get(x,y,z);
      }
    }(27206);
    const [ax,ay,az]=plan.approach;
    const player={x:ax+.5,z:az+.5,feet:ay,yaw:0,onGround:true,vX:0,vY:0,vZ:0};
    const advance=input=>stepPlayer(world,player,input,1/60);
    function walk([x,feet,z]){
      const horizontal=Math.abs(x+.5-player.x)>Math.abs(z+.5-player.z);
      const axis=horizontal?'x':'z',target=(horizontal?x:z)+.5;
      const direction=Math.sign(target-player[axis]);
      player.yaw=horizontal?direction*Math.PI/2:direction>0?0:Math.PI;
      for(let frame=0;frame<900&&direction*(target-player[axis])>.025;frame++){
        advance({forward:1});
        assert.equal(collides(world,player.x,player.feet,player.z),false);
      }
      for(let i=0;i<40&&!player.onGround;i++)advance({});
      assert.ok(player.onGround&&Math.abs(player.x-x-.5)<.12&&Math.abs(player.z-z-.5)<.12&&
        Math.abs(player.feet-feet)<.03,`${spec.id} ${x},${feet},${z} ${JSON.stringify(player)}`);
    }
    const body=()=>[player.x,player.feet,player.z];
    const bounds=()=>[player.x-.28,player.feet,player.z-.28,player.x+.28,player.feet+1.7,player.z+.28];
    const read=(...point)=>world.get(...point);
    const lookup=new Map(plan.rooms.map(row=>[row.id,row]));
    const entry=lookup.get(plan.entrance);
    walk(entry.point);

    const crossed=new Set();
    let puzzle=initialPuzzleState(plan.puzzle),trapChecked=false;
    function explore(room){
      if(room.role==='trap'&&!trapChecked){
        const warning=advanceTrap(plan.trap,initialTrapState(),{tick:5,body:bounds(),readCell:read});
        assert.deepEqual(warning.cues,['warning']);
        const active=advanceTrap(plan.trap,warning.state,{tick:warning.state.until,body:bounds(),readCell:read});
        assert.deepEqual(active.cues,['activate']);
        assert.equal(advanceTrap(plan.trap,active.state,{tick:active.state.until,body:null,readCell:read}).state.phase,'cooldown');
        trapChecked=true;
      }
      if(room.role==='puzzle'&&!puzzle.solved){
        const reducerEvent=event=>applyPuzzle(plan.puzzle,puzzle,
          {...event,body:body(),expectedRevision:puzzle.revision},read);
        if(plan.puzzle.kind==='weighted-pedestals'){
          assert.equal(reducerEvent({type:'inspect-weights'}).reason,'weights-mismatch');
          for(const i of plan.puzzle.target.slice(0,2))
            assert.ok(world.set(...plan.puzzle.stations[i].cell,BLOCK.STONE));
          puzzle=reducerEvent({type:'inspect-weights'}).state;
        }else{
          for(const i of spec.solution){
            const station=plan.puzzle.stations[i];
            walk(station.cell);
            const move=reducerEvent({type:'interact',station:station.id});
            assert.ok(['progress','solved'].includes(move.reason),move.reason);
            puzzle=move.state;
            walk(room.point);
          }
        }
      }
      for(const edge of plan.edges){
        if(crossed.has(edge)||edge.kind==='hidden'||edge.a!==room.id&&edge.b!==room.id)continue;
        crossed.add(edge);
        const next=lookup.get(edge.a===room.id?edge.b:edge.a);
        walk(next.point);
        explore(next);
        walk(room.point);
      }
    }
    explore(entry);
    assert.ok(trapChecked&&puzzle.solved,spec.id);
    assert.equal(crossed.size,plan.edges.length-plan.secretRooms.length);
    for(const {id,door,approach} of plan.secretRooms){
      for(const roomId of approach)walk(lookup.get(roomId).point);
      const secret=lookup.get(id);
      const horizontal=Math.abs(secret.point[0]+.5-player.x)>Math.abs(secret.point[2]+.5-player.z);
      const direction=horizontal?Math.sign(secret.point[0]+.5-player.x):Math.sign(secret.point[2]+.5-player.z);
      player.yaw=horizontal?direction*Math.PI/2:direction>0?0:Math.PI;
      let blocked=false;
      for(let frame=0;frame<110&&!blocked;frame++)blocked=advance({forward:1}).hitWall;
      assert.ok(blocked&&door.every(cell=>read(...cell)!==BLOCK.AIR),spec.id+' '+id);
      // Simulate the Dungeon owner's post-settlement projection in this fixture.
      if(puzzle.solved)released=new Set(door.map(cell=>worldKey(...cell)));
      walk(secret.point);
      const request={source,world,player,isResident:()=>true,verifyPuzzleSettlement:receipt=>
        puzzle.solved&&receipt.dungeon===plan.id&&receipt.puzzle===plan.puzzle.id&&receipt.profile===source.profile};
      assert.equal(observeArchipelagoDungeonReward({...request,verifyPuzzleSettlement:()=>false}),null);
      assert.equal(observeArchipelagoDungeonReward({...request,isResident:()=>false}),null);
      const reward=id===plan.secret?{dungeon:plan.id,room:plan.secret,item:plan.reward.item}:null;
      assert.deepEqual(observeArchipelagoDungeonReward(request),reward);
      for(const roomId of [...approach].reverse())walk(lookup.get(roomId).point);
      walk(entry.point);
      released.clear();
    }
    walk(plan.approach);
  }
  assert.deepEqual([rooms.size,rewards.size,puzzles.size,traps.size],[138,23,4,14]);
  assert.equal(hiddenRooms,35);
  assert.ok(multiLevel>=6);
});

test('dungeon provider refuses a rejected site and retains closed original stone',()=>{
  const id=archipelagoDungeons[0].id;
  assert.equal(openArchipelagoDungeon(27206,terrain,id,()=>false).dungeon,null);
  const source=openArchipelagoDungeon(27206,terrain,id);
  assert.ok(source.dungeon.door.every(cell=>source.get(...cell)!==BLOCK.AIR));
});
