// HB6 S37: seven standard successors and a bounded Frostsheaf wall-extension successor. Reedwatch S36 untouched.
import {reinforceHearthsServiceBearing,auditHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession36Services} from './session36-services.mjs';
import {getHearthsSession35BearingSuccessors} from './session35-bearing.mjs';
import {getHearthsSession34BearingSuccessors} from './session34-bearing.mjs';
export function getHearthsSession37BearingPriors(){const ids=["r1:fishing-lodge:enchanted-forest:small:003","r1:harbor-office:snow:small:004","r1:stable:snow:medium:003","r1:harbor-office:enchanted-forest:medium:002","r1:farm-barn:snow:large:002","r1:lighthouse:desert:large:003","r1:fishing-lodge:desert:large:003"];const pool=[...getHearthsSession36Services(),...getHearthsSession35BearingSuccessors().map(s=>s.effective)];return ids.map(id=>{const b=pool.find(b=>b.id===id);if(!b)throw Error('S37 missing prior '+id);return b;});}
export function getHearthsSession37StandardSuccessors(){return getHearthsSession37BearingPriors().map(b=>reinforceHearthsServiceBearing(b));}
export function getHearthsSession37FrostsheafSuccessor(){
 const original=getHearthsSession34BearingSuccessors().find(s=>s.id==='r1:farm-barn:snow:small:004').effective,before=auditHearthsServiceBearing(original),key=p=>p.join(',');
 if(before.unreachable.length||before.beyond5.length!==12||before.groundedRoots!==33)throw Error('Unexpected Frostsheaf prior');
 const map=new Map(original.placements.map(p=>[key(p.at),p])),walk=new Set(original.walkable.map(key)),added=[],piers=[];
 const structural=p=>p?.occupancy?.kind==='full-cell'&&['foundation','wall','partition','support'].includes(p.role);
 for(const [x,z,top] of [[10,23,6],[2,3,8],[2,15,8],[37,10,8],[32,32,10],[37,16,10]]){
  if(walk.has(key([x,1,z]))||!structural(map.get(key([x,5,z])))||!map.get(key([x,top+1,z]))?.roofBacking)throw Error('Unsafe wall extension');
  for(let y=6;y<=top;y++){const at=[x,y,z];if(map.has(key(at))||!structural(map.get(key([x,y-1,z]))))throw Error('Unsafe extension cell');const p={at,role:'support',asset:'live:wood',orientation:'none',occupancy:{kind:'full-cell',bounds:[0,0,0,1,1,1]},groundedPost:true,bearingSuccessor:'HB6-S37-wall-extension'};map.set(key(at),p);added.push(p);}
  piers.push({at:[x,top+1,z],cells:top-5});
 }
 const effective={...original,placements:[...original.placements,...added]},after=auditHearthsServiceBearing(effective);
 if(after.unreachable.length||after.beyond5.length||after.groundedRoots!==39||after.groundedPosts!==after.postCells)throw Error('Frostsheaf extension failed');
 return {id:original.id,original,effective,before,after,piers,quotaDelta:0};
}
export function getHearthsSession37BearingSuccessors(){return [...getHearthsSession37StandardSuccessors(),getHearthsSession37FrostsheafSuccessor()];}
