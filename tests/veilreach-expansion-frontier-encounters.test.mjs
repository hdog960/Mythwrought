import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK} from '../src/voxel.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {openFrontierArchipelago} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {frontierEncounters,buildFrontierEncounterModel,planFrontierEncounter,observeFrontierEncounterActivation,observeFrontierEncounterDefeat,readFrontierEncounterHazard} from '../src/veilreach-expansion/frontier-encounters.mjs';

test('twenty-nine original encounter plans have supported arenas, distinct cues and a native retreat',()=>{
  assert.equal(frontierEncounters.filter(row=>row.archetype==='boss').length,12);
  assert.equal(frontierEncounters.filter(row=>row.archetype==='miniboss').length+1,18);
  assert.equal(new Set(frontierEncounters.map(row=>row.reward)).size,29);
  const ground={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const shapes=new Set();
  const prior={profile:{seed:27206},get:()=>BLOCK.AIR,sectionMask:()=>0};
  for(const proposal of frontierEncounters){
    const source=openFrontierArchipelago(prior,ground,proposal.layout,()=>true);
    const plan=planFrontierEncounter(source,proposal.id);
    assert.ok(plan,proposal.id);
    const [px,py,pz]=plan.anchor;
    const unstable={...source,get:(x,y,z)=>x===px&&y===py-1&&z===pz?BLOCK.AIR:source.get(x,y,z)};
    assert.equal(planFrontierEncounter(unstable,proposal.id),null);
    const mesh=buildFrontierEncounterModel(proposal.id),positions=[];
    assert.ok(mesh.length>0&&mesh.length/7<4096&&mesh.every(Number.isFinite));
    for(let i=0;i<mesh.length;i+=7){
      assert.ok(mesh[i+1]>=-.00001&&mesh[i+1]<=proposal.height+.00001,proposal.id);
      positions.push(mesh[i],mesh[i+1],mesh[i+2]);
    }
    shapes.add(JSON.stringify(positions));

    const revision='frontier:1',isResident=()=>true,verifyAction=()=>true;
    const cue={speciesId:proposal.id,actorId:'native-fighter',actionId:'first',
      revision,phase:'strike',tick:90,origin:plan.anchor,facing:[1,0]};
    const options={plan,source,world:source,isResident,verifyAction,revision:()=>revision};
    const projections=[];
    for(const move of proposal.moves){
      const observation={...cue,ability:move.ability};
      const area=readFrontierEncounterHazard({...options,observation});
      assert.ok(area?.cells.length,proposal.id+' '+move.ability);
      assert.ok(move.cue.length>12&&move.counter.length>12);
      assert.equal(readFrontierEncounterHazard({...options,observation,revision:()=>revision+'-stale'}),null);
      assert.equal(readFrontierEncounterHazard({...options,observation,isResident:()=>false}),null);
      assert.equal(readFrontierEncounterHazard({...options,observation,verifyAction:()=>false}),null);
      assert.ok(area.cells.every(cell=>!plan.retreat.some(point=>point.every((value,index)=>value===cell[index]))));
      projections.push(JSON.stringify(area.cells));
    }
    assert.equal(new Set(projections).size,proposal.moves.length,proposal.id);

    const [x,y,z]=plan.anchor;
    const endpoint=plan.retreat.at(-1);
    const player={x:x+.5,feet:y,z:z+.5,yaw:-Math.PI/2,onGround:true,vX:0,vY:0,vZ:0};
    const activation={plan,source,world:source,player,isResident,verifyAttempt:request=>
      request.encounter===proposal.id&&request.profile===source.profile&&request.site===proposal.activation};
    assert.deepEqual(observeFrontierEncounterActivation(activation),{encounter:proposal.id,point:plan.anchor});
    assert.equal(observeFrontierEncounterActivation({...activation,verifyAttempt:()=>false}),null);
    const axis=plan.retreatAxis;
    for(let i=0;i<450&&player[axis]>endpoint[axis==='x'?0:2]+.55;i++)
      stepPlayer(source,player,{forward:1},1/60);
    assert.ok(player.onGround&&Math.abs(player.feet-y)<.025&&Math.abs(player.x-endpoint[0]-.5)<.13,proposal.id);
    assert.equal(observeFrontierEncounterActivation(activation),null);

    const receipt={encounter:proposal.id,outcome:'defeated',profile:source.profile,actorId:'native-fighter'};
    const witness={plan,source,receipt,verifyDefeat:row=>row===receipt};
    assert.equal(observeFrontierEncounterDefeat({...witness,verifyDefeat:()=>false}),null);
    assert.equal(observeFrontierEncounterDefeat({...witness,receipt:{...receipt,outcome:'retreated'},verifyDefeat:()=>true}),null);
    assert.deepEqual(observeFrontierEncounterDefeat(witness),{encounter:proposal.id,artifact:proposal.reward});
  }
  assert.equal(shapes.size,29);
});
