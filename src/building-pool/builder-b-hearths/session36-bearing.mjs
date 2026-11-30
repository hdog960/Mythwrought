// HB6 S36 bounded successors; Frostsheaf no-gain trial excluded.
import {reinforceHearthsServiceBearing,auditHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession35Services} from './session35-services.mjs';
import {getHearthsSession34BearingSuccessors} from './session34-bearing.mjs';
import {getHearthsSession33BearingSuccessors} from './session33-bearing.mjs';
export function getHearthsSession36BearingPriors(){const ids=["r1:farm-barn:mountain:small:002","r1:bathhouse:enchanted-forest:small:003","r1:farm-barn:enchanted-forest:medium:002","r1:fishing-lodge:mountain:small:002","r1:farm-barn:desert:large:003","r1:bathhouse:desert:large:003","r1:greenhouse:snow:medium:003"];const pool=[...getHearthsSession35Services(),...getHearthsSession34BearingSuccessors().map(s=>s.effective)];return ids.map(id=>{const b=pool.find(b=>b.id===id);if(!b)throw Error('S36 missing prior '+id);return b;});}
export function getHearthsSession36StandardSuccessors(){return getHearthsSession36BearingPriors().map(b=>reinforceHearthsServiceBearing(b));}
export function getHearthsSession36ReedwatchSuccessor(){
 const original=getHearthsSession33BearingSuccessors().find(s=>s.id==='r1:lighthouse:temperate:small:002').effective,before=auditHearthsServiceBearing(original),key=p=>p.join(',');
 if(before.unreachable.length!==0||before.beyond5.length!==21||before.groundedRoots!==26)throw Error('Unexpected Reedwatch prior');
 const map=new Map(original.placements.map(p=>[key(p.at),p])),walk=new Set(original.walkable.map(key)),added=[],piers=[];
 const structural=p=>p?.occupancy?.kind==='full-cell'&&['foundation','wall','partition','support'].includes(p.role);
 for(const [x,z,top] of [[4,13,6],[23,32,11],[10,27,6],[15,7,11],[27,7,11],[28,5,20],[31,17,20]]){
  if(walk.has(key([x,1,z]))||!structural(map.get(key([x,5,z])))||!map.get(key([x,top+1,z]))?.roofBacking)throw Error('Unsafe wall extension');
  for(let y=6;y<=top;y++){const at=[x,y,z];if(map.has(key(at))||!structural(map.get(key([x,y-1,z]))))throw Error('Unsafe extension cell');const p={at,role:'support',asset:'live:wood',orientation:'none',occupancy:{kind:'full-cell',bounds:[0,0,0,1,1,1]},groundedPost:true,bearingSuccessor:'HB6-S36-wall-extension'};map.set(key(at),p);added.push(p);}
  piers.push({at:[x,top+1,z],cells:top-5});
 }
 const effective={...original,placements:[...original.placements,...added]},after=auditHearthsServiceBearing(effective);
 if(after.unreachable.length||after.beyond5.length||after.groundedRoots!==33||after.groundedPosts!==after.postCells)throw Error('Reedwatch extension failed');
 return {id:original.id,original,effective,before,after,piers,quotaDelta:0};
}
export function getHearthsSession36BearingSuccessors(){return [...getHearthsSession36StandardSuccessors(),getHearthsSession36ReedwatchSuccessor()];}
