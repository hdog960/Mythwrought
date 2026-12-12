import assert from 'node:assert/strict';
import test from 'node:test';
import {applyQuestReceipt,confirmQuestCompletion,startQuest,validateQuest} from '../src/age-of-discovery/quest-engine.mjs';
import {frontierSurveyQuests,windcutSurveyorLore} from '../src/veilreach-expansion/frontier-quests.mjs';

test('the survey chain has valid ordering and advances through owner-verified receipts',()=>{
  const scope={worldId:'world:27070',profileId:'frontier-rehearsal',generation:'frontier-survey-v1',actorId:'surveyor'};
  const completed=[];
  for(const quest of frontierSurveyQuests){
    assert.ok(validateQuest(quest));
    assert.ok(quest.prerequisites.every(id=>completed.includes(id)));
    const history={completed,acceptedAfterRevision:10};
    let run=startQuest(quest,scope,1,history,event=>event===history);
    let revision=10;
    for(const stage of quest.stages)for(const objective of stage.filter(row=>!row.optional)){
      const event={id:'claim:'+String(++revision),revision,kind:objective.kind,sourceRef:objective.sourceRef,scope,quantity:objective.target};
      assert.equal(applyQuestReceipt(quest,run,event,()=>false).reason,'unverified-event');
      assert.equal(applyQuestReceipt(quest,run,{...event,sourceRef:'another-site'},()=>true).reason,'no-objective-match');
      const result=applyQuestReceipt(quest,run,event,receipt=>receipt===event);
      assert.ok(result.ok);
      run=result.run;
      assert.equal(applyQuestReceipt(quest,run,event,()=>true).ok,false);
    }
    assert.equal(run.status,'ready');
    const reward={claim:quest.id+':settle'};
    assert.equal(confirmQuestCompletion(quest,run,reward,()=>false).reason,'unverified-settlement');
    assert.equal(confirmQuestCompletion(quest,run,reward,witness=>witness===reward).run.status,'completed');
    completed.push(quest.id);
  }
  assert.equal(completed.length,4);
  assert.equal(new Set(windcutSurveyorLore.entries.map(entry=>entry.id)).size,3);
  assert.ok(windcutSurveyorLore.entries.every(entry=>completed.includes(entry.unlockedBy)));
});
