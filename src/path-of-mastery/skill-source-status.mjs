// Candidate activities: labels and dependency boundaries, not active producer registration.
import {getSkill} from './registry.mjs';
import {reviewCombatModifiers} from './owner-translation.mjs';
const entries=[
 ['attack','COMBAT','Committed player melee damage to natural hostile','fixture'],
 ['defense','COMBAT','Verified defensive mitigation of a genuine hostile attack','missing'],
 ['strength','COMBAT','Committed physical heavy-attack outcome','missing'],
 ['archery','COMBAT','Committed player projectile damage to natural hostile','fixture'],
 ['sorcery','COMBAT','Committed player spell damage to natural hostile','fixture'],
 ['constitution','COMBAT','Verified hostile combat survival or recovery outcome','missing'],
 ['mining','WORLD EDIT','First extraction of a natural mineral','fixture'],
 ['woodcutting','WORLD EDIT','First extraction of a natural tree at canonical anchor','fixture'],
 ['fishing','ACTIVITY OWNER','Successfully caught natural aquatic resource','missing'],
 ['foraging','ACTIVITY OWNER','First valid natural resource collection','missing'],
 ['hunting','MOB / COMBAT','Verified natural quarry harvest, not duplicate defeat XP','missing'],
 ['excavation','WORLD EDIT','First committed natural relic extraction','missing'],
 ['agility','PHYSICS','Verified meaningful traversal outcome, not raw movement ticks','missing'],
 ['survival','ENVIRONMENT','Verified survival challenge outcome','missing'],
 ['exploration','NAVIGATION','First physical observation of generated landmark','fixture'],
 ['tracking','MOB / NAVIGATION','First meaningful verified trail discovery','missing'],
 ['climbing','PHYSICS','Verified supported ascent milestone','missing'],
 ['diving','PHYSICS','Verified underwater exploration milestone','missing'],
 ['resonance','RESONANCE','Committed delivered-power outcome','missing'],
 ['beast-mastery','MOB','First successful natural tame of unique creature lifetime','fixture'],
 ['restoration','COMBAT','Verified effective healing outcome, not overheal','missing'],
 ['mysticism','ACTIVITY OWNER','Completed meaningful supernatural interaction','missing'],
 ['stealth','MOB / PHYSICS','Verified undetected hostile encounter outcome','missing'],
 ['attunement','ACTIVITY OWNER','Verified meaningful magical affinity outcome','missing']
];
const catalog=new Map(entries.map(([key,owner,activity,verifier])=>['pm:'+key,Object.freeze({skill:'pm:'+key,owner,activity,verifier,live:false})]));
export function skillSourceStatus(skill){return getSkill(skill)?catalog.get(skill)??null:null;}
export function skillEffectStatus(descriptors){
 try{
  if(!Array.isArray(descriptors)||descriptors.length<1||descriptors.length>128)return null;
  const v=reviewCombatModifiers({projections:descriptors.map(effect=>({effect,rank:1})),base:{accuracy:0,physicalAttack:0,magicalAttack:0},conditionActive:()=>true});
  return Object.freeze({defined:descriptors.length,reviewMapped:v.modifiers.length,unmapped:v.unmapped.length,live:0});
 }catch{return null;}
}
