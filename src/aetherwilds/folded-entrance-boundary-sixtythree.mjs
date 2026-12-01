import {sealedOverlay63} from './folded-sealing-sixtythree.mjs';
import {foldedPrimaryLayout57} from './folded-primary-fiftyseven.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
const A='aw:air',F=Object.freeze,K=(x,y,z)=>[x,y,z].join(','),P=v=>K(v.x,v.y,v.z),D=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
function turn(x,z,r){for(let i=0;i<r;i++)[x,z]=[-z,x];return [x,z];}
function volume(w,p,bs,a,x,v,shortcuts,base){
 const cells=new Map(),add=(x,y,z)=>cells.set(K(x,y,z),{x,y,z}),all=[...bs,a,...x,...v],rows=roomCatalog19(1),lay=foldedPrimaryLayout57(p.side),o=p.route[0];
 for(const c of lay.columns){const [dx,dz]=turn(c.x,c.z,p.rotation);for(let dy=0;dy<=c.H;dy++)add(o.x+dx,o.y-1+dy,o.z+dz);}
 for(const q of all){const row=rows.find(r=>r.id===q.edge.to),o=q.anchor,b=q.route.at(-2),fx=o.x-b.x,fz=o.z-b.z,rx=Math.max(...row.cells.map(c=>Math.abs(c.x)))+1,rz=Math.max(...row.cells.map(c=>Math.abs(c.z)))+1,H=Math.max(...row.cells.map(c=>c.y))+1;
 for(let u=-rx;u<=rx;u++)for(let t=-rz;t<=rz;t++)for(let j=0;j<=H;j++)add(o.x+fx*t-fz*u,o.y-1+j,o.z+fz*t+fx*u);}
 for(const c of base.changes)add(c.x,c.y,c.z);
 for(const c of [...p.route,...all.flatMap(q=>q.route),...shortcuts.flatMap(q=>q.route)])for(let j=-1;j<=3;j++)add(c.x,c.y+j,c.z);
 return cells;
}
function faces(cells,read,o){const leaks=new Map(),mouth=new Map();let air=0,faces=0;
 for(const q of cells.values()){if(read(q.x,q.y,q.z)!==A)continue;air++;for(const [dx,dy,dz] of D){const z={x:q.x+dx,y:q.y+dy,z:q.z+dz},k=P(z);if(cells.has(k))continue;faces++;if(read(z.x,z.y,z.z)!==A)continue;
 if(q.x===o.x&&q.z===o.z&&q.y>=o.y&&q.y<=o.y+2)mouth.set(k,z);else leaks.set(k,z);}}
 return {air,faces,leaks,mouth};}

export function entranceBoundary63(w,p,bs,a,x,v,shortcuts,seal,{experimental=false}={}){
 if(experimental!==true)return null;const all=[...bs,a,...x,...v],primary=[0,1,2],open=all.map(q=>q.id),returns=shortcuts.map(q=>q.id),full=sealedOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary,open,returns}),closed=sealedOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true});if(!full||!closed)return null;
 const cells=volume(w,p,bs,a,x,v,shortcuts,full),start=p.route[0],boundary=faces(cells,full.cell,start),queue=[start],seen=new Set([P(start)]);
 for(let i=0;i<queue.length;i++){const c=queue[i];for(const [dx,dy,dz] of D){const q={x:c.x+dx,y:c.y+dy,z:c.z+dz},k=P(q);if(seen.has(k)||!cells.has(k)||closed.cell(q.x,q.y,q.z)!==A)continue;seen.add(k);queue.push(q);}}
 const ports=[...new Map([...boundary.mouth,...boundary.leaks]).values()],attachments=[];let safe=true;
 for(const q of ports){const touches=[];for(const [dx,dy,dz] of D){const c={x:q.x+dx,y:q.y+dy,z:q.z+dz},k=P(c);if(cells.has(k)&&full.cell(c.x,c.y,c.z)===A){const entrySide=seen.has(k)&&closed.cell(c.x,c.y,c.z)===A;touches.push(F({...c,entrySide}));if(!entrySide)safe=false;}}
 if(!touches.length)safe=false;attachments.push(F({port:F({...q}),touches:F(touches)}));}
 return F({safe,ports:ports.length,attachments:F(attachments),entryAir:seen.size,volume:cells.size,nonEntry:attachments.flatMap(q=>q.touches.filter(c=>!c.entrySide)).length});
}
