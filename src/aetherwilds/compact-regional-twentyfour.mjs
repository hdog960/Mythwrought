import {roomCatalog19} from './functionality-nineteen.mjs';
import {deviceTrial23} from './puzzle-devices-twentythree.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
const k=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>x+','+z,dirs=[[1,0],[-1,0],[0,1],[0,-1]];
// Planar cactus embedding with separate outer room circulation halls.
// Unique edge IDs distinguish return gates with the same label.
const centers=[[56,56],[0,56],[0,112],[-56,112],[56,112],[56,168],[-56,56],[-56,0],[112,168],[112,224],[-112,0],[-112,-56]];
const sides=[[1,0],[2,3],[1,0],[0,1],[2,3],[1,2],[1,0],[3,2],[0,3],[0,1],[2,3],[1,2],[1,0],[3,2],[0,3]];
const R=22;
export function compactRegional24(b){
 if(!Number.isInteger(b)||b<0||b>5)return null;
 const rooms=roomCatalog19(b);rooms[1]=deviceTrial23(b);
 const graph=dungeonGraph15(b),mat=allocation17()[b].ids.at(-1),cells=new Map(),ports=[],gates=[],reserved=new Set(),paths=new Set();
 const put=(x,y,z,material)=>{const key=k(x,y,z);if(!cells.has(key))cells.set(key,Object.freeze({x,y,z,material}));};
 const index=new Map(rooms.map((r,i)=>[r.id,i])),used=rooms.map(()=>new Set());
 for(let i=0;i<graph.edges.length;i++){const e=graph.edges[i],a=index.get(e.from),c=index.get(e.to),[u,v]=sides[i];if(used[a].has(u)||used[c].has(v))return null;used[a].add(u);used[c].add(v);}
 for(let i=0;i<rooms.length;i++){
 const r=rooms[i],[cx,cz]=centers[i],h=Math.max(...r.cells.map(v=>v.y))+2;
 if(r.cells.some(v=>Math.abs(v.x)>=R-2||Math.abs(v.z)>=R-2))return null;
 for(const v of r.cells)put(cx+v.x,v.y,cz+v.z,v.material);
 const openings=[...used[i]].map(s=>({x:cx+dirs[s][0]*R,z:cz+dirs[s][1]*R}));
 for(let dz=-R;dz<=R;dz++)for(let dx=-R;dx<=R;dx++){
 const x=cx+dx,z=cz+dz;reserved.add(xz(x,z));put(x,0,z,mat);put(x,h,z,mat);
 if(Math.abs(dx)===R||Math.abs(dz)===R)for(let y=1;y<h;y++)if(!openings.some(o=>o.x===x&&o.z===z&&y<=3))put(x,y,z,mat);
 }
 ports.push(Object.freeze({id:r.id,x:cx,z:cz,h,entry:Object.freeze({x:cx+r.entrances[0].x,y:1,z:cz+r.entrances[0].z})}));
 }
 function line(a,b){const p=[a];let [x,z]=a;while(x!==b[0]){x+=Math.sign(b[0]-x);p.push([x,z]);}while(z!==b[1]){z+=Math.sign(b[1]-z);p.push([x,z]);}return p;}
 function route(a,c,d,f){
 const start=[a.x+d[0]*(R+1),a.z+d[1]*(R+1)],end=[c.x+f[0]*(R+1),c.z+f[1]*(R+1)];
 const choices=[line(start,end),line(end,start).reverse()];
 for(const path of choices){if(path.length<5||path.some(([x,z])=>reserved.has(xz(x,z))||paths.has(xz(x,z))||dirs.some(([u,v])=>paths.has(xz(x+u,z+v)))))continue;return path;}return null;
 }
 for(let i=0;i<graph.edges.length;i++){
 const e=graph.edges[i],a=ports[index.get(e.from)],c=ports[index.get(e.to)],[u,v]=sides[i],path=route(a,c,dirs[u],dirs[v]);if(!path)return null;
 for(const [x,z] of path)paths.add(xz(x,z));
 const mid=path[Math.floor(path.length/2)],gateCells=[1,2,3].map(y=>Object.freeze({x:mid[0],y,z:mid[1]}));
 gates.push(Object.freeze({...e,id:e.from+'>'+e.to,cells:Object.freeze(gateCells),path:Object.freeze(path.map(([x,z])=>Object.freeze({x,y:1,z})))}));
 }
 for(const p of gates)for(const {x,z} of p.path){put(x,0,z,mat);put(x,4,z,mat);
 for(const [dx,dz] of dirs){const xx=x+dx,zz=z+dz;if(paths.has(xz(xx,zz))||reserved.has(xz(xx,zz)))continue;put(xx,0,zz,mat);for(let y=1;y<=4;y++)put(xx,y,zz,mat);}}
 return Object.freeze({rooms:Object.freeze(ports),gates:Object.freeze(gates),cells:Object.freeze([...cells.values()]),gateMaterial:mat,requiresOwner:true,devices:Object.freeze(rooms[1].devices.map(d=>Object.freeze({...d,approach:Object.freeze({...d.approach,z:d.approach.z+centers[1][1]}),interaction:Object.freeze({...d.interaction,z:d.interaction.z+centers[1][1]}),cells:Object.freeze(d.cells.map(v=>Object.freeze({...v,z:v.z+centers[1][1]})))})))});
}
export function compactReach24(layout,open,startId){
 if(!layout||!Array.isArray(open)||new Set(open).size!==open.length||open.some(id=>!layout.gates.some(g=>g.id===id)))return null;
 const start=layout.rooms.find(r=>r.id===startId);if(!start)return null;
 const solid=new Set(layout.cells.map(v=>k(v.x,v.y,v.z)));
 for(const g of layout.gates)if(!open.includes(g.id))for(const v of g.cells)solid.add(k(v.x,v.y,v.z));
 const safe=new Set(layout.cells.filter(v=>v.y===0&&!solid.has(k(v.x,1,v.z))&&!solid.has(k(v.x,2,v.z))).map(v=>xz(v.x,v.z)));
 const q=[xz(start.entry.x,start.entry.z)],seen=new Set(q);if(!safe.has(q[0]))return null;
 for(let i=0;i<q.length;i++){const [x,z]=q[i].split(',').map(Number);for(const [dx,dz] of dirs){const n=xz(x+dx,z+dz);if(safe.has(n)&&!seen.has(n)){seen.add(n);q.push(n);}}}
 return Object.freeze(layout.rooms.filter(r=>seen.has(xz(r.entry.x,r.entry.z))).map(r=>r.id));
}