import {soundFromEdit} from '../sound/events.mjs';
// Only host-confirmed observations, never input attempts or world scans.
const colors=Object.freeze({stone:[.65,.65,.69],soil:[.54,.38,.23],wood:[.65,.46,.24],snow:[.9,.96,1],neutral:[.65,.68,.7]});
const at=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e6)&&p[1]>=-210&&p[1]<=257;
const rgb=c=>Array.isArray(c)&&c.length===3&&c.every(v=>Number.isFinite(v)&&v>=0&&v<=1);
export function createParticleObservations({pool,materialForBlock}={}){
 if(typeof pool?.emit!=='function'||typeof pool?.clear!=='function')throw new TypeError('particle pool required');
 let epoch,active=false,elapsed=0,sequence=0;
 function begin({epoch:next,active:enabled,dt}={}){
  if(next===undefined||enabled!==true||!Number.isFinite(dt)||dt<0||dt>.1){active=false;elapsed=0;pool.clear();return false;}
  if(next!==epoch||!active){pool.clear();epoch=next;elapsed=0;sequence=0;}
  active=true;elapsed=Math.min(1,elapsed+dt);return true;
 }
 function edit({epoch:token,id,result,persisted}={}){
  if(!active||token!==epoch||persisted!==true)return 0;
  const e=soundFromEdit({id,result,materialForBlock});
  return e&&['break','place'].includes(e.kind)?pool.emit({id:'edit:'+e.id,kind:e.kind,at:[...e.at],color:colors[e.material],confirmed:true}):0;
 }
 function landing({epoch:token,id,result,player,mode,material='neutral',confirmed}={}){
  if(!active||token!==epoch||confirmed!==true||mode!=='walking'||result?.landed!==true||result?.stepped!==false||player?.onGround!==true||typeof id!=='string')return 0;
  const p=[player.x,player.feet,player.z];if(!at(p))return 0;
  return pool.emit({id:'land:'+id,kind:'landing',at:p,color:colors[material]??colors.neutral,confirmed:true});
 }
 // Host supplies at most 32 currently visible, resident, verified canopy points.
 // One leaf at most per second; no backlog, no random world-coordinate probing.
 function canopy({epoch:token,points,eye}={}){
  if(!active||token!==epoch||elapsed<1||!at(eye)||!Array.isArray(points)||points.length>32)return 0;
  const choices=points.filter(p=>p?.visible===true&&p.resident===true&&p.foliage===true&&at(p.at)&&rgb(p.color)&&Math.hypot(p.at[0]-eye[0],p.at[1]-eye[1],p.at[2]-eye[2])<=18);
  if(!choices.length)return 0;
  elapsed=0;const p=choices[sequence%choices.length];sequence++;
  return pool.emit({id:'leaf:'+sequence,kind:'leaf',at:p.at,color:p.color,confirmed:true});
 }
 return Object.freeze({begin,edit,landing,canopy});
}
