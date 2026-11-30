// AU6: original live creature renderer fed ONLY from a canonical committed roster.
// A real owner must attest the current committed revision AND retired writers.
// No AI pose, projectile, expansion/dungeon model admission or legacy fallback.
import {createCanonicalRosterReadView} from './canonical-roster-read-view.mjs';
import {createLiveMobRenderer} from '../mobs/live-render.mjs';
import {getSpecies} from '../mobs/species.mjs';
const empty=()=>({draws:0,actors:0,bytes:0});
const point=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
export function createCanonicalRosterRenderer({gl,world,terrain,scope,actorId,verifyRetiredWriters,verifyCommittedRevision}={}){
 if(typeof verifyCommittedRevision!=='function')throw Error('Missing render revision owner');
 const reader=createCanonicalRosterReadView({world,terrain,scope,actorId,verifyRetiredWriters});
 const renderer=createLiveMobRenderer(gl);
 let retired=false,busy=false,staged=null;
 function retire(){if(retired)return;retired=true;staged=null;reader.retire();renderer.dispose();}
 function current(){if(retired)return false;try{if(reader.isCurrent()===true&&!gl.isContextLost())return true;}catch{}retire();return false;}
 function matches(view){
  try{return current()&&terrain.revision()===view.worldRevision&&verifyCommittedRevision(Object.freeze({scope:view.scope,actorId,revision:view.revision,worldRevision:view.worldRevision,checksum:view.checksum}))===true&&current()&&terrain.revision()===view.worldRevision;}catch{return false;}
 }
 async function refresh(){
  if(busy||!current())return false;busy=true;staged=null;
  try{
   const view=await reader.read();
   if(!view||!matches(view))return false;
   const entities=[];
   for(const e of view.entities){
    if(e.state==='dormant'||e.state==='removed')continue;
    const species=getSpecies(e.species);
    if(!species||e.encounter||!point(e.position)||!point(e.velocity)||!Number.isFinite(e.yaw)||!['idle','active','downed'].includes(e.state))return false;
    // Original renderer computes motion from committed velocities. No invented
    // visual attack state, projectile or private behavior state is published.
    entities.push(Object.freeze({id:e.id,species,position:e.position,velocity:e.velocity,yaw:e.yaw,state:e.state,juvenile:e.juvenile}));
   }
   if(!matches(view))return false;
   staged=Object.freeze({view,entities:Object.freeze(entities)});return true;
  }catch{return false;}finally{busy=false;}
 }
 function render(camera){
  if(!current()||busy||!staged)return empty();
  if(!matches(staged.view)){staged=null;return empty();}
  try{return renderer.render(staged.entities,camera);}catch(error){retire();throw error;}
 }
 return Object.freeze({refresh,render,dispose:retire,stats:()=>renderer.stats(),isCurrent:current});
}
