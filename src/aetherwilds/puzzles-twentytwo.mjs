import {markedTrial20} from './dungeon-function-twenty.mjs';
const same=(a,b)=>!!a&&!!b&&a.x===b.x&&a.y===b.y&&a.z===b.z;
const kinds=Object.freeze(['wind-bells','root-memory','spore-relays','shadow-timing','prism-alignment','sun-counterweights']);
const goals=Object.freeze([[2,0,1],[1,2,0],[1,0,1],[0,1,2],[2,1,2],[2,2,2]].map(Object.freeze));
const freeze=Object.freeze;
export function puzzle22(b){
 if(!Number.isInteger(b)||b<0||b>5)return null;
 const r=markedTrial20(b);
 return freeze({room:r.id,kind:kinds[b],markers:r.objectives,material:r.markerMaterial,goal:goals[b]});
}
export function puzzleStart22(b,revision){
 const p=puzzle22(b);if(!p||!Number.isSafeInteger(revision)||revision<0||revision===Number.MAX_SAFE_INTEGER)return null;
 return freeze({room:p.room,kind:p.kind,revision,values:freeze([0,0,0]),progress:0,lastTick:null,complete:false});
}
// Six local deterministic mechanisms. Owner observation supplies time, marker and item evidence;
// the preview never consumes an item, moves an actor, changes world state or grants a reward.
export function puzzleStep22(b,state,e){
 const p=puzzle22(b);if(!p||!state||!e||state.room!==p.room||state.kind!==p.kind||state.complete!==false||!Number.isSafeInteger(state.revision)||state.revision<0||state.revision===Number.MAX_SAFE_INTEGER||e.expectedRevision!==state.revision||e.dimension!=='aetherwilds_v1'||e.room!==p.room||e.resident!==true||e.pending!==false||!Array.isArray(state.values)||state.values.length!==3||!state.values.every(v=>Number.isInteger(v)&&v>=0&&v<=2)||!Number.isInteger(state.progress)||state.progress<0||state.progress>2)return null;
 const i=p.markers.findIndex(m=>m.id===e.marker&&same(m.position,e.position));if(i<0||e.observedMaterial!==p.material)return null;
 let values=[...state.values],progress=state.progress,lastTick=state.lastTick,complete=false;
 switch(b){
 case 0: // Bell melody: order of pitches, with reset on wrong pitch.
  if(e.action!=='ring')return null;progress=i===p.goal[progress]?progress+1:0;complete=progress===3;break;
 case 1: // Memory: observed pattern must match the original revealed cue.
  if(e.action!=='recall'||e.cueObserved!==true)return null;progress=i===p.goal[progress]?progress+1:0;complete=progress===3;break;
 case 2: // Coupled relay toggles: one switch affects its neighbor.
  if(e.action!=='toggle'||values.some(v=>v>1))return null;values[i]=1-values[i];values[(i+1)%3]=1-values[(i+1)%3];complete=values.every((v,n)=>v===p.goal[n]);break;
 case 3: // Timed sequence, bounded owner tick interval, no wall-clock authority.
  if(e.action!=='pulse'||!Number.isSafeInteger(e.tick)||e.tick<0||lastTick!==null&&(!Number.isSafeInteger(lastTick)||e.tick<=lastTick))return null;
  progress=i===p.goal[progress]&&(lastTick===null||e.tick-lastTick<=4)?progress+1:0;lastTick=e.tick;complete=progress===3;break;
 case 4: // Independently rotatable three-position mirrors.
  if(e.action!=='rotate')return null;values[i]=(values[i]+1)%3;complete=values.every((v,n)=>v===p.goal[n]);break;
 case 5: // Counterweight preview with exact observed weight and bounded capacity.
  if(e.action!=='balance'||e.weightObserved!==true||e.weight!==1||values[i]>=2)return null;values[i]++;complete=values.every((v,n)=>v===p.goal[n]);break;
 }
 return freeze({kind:p.kind,room:p.room,revision:state.revision+1,expectedRevision:state.revision,values:freeze(values),progress,lastTick,complete,result:complete?'request-owner-puzzle-verification':'candidate-puzzle-progress'});
}