import {compactOverlay33} from './compact-spine-thirtythree.mjs';
const AIR='aw:air',key=v=>[v.x,v.y,v.z].join(','),issued=new WeakMap();
const inside=(p,x,z)=>x>=p.bounds.L&&x<=p.bounds.R&&z>=p.bounds.F&&z<=p.bounds.B;
export function reserveCompactApproach33(w,p,{experimental=false,radius=12,minSteps=4}={}){
 if(experimental!==true||!Number.isSafeInteger(radius)||radius<4||radius>12||!Number.isSafeInteger(minSteps)||minSteps<1||minSteps>radius)return null;
 const view=compactOverlay33(w,p,{experimental:true});if(!view)return null;
 const a=p.route[0],walk=v=>!inside(p,v.x,v.z)&&w.cell(v.x,v.y-1,v.z)!==AIR&&w.cell(v.x,v.y,v.z)===AIR&&w.cell(v.x,v.y+1,v.z)===AIR;
 if(!walk(a))return null;
 const queue=[a],seen=new Set([key(a)]),prev=new Map();let far=a;
 for(let i=0;i<queue.length;i++){const v=queue[i];if(Math.abs(v.x-a.x)+Math.abs(v.z-a.z)>Math.abs(far.x-a.x)+Math.abs(far.z-a.z))far=v;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(Math.abs(n.x-a.x)>radius||Math.abs(n.z-a.z)>radius||seen.has(key(n))||!walk(n))continue;seen.add(key(n));prev.set(key(n),v);queue.push(n);}}
 const path=[];for(let v=far;v;v=prev.get(key(v)))path.push(Object.freeze({...v}));if(path.length-1<minSteps)return null;
 // Reserve the support, body, and immediate shoulder cells along the actual route.
 const cells=new Map();for(const v of path)for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=2;dy++){
  const c={x:v.x+dx,y:v.y+dy,z:v.z+dz},k=key(c);if(inside(p,c.x,c.z))continue;
  const material=w.cell(c.x,c.y,c.z);if(view.cell(c.x,c.y,c.z)!==material)return null;
  cells.set(k,Object.freeze({...c,material}));
 }
 const reservation=Object.freeze({planId:p.id,path:Object.freeze(path),cells:Object.freeze([...cells.values()]),radius});issued.set(reservation,{w,p,keys:new Set(cells.keys())});return reservation;
}
export function approachAllows33(w,p,reservation,changes,{experimental=false}={}){
 const q=issued.get(reservation);if(experimental!==true||q?.w!==w||q.p!==p||!Array.isArray(changes)||changes.length>96000)return false;
 for(const c of changes){if(!c||![c.x,c.y,c.z].every(Number.isSafeInteger)||typeof c.material!=='string'||q.keys.has(key(c)))return false;}
 return true;
}
