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
