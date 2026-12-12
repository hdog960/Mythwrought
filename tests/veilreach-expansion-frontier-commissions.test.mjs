import assert from 'node:assert/strict';
import test from 'node:test';
import {applyQuestReceipt,confirmQuestCompletion,startQuest,validateQuest} from '../src/age-of-discovery/quest-engine.mjs';
import {archipelagoLayouts} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {frontierExpeditionChains} from '../src/veilreach-expansion/frontier-expedition-quests.mjs';
import {frontierSurveyQuests,needlewatchMysteryQuests} from '../src/veilreach-expansion/frontier-quests.mjs';
import {frontierCommissions,commissionObjectiveSources} from '../src/veilreach-expansion/frontier-commissions.mjs';

test('eighty authored quests cover the six roadmap categories and have scoped native objective sources',()=>{
  const earlier=[...frontierSurveyQuests,...needlewatchMysteryQuests],chapters=frontierExpeditionChains.flatMap(row=>row.quests);
  const all=[...earlier,...chapters,...frontierCommissions];
  assert.equal(all.length,80);
  assert.equal(new Set(all.map(quest=>quest.id)).size,80);
  const groups=Object.fromEntries(['discovery','historical-mystery','gathering','wildlife-combat','dungeon','progression'].map(key=>[key,0]));
  for(const quest of all)groups[quest.category]++;
  assert.deepEqual(groups,{'discovery':20,'historical-mystery':16,'gathering':12,'wildlife-combat':12,'dungeon':12,'progression':8});

  for(const [index,quest] of frontierCommissions.entries()){
    assert.ok(validateQuest(quest),quest.id);
    assert.ok(quest.scope==='needlewatch'||archipelagoLayouts.some(row=>row.id===quest.scope));
    const match=commissionObjectiveSources(quest.scope);
    const scope={worldId:'world:27206',profileId:quest.scope,generation:quest.scope,actorId:'expedition'};
    const history={completed:[],acceptedAfterRevision:0};
    let run=startQuest(quest,scope,1,history,event=>event===history);
    let revision=0;
    for(const stage of quest.stages)for(const objective of stage){
      assert.ok(match.has(objective.kind+'|'+objective.sourceRef),quest.id+' '+objective.sourceRef);
      const receipt={id:'commission:'+index+':'+(++revision),revision,scope,kind:objective.kind,
        sourceRef:objective.sourceRef,quantity:objective.target};
      const result=applyQuestReceipt(quest,run,receipt,event=>event===receipt);
      assert.ok(result.ok,quest.id);
      run=result.run;
      assert.equal(applyQuestReceipt(quest,run,receipt,event=>event===receipt).ok,false);
    }
    assert.equal(run.status,'ready',quest.id);
    const settlement={claim:quest.id+':settlement'};
    assert.equal(confirmQuestCompletion(quest,run,settlement,event=>event===settlement).run.status,'completed');
  }
});
