import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK,worldKey} from '../src/voxel.mjs';
import {openArchipelagoDungeon} from '../src/veilreach-expansion/frontier-archipelago-dungeons.mjs';
import {planArchipelagoFlora} from '../src/veilreach-expansion/frontier-archipelago-flora.mjs';
import {sampleArchipelagoMineral} from '../src/veilreach-expansion/frontier-archipelago-minerals.mjs';
import {openGleamstepLensSource} from '../src/veilreach-expansion/needlewatch-source.mjs';
import {sampleFrontierFlora} from '../src/veilreach-expansion/frontier-flora.mjs';
import {sampleFrontierMineral} from '../src/veilreach-expansion/frontier-minerals.mjs';
import {applyQuestReceipt,confirmQuestCompletion,startQuest,validateQuest} from '../src/age-of-discovery/quest-engine.mjs';
import {frontierSurveyQuests,needlewatchMysteryQuests} from '../src/veilreach-expansion/frontier-quests.mjs';
import {frontierExpeditionChains,frontierExpeditionLore,frontierMysteryLinks,frontierExpeditionSources,observeExpeditionIsland,observeExpeditionRoom} from '../src/veilreach-expansion/frontier-expedition-quests.mjs';

test('five new independent route arcs connect six mysteries and validate all authored objectives',()=>{
  assert.equal(frontierExpeditionChains.length,5);
  assert.equal(frontierExpeditionLore.length,10);
  const quests=frontierExpeditionChains.flatMap(chain=>chain.quests);
  assert.equal(quests.length,30);
  assert.equal(new Set(quests.map(row=>row.id)).size,quests.length);
  assert.equal(new Set(quests.flatMap(row=>row.stages.flat().map(step=>step.id))).size,
    quests.flatMap(row=>row.stages.flat()).length);
  const historyIds=new Set([...frontierSurveyQuests,...needlewatchMysteryQuests].map(row=>row.id));
  assert.equal(historyIds.size+quests.length,38);

  const mysteryIds=['windcut-survey',...frontierExpeditionChains.map(chain=>chain.id)];
  const seen=new Set([mysteryIds[0]]);
  while(seen.size<mysteryIds.length){
    const before=seen.size;
    for(const link of frontierMysteryLinks){
      assert.ok(mysteryIds.includes(link.from)&&mysteryIds.includes(link.to)&&link.clue.length>20);
      if(seen.has(link.from)||seen.has(link.to)){
        seen.add(link.from);
        seen.add(link.to);
      }
    }
    assert.ok(seen.size>before);
  }
  for(const chain of frontierExpeditionChains){
    const scope={worldId:'world:27206',profileId:chain.profile,generation:chain.profile,actorId:'explorer'};
    const completed=[];
    let revision=100;
    for(const quest of chain.quests){
      assert.ok(validateQuest(quest));
      const history={completed,acceptedAfterRevision:revision};
      if(quest.prerequisites.length)
        assert.throws(()=>startQuest(quest,scope,1,{...history,completed:[]},()=>true),/missing prerequisite/);
      let run=startQuest(quest,scope,1,history,event=>event===history);
      for(const stage of quest.stages)for(const objective of stage){
        assert.ok(frontierExpeditionSources(chain).some(([kind,source])=>kind===objective.kind&&source===objective.sourceRef),
          objective.sourceRef);
        const receipt={id:'frontier:'+String(++revision),revision,kind:objective.kind,
          sourceRef:objective.sourceRef,scope,quantity:objective.target};
        assert.equal(applyQuestReceipt(quest,run,receipt,()=>false).reason,'unverified-event');
        assert.equal(applyQuestReceipt(quest,run,{...receipt,scope:{...scope,generation:'incorrect-generation'}},()=>true).ok,false);
        const result=applyQuestReceipt(quest,run,receipt,event=>event===receipt);
        assert.ok(result.ok,objective.id);
        run=result.run;
        assert.equal(applyQuestReceipt(quest,run,receipt,()=>true).ok,false);
      }
      assert.equal(run.status,'ready');
      const settlement={claim:quest.id+':settle'};
      assert.equal(confirmQuestCompletion(quest,run,settlement,()=>false).reason,'unverified-settlement');
      assert.equal(confirmQuestCompletion(quest,run,settlement,event=>event===settlement).run.status,'completed');
      completed.push(quest.id);
      historyIds.add(quest.id);
    }
  }
  const lore=frontierExpeditionLore.flatMap(collection=>collection.entries);
  assert.equal(lore.length,30);
  assert.equal(new Set(lore.map(row=>row.id)).size,lore.length);
  assert.ok(lore.every(row=>historyIds.has(row.unlockedBy)&&row.text.length>30));
});

