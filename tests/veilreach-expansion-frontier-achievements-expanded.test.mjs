import assert from 'node:assert/strict';
import test from 'node:test';
import {frontierAchievements} from '../src/veilreach-expansion/frontier-achievements.mjs';
import {frontierProgressAchievements,proposeFrontierAchievement} from '../src/veilreach-expansion/frontier-progress-achievements.mjs';
import {frontierExpeditionChains,frontierExpeditionSources} from '../src/veilreach-expansion/frontier-expedition-quests.mjs';
import {frontierCommissions,commissionObjectiveSources} from '../src/veilreach-expansion/frontier-commissions.mjs';
import {archipelagoLayouts} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {frontierCaverns} from '../src/veilreach-expansion/frontier-caverns.mjs';
import {frontierEncounters} from '../src/veilreach-expansion/frontier-encounters.mjs';
import {ancientFrontierMaterials,aerialFrontierMaterials,archipelagoOrganicMaterials} from '../src/veilreach-expansion/frontier-rare-materials.mjs';
import {frontierFieldRecipes} from '../src/veilreach-expansion/frontier-field-recipes.mjs';

test('forty achievement plans require distinct authenticated live milestones and reject reused claims',()=>{
  const combined=[...frontierAchievements,...frontierProgressAchievements];
  assert.equal(combined.length,40);
  assert.equal(new Set(combined.map(row=>row.id)).size,40);
  assert.equal(new Set(combined.map(row=>row.requires.map(entry=>entry.kind+'/'+entry.source).sort().join(','))).size,40);
  const sources=new Set([
    ...combined.slice(0,4).flatMap(row=>row.requires.map(entry=>entry.kind+'|'+entry.source)),
    ...[...frontierCommissions,...frontierExpeditionChains.flatMap(row=>row.quests)].map(row=>'quest-settled|'+row.id),
    ...frontierExpeditionChains.flatMap(chain=>frontierExpeditionSources(chain).map(row=>row.join('|'))),
    ...archipelagoLayouts.flatMap(row=>[...commissionObjectiveSources(row.id)]),
    ...frontierCaverns.map(row=>'frontier-cavern-observed|'+row.id),
    ...frontierEncounters.map(row=>'frontier-encounter-defeated|'+row.id),
    ...ancientFrontierMaterials.map(row=>'frontier-ancient-recovered|'+row.id),
    ...aerialFrontierMaterials.map(row=>'frontier-atmosphere-collected|'+row.id),
    ...archipelagoOrganicMaterials.map(row=>'frontier-organic-recovered|'+row.id),
    ...frontierFieldRecipes.map(row=>'artifice-crafted|'+row.id)
  ]);
  const scope={worldId:'world:27206',profileId:'frontier-example',generation:'frontier:v1',actorId:'surveyor'};
  for(const row of combined){
    const receipts=row.requires.map(({kind,source},index)=>{
      assert.ok(sources.has(kind+'|'+source),row.id+' '+source);
      return {id:'milestone-'+index,kind,sourceRef:source,scope};
    });
    const request={id:row.id,scope,receipts,alreadyClaimed:()=>false,verifyReceipt:receipt=>receipts.includes(receipt)};
    const result=proposeFrontierAchievement(request);
    assert.deepEqual(result,{id:row.id,scope,requirements:receipts.map(item=>item.id)});
    assert.equal(proposeFrontierAchievement({...request,alreadyClaimed:()=>true}),null);
    assert.equal(proposeFrontierAchievement({...request,verifyReceipt:()=>false}),null);
    assert.equal(proposeFrontierAchievement({...request,receipts:receipts.slice(1)}),null);
    assert.equal(proposeFrontierAchievement({...request,scope:{...scope,generation:'different-generation'}}),null);
  }
});
