import test from 'node:test';
import assert from 'node:assert/strict';
import {SKILLS} from '../src/path-of-mastery/registry.mjs';
import {COMPLETE_TREES} from '../src/path-of-mastery/complete-trees.mjs';
import {CANDIDATE_TREES} from '../src/path-of-mastery/candidate-trees.mjs';
import {compileTypedFixtureTree} from '../src/path-of-mastery/typed-tree.mjs';
import {candidatePoints} from '../src/path-of-mastery/specialization.mjs';
import {inspectNodePreview,skillIcon,summarizeSpecialization} from '../src/path-of-mastery/skill-presentation.mjs';
import {createSkillView} from '../src/path-of-mastery/skill-view.mjs';
import {experienceAtLevel} from '../src/path-of-mastery/experience.mjs';
function state(c,level,ranks={},kind='ready'){
 const tree=c.tree,budget=candidatePoints(level),a=tree.inspect(ranks,level,budget);
 return {ok:true,kind,tree,treeDescriptors:c.descriptors,skill:{id:tree.skill,level},allocation:{...a,level}};
}
test('24 unique icons and authoritative node preview parity at representative levels',()=>{
 assert.equal(new Set(SKILLS.map(s=>skillIcon(s.id))).size,24);
 let count=0;
 for(const t of COMPLETE_TREES){
  const c=compileTypedFixtureTree(t.definition,t.typedEffects);
  for(const level of [1,4,16,34,50,70,99]){
   let s=state(c,level);
   for(let step=0;step<3;step++){
    for(const n of c.tree.nodes){const p=inspectNodePreview(s,n.id);assert.ok(p);let expected=null;try{expected=c.tree.purchase(s.allocation.ranks,n.id,level,candidatePoints(level));}catch{}
     assert.equal(p.eligible,!!expected);assert.equal(p.projectedRemaining,expected?.remaining??null);count++;}
    const next=c.tree.nodes.find(n=>inspectNodePreview(s,n.id).eligible);
    if(!next)break;s=state(c,level,c.tree.purchase(s.allocation.ranks,next.id,level,candidatePoints(level)).ranks);
   }
  }
 }
 assert.ok(count>=1512);
});
test('level, point, prerequisite, max rank, sealed and incompatible allocation are explicit',()=>{
 const t=COMPLETE_TREES.find(x=>x.definition.skill==='pm:attack'),c=compileTypedFixtureTree(t.definition,t.typedEffects);
 const low=state(c,1);assert.ok(inspectNodePreview(low,'foundation').reasons.some(r=>r.kind==='level'));
 assert.ok(inspectNodePreview(low,'foundation').reasons.some(r=>r.kind==='points'));
 assert.ok(inspectNodePreview(state(c,99),'capstone-a').reasons.some(r=>r.kind==='prerequisite'));
 const max=state(c,99,{foundation:3});assert.equal(inspectNodePreview(max,'foundation').status,'mastered');
 assert.equal(inspectNodePreview(state(c,99,{},'sealed'),'foundation').status,'read-only');
 assert.equal(inspectNodePreview({...max,allocation:{...max.allocation,spent:999}},'foundation'),null);
});
test('current and projected typed effects use actual selected policy, not latest hardcoded definition',()=>{
 const v1=CANDIDATE_TREES.find(x=>x.definition.skill==='pm:attack'),v3=COMPLETE_TREES.find(x=>x.definition.skill==='pm:attack');
 const c1=compileTypedFixtureTree(v1.definition,v1.typedEffects),c3=compileTypedFixtureTree(v3.definition,v3.typedEffects);
 const p1=inspectNodePreview(state(c1,99,{foundation:2,'path-a':2}),'focus-a'),p3=inspectNodePreview(state(c3,99,{foundation:2,'path-a':2}),'focus-a');
 assert.ok(!p1.nextEffect.includes('when'));assert.ok(p3.nextEffect.includes('when guard open'));
 const p=inspectNodePreview(state(c3,99,{foundation:1}),'foundation');
 assert.ok(p.currentEffect.includes('+1%'));assert.ok(p.nextEffect.includes('+2%'));
 assert.equal(inspectNodePreview({...state(c3,99),treeDescriptors:null},'foundation').nextEffect,'Effect definition unavailable');
});
test('summary, descriptors and progress are read-only through actual view',async()=>{
 const t=COMPLETE_TREES.find(x=>x.definition.skill==='pm:mining'),c=compileTypedFixtureTree(t.definition,t.typedEffects),s=state(c,16,{foundation:2});
 const xp=Object.fromEntries(SKILLS.map(k=>[k.id,k.id===c.tree.skill?experienceAtLevel(16):0]));
 const v=createSkillView({ledger:{read:async()=>({kind:'ready',progress:{xp,revision:3}})},trees:new Map([[c.tree.skill,{tree:c.tree,descriptors:c.descriptors,engine:{read:async()=>({ok:true,view:s.allocation})}}]])});
 const view=await v.read('gathering',c.tree.skill),summary=summarizeSpecialization(view);
 assert.equal(view.treeDescriptors,c.descriptors);assert.equal(summary.allocated,1);assert.equal(summary.total,9);assert.equal(summary.nextLevel,25);assert.equal(summary.spent,3);assert.equal(summary.remaining,2);assert.ok(Object.isFrozen(summary));assert.equal(view.skill.xp,xp[c.tree.skill]);
});
