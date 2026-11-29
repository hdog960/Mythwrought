// Review only: actual V3 catalog, exact fixture allocation, no live modifier authority.
import {COMPLETE_TREES} from './complete-trees.mjs';
import {compileTypedFixtureTree} from './typed-tree.mjs';
import {candidatePoints} from './specialization.mjs';
import {reviewCombatModifiers} from './owner-translation.mjs';
export function reviewAllocatedCombatModifiers({scope,skill,policy,ranks,level,base,conditionActive=()=>false}={}){
 try{
  if(typeof scope!=='string'||!/^fixture:[a-zA-Z0-9:_./-]{1,80}$/.test(scope))return null;
  const d=COMPLETE_TREES.find(t=>t.definition.skill===skill);if(!d)return null;
  const compiled=compileTypedFixtureTree(d.definition,d.typedEffects);
  if(policy!==compiled.policy)return null;
  const projections=compiled.project(ranks,level,candidatePoints(level));
  return reviewCombatModifiers({projections,base,conditionActive});
 }catch{return null;}
}
