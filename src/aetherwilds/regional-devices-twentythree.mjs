import {sealedRegional23} from './sealed-regional-twentythree.mjs';
import {deviceTrial23,deviceStep23} from './puzzle-devices-twentythree.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
const issued=new WeakMap();
export function regionalDevices23(b){
 const layout=sealedRegional23(b),trial=deviceTrial23(b);if(!layout||!trial)return null;
 const room=layout.rooms.find(r=>r.id===trial.id);if(!room)return null;
 const translate=v=>Object.freeze({...v,x:v.x+room.x,z:v.z+room.z});
 const cells=new Map(layout.cells.map(v=>[key(v.x,v.y,v.z),v]));
 for(const v of trial.additions){const q=translate(v),k=key(q.x,q.y,q.z);if(cells.has(k))return null;cells.set(k,q);}
 const devices=trial.devices.map(d=>Object.freeze({...d,approach:translate(d.approach),interaction:translate(d.interaction),cells:Object.freeze(d.cells.map(translate))}));
 const result=Object.freeze({...layout,cells:Object.freeze([...cells.values()]),devices:Object.freeze(devices),trialRoom:trial.id});
 issued.set(result,{b,room});return result;
}
// Transform only exact local issued layout hit/position observations back to trial-local coordinates.
// No owner state granted; all canonical observation checks still required.
export function regionalDeviceStep23(layout,state,event){
 const q=issued.get(layout);if(!q||!event||!event.hit||!event.position||![event.hit.x,event.hit.y,event.hit.z,event.position.x,event.position.y,event.position.z].every(Number.isSafeInteger))return null;
 const untranslate=v=>({...v,x:v.x-q.room.x,z:v.z-q.room.z});
 return deviceStep23(q.b,state,{...event,position:untranslate(event.position),hit:untranslate(event.hit)});
}
