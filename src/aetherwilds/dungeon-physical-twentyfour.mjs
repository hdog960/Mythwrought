import {compactRegional24} from './compact-regional-twentyfour.mjs';
const k=(x,y,z)=>[x,y,z].join(','),AIR='aw:air';
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const issued=new WeakMap();
// Local collision reader; supplied gate set is a preview, not canonical unlock authority.
export function dungeonBody24(b,open=[]){
 const layout=compactRegional24(b);if(!layout||!Array.isArray(open)||new Set(open).size!==open.length||open.some(id=>!layout.gates.some(g=>g.id===id)))return null;
 const solid=new Map(layout.cells.map(v=>[k(v.x,v.y,v.z),v.material]));
 for(const g of layout.gates)if(!open.includes(g.id))for(const v of g.cells)solid.set(k(v.x,v.y,v.z),layout.gateMaterial);
 const cell=(x,y,z)=>solid.get(k(x,y,z))??AIR;
 const view=Object.freeze({layout,cell});issued.set(view,solid);return view;
}
// Axis-aligned body; conservative contact tolerance, no live physics engine claim.
export function bodyClear24(view,x,y,z,{width=.6,height=1.8}={}){
 if(!issued.has(view)||![x,y,z,width,height].every(Number.isFinite)||width<=0||width>1||height<=0||height>3)return false;
 const eps=1e-8;
 for(let zz=Math.floor(z-width/2+eps);zz<=Math.floor(z+width/2-eps);zz++)for(let yy=Math.floor(y+eps);yy<=Math.floor(y+height-eps);yy++)for(let xx=Math.floor(x-width/2+eps);xx<=Math.floor(x+width/2-eps);xx++)if(view.cell(xx,yy,zz)!==AIR)return false;
 return true;
}
export function sweptBody24(view,a,b,shape){
 if(!a||!b||![a.x,a.y,a.z,b.x,b.y,b.z].every(Number.isFinite))return false;
 const d=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);if(d>8)return false;
 const n=Math.max(1,Math.ceil(d/.05));for(let i=0;i<=n;i++){const t=i/n;if(!bodyClear24(view,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t,shape))return false;}return true;
}
// Exact local voxel-ray traversal, first solid hit, capped length. No owner proof.
export function rayDevice24(view,origin,target,maxDistance=4){
 if(!issued.has(view)||!origin||!target||![origin.x,origin.y,origin.z,target.x,target.y,target.z,maxDistance].every(Number.isFinite)||maxDistance<=0||maxDistance>6)return null;
 const o=[origin.x,origin.y,origin.z],delta=[target.x-origin.x,target.y-origin.y,target.z-origin.z],len=Math.hypot(...delta);if(len===0||len>maxDistance)return null;
 const d=delta.map(v=>v/len),v=o.map(Math.floor),step=d.map(Math.sign),t=d.map((q,i)=>q===0?Infinity:((step[i]>0?v[i]+1:v[i])-o[i])/q),dt=d.map(q=>q===0?Infinity:Math.abs(1/q));
 let dist=0;for(let n=0;n<64&&dist<=len+1e-8;n++){const m=view.cell(...v);if(m!==AIR)return Object.freeze({x:v[0],y:v[1],z:v[2],material:m,distance:dist});const axis=t.indexOf(Math.min(...t));dist=t[axis];v[axis]+=step[axis];t[axis]+=dt[axis];}return null;
}
export function deviceFaces24(view,id){
 if(!issued.has(view))return null;const d=view.layout.devices.find(v=>v.id===id);if(!d)return null;
 const faces=[];for(const c of d.cells)for(let f=0;f<6;f++){const [dx,dy,dz]=dirs[f];if(view.cell(c.x+dx,c.y+dy,c.z+dz)===AIR)faces.push(Object.freeze({x:c.x,y:c.y,z:c.z,face:f,material:view.cell(c.x,c.y,c.z)}));}
 return Object.freeze(faces);
}
