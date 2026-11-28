// FD8 raised structural pit; ordinary editable interior, no live movement or damage authority.
export function pitFor(room,id){
 if(room.role!=="trap")return null;let hash=2166136261;for(const c of `${id}/${room.id}/pit-v1`)hash=Math.imul(hash^c.charCodeAt(0),16777619);if((hash>>>0)%3!==0)return null;
 const [x,y,z]=[room.x,room.y,room.z],bridge=[];
 for(let u=4;u<=7;u++)for(let v=5;v<=6;v++)bridge.push(Object.freeze([x+u,y+3,z+v]));
 return Object.freeze({id:`pit:${room.id}`,roomId:room.id,x,y,z,bridge:Object.freeze(bridge),drop:3});
}

export function pitCell(p,x,y,z){
 if(!p)return null;const u=x-p.x,v=z-p.z,w=y-p.y;
 if(u<1||u>8||v<3||v>8||w<1||w>8)return null;
 if(u<=2)return (v===5||v===6)&&w<=u;
 if(u===3||u===8||v===3||v===8)return w<=3;
 if(v===7)return w<=Math.min(3,u-3);
 return false;
}

export function breakawayFor(room,id){
 if(room.role!=="trap"||pitFor(room,id))return null;
 let n=2166136261;for(const c of id+"/"+room.id+"/walkway-v1")n=Math.imul(n^c.charCodeAt(0),16777619);
 if((n>>>0)%2!==0)return null;
 const {x,y,z}=room,deck=[];for(let u=4;u<=6;u++)for(let v=-6;v<=-5;v++)deck.push(Object.freeze([x+u,y+2,z+v]));
 return Object.freeze({id:`walkway:${room.id}`,roomId:room.id,x,y,z,deck:Object.freeze(deck)});
}

export function breakawayCell(p,x,y,z){
 if(!p)return null;const u=x-p.x,v=z-p.z,w=y-p.y;
 if(u<1||u>8||v< -7||v> -4||w<1||w>6)return null;
 if(v===-7||v===-4)return false;
 return u===1||u===8?w===1:u>=2&&u<=7?w<=2&&(u===2||u===3||u===7||w===2):false;
}

export function breakawayIntent(spec,obs,read,revision){
 if(!spec||!obs||obs.id!==spec.id||!Number.isSafeInteger(obs.tick)||obs.tick<0||typeof obs.revision!=="string"||!obs.revision||revision()!==obs.revision||!Array.isArray(obs.body)||obs.body.length!==6||!obs.body.every(Number.isFinite)||obs.body.slice(0,3).some((n,i)=>n>=obs.body[i+3]))return null;
 const feet=obs.body[1],touch=spec.deck.some(([x,y,z])=>Math.abs(feet-y-1)<.08&&obs.body[0]<x+1&&obs.body[3]>x&&obs.body[2]<z+1&&obs.body[5]>z);
 if(!touch||spec.deck.some(p=>read(...p)!=="generated-deck")||revision()!==obs.revision)return null;
 // Proposal for atomic removal of generated deck only; no player edits or forced movement.
 return Object.freeze({id:spec.id,revision:obs.revision,tick:obs.tick,remove:spec.deck});
}
