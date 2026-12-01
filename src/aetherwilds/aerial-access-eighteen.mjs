import {aerialOverlay17} from './aerial-placement-seventeen.mjs';
// Walk-only candidate access over the already-issued protected island platform.
// No flight, movement authority or transfer from the surface is implied.
export function aerialAccess18(world,plan,{experimental=false}={}){
 if(experimental!==true||!plan)return null;
 const overlay=aerialOverlay17(world,plan,{experimental:true}),{x,y,z,rx,rz}=plan,key=(u,v)=>u+','+v;
 const safe=(u,v)=>Math.abs(u)<=rx+1&&Math.abs(v)<=rz+1&&overlay.cell(x+u,y,z+v)!=='aw:air'&&overlay.cell(x+u,y+1,z+v)==='aw:air'&&overlay.cell(x+u,y+2,z+v)==='aw:air';
 // Verify both perimeter barrier layers on every edge, including corners.
 for(let u=-rx-2;u<=rx+2;u++)for(let v=-rz-2;v<=rz+2;v++)if(Math.abs(u)===rx+2||Math.abs(v)===rz+2)if(overlay.cell(x+u,y+1,z+v)==='aw:air'||overlay.cell(x+u,y+2,z+v)==='aw:air')return null;
 const start=[0,-rz-1],goal=[0,rz+1];if(!safe(...start)||!safe(...goal)||!safe(0,0))return null;
 function path(from,to){
  const q=[from],parent=new Map([[key(...from),null]]);
  for(let i=0;i<q.length;i++){const [u,v]=q[i];if(u===to[0]&&v===to[1]){const out=[];for(let k=key(u,v);k!==null;k=parent.get(k)){const [a,b]=k.split(',').map(Number);out.push(Object.freeze({x:x+a,y:y+1,z:z+b}));}return out.reverse();}
   for(const [du,dv] of [[1,0],[-1,0],[0,1],[0,-1]]){const uu=u+du,vv=v+dv,k=key(uu,vv);if(!parent.has(k)&&safe(uu,vv)){parent.set(k,key(u,v));q.push([uu,vv]);}}
  }return null;
 }
 const inPath=path(start,[0,0]),outPath=path([0,0],goal);if(!inPath||!outPath)return null;
 return Object.freeze({site:plan.id,route:Object.freeze([...inPath,...outPath.slice(1)]),kind:'bounded-island-walk-witness',requiresHostTransfer:true});
}
