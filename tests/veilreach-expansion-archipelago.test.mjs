import assert from 'node:assert/strict';
import test from 'node:test';
import {stepPlayer,waterImmersion} from '../src/physics.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as lowerGenerator} from '../src/environment-ground.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {BLOCK,VoxelWorld,collides,meshChunk,raycast} from '../src/voxel.mjs';
import {runtimeMeshKey,runtimeSectionForY} from '../src/world-height.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {archipelagoLayouts,openFrontierArchipelago,readArchipelagoLift} from '../src/veilreach-expansion/frontier-archipelago.mjs';

const terrain={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};

test('original layouts have distinct bridge graphs and qualify a bidirectional Survival approach',()=>{
  assert.deepEqual(archipelagoLayouts.map(({id,nodes,links})=>[id,nodes.length,links.length]),[
    ['windfold-chain',3,2],['cloudwell-ring',4,4],['skyroot-fork',4,3],
    ['lattice-sound',6,7],['obsidian-steps',5,4],['twin-harbors',6,6],
    ['cradle-run',5,4],['lantern-confluence',5,5],['broken-compass',5,4],
    ['terrace-pilgrimage',6,5],['four-gates',8,9],['keel-channel',8,9],
    ['sundial-reach',8,8],['lockwater-courts',8,9],['whiteglass-loom',7,8],
    ['highwater-bend',7,6],['blackecho-passage',7,7],['storm-outworks',8,9],
    ['weather-vane-field',7,6],['bell-ravine',7,8],['three-sills',6,6],
    ['tidebreak',8,9],['haregate-circuit',9,9],['oldstone-signal',8,7]
  ]);
  const sizes=new Set(),reliefs=new Set();
  let spansTraversed=0,namedSites=0;
  const seed=27206;
  const lower=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,lowerGenerator)));
  for(const {id} of archipelagoLayouts){
    const source=openFrontierArchipelago(seed,lower,id);
    assert.ok(source.archipelago,id);
    assert.deepEqual(source.archipelago,openFrontierArchipelago(seed,lower,id).archipelago);
    const {islands,spans,approach}=source.archipelago;
    for(const island of islands){
      sizes.add(island.size);
      reliefs.add(island.relief);
    }
    namedSites+=islands.length;
    const world={get:(x,y,z)=>source.get(x,y,z)||lower.get(x,y,z),getPack2State:(...cell)=>lower.getPack2State(...cell)};
    const lift=pose=>readArchipelagoLift(source,pose);
    const player={x:approach.x,z:approach.z,feet:approach.lower,vX:0,vY:0,vZ:0,yaw:Math.PI/2,onGround:true};
    const advance=(input={})=>{
      const step=stepPlayer(world,player,input,1/60,lift);
      assert.equal(step.ceiling,false);
      assert.equal(collides(world,player.x,player.feet,player.z),false);
    };
    const walk=(axis,target)=>{
      const sign=Math.sign(target-player[axis]);
      player.yaw=axis==='x'?sign*Math.PI/2:sign>0?0:Math.PI;
      for(let frame=0;frame<2700&&sign*(target-player[axis])>.04;frame++)advance({forward:1});
      assert.ok(Math.abs(player[axis]-target)<.16,`${id} ${axis} ${target} ${JSON.stringify(player)}`);
    };
    advance({jump:true});
    for(let frame=0;frame<1400&&Math.abs(player.feet-approach.upper)>.002;frame++)advance();
    assert.ok(Math.abs(player.feet-approach.upper)<.003,id);
    const entry=islands[0];
    walk('x',entry.x+.5);
    assert.ok(player.onGround&&Math.abs(player.feet-entry.floor-1)<.04,id);
    const byId=new Map(islands.map(island=>[island.id,island]));
    const walked=new Set();
    function traverseFrom(island){
      for(const span of spans){
        if(walked.has(span)||span.from!==island.id&&span.to!==island.id)continue;
        walked.add(span);
        const next=byId.get(span.from===island.id?span.to:span.from);
        walk(span.axis,next[span.axis]+.5);
        assert.ok(player.onGround&&Math.abs(player.feet-next.floor-1)<.04,id);
        traverseFrom(next);
        walk(span.axis,island[span.axis]+.5);
        assert.ok(player.onGround&&Math.abs(player.feet-island.floor-1)<.04,id);
      }
    }
    traverseFrom(entry);
    assert.equal(walked.size,spans.length);
    spansTraversed+=walked.size;
    walk('x',approach.x-.05);
    assert.ok(lift(player),id);
    advance({jump:true});
    for(let frame=0;frame<1400&&player.feet>approach.lower+.002;frame++)advance();
    assert.ok(player.onGround&&Math.abs(player.feet-approach.lower)<.003,id);
    assert.equal(waterImmersion(world,player),0);
  }
  assert.deepEqual([...sizes].sort(),['large','medium','monumental','small']);
  assert.deepEqual([namedSites,spansTraversed,reliefs.size],[155,154,18]);
});

test('geography honors host reservations, upper mesh caps, targeting and save replay',()=>{
  const source=openFrontierArchipelago(27206,terrain,'cloudwell-ring');
  assert.equal(openFrontierArchipelago(27206,terrain,'cloudwell-ring',()=>false).archipelago,null);
  const world=new class extends VoxelWorld{
    naturalAndLandmarkBlock(x,y,z){return source.get(x,y,z);}
  }(27206);
  for(const island of source.archipelago.islands){
    const [cx,cz,section]=[Math.floor(island.x/16),Math.floor(island.z/16),runtimeSectionForY(island.floor)];
    assert.ok(source.occupied(runtimeMeshKey(cx,cz,section)));
    validateUpperSectionGeometry(meshChunk(world,cx,cz,section),new Float32Array());
  }
  const {x,z,floor}=source.archipelago.islands[0];
  assert.notEqual(world.get(x,floor,z),BLOCK.AIR);
  assert.deepEqual(raycast(world,[x+.5,floor+3,z+.5],[0,-1,0]).hit,[x,floor,z]);
  assert.ok(world.set(x,floor,z,BLOCK.AIR));
  const repaired=new class extends VoxelWorld{
    naturalAndLandmarkBlock(x,y,z){return source.get(x,y,z);}
  }(27206);
  for(const edit of world.save().edits)assert.ok(repaired.set(...edit));
  assert.equal(repaired.get(x,floor,z),BLOCK.AIR);
  assert.deepEqual(repaired.save(),world.save());
});