test('authored expedition objectives have native sites and resource cells in their selected edition',()=>{
  const terrain={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const actor=([x,feet,z])=>({x:x+.5,feet,z:z+.5,onGround:true});
  for(const chain of frontierExpeditionChains.filter(row=>row.dungeonId)){
    const source=openArchipelagoDungeon(27206,terrain,chain.dungeonId);
    assert.equal(source.profile.sourceVersion,chain.profile);
    const expectedPlants=new Set(),expectedOre=new Set(),sites=new Set();
    for(const objective of chain.quests.flatMap(row=>row.stages.flat())){
      if(objective.kind==='frontier-plant-harvest-verified')expectedPlants.add(objective.sourceRef);
      if(objective.kind==='frontier-mineral-acquired')expectedOre.add(objective.sourceRef);
      if(objective.kind==='frontier-site-visited')sites.add(objective.sourceRef);
    }
    for(const {plant} of planArchipelagoFlora(source))expectedPlants.delete(plant.id);
    assert.equal(expectedPlants.size,0,[...expectedPlants].join(', '));
    for(const row of source.archipelago.islands){
      const point=[row.x,row.floor+1,row.z];
      assert.equal(observeExpeditionIsland(source,source,actor(point),()=>false),null);
      sites.delete(observeExpeditionIsland(source,source,actor(point),()=>true)?.id);
      const edited={...source,edits:new Map([[worldKey(row.x,row.floor,row.z),source.get(row.x,row.floor,row.z)]])};
      assert.equal(observeExpeditionIsland(source,edited,actor(point),()=>true),null);
      if(!expectedOre.size)continue;
      for(let dx=-row.radius;dx<=row.radius;dx++)for(let dz=-row.radiusZ;dz<=row.radiusZ;dz++)
        for(let dy=0;dy<=21;dy++){
          const ore=sampleArchipelagoMineral(source,row.x+dx,row.floor+dy,row.z+dz);
          if(ore)expectedOre.delete(ore.id);
        }
    }
    assert.equal(sites.size,0,[...sites].join(', '));
    assert.equal(expectedOre.size,0,[...expectedOre].join(', '));
    for(const row of source.dungeon.rooms){
      const witness=observeExpeditionRoom(source,source,actor(row.point),()=>true);
      if(row.role==='secret')assert.equal(witness,null);
      else assert.equal(witness?.id,source.dungeon.id+':'+row.id);
    }
  }
  const lens=openGleamstepLensSource(27206,terrain);
  assert.ok(lens.lens);
  const flora=new Set(),minerals=new Set();
  for(let dx=-20;dx<=20;dx++)for(let dz=-15;dz<=15;dz++)for(let dy=0;dy<=22;dy++){
    const cell=[lens.ravine.x+dx,lens.ravine.floor+dy,lens.ravine.z+dz];
    flora.add(sampleFrontierFlora(lens,...cell)?.id);
    minerals.add(sampleFrontierMineral(lens,...cell)?.id);
  }
  assert.ok(flora.has('veilreach:flora:gleamstep-fault-fern'));
  assert.ok(minerals.has('veilreach:resource:gleamstep-rime-quartz'));
});
