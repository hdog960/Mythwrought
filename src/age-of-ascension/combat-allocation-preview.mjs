// Detached canonical allocation preview; no live stat, health, XP or save authority.
import {reviewAllocatedCombatModifiers} from '../path-of-mastery/allocated-combat-review.mjs';
import {projectCombatStats} from '../age-of-valor/statistics.mjs';
export function previewAscensionCombat({scope,allocations,base,health,resources}={}){
 if(typeof scope!=='string'||!/^fixture:[a-zA-Z0-9:_./-]{1,80}$/.test(scope)||!Array.isArray(allocations)||allocations.length>24)throw Error('invalid fixture allocations');
 const seen=new Set(),ids=new Set(),modifiers=[],unmapped=[],snapshot=Object.freeze({...base});
 for(const a of allocations){
  if(!a||typeof a.skill!=='string'||seen.has(a.skill))throw Error('duplicate or invalid skill');
  seen.add(a.skill);
  const layer=reviewAllocatedCombatModifiers({scope,skill:a.skill,policy:a.policy,ranks:a.ranks,level:a.level,base:snapshot});
  if(!layer||layer.authoritative!==false)throw Error('unverified allocation');
  for(const mod of layer.modifiers){
   if(ids.has(mod.id)||modifiers.length>=32)throw Error('combined modifier bounds');
   ids.add(mod.id);modifiers.push(mod);
  }
  unmapped.push(...layer.unmapped);
 }
 modifiers.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);unmapped.sort();
 return Object.freeze({kind:'fixture-review',authoritative:false,projected:projectCombatStats({base:snapshot,health,resources,layers:{skill:modifiers}}),modifiers:Object.freeze(modifiers),unmapped:Object.freeze(unmapped)});
}
