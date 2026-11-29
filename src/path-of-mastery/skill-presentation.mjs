// Read-only PM12 presentation. The compiled tree remains the allocation authority.
import {validateFixtureEffect} from './effect-contracts.mjs';
const icons=Object.freeze({
 attack:'⚔',defense:'⛨',strength:'✊',archery:'➶',sorcery:'✴',constitution:'♥',
 mining:'⛏',woodcutting:'🪓',fishing:'♓',foraging:'❀',hunting:'⌖',excavation:'▧',
 agility:'⚡',survival:'☀',exploration:'✥',tracking:'🐾',climbing:'▲',diving:'≋',
 resonance:'◈','beast-mastery':'♞',restoration:'✚',mysticism:'☾',stealth:'◐',attunement:'✧'
});
export function skillIcon(id){return typeof id==='string'&&id.startsWith('pm:')?icons[id.slice(3)]??'◇':'◇';}
const words=s=>s.replace(/[-_:]/g,' ');
function effectText(raw,rank){
 if(!raw)return 'Effect definition unavailable';
 if(rank===0)return 'Not allocated';
 try{const e=validateFixtureEffect(raw),p=e.payload;
  if(e.kind==='passive'||e.kind==='conditional'){
   const n=rank*p.basisPoints/100,amount=(n>0?'+':'')+String(n)+'%';
   return amount+' '+words(p.stat)+(e.kind==='conditional'?' when '+words(p.condition):'')+' (candidate)';
  }
  if(e.kind==='active')return 'Ability: '+words(p.ability)+' (candidate)';
  if(e.kind==='mastery')return 'Mastery: '+words(p.milestone)+' (candidate)';
  return 'Discovery: '+words(p.discovery)+' (candidate)';
 }catch{return 'Effect definition unavailable';}
}
export function inspectNodePreview(state,key){
 try{
  const {tree,allocation:a,skill}=state??{};
  if(!state.ok||!tree||!a||tree.skill!==skill?.id||a.level!==skill.level||!Number.isSafeInteger(a.spent)||!Number.isSafeInteger(a.remaining)||a.spent<0||a.remaining<0)return null;
  const n=tree.nodes.find(x=>x.id===key);if(!n)return null;
  const budget=a.spent+a.remaining,checked=tree.inspect(a.ranks,skill.level,budget);
  if(checked.spent!==a.spent||checked.remaining!==a.remaining)return null;
  const rank=checked.ranks[key]??0,max=n.costs.length,cost=n.costs[rank]??null;
  const reasons=[];
  if(state.kind==='sealed')reasons.push({kind:'read-only',text:'Progression recovery is read-only'});
  if(rank===max)reasons.push({kind:'max-rank',text:'Maximum rank reached'});
  if(skill.level<n.level)reasons.push({kind:'level',text:'Requires level '+n.level});
  for(const q of n.requires)if((checked.ranks[q.id]??0)<q.rank)reasons.push({kind:'prerequisite',node:q.id,rank:q.rank,text:'Requires '+words(q.id)+' rank '+q.rank});
  for(const x of n.excludes)if(checked.ranks[x])reasons.push({kind:'exclusive',node:x,text:'Exclusive with '+words(x)});
  if(cost!==null&&cost>checked.remaining)reasons.push({kind:'points',text:'Needs '+cost+' points'});
  let projected=null;
  if(reasons.length===0){try{projected=tree.purchase(checked.ranks,key,skill.level,budget);}catch{reasons.push({kind:'unavailable',text:'Allocation not permitted'});}}
  const raw=state.treeDescriptors?.find(e=>e.id===n.effect);
  const status=state.kind==='sealed'?'read-only':rank===max?'mastered':projected?'available':'locked';
  return Object.freeze({id:key,rank,max,cost,status,eligible:!!projected,remaining:checked.remaining,
   projectedRemaining:projected?.remaining??null,currentEffect:effectText(raw,rank),nextEffect:cost===null?null:effectText(raw,rank+1),reasons:Object.freeze(reasons.map(Object.freeze))});
 }catch{return null;}
}
export function summarizeSpecialization(state){
 const a=state?.allocation,t=state?.tree;if(!a||!t)return null;
 const previews=t.nodes.map(n=>inspectNodePreview(state,n.id));if(previews.some(x=>!x))return null;
 const future=t.nodes.filter(n=>n.level>state.skill.level).map(n=>n.level);
 return Object.freeze({allocated:previews.filter(n=>n.rank>0).length,available:previews.filter(n=>n.eligible).length,
  mastered:previews.filter(n=>n.status==='mastered').length,total:previews.length,
  nextLevel:future.length?Math.min(...future):null,spent:a.spent,remaining:a.remaining});
}
