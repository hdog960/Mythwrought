// PM13: non-persistent feedback and statistics from verified, monotonic snapshots.
import {SKILLS,SKILL_CATEGORIES} from './registry.mjs';
import {experienceProgress} from './experience.mjs';
import {deriveMasterySummary} from './mastery-summary.mjs';
const defaults=Object.freeze({xp:true,levels:true,milestones:true});
const empty=Object.freeze([]);
function snapshot(state){
 if(!state?.ok||!['empty','ready','sealed'].includes(state.kind)||!Number.isSafeInteger(state.revision)||state.revision<0||!Array.isArray(state.skills)||state.skills.length!==SKILLS.length)return null;
 try{
  const byId=new Map(state.skills.map(s=>[s.id,s]));if(byId.size!==SKILLS.length)return null;
  const xp={},entries=SKILLS.map(s=>{const raw=byId.get(s.id),p=experienceProgress(raw?.xp);if(p.level!==raw.level)throw Error('Inconsistent progress');xp[s.id]=p.xp;return Object.freeze({id:s.id,name:s.name,category:s.category,xp:p.xp,level:p.level});});
  const summary=deriveMasterySummary({kind:state.kind,progress:{revision:state.revision,xp}});
  if(!summary||state.kind==='empty'&&(state.revision!==0||summary.totalXp!==0))return null;
  return {kind:state.kind,revision:state.revision,entries,summary};
 }catch{return null;}
}
const delta=(a,b)=>b.entries.map((s,i)=>{const old=a.entries[i],milestones=b.summary.entries[i].milestones.filter(l=>!a.summary.entries[i].milestones.includes(l));return Object.freeze({id:s.id,name:s.name,category:s.category,xp:s.xp-old.xp,levels:s.level-old.level,milestones:Object.freeze(milestones)});});
function totals(a,b){
 const rows=delta(a,b),categories=SKILL_CATEGORIES.map(category=>{const entries=rows.filter(s=>s.category===category);return Object.freeze({category,xp:entries.reduce((n,s)=>n+s.xp,0),levels:entries.reduce((n,s)=>n+s.levels,0)});});
 return Object.freeze({xp:rows.reduce((n,s)=>n+s.xp,0),levels:rows.reduce((n,s)=>n+s.levels,0),milestones:rows.reduce((n,s)=>n+s.milestones.length,0),skills:Object.freeze(rows),categories:Object.freeze(categories)});
}
export function createProgressionSession(){
 let baseline=null,prior=null,preferences=defaults;
 function reset(){baseline=null;prior=null;}
 function observe(state){
  const next=snapshot(state);
  if(!next||next.kind==='sealed'){reset();return Object.freeze({kind:next?'read-only':'unavailable',notices:empty,changes:empty,totals:null});}
  if(!prior||next.revision<prior.revision||next.entries.some((s,i)=>s.xp<prior.entries[i].xp||next.revision===prior.revision&&s.xp!==prior.entries[i].xp)||next.kind==='empty'&&prior.kind!=='empty'){
   baseline=next;prior=next;return Object.freeze({kind:'baseline',notices:empty,changes:empty,totals:totals(next,next)});
  }
  const changes=next.revision>prior.revision?delta(prior,next).filter(s=>s.xp>0):[];
  prior=next;const notices=[];
  for(const c of changes){
   const pieces=[];
   if(preferences.xp)pieces.push('+'+c.xp.toLocaleString()+' XP');
   if(preferences.levels&&c.levels)pieces.push('+'+c.levels+' levels');
   if(preferences.milestones&&c.milestones.length)pieces.push('Mastery '+c.milestones.join(', '));
   if(pieces.length)notices.push(c.name+' · '+pieces.join(' · '));
  }
  const shown=notices.slice(0,3);if(notices.length>3)shown.push('+'+(notices.length-3)+' more skills');
  return Object.freeze({kind:'ready',changes:Object.freeze(changes),notices:Object.freeze(shown),totals:totals(baseline,next)});
 }
 return Object.freeze({observe,reset,preferences:()=>preferences,setPreference(key,value){if(!Object.hasOwn(defaults,key)||typeof value!=='boolean')return false;preferences=Object.freeze({...preferences,[key]:value});return true;}});
}
