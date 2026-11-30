import {PEACEFUL_ROLES,RAIDER_ROLES} from './civilization-ten.mjs';
import {peacefulWorkRoute19} from './functionality-nineteen.mjs';
import {occupationRoute20} from './occupation-twenty.mjs';
import {markedTrial20} from './dungeon-function-twenty.mjs';
const same=(a,b)=>!!a&&!!b&&a.x===b.x&&a.y===b.y&&a.z===b.z;
const revision=v=>Number.isSafeInteger(v)&&v>=0&&v<Number.MAX_SAFE_INTEGER;
const occupations=new Map();
// Stateless, local behavior proposals. No actor movement, service execution or combat.
export function occupationPreview21(id,v){
 const role=[...PEACEFUL_ROLES,...RAIDER_ROLES].find(r=>r.id===id);
 if(!role||!v||v.dimension!=='aetherwilds_v1'||v.resident!==true||v.pending!==false||!revision(v.revision)||v.expectedRevision!==v.revision||v.biome!==(role.kind==='peaceful'?'elderwood':'golden-savannah'))return null;
 if(!occupations.has(id)){const o={resident:true,biome:v.biome,targetVisible:true};occupations.set(id,peacefulWorkRoute19(id,o)??occupationRoute20(id,o));}
 const a=occupations.get(id);if(!a||v.building!==a.building)return null;
 const n=a.route.findIndex(p=>same(p,v.position));if(n<0)return null;
 const result=(kind,other={})=>Object.freeze({kind,role:id,building:a.building,expectedRevision:v.revision,...other});
 if(role.kind==='peaceful'&&v.threat===true)return n===0?result('request-owner-refuge'):result('candidate-retreat-step',{destination:a.route[n-1]});
 if(role.kind==='raider'&&v.targetVisible!==true){const direction=v.patrolDirection===-1?-1:1,next=n===0?1:n===a.route.length-1?n-1:n+direction;return result('candidate-patrol-step',{destination:a.route[next],patrolDirection:next>n?1:-1});}
 if(n<a.route.length-1)return result('candidate-workplace-step',{destination:a.route[n+1]});
 if(v.interaction!==role.action)return null;
 return result(role.kind==='peaceful'?'request-owner-workplace-action':'request-owner-raider-intent',{action:role.action});
}
// Distinct regional rune orders over existing physical trial floor markers.
// Only preview progression, no owner receipt/unlock, no persistent store.
const orders=Object.freeze([[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].map(Object.freeze));
export function regionalTrial21(b){
 if(!Number.isInteger(b)||b<0||b>5)return null;
 const room=markedTrial20(b),objectives=orders[b].map(i=>room.objectives[i]);
 return Object.freeze({id:room.id,objectives:Object.freeze(objectives),material:room.markerMaterial});
}
export function regionalTrialPreview21(b,state,event){
 const a=regionalTrial21(b);if(!a||!state||!event||state.room!==a.id||event.room!==a.id||event.dimension!=='aetherwilds_v1'||event.resident!==true||event.pending!==false||!revision(state.revision)||event.expectedRevision!==state.revision||!Number.isInteger(state.index)||state.index<0||state.index>=3)return null;
 const target=a.objectives[state.index];if(event.objective!==target.id||event.observedMaterial!==a.material||!same(event.position,target.position))return null;
 const index=state.index+1;return Object.freeze({kind:index===3?'request-owner-regional-trial-verification':'candidate-regional-trial-progress',room:a.id,index,revision:state.revision+1,expectedRevision:state.revision});
}
