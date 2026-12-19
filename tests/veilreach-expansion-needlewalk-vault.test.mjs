import assert from 'node:assert/strict';
import test from 'node:test';
import {reachGraph} from '../src/forgotten-depths/graph.mjs';
import {applyPuzzle,initialPuzzleState} from '../src/forgotten-depths/puzzles.mjs';
import {advanceTrap,initialTrapState} from '../src/forgotten-depths/traps.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {BLOCK,collides,worldKey} from '../src/voxel.mjs';
import {openSurveyedCelestialFrontierSource} from '../src/veilreach-expansion/surveyed-source.mjs';
import {compileNeedlewalkTrap,planNeedlewalkVault} from '../src/veilreach-expansion/needlewalk-vault.mjs';

test('the Needlewalk Survey Vault fits native rock and provides a returnable six-room layout',()=>{
  const ground={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const terrain=openSurveyedCelestialFrontierSource(27206,ground,{needlewalk:true});
  const plan=planNeedlewalkVault(terrain);
  assert.ok(plan);
  assert.equal(plan.rooms.length,6);
  assert.equal(reachGraph(plan).rooms.size,5);
  assert.equal(reachGraph(plan,{revealSecrets:true}).rooms.size,6);
  assert.equal(reachGraph(plan,{start:'wind-refuge'}).rooms.has(plan.entrance),true);
  assert.ok(plan.trap.bypass.length>1&&plan.puzzle.clues.length===4&&plan.reward.item.length);

  const {needlewalk:aerie}=terrain;
  const blocked={...terrain,get:(x,y,z)=>
    x===aerie.x&&y===aerie.floor-5&&z===aerie.z+7?BLOCK.AIR:terrain.get(x,y,z)};
  assert.equal(planNeedlewalkVault(blocked),null);

  const hidden=new Set(plan.hiddenPanel.map(cell=>worldKey(...cell)));
  const carved=new Set(plan.air.map(p=>worldKey(...p)));
  assert.equal(carved.size,plan.air.length);
  let panelOpen=false;
  const world={get:(x,y,z)=>{
    const key=worldKey(x,y,z);
    return (panelOpen||!hidden.has(key))&&carved.has(key)?BLOCK.AIR:terrain.get(x,y,z);
  }};
  assert.ok(plan.hiddenPanel.every(cell=>world.get(...cell)!==BLOCK.AIR));

  const player={x:aerie.x+.5,z:aerie.z-.5,feet:aerie.floor+1,yaw:0,onGround:true,vX:0,vY:0,vZ:0};
  function walk(axis,target){
    const direction=Math.sign(target-player[axis]);
    player.yaw=axis==='x'?direction*Math.PI/2:direction>0?0:Math.PI;
    for(let frame=0;frame<650&&direction*(player[axis]-target)<-.025;frame++){
      const result=stepPlayer(world,player,{forward:1},1/60);
      assert.equal(result.hitWall,false);
      assert.equal(collides(world,player.x,player.feet,player.z),false);
    }
    assert.ok(Math.abs(player[axis]-target)<.12,`reached ${axis}=${target}`);
  }
  const z=(dz)=>aerie.z+dz+.5,x=(dx)=>aerie.x+dx+.5;
  walk('z',z(7));
  for(let frame=0;frame<30&&!player.onGround;frame++)stepPlayer(world,player,{},1/60);
  assert.ok(player.onGround&&Math.abs(player.feet-aerie.floor+4)<.025,JSON.stringify(player));
  walk('z',z(13));
  let puzzle=initialPuzzleState(plan.puzzle);
  const body=[player.x,player.feet,player.z];
  const read=(...point)=>world.get(...point);
  for(const [index,dial] of plan.puzzle.stations.entries()){
    for(let turn=0;turn<plan.puzzle.target[index];turn++){
      const event={type:'interact',body,station:dial.id,expectedRevision:puzzle.revision};
      const next=applyPuzzle(plan.puzzle,puzzle,event,read);
      assert.ok(['progress','solved'].includes(next.reason),next.reason);
      assert.equal(applyPuzzle(plan.puzzle,next.state,event,read).reason,'stale');
      puzzle=next.state;
    }
  }
  assert.ok(puzzle.solved);

  walk('z',z(7));
  walk('x',x(-8));
  const trap=compileNeedlewalkTrap(plan,read);
  assert.equal(trap.family,'spike-floor');
  const bounds=px=>[px-.28,player.feet,player.z-.28,px+.28,player.feet+1.78,player.z+.28];
  const triggered=advanceTrap(trap,initialTrapState(),{tick:10,body:bounds(player.x),readCell:read});
  assert.deepEqual(triggered.cues,['warning']);
  const exposed=advanceTrap(trap,triggered.state,{tick:triggered.state.until,body:bounds(player.x),readCell:read});
  assert.ok(exposed.exposure.length>0);
  const sheltered=advanceTrap(trap,exposed.state,{tick:exposed.state.tick+1,body:bounds(x(-10)),readCell:read});
  assert.deepEqual(sheltered.exposure,[]);
  const reset=advanceTrap(trap,sheltered.state,{tick:exposed.state.until+trap.timing.cooldown,body:null,readCell:read});
  assert.equal(reset.state.phase,'ready');

  walk('z',z(9));
  player.yaw=0;
  let blockedByPanel=false;
  for(let frame=0;frame<40&&!blockedByPanel;frame++)
    blockedByPanel=stepPlayer(world,player,{forward:1},1/60).hitWall;
  assert.ok(blockedByPanel&&player.z<aerie.z+10);
  panelOpen=puzzle.solved; // Rehearse the Dungeon owner's post-settlement projection.
  walk('z',z(12));
  walk('z',z(7));
  walk('x',x(8)); walk('z',z(12)); walk('x',x(0));
  walk('z',z(14)); walk('z',z(-1));
  assert.ok(player.onGround&&Math.abs(player.feet-aerie.floor-1)<.025);
});
