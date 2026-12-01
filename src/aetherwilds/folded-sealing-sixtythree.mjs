import {shortcutOverlay63} from './folded-shortcuts-sixtythree.mjs';
import {foldedPrimaryLayout57} from './folded-primary-fiftyseven.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
const A='aw:air',F=Object.freeze,K=(x,y,z)=>[x,y,z].join(','),P=v=>K(v.x,v.y,v.z),D=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],issued=new WeakMap(),same=(a,b)=>a.x===b.x&&a.y===b.y&&a.z===b.z;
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
export function buildSeal63(w,p,bs,a,x,v,shortcuts,{experimental=false}={}){
 if(experimental!==true||!Array.isArray(shortcuts)||shortcuts.length!==4)return null;
 const all=[...bs,a,...x,...v],open=all.map(q=>q.id),returns=shortcuts.map(q=>q.id),base=shortcutOverlay63(w,p,bs,a,x,v,shortcuts,{experimental:true,primary:[0,1,2],open,returns});if(!base)return null;
 const cells=volume(w,p,bs,a,x,v,shortcuts,base),o=p.route[0],before=faces(cells,base.cell,o),mat=allocation17()[1].ids.at(-1),ar=w.arrival(),memo=new Map(),protectedKeys=new Set(p.approach.flatMap(q=>[-1,0,1,2,3].map(d=>K(q.x,q.y+d,q.z)))),reasons={},edits=new Map();
 function column(x,z){const k=x+','+z;if(memo.has(k))return memo.get(k);let reason=null;if(w.surface(x,z).biome!==p.biome)reason='mixed-biome';else if(Math.abs(x-Math.floor(ar.x))<=8&&Math.abs(z-Math.floor(ar.z))<=8)reason='arrival';
 if(!reason)for(let j=Math.floor((z-4)/256);j<=Math.floor((z+4)/256);j++)for(let i=Math.floor((x-5)/256);i<=Math.floor((x+5)/256);i++){const e=w.entrance(i,j);if(e&&x>=e.start-2&&x<=e.end+5&&z>=e.z-4&&z<=e.z+4)reason='ramp';}
 if(!reason)for(let j=Math.floor((z-2)/128);j<=Math.floor((z+2)/128);j++)for(let i=Math.floor((x-2)/128);i<=Math.floor((x+2)/128);i++)for(const q of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(Math.abs(q.x-x)<=2&&Math.abs(q.z-z)<=2)reason='deep-route';
 if(!reason&&w.wonderSite(Math.floor(x/192),Math.floor(z/192)))reason='wonder';memo.set(k,reason);return reason;}
 for(const [k,q] of before.leaks){let why=null;if(before.mouth.has(k)||protectedKeys.has(k))why='approach';else if(q.y<-210||q.y>256)why='height';else if(w.cell(q.x,q.y,q.z)!==A)why='not-natural-air';else if(w.surface(q.x,q.z).height<q.y+8)why='cover';else why=column(q.x,q.z);
 if(why){reasons[why]=(reasons[why]??0)+1;continue;}edits.set(k,F({...q,old:A,material:mat}));}
 if(base.changes.length+edits.size>96000)return null;
 const read=(x,y,z)=>edits.get(K(x,y,z))?.material??base.cell(x,y,z),after=faces(cells,read,o);
 const plan=F({id:p.id+':seal63',before:before.leaks.size,after:after.leaks.size,air:before.air,boundaryFaces:before.faces,mouth:before.mouth.size,afterMouth:after.mouth.size,changes:edits.size,reasons:F({...reasons}),columns:memo.size,volume:cells.size,unresolved:F([...after.leaks.values()].map(F))});
 issued.set(plan,{w,p,bs:F([...bs]),a,x:F([...x]),v:F([...v]),shortcuts:F([...shortcuts]),cells,edits});return plan;
}
function bound(w,p,bs,a,x,v,shortcuts,plan){const q=issued.get(plan);return q&&q.w===w&&q.p===p&&q.a===a&&q.bs.every((z,i)=>z===bs[i])&&q.x.every((z,i)=>z===x[i])&&q.v.every((z,i)=>z===v[i])&&q.shortcuts.length===shortcuts.length&&q.shortcuts.every((z,i)=>z===shortcuts[i])?q:null;}
export function sealedOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental=false,primary=[],open=[],returns=[]}={}){
 const q=bound(w,p,bs,a,x,v,shortcuts,seal);if(experimental!==true||!q)return null;const base=shortcutOverlay63(w,p,bs,a,x,v,shortcuts,{experimental:true,primary,open,returns});if(!base)return null;
 if(base.changes.some(c=>q.edits.has(P(c)))||base.changes.length+q.edits.size>96000)return null;
 return F({changes:F([...base.changes,...q.edits.values()]),cell:(x,y,z)=>q.edits.get(K(x,y,z))?.material??base.cell(x,y,z)});
}
// Air connectivity is conservative: even an unsupported or too-small path is
// counted as a potential bypass. Only a negative flood proves isolation here.
export function auditFoldedStage63(w,p,bs,a,x,v,shortcuts,seal,{experimental=false,primary=[],open=[],returns=[]}={}){
 const q=bound(w,p,bs,a,x,v,shortcuts,seal);if(experimental!==true||!q)return null;const view=sealedOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary,open,returns});if(!view)return null;
 const start=p.route[0],queue=[start],seen=new Set([P(start)]),all=[...bs,a,...x,...v];for(let i=0;i<queue.length;i++){const c=queue[i];for(const [dx,dy,dz] of D){const z={x:c.x+dx,y:c.y+dy,z:c.z+dz},k=P(z);if(seen.has(k)||!q.cells.has(k)||view.cell(z.x,z.y,z.z)!==A)continue;seen.add(k);queue.push(z);}}
 const rooms=[...p.anchors.map((q,i)=>({id:p.roomIds[i],anchor:q})),...all.map(q=>({id:q.edge.to,anchor:q.anchor}))],expected=new Set([...p.roomIds.slice(0,primary.length+1),...all.filter(q=>open.includes(q.id)).map(q=>q.edge.to)]),actual=rooms.filter(q=>seen.has(P(q.anchor))).map(q=>q.id);
 const b=faces(q.cells,view.cell,start);return F({reachable:F(actual),expected:F([...expected]),extra:F(actual.filter(id=>!expected.has(id))),missing:F([...expected].filter(id=>!actual.includes(id))),flood:seen.size,air:b.air,faces:b.faces,external:b.leaks.size,mouth:b.mouth.size});
}
