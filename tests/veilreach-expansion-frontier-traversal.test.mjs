import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK} from '../src/voxel.mjs';
import {openFrontierArchipelago} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {frontierCaverns,openFrontierCavern} from '../src/veilreach-expansion/frontier-caverns.mjs';
import {archipelagoDungeons} from '../src/veilreach-expansion/frontier-archipelago-dungeons.mjs';
import {frontierChallenges,frontierHazards,frontierHiddenDiscoveries,observeFrontierRouteHazard,
  proposeFrontierHiddenDiscovery,proposeFrontierTraversalOutcome} from '../src/veilreach-expansion/frontier-traversal.mjs';

const terrain={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};

test('traversal and hidden discovery scenarios have real native route, cavern and room sources',()=>{
  assert.equal(frontierChallenges.length,12);
  assert.equal(frontierHazards.length,12);
  assert.equal(frontierHiddenDiscoveries.length,24);
  assert.equal(new Set(frontierHiddenDiscoveries.map(row=>row.completion[1])).size,24);
  for(const row of frontierHiddenDiscoveries){
    const [kind,source]=row.completion;
    if(kind!=='dungeon-room-visited-verified'){
      assert.ok(frontierCaverns.some(cave=>cave.id===source)||['windcut-hollow','gleamstep-lens'].includes(source));
    }else{
      assert.ok(archipelagoDungeons.some(dungeon=>
        dungeon.rooms.some(room=>room.role==='secret'&&dungeon.id+':'+room.id===source)),row.id);
    }
  }
  const layouts=new Map();
  for(const row of [...frontierChallenges,...frontierHazards])
    if(!layouts.has(row.layout))layouts.set(row.layout,openFrontierArchipelago(27206,terrain,row.layout));
  for(const row of frontierHazards){
    const source=layouts.get(row.layout);
    const evidence=observeFrontierRouteHazard(source,source,row.id,()=>true);
    assert.ok(evidence?.edgeDrop>=3,row.id);
    assert.equal(observeFrontierRouteHazard(source,source,row.id,()=>false),null);
  }
  for(const row of frontierChallenges){
    const source=layouts.get(row.layout);
    const scope={worldId:'world:27206',profileId:source.profile.generator,generation:source.profile.sourceVersion,actorId:'survey'};
    const receipts=row.segments.map(([a,b],index)=>{
      assert.ok(source.archipelago.spans.some(span=>span.from===a&&span.to===b||span.from===b&&span.to===a),row.id);
      return {id:'span-'+index,kind:'frontier-route-segment-completed',sourceRef:a+':'+b,revision:5+index,scope};
    });
    const attempt={id:row.id,source,receipts,verifyReceipt:receipt=>receipts.includes(receipt)};
    assert.deepEqual(proposeFrontierTraversalOutcome(attempt),{
      id:row.id,scope,observations:receipts.map(receipt=>receipt.id)
    });
    assert.equal(proposeFrontierTraversalOutcome({...attempt,verifyReceipt:()=>false}),null);
    assert.equal(proposeFrontierTraversalOutcome({...attempt,receipts:receipts.map(receipt=>({
      ...receipt,scope:{...scope,generation:'older-generation'}
    }))}),null);
    assert.equal(proposeFrontierTraversalOutcome({...attempt,receipts:[...receipts].reverse()}),null);
  }
});

test('hidden discovery requires the exact cavern edition and ordered owner observations',()=>{
  const row=frontierHiddenDiscoveries.find(item=>item.id==='lee-root-descent');
  const source=openFrontierCavern(27206,terrain,row.completion[1]);
  const scope={worldId:'world:27206',profileId:source.profile.generator,generation:source.profile.sourceVersion,actorId:'survey'};
  const receipts=[row.opening,row.completion].map(([kind,sourceRef],index)=>({
    id:'report-'+index,kind,sourceRef,scope,revision:index+5
  }));
  const attempt={id:row.id,source,receipts,verifyReceipt:()=>true};
  assert.deepEqual(proposeFrontierHiddenDiscovery(attempt),{id:row.id,scope,observations:['report-0','report-1']});
  assert.equal(proposeFrontierHiddenDiscovery({...attempt,receipts:[...receipts].reverse()}),null);
  assert.equal(proposeFrontierHiddenDiscovery({...attempt,source:openFrontierArchipelago(27206,terrain,row.layout)}),null);
  assert.equal(proposeFrontierHiddenDiscovery({...attempt,verifyReceipt:receipt=>receipt===receipts[0]}),null);
});
