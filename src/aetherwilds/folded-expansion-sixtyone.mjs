import {foldedPrimaryOverlay57,foldedPrimaryLayout57} from './folded-primary-fiftyseven.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {foldedSevenOverlay60} from './folded-controller-sixty.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {supportedStairRoute54} from './vertical-wing-fiftyfour.mjs';
const AIR='aw:air',freeze=Object.freeze,key=(x,y,z)=>[x,y,z].join(','),col=(x,z)=>x+','+z,issued=new WeakMap(),fail=reason=>({reason,plan:null});
function rotate(x,z,r){for(let i=0;i<r;i++)[x,z]=[-z,x];return [x,z];}
function world(p,u,v,y){const [x,z]=rotate(u,v,p.rotation),a=p.route[0];return {x:a.x+x,y,z:a.z+z};}
// New site, two independent graph branches. Exact room material coordinates,
// only explicit parent wall door overrides, no occupation of primary footprint.
export function diagnoseFoldedExpansion61(w,p,branches,archive,prior,{experimental=false,kind='workshop',maxAttempts=480,mode='side'}={}){
 const base=expansionOverlay61(w,p,branches,archive,prior,{experimental:true,open:prior?.map(v=>v.id)});
 if(experimental!==true||!base||!['workshop','observatory','council'].includes(kind)||!['side','axial','bend'].includes(mode)||!Number.isSafeInteger(maxAttempts)||maxAttempts<1||maxAttempts>480)return fail('boundary');
 const q=foldedPrimaryLayout57(p.side),rows=roomCatalog19(1),parent=kind==='workshop'?archive:kind==='observatory'?prior.find(v=>v.kind==='workshop'):branches[1],target=rows[kind==='workshop'?8:kind==='observatory'?9:7],source=rows[kind==='workshop'?5:kind==='observatory'?8:6],o=parent?.anchor,y=o?.y,mat=allocation17()[1].ids.at(-1),edge=dungeonGraph15(1).edges.find(v=>v.from===source.id&&v.to===target.id);if(!edge||!parent||parent.edge.to!==source.id)return fail('graph');
 const prevRoute=parent.route.at(-2),fx=o.x-prevRoute.x,fz=o.z-prevRoute.z;if(Math.abs(fx)+Math.abs(fz)!==1)return fail('axis');
 let rx=Math.max(...source.cells.map(v=>Math.abs(v.x)))+1,rz=Math.max(...source.cells.map(v=>Math.abs(v.z)))+1,tx=Math.max(...target.cells.map(v=>Math.abs(v.x)))+1,tz=Math.max(...target.cells.map(v=>Math.abs(v.z)))+1,H=Math.max(...target.cells.map(v=>v.y))+1;
 const footprint=new Set(q.columns.map(v=>{const b=world(p,v.x,v.z,y);return col(b.x,b.z);})),approach=new Set(p.approach.map(v=>col(v.x,v.z))),reserved=new Set(p.devices.flatMap(d=>[...d.cells,d.approach,d.interaction].map(v=>col(v.x,v.z)))),ar=w.arrival(),memo=new Map(),reasons={};let attempts=0;
 for(const v of base.changes)footprint.add(col(v.x,v.z));
 function natural(v,lo,hi){
 const k=[v.x,v.z,lo,hi].join(',');if(memo.has(k))return memo.get(k);const X=v.x,Z=v.z,s=w.surface(X,Z);let reason=null;
 if(lo<-209||hi>255)reason='height';else if(footprint.has(col(X,Z))||approach.has(col(X,Z)))reason='prior-volume';else if(s.biome!==p.biome)reason='mixed-biome';else if(s.height<hi+8)reason='cover';else if(w.cell(X,hi+1,Z)===AIR)reason='roof-void';else if(w.cell(X,lo-1,Z)===AIR)reason='floor-void';else if(Math.abs(X-Math.floor(ar.x))<=8&&Math.abs(Z-Math.floor(ar.z))<=8)reason='arrival';
 if(!reason)for(let Y=lo-1;Y<=hi+1;Y++){const m=w.cell(X,Y,Z);if(m!==AIR&&m!==s.stone){reason='protected-material';break;}}
 if(!reason)for(let j=Math.floor((Z-4)/256);j<=Math.floor((Z+4)/256);j++)for(let i=Math.floor((X-5)/256);i<=Math.floor((X+5)/256);i++){const e=w.entrance(i,j);if(e&&X>=e.start-2&&X<=e.end+5&&Z>=e.z-4&&Z<=e.z+4)reason='ramp';}
 if(!reason)for(let j=Math.floor((Z-2)/128);j<=Math.floor((Z+2)/128);j++)for(let i=Math.floor((X-2)/128);i<=Math.floor((X+2)/128);i++)for(const v of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(Math.abs(v.x-X)<=2&&Math.abs(v.z-Z)<=2)reason='deep-route';
 if(!reason&&w.wonderSite(Math.floor(X/192),Math.floor(Z/192)))reason='wonder';memo.set(k,reason);return reason;
 }
 const walk=v=>base.cell(v.x,y-1,v.z)!==AIR&&base.cell(v.x,y,v.z)===AIR&&base.cell(v.x,y+1,v.z)===AIR&&base.cell(v.x,y+2,v.z)===AIR;
 if(mode==='axial')[rx,rz]=[rz,rx];
 const local=(u,v,Y=y)=>mode==='axial'?({x:o.x+fx*u+fz*v,y:Y,z:o.z+fz*u-fx*v}):({x:o.x+fz*u+fx*v,y:Y,z:o.z-fx*u+fz*v}),queue=[{u:0,v:0}],prev=new Map([['0,0',null]]);
 for(let n=0;n<queue.length;n++){const c=queue[n];for(const [du,dv] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=c.u+du,v=c.v+dv,k=col(u,v);if(Math.abs(u)>=rx||Math.abs(v)>=rz||prev.has(k)||!walk(local(u,v)))continue;prev.set(k,c);queue.push({u,v});}}
 const doors=[];
 for(const side of [-1,1])for(let off=-rz+3;off<=rz-3;off++){const start={u:side*(rx-2),v:off};if(!prev.has(col(start.u,start.v)))continue;const door=[],tail=[];let ok=true;
 for(let t=rx-1;t<=rx;t++){const v=local(side*t,off);if(reserved.has(col(v.x,v.z))||base.cell(v.x,y-1,v.z)===AIR||[...branches,archive,...prior].some(b=>b.route.some(q=>q.x===v.x&&q.z===v.z))){ok=false;break;}tail.push(v);for(let dy=0;dy<3;dy++){const c={...v,y:y+dy};if(base.cell(c.x,c.y,c.z)!==AIR)door.push(c);}}
 if(!ok||!door.length)continue;const path=[];for(let v=start;v;v=prev.get(col(v.u,v.v)))path.push(local(v.u,v.v));path.reverse();doors.push({side,off,door,tail,path});}
 for(const bend of mode==='bend'?[12,-12,20,-20,28,-28]:[0])for(const rise of mode==='bend'?[-8,8,0,-16,16]:[0,-8,8,-16,16])for(const gap of mode==='bend'?[12,18]:[6,10,14])for(const d of doors){
 if(attempts>=maxAttempts)return {...fail('budget'),attempts,columns:memo.size,reasons,doors:doors.length};attempts++;
 const level=y+rise,front=rx+gap+Math.abs(rise),center=front+tz,end=center+tz,at=(t,u,Y)=>local(d.side*t,d.off+d.side*(u+(t>=front?bend:0)),Y),room=[],corridor=[],route=[...d.path,...d.tail],changes=new Map();let reason=null;
 outer:for(let t=front;t<=end;t++)for(let u=-tx;u<=tx;u++){const v=at(t,u,level-1);reason=natural(v,level-1,level-1+H);if(reason)break outer;room.push({t,u});}
 if(!reason){const spine=[];let off=0;const turn=rx+4;for(let t=rx+1;t<front;t++){const dy=Math.sign(rise)*Math.min(Math.abs(rise),Math.max(0,t-rx-3));spine.push({t,u:off,Y:y+dy});if(bend&&t===turn){for(let i=1;i<=Math.abs(bend);i++)spine.push({t,u:Math.sign(bend)*i,Y:y+dy});off=bend;}}const centers=new Set(spine.map(s=>col(s.t,s.u)));const volumes=new Map();for(const s of spine){const v=local(d.side*s.t,d.off+d.side*s.u,s.Y);route.push(v);for(const [dt,du] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const t=s.t+dt,u=s.u+du;if(t<=rx||t>=front)continue;const c=local(d.side*t,d.off+d.side*u,s.Y);if(centers.has(col(t,u))&&(dt||du))continue;reason=natural(c,c.y-1,c.y+3);if(reason)break;volumes.set(key(c.x,c.y,c.z),{c,u:dt||du?1:0});}if(reason)break;}corridor.push(...volumes.values());}
 if(reason){reasons[reason]=(reasons[reason]??0)+1;continue;}
 const put=(v,m)=>{const old=w.cell(v.x,v.y,v.z);if(old!==m)changes.set(key(v.x,v.y,v.z),freeze({...v,old,material:m}));};
 const auth=new Map(target.cells.map(c=>[key(c.z,c.y,c.x),c.material])),floor=new Set(target.cells.filter(c=>c.y===0).map(c=>col(c.z,c.x)));
 for(const {t,u} of room)for(let dy=0;dy<=H;dy++){const v=at(t,u,level-1+dy),authored=auth.get(key(t-center,dy,u)),interior=floor.has(col(t-center,u)),entry=u===0&&t<=center&&dy>=1&&dy<=3;put(v,authored??(entry||interior&&dy>0&&dy<H-1?AIR:mat));}
 for(const {c,u} of corridor)for(let dy=-1;dy<=3;dy++)put({...c,y:c.y+dy},u===0&&dy>=0&&dy<3?AIR:mat);
 for(const v of d.door)changes.set(key(v.x,v.y,v.z),freeze({...v,old:w.cell(v.x,v.y,v.z),material:AIR}));
 for(let t=front;t<=center;t++)route.push(at(t,0,level));const gate=freeze([0,1,2].map(dy=>freeze(at(rx+2,0,y+dy)))),read=(x,Y,z)=>changes.get(key(x,Y,z))?.material??base.cell(x,Y,z);
 if(!supportedStairRoute54(read,route)||target.cells.some(c=>{const v=at(center+c.z,c.x,level-1+c.y);return read(v.x,v.y,v.z)!==c.material;})){reasons.route=(reasons.route??0)+1;continue;}
 const combined=new Set(base.changes.map(v=>key(v.x,v.y,v.z)));for(const v of [...changes.values(),...gate])combined.add(key(v.x,v.y,v.z));if(combined.size>96000){reasons.cap=(reasons.cap??0)+1;continue;}
 const plan=freeze({id:parent.id+':expansion61:'+mode+':'+bend+':'+kind+':'+[d.side,d.off,gap,rise].join(':'),kind,edge,parentId:parent.id,anchor:freeze(at(center,0,level)),route:freeze(route.map(freeze)),door:freeze(d.door.map(freeze)),gate,changes:changes.size,rise,authored:target.cells.length});issued.set(plan,{w,p,branches:Object.freeze([...branches]),archive,prior:freeze([...prior]),changes:freeze([...changes.values()]),mat});return {reason:'admitted',plan,attempts,columns:memo.size,reasons,doors:doors.length};
 }
 return {...fail('no-placement'),attempts,columns:memo.size,reasons,doors:doors.length};
}

export function expansionOverlay61(w,p,branches,archive,prior,{experimental=false,primary=[0,1,2],baseOpen=[...branches,archive].map(v=>v.id),open=[]}={}){
 if(experimental!==true||!Array.isArray(prior)||prior.length>3||new Set(prior).size!==prior.length||!Array.isArray(open)||new Set(open).size!==open.length||open.some(id=>!prior.some(q=>q.id===id)))return null;
 const base=foldedSevenOverlay60(w,p,branches,archive,{experimental:true,primary,open:baseOpen});if(!base)return null;
 const edits=new Map(base.changes.map(v=>[key(v.x,v.y,v.z),v])),protectedGates=new Set([...p.gates.flatMap(g=>g.cells),...branches.flatMap(q=>q.gate),...archive.gate].map(v=>key(v.x,v.y,v.z))),seen=new Set(baseOpen);
 for(let i=0;i<prior.length;i++){const q=prior[i],a=issued.get(q);if(!a||a.w!==w||a.p!==p||a.archive!==archive||a.branches.some((v,j)=>v!==branches[j])||a.prior.length!==i||a.prior.some((v,j)=>v!==prior[j]))return null;
 if(open.includes(q.id)&&!seen.has(q.parentId))return null;
 const door=new Set(q.door.map(v=>key(v.x,v.y,v.z)));for(const v of a.changes){const k=key(v.x,v.y,v.z);if(protectedGates.has(k)||edits.has(k)&&!door.has(k))return null;edits.set(k,v);}
 for(const v of q.gate){const k=key(v.x,v.y,v.z);if(protectedGates.has(k))return null;protectedGates.add(k);if(!open.includes(q.id))edits.set(k,freeze({...v,old:w.cell(v.x,v.y,v.z),material:a.mat}));}
 if(open.includes(q.id))seen.add(q.id);
 }
 if(edits.size>96000)return null;return freeze({changes:freeze([...edits.values()]),cell:(x,y,z)=>edits.get(key(x,y,z))?.material??w.cell(x,y,z)});
}
