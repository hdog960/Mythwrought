import {aerialOverlay17} from './aerial-placement-seventeen.mjs';
// Arrival geometry only. No crossing request, teleport or live reservation.
export function islandArrival20(w,p,{experimental=false}={}){
 if(experimental!==true||!p)return null;
 const o=aerialOverlay17(w,p,{experimental:true}),positions=[];
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const x=p.x+dx,y=p.y+1,z=p.z+dz;if(o.cell(x,y-1,z)==='aw:air'||o.cell(x,y,z)!=='aw:air'||o.cell(x,y+1,z)!=='aw:air'||o.cell(x,y+2,z)!=='aw:air')return null;positions.push(Object.freeze({x,y,z}));}
 return Object.freeze({kind:'isolated-arrival-geometry',site:p.id,center:positions[4],positions:Object.freeze(positions),requiresHostTransfer:true});
}
