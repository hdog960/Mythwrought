import {markedTrial20} from './dungeon-function-twenty.mjs';
import {puzzle22,puzzleStep22} from './puzzles-twentytwo.mjs';
import {allocation17} from './materials-seventeen.mjs';
const key=(x,y,z)=>[x,y,z].join(','),dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const actions=['ring','recall','toggle','pulse','rotate','balance'];
// Same-ID room successor, distinct voxel devices beside the original walking markers.
export function deviceTrial23(b){
 const p=puzzle22(b);if(!p)return null;const room=markedTrial20(b),[a,c,d]=allocation17()[b].ids.slice(-3),solid=new Map(room.cells.map(v=>[key(v.x,v.y,v.z),v])),devices=[],additions=[];
 const markerSet=new Set(p.markers.map(m=>key(m.position.x,1,m.position.z)));
 function shape(x,z,i){
 const out=[],put=(dx,y,dz,material)=>out.push({x:x+dx,y,z:z+dz,material});
 // Each device is supported from its base, different geometry and purpose.
 if(b===0){put(0,1,0,a);put(0,2,0,c);put(0,3,0,d);put(0,3,1,d);put(0,3,-1,d);}
 if(b===1){put(0,1,0,a);put(0,2,0,c);put(0,3,0,c);put(0,4,0,d);}
 if(b===2){put(0,1,0,a);put(0,2,0,d);put(0,2,1,c);put(0,1,1,a);}
 if(b===3){put(0,1,0,a);put(0,2,0,c);put(0,3,0,d);put(0,4,0,d);put(0,4,1,d);}
 if(b===4){put(0,1,0,a);put(0,2,0,d);put(0,2,1,d);put(0,3,1,d);put(0,3,0,c);}
 if(b===5){put(0,1,0,a);put(0,2,0,c);put(0,2,-1,d);put(0,2,1,d);put(0,1,-1,a);put(0,1,1,a);}
 return out;
 }
 for(let i=0;i<p.markers.length;i++){
 const m=p.markers[i],v=m.position;let placed=null;
 for(const [dx,dz] of [[1,0],[-1,0]]){const x=v.x+dx,z=v.z+dz,parts=shape(x,z,i);
 if(parts.some(q=>solid.has(key(q.x,q.y,q.z))||!solid.has(key(q.x,0,q.z))||markerSet.has(key(q.x,1,q.z))))continue;
 placed=parts;break;}
 if(!placed)return null;
 for(const q of placed){const v=Object.freeze(q);solid.set(key(v.x,v.y,v.z),v);additions.push(v);}
 devices.push(Object.freeze({id:m.id+':device',marker:m.id,approach:m.position,interaction:Object.freeze({x:placed[0].x,y:2,z:placed[0].z}),action:actions[b],cells:Object.freeze(placed.map(Object.freeze))}));
 }
 return Object.freeze({...room,cells:Object.freeze([...solid.values()]),devices:Object.freeze(devices),additions:Object.freeze(additions)});
}
export function deviceStep23(b,state,event){
 const room=deviceTrial23(b),device=room?.devices.find(d=>d.id===event?.device);
 if(!device||event.marker!==device.marker||event.action!==device.action||!event.hit||event.hit.x!==device.interaction.x||event.hit.y!==device.interaction.y||event.hit.z!==device.interaction.z)return null;
 return puzzleStep22(b,state,event);
}
