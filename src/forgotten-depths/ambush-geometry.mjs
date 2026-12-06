// FD8 optional side alcove; all new cells ordinary interior, no protected gate or mandatory route changes.
export function ambushFor(q,id){
 if(q.role!=="trap")return null;
 let n=2166136261;for(const c of id+"/"+q.id+"/ambush-v1")n=Math.imul(n^c.charCodeAt(0),16777619);
 if((n>>>0)%3!==0)return null;
 const {x,y,z}=q,door=[];for(let v=2;v<=3;v++)for(let w=1;w<=3;w++)door.push(Object.freeze([x-5,y+w,z+v]));
 return Object.freeze({id:"ambush:"+q.id,roomId:q.id,x,y,z,door:Object.freeze(door),approach:Object.freeze([x-4,y+1,z+3]),center:Object.freeze([x-6.5,y+1,z+2.5])});
}
export function ambushCell(s,x,y,z){
 if(!s)return null;const u=x-s.x,v=z-s.z,w=y-s.y;
 if(u< -8||u> -5||v<1||v>4||w<1||w>4)return null;
 return u===-8||u===-5||v===1||v===4||w===4;
}
