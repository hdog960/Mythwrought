import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK} from '../src/voxel.mjs';
import {SKY_DAY_MS} from '../src/world-clock.mjs';
import {archipelagoLayouts,openFrontierArchipelago} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {observeExpeditionIsland} from '../src/veilreach-expansion/frontier-expedition-quests.mjs';
import {archipelagoStructures} from '../src/veilreach-expansion/frontier-archipelago-structures.mjs';
import {frontierCaverns} from '../src/veilreach-expansion/frontier-caverns.mjs';
import {archipelagoDungeons} from '../src/veilreach-expansion/frontier-archipelago-dungeons.mjs';
import {archipelagoWildlife} from '../src/veilreach-expansion/frontier-archipelago-wildlife.mjs';
import {archipelagoMinerals} from '../src/veilreach-expansion/frontier-archipelago-minerals.mjs';
import {archipelagoFlora} from '../src/veilreach-expansion/frontier-archipelago-flora.mjs';
import {archipelagoEcosystemFor} from '../src/veilreach-expansion/frontier-ecosystems.mjs';
import {frontierScenarios,proposeFrontierScenarioOutcome} from '../src/veilreach-expansion/frontier-events.mjs';

test('every Frontier layout has a timed event at an original resident site, gated by real owner observations',()=>{
  assert.equal(frontierScenarios.length,24);
  assert.equal(new Set(frontierScenarios.map(row=>row.id)).size,24);
  assert.deepEqual(frontierScenarios.map(row=>row.layout).sort(),archipelagoLayouts.map(row=>row.id).sort());
  const terrain={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const prior={profile:{seed:27206},get:()=>BLOCK.AIR,sectionMask:()=>0};
  for(const scenario of frontierScenarios){
    const source=openFrontierArchipelago(prior,terrain,scenario.layout,()=>true);
    const anchor=source.archipelago.islands.find(row=>'veilreach:island:'+row.id===scenario.anchor);
    assert.ok(anchor,scenario.id);
    const elements=source.archipelago.islands,layout=scenario.layout;
    const ecosystems=new Set(elements.map(archipelagoEcosystemFor).map(row=>row.id));
    const dungeons=archipelagoDungeons.filter(row=>row.layout===layout);
    const sources=new Set([
      ...elements.map(row=>'veilreach:island:'+row.id),
      ...archipelagoStructures.filter(row=>row.layout===layout).map(row=>row.id),
      ...frontierCaverns.filter(row=>row.layout===layout).map(row=>row.id),
      ...archipelagoWildlife.filter(row=>ecosystems.has(row.ecosystem)).map(row=>row.species.id),
      ...archipelagoFlora.filter(row=>ecosystems.has(row.ecosystem)).map(row=>row.id),
      ...archipelagoMinerals.filter(row=>elements.some(piece=>row.reliefs.includes(piece.relief))).map(row=>row.id),
      ...dungeons.flatMap(row=>[row.reward,...row.rooms.map(room=>row.id+':'+room.id),
        'puzzle:'+row.rooms.find(room=>room.role==='puzzle').id])
    ]);
    assert.ok(sources.has(scenario.complete.sourceRef),scenario.id);
    const initial={x:anchor.x+.5,feet:anchor.floor+1,z:anchor.z+.5,onGround:true};
    const seen=observeExpeditionIsland(source,source,initial,()=>true);
    assert.equal(seen?.id,scenario.anchor);

    const scope={worldId:'world:27206',profileId:source.profile.generator,generation:source.profile.sourceVersion,actorId:'surveyor'};
    const phaseMs=(scenario.opensAt+.1)*SKY_DAY_MS/24;
    const open={id:'event-start',revision:45,scope,mode:'survival',phaseMs,committedMs:2000,
      kind:'frontier-site-visited',sourceRef:seen.id};
    const finish={id:'event-finish',revision:46,scope,mode:'survival',phaseMs:phaseMs+1,committedMs:2001,
      kind:scenario.complete.kind,sourceRef:scenario.complete.sourceRef};
    const verifyObservation=event=>event===open||event===finish;
    const attempt={source,id:scenario.id,open,finish,verifyObservation};
    assert.equal(proposeFrontierScenarioOutcome({...attempt,verifyObservation:()=>false}),null);
    assert.equal(proposeFrontierScenarioOutcome({...attempt,finish:{...finish,revision:45},verifyObservation:()=>true}),null);
    assert.equal(proposeFrontierScenarioOutcome({...attempt,finish:{...finish,kind:'changed-kind'},verifyObservation:()=>true}),null);
    assert.equal(proposeFrontierScenarioOutcome({...attempt,finish:{...finish,mode:'creative'},verifyObservation:()=>true}),null);
    const late={...finish,committedMs:open.committedMs+scenario.durationMs+1};
    assert.equal(proposeFrontierScenarioOutcome({...attempt,finish:late,verifyObservation:()=>true}),null);
    const wrongClock={...open,phaseMs:scenario.closesAt*SKY_DAY_MS/24};
    assert.equal(proposeFrontierScenarioOutcome({...attempt,open:wrongClock,verifyObservation:()=>true}),null);
    assert.deepEqual(proposeFrontierScenarioOutcome(attempt),{
      id:scenario.id,scope,opening:open.id,completion:finish.id,recognition:scenario.recognition
    });
  }
});
