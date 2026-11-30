import test from 'node:test';
import assert from 'node:assert/strict';
import {SKILLS} from '../src/path-of-mastery/registry.mjs';
import {CANDIDATE_CURVE,experienceAtLevel,experienceProgress,calculateExperienceGain} from '../src/path-of-mastery/experience.mjs';
import {COMPLETE_TREES} from '../src/path-of-mastery/complete-trees.mjs';
import {compileTypedFixtureTree} from '../src/path-of-mastery/typed-tree.mjs';
import {candidatePoints} from '../src/path-of-mastery/specialization.mjs';
import {minimumRankPlan} from '../src/path-of-mastery/rank-plan.mjs';
import {createProgressionSession} from '../src/path-of-mastery/progression-session.mjs';
test('all 99 XP thresholds, one-before boundaries, progression and point grants',()=>{
 let previous=-1;
 for(let l=1;l<=99;l++){
  const xp=experienceAtLevel(l);assert.ok(xp>previous);assert.equal(experienceProgress(xp).level,l);assert.equal(candidatePoints(l),Math.floor((l-1)/3));
  if(l>1){assert.equal(experienceProgress(xp-1).level,l-1);assert.equal(calculateExperienceGain(xp-1,1).after.level,l);}
  previous=xp;
 }
 assert.equal(CANDIDATE_CURVE[98],4946060);assert.equal(calculateExperienceGain(previous,100).applied,0);
});
test('exhaustive current V3 allocations and minimum plans across every rank and level',()=>{
 let total=0,rankTargets=0,late=0,levelRows=0;
 for(const def of COMPLETE_TREES){
  const {tree}=compileTypedFixtureTree(def.definition,def.typedEffects),nodes=tree.nodes,cap=candidatePoints(99),hist=Array(100).fill(0),min=new Map(),ranks={};let full=0,count=0;
  function enumerate(i,spent){
   if(i===nodes.length){let a;try{a=tree.inspect(ranks,99,cap);}catch{return;}
    const level=Math.max(1+3*a.spent,1,...nodes.filter(n=>ranks[n.id]).map(n=>n.level));
    assert.ok(level<=99);assert.equal(tree.inspect(a.ranks,level,candidatePoints(level)).spent,spent);
    if(level>1){let accepted=false;try{tree.inspect(a.ranks,level-1,candidatePoints(level-1));accepted=true;}catch{}assert.equal(accepted,false);}
    hist[level]++;count++;if(spent===cap)full++;
    assert.ok(!(ranks['capstone-a']&&ranks['capstone-b']));
    for(const n of nodes)if(ranks[n.id]){const k=n.id+':'+ranks[n.id];min.set(k,Math.min(min.get(k)??100,level));}
    return;
   }
   const n=nodes[i];enumerate(i+1,spent);let cost=spent;
   for(let rank=1;rank<=n.costs.length;rank++){cost+=n.costs[rank-1];if(cost>cap)break;ranks[n.id]=rank;enumerate(i+1,cost);}
   delete ranks[n.id];
  }
  enumerate(0,0);assert.ok(full>0);total+=count;
  let reachable=0;for(let l=1;l<=99;l++){reachable+=hist[l];assert.ok(reachable>=1);levelRows++;}assert.equal(reachable,count);
  for(const n of nodes)for(let rank=1;rank<=n.costs.length;rank++){
   const plan=minimumRankPlan(tree,n.id,rank);assert.ok(plan);assert.equal(plan.level,min.get(n.id+':'+rank));assert.equal(plan.ranks[n.id],rank);rankTargets++;
   if(n.id.startsWith('capstone')&&plan.level===97)late++;
  }
 }
 assert.equal(total,12112);assert.equal(rankTargets,456);assert.equal(late,4);assert.equal(levelRows,2376);
});
const view=(revision,levels={},kind='ready')=>({ok:true,kind,revision,skills:SKILLS.map(s=>{const level=levels[s.id]??1;return {...s,level,xp:experienceAtLevel(level)};})});
test('verified session statistics and milestones do not repeat or award XP',()=>{
 const f=createProgressionSession();assert.equal(f.observe(view(1,{'pm:mining':9})).totals.xp,0);
 const next=view(2,{'pm:mining':25,'pm:attack':10}),a=f.observe(next);
 assert.equal(a.changes.length,2);assert.equal(a.totals.levels,25);assert.equal(a.totals.milestones,3);
 assert.equal(a.totals.xp,experienceAtLevel(25)-experienceAtLevel(9)+experienceAtLevel(10));
 assert.equal(a.totals.categories.find(s=>s.category==='gathering').xp,experienceAtLevel(25)-experienceAtLevel(9));assert.ok(a.notices.some(n=>n.includes('Mastery 10, 25')));
 const repeated=f.observe(next);assert.equal(repeated.notices.length,0);assert.equal(repeated.totals.xp,a.totals.xp);
 assert.ok(f.setPreference('xp',false));assert.ok(f.setPreference('levels',false));assert.ok(f.setPreference('milestones',false));assert.equal(f.setPreference('other',true),false);
 const quiet=f.observe(view(3,{'pm:mining':50,'pm:attack':10}));assert.equal(quiet.notices.length,0);assert.equal(quiet.totals.milestones,4);
});
test('rollback, sealed, duplicate or inconsistent snapshots reset feedback safely',()=>{
 const f=createProgressionSession();f.observe(view(1));f.observe(view(2,{'pm:mining':10}));
 assert.equal(f.observe(view(1)).totals.xp,0);
 const bad=view(2);bad.skills[0]={...bad.skills[0],level:99};assert.equal(f.observe(bad).kind,'unavailable');
 const dupe=view(2);dupe.skills[1]=dupe.skills[0];assert.equal(f.observe(dupe).kind,'unavailable');
 assert.equal(f.observe(view(3,{'pm:mining':25},'sealed')).kind,'read-only');
 assert.equal(f.observe(view(4,{'pm:mining':25})).notices.length,0);
 assert.equal(f.observe(view(4,{'pm:mining':26})).totals.xp,0);
 const all=Object.fromEntries(SKILLS.map(s=>[s.id,99]));const a=f.observe(view(5,all));assert.equal(a.notices.length,4);assert.ok(a.notices[3].includes('more skills'));
});
