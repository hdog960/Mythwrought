// Candidate-only observed creature-to-creature decisions. Original sensing,
// fixed-step clock, health, navigation and explicit player authority retained.
import {sense,distanceTo} from '../behavior.mjs';
import {matchesRequiredTime} from './roster-contract.mjs';
import {expansionSupport} from './environment-support.mjs';
import {planBodyVolume,plannedBodiesOverlap} from './body-contract.mjs';
const awake=e=>e&&['idle','active'].includes(e.state)&&e.health>0;
// Provisional conservative wild-prey policy; humanoids and magical bosses
// do not acquire arbitrary livestock targets. No player target is fabricated.
const prey=Object.freeze({
 'dire-hound':['cow','deer','rabbit','chicken','golden-antelope','bison'],
 werewolf:['cow','deer','golden-antelope','bison'],
 'dune-serpent':['jerboa','golden-scarab','rabbit'],
 'giant-scorpion':['jerboa','golden-scarab','rabbit'],
 'rime-widow':['ermine','ptarmigan','rabbit'],
 wyvern:['pika','yak','mountain-goat'],
 'burrowing-horror':['lantern-beetle','crystal-snail','cave-bat'],
 'ceiling-lurker':['lantern-beetle','crystal-snail','cave-bat']
});
const eye=(e)=>[e.position[0],e.position[1]+e.species.body.height*.6,e.position[2]];
const target=e=>({id:e.id,position:e.position,height:e.species.body.height,alive:true});
export function autonomousEncounterCommands(view,catalog,roster,previous=new Map(),manual=new Map(),isProtected=()=>false){
 const out=new Map();
 if(!Array.isArray(roster)||roster.length>32)return out;
 try{
  const q=view.query,rev=view.revision(),active=roster.filter(awake);
  if(active.length>8||new Set(active.map(e=>e.id)).size!==active.length)return out;
  const envs=new Map(),byId=new Map(active.map(e=>[e.id,e])),readyIds=new Set(),protectedIds=new Set();
  for(const e of active){
   if(isProtected(e.id)||e.important)protectedIds.add(e.id);
   if(q.residentAt(e.position)!==true)continue;
   const env=q.environment(e.position),c=catalog.get(e.species.id);envs.set(e.id,env);
   if(env?.hazard===false&&e.species.habitat.biomes.includes(env.biome)&&(!c||matchesRequiredTime(c.requirement,env.dayPhase,env.light<=.3)))readyIds.add(e.id);
  }
  const ready=e=>readyIds.has(e.id);
  const visible=(a,b)=>ready(a)&&ready(b)&&envs.get(a.id).biome===envs.get(b.id).biome&&sense(q,a,{target:target(b)}).visible===true&&q.lineOfSight(eye(a),b.position)===true;
  const ranked=(a,rows)=>rows.map(b=>({b,d:distanceTo(a.position,b.position)})).filter(x=>x.d<=a.species.perception.sight).sort((x,y)=>x.d-y.d||x.b.id.localeCompare(y.b.id));
  const targets=new Map();
  for(const a of active){
   if(manual.has(a.id)){const id=manual.get(a.id)?.targetId;if(byId.has(id))targets.set(a.id,id);continue;}
   const allowed=prey[a.species.id];
   if(!catalog.get(a.species.id)||a.species.classification!=='hostile'||!allowed||!ready(a)||protectedIds.has(a.id))continue;
   const choices=ranked(a,active.filter(b=>b.id!==a.id&&b.species.classification==='passive'&&allowed.includes(b.species.id)&&!b.important&&!protectedIds.has(b.id)&&distanceTo(a.origin,b.position)<=a.species.behavior.territory));
   if(distanceTo(a.origin,a.position)>a.species.behavior.territory)continue;
   const prior=choices.find(x=>x.b.id===previous.get(a.id)?.targetId);
   // Retain a currently visible target across ticks so windup identity
   // is stable; do not chase stale, hidden, dormant or protected prey.
   const candidates=[...(prior?[prior]:[]),...choices.filter(x=>x!==prior)].slice(0,3);
   const chosen=candidates.find(x=>visible(a,x.b));
   if(chosen){targets.set(a.id,chosen.b.id);out.set(a.id,Object.freeze({targetId:chosen.b.id}));}
  }
  for(const a of active){
   if(manual.has(a.id)||!catalog.get(a.species.id)||a.species.classification!=='passive'||!ready(a)||protectedIds.has(a.id))continue;
   // Defensive species retaliate only against a real current pursuer;
   // avoidance species can also fear nearby observed hostile creatures.
   const defensive=a.species.perception.threat==='defend';
   const options=ranked(a,active.filter(b=>b.species.classification==='hostile'&&!protectedIds.has(b.id)&&(!defensive||targets.get(b.id)===a.id))).filter(x=>x.d<5).slice(0,3);
   const chosen=options.find(x=>visible(a,x.b));
   if(chosen)out.set(a.id,Object.freeze({threatId:chosen.b.id}));
  }
  return view.revision()===rev?out:new Map();
 }catch{return new Map();}
}
const airEscapeIds=new Set(['honeybee','faerie','prismwing','aurora-wisp','skyray','cave-bat']);
export function autonomousAirEscape(actor,view,roster,threat){
 if(!airEscapeIds.has(actor.species.id)||!threat||distanceTo(actor.position,threat.position)>=5)return null;
 const p=actor.position,b=actor.species.body,q=view.query,rev=view.revision(),env=q.environment(p);
 if(env?.hazard!==false||!expansionSupport(q,p,b,'air'))return null;
 const peers=roster.filter(other=>other.id!==actor.id&&awake(other)).map(other=>planBodyVolume(other.position,other.species.body));
 const initialDistance=distanceTo(p,threat.position);
 const away=[p[0]-threat.position[0],p[2]-threat.position[2]],n=Math.hypot(...away);
 const dir=n>1e-5?away.map(v=>v/n):[1,0];
 const dirs=[dir,[-dir[1],dir[0]],[dir[1],-dir[0]]];
 const vertical=actor.species.id==='cave-bat'?[-.5,0,.5]:[.5,0,-.5];
 for(const dy of vertical)for(const [dx,dz] of dirs){
  const at=[p[0]+dx*1.25,p[1]+dy,p[2]+dz*1.25];
  if(distanceTo(at,threat.position)<=initialDistance)continue;
  let valid=true;
  for(let i=1;i<=5;i++){
   const next=p.map((v,j)=>v+(at[j]-v)*i/5),plan=planBodyVolume(next,b),e=q.environment(next);
   if(!plan||e?.hazard!==false||e.biome!==env.biome||!expansionSupport(q,next,b,'air')||plan.cells.some(({x,y,z})=>view.materialAt(x,y,z)===undefined)||peers.some(other=>plannedBodiesOverlap(plan,other)!==false)){valid=false;break;}
  }
  if(valid&&view.revision()===rev)return Object.freeze(at);
 }
 return null;
}
