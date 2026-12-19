import {BIOMES} from './provider.mjs';
import {undergroundOverlay25} from './underground-admission-twentyfive.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {deviceTrial23} from './puzzle-devices-twentythree.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {puzzleStep22} from './puzzles-twentytwo.mjs';
const AIR='aw:air',key=(x,y,z)=>[x,y,z].join(','),issued=new WeakMap();
function rotate(u,v,r){for(let i=0;i<r;i++)[u,v]=[-v,u];return [u,v];}
export function undergroundPuzzle27(w,p,{experimental=false,open=false}={}){
 if(experimental!==true||typeof open!=='boolean'||p?.kind!=='entry-trial'||!BIOMES.includes(p.biome))return null;
 let original;try{original=undergroundOverlay25(w,p,{experimental:true});}catch{return null;}
 const b=BIOMES.indexOf(p.biome),trial=deviceTrial23(b),rows=roomCatalog19(b),anchor=p.anchors[1],y0=anchor.y-1,mat=allocation17()[b].ids.at(-1);
 const transform=(v,a=anchor)=>{const [dx,dz]=rotate(v.x,v.z,p.rotation);return Object.freeze({...v,x:a.x+dx,y:y0+v.y,z:a.z+dz});};
 const changes=new Map(original.changes.map(v=>[key(v.x,v.y,v.z),v])),delta=[],put=(v,m)=>{const k=key(v.x,v.y,v.z),old=w.cell(v.x,v.y,v.z);changes.set(k,Object.freeze({x:v.x,y:v.y,z:v.z,old,material:m}));delta.push(Object.freeze({x:v.x,y:v.y,z:v.z,material:m}));};
 const previous=new Map(rows[1].cells.map(v=>[key(v.x,v.y,v.z),v.material]));
 for(const c of trial.cells){if(previous.get(key(c.x,c.y,c.z))===c.material)continue;const q=transform(c),old=original.cell(q.x,q.y,q.z);if(old!==(previous.get(key(c.x,c.y,c.z))??AIR))return null;put(q,c.material);}
 const first=p.anchors[0],distance=Math.abs(anchor.x-first.x)+Math.abs(anchor.z-first.z),extent=Math.max(...rows[0].cells.map(c=>Math.abs(c.z))),gateV=extent+3;
 if(gateV>=distance-Math.max(...rows[1].cells.map(c=>Math.abs(c.z))))return null;
 const gate=[],partition=[];
 const R=p.rotation%2===1?(p.bounds.B-p.bounds.F)/2:(p.bounds.R-p.bounds.L)/2;
 if(!Number.isInteger(R))return null;
 for(let u=-R+1;u<R;u++)for(let y=1;y<p.bounds.maxY-y0;y++){
 const q=transform({x:u,y,z:gateV},first);
 if(original.cell(q.x,q.y,q.z)!==AIR)return null;
 if(u===0&&y<=3){gate.push(q);if(!open)put(q,mat);}else {put(q,mat);partition.push(q);}
 }
 const cell=(x,y,z)=>changes.get(key(x,y,z))?.material??w.cell(x,y,z);
 const devices=trial.devices.map(d=>Object.freeze({...d,approach:transform(d.approach),interaction:transform(d.interaction),cells:Object.freeze(d.cells.map(v=>transform(v)))}));
 const result=Object.freeze({metadata:Object.freeze({...w.metadata,structureExperiment:1}),plan:p,open,cell,changes:Object.freeze([...changes.values()]),delta:Object.freeze(delta),gate:Object.freeze(gate),partition:Object.freeze(partition),devices:Object.freeze(devices)});
 issued.set(result,{w,p,anchor,b});return result;
}
export function undergroundDeviceStep27(view,state,event){
 const q=issued.get(view);if(!q||!view.open||!event||!event.position||!event.hit)return null;
 const d=view.devices.find(v=>v.id===event.device),same=(a,b)=>a.x===b.x&&a.y===b.y&&a.z===b.z;
 if(!d||!same(d.approach,event.position)||!same(d.interaction,event.hit)||event.action!==d.action||view.cell(d.interaction.x,d.interaction.y,d.interaction.z)===AIR)return null;
 const [x,z]=rotate(event.position.x-q.anchor.x,event.position.z-q.anchor.z,(4-q.p.rotation)%4);
 return puzzleStep22(q.b,state,{...event,marker:d.marker,position:{x,y:event.position.y-q.anchor.y+1,z},observedMaterial:view.cell(event.position.x,event.position.y-1,event.position.z)});
}
// Bounded natural level walk component outside envelope, ending at issued cave anchor.
export function caveApproach27(w,p){
 try{undergroundOverlay25(w,p,{experimental:true});}catch{return null;}
 const a=p.route[0],inside=(x,z)=>x>=p.bounds.L&&x<=p.bounds.R&&z>=p.bounds.F&&z<=p.bounds.B;
 const walk=(x,z)=>!inside(x,z)&&w.cell(x,a.y-1,z)!==AIR&&w.cell(x,a.y,z)===AIR&&w.cell(x,a.y+1,z)===AIR;
 const q=[a],seen=new Set([key(a.x,a.y,a.z)]),prev=new Map();let end=a;
 for(let i=0;i<q.length;i++){const v=q[i];if(Math.abs(v.x-a.x)+Math.abs(v.z-a.z)>Math.abs(end.x-a.x)+Math.abs(end.z-a.z))end=v;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=v.x+dx,z=v.z+dz,k=key(x,a.y,z);if(Math.abs(x-a.x)>12||Math.abs(z-a.z)>12||seen.has(k)||!walk(x,z))continue;seen.add(k);const n=Object.freeze({x,y:a.y,z});prev.set(k,v);q.push(n);}}
 const route=[];for(let v=end;v;v=prev.get(key(v.x,v.y,v.z)))route.push(v);return Object.freeze(route);
}