import assert from 'node:assert/strict';
import test from 'node:test';
import {frontierAchievements} from '../src/veilreach-expansion/frontier-achievements.mjs';
import {frontierMinerals} from '../src/veilreach-expansion/frontier-minerals.mjs';
import {frontierTrees} from '../src/veilreach-expansion/frontier-trees.mjs';
import {frontierSurveyQuests,needlewatchMysteryQuests} from '../src/veilreach-expansion/frontier-quests.mjs';

test('Frontier achievements point to distinct committed gameplay milestones',()=>{
  const definitions=[...frontierSurveyQuests,...needlewatchMysteryQuests];
  const sources=new Set([...definitions.map(row=>row.id),...frontierMinerals.map(row=>row.id),...frontierTrees.map(row=>row.id)]);
  const byId=new Map(frontierAchievements.map(achievement=>[achievement.id,achievement]));
  assert.equal(byId.size,4);
  for(const achievement of byId.values()){
    assert.ok(achievement.requires.length>0);
    for(const entry of achievement.requires){
      assert.ok(sources.has(entry.source),entry.source);
      assert.ok(entry.kind.length>=6);
    }
    assert.equal(new Set(achievement.requires.map(entry=>entry.kind+'/'+entry.source)).size,achievement.requires.length);
  }
  assert.ok(new Set(frontierAchievements.map(achievement=>achievement.requires.map(entry=>entry.source).join(','))).size===4);
});
