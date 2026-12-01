import {foldedPrimaryOverlay57,foldedPrimaryLayout57} from './folded-primary-fiftyseven.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {foldedCombined59} from './folded-branch-staging-fiftynine.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {supportedStairRoute54} from './vertical-wing-fiftyfour.mjs';
const AIR='aw:air',freeze=Object.freeze,key=(x,y,z)=>[x,y,z].join(','),col=(x,z)=>x+','+z,issued=new WeakMap(),fail=reason=>({reason,plan:null});
function rotate(x,z,r){for(let i=0;i<r;i++)[x,z]=[-z,x];return [x,z];}
function world(p,u,v,y){const [x,z]=rotate(u,v,p.rotation),a=p.route[0];return {x:a.x+x,y,z:a.z+z};}
// New site, two independent graph branches. Exact room material coordinates,
// only explicit parent wall door overrides, no occupation of primary footprint.
export function diagnoseFoldedDescendant60(w,p,branches,{experimental=false,kind='archive',maxAttempts=240}={}){
 const base=foldedCombined59(w,p,branches,{experimental:true,open:branches?.map(v=>v.id)});
 if(experimental!==true||!base||!['archive','council'].includes(kind)||!Number.isSafeInteger(maxAttempts)||maxAttempts<1||maxAttempts>480)return fail('boundary');
 const q=foldedPrimaryLayout57(p.side),rows=roomCatalog19(1),parent=branches[kind==='archive'?0:1],target=rows[kind==='archive'?5:7],source=rows[kind==='archive'?4:6],o=parent.anchor,y=o.y,mat=allocation17()[1].ids.at(-1),edge=dungeonGraph15(1).edges.find(v=>v.from===source.id&&v.to===target.id);if(!edge||parent.edge.to!==source.id)return fail('graph');
 const prevRoute=parent.route.at(-2),fx=o.x-prevRoute.x,fz=o.z-prevRoute.z;if(Math.abs(fx)+Math.abs(fz)!==1)return fail('axis');
 const rx=Math.max(...source.cells.map(v=>Math.abs(v.x)))+1,rz=Math.max(...source.cells.map(v=>Math.abs(v.z)))+1,tx=Math.max(...target.cells.map(v=>Math.abs(v.x)))+1,tz=Math.max(...target.cells.map(v=>Math.abs(v.z)))+1,H=Math.max(...target.cells.map(v=>v.y))+1;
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
 const local=(u,v,Y=y)=>({x:o.x+fz*u+fx*v,y:Y,z:o.z-fx*u+fz*v}),queue=[{u:0,v:0}],prev=new Map([['0,0',null]]);
 for(let n=0;n<queue.length;n++){const c=queue[n];for(const [du,dv] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=c.u+du,v=c.v+dv,k=col(u,v);if(Math.abs(u)>=rx||Math.abs(v)>=rz||prev.has(k)||!walk(local(u,v)))continue;prev.set(k,c);queue.push({u,v});}}
 const doors=[];
 for(const side of [-1,1])for(let off=-rz+3;off<=rz-3;off++){const start={u:side*(rx-2),v:off};if(!prev.has(col(start.u,start.v)))continue;const door=[],tail=[];let ok=true;
 for(let t=rx-1;t<=rx;t++){const v=local(side*t,off);if(reserved.has(col(v.x,v.z))||base.cell(v.x,y-1,v.z)===AIR||branches.some(b=>b.route.some(q=>q.x===v.x&&q.z===v.z))){ok=false;break;}tail.push(v);for(let dy=0;dy<3;dy++){const c={...v,y:y+dy};if(base.cell(c.x,c.y,c.z)!==AIR)door.push(c);}}
 if(!ok||!door.length)continue;const path=[];for(let v=start;v;v=prev.get(col(v.u,v.v)))path.push(local(v.u,v.v));path.reverse();doors.push({side,off,door,tail,path});}
 for(const rise of [0,-8,8,-16,16])for(const gap of [6,10,14])for(const d of doors){
 if(attempts>=maxAttempts)return {...fail('budget'),attempts,columns:memo.size,reasons,doors:doors.length};attempts++;
 const level=y+rise,front=rx+gap+Math.abs(rise),center=front+tz,end=center+tz,at=(t,u,Y)=>local(d.side*t,d.off+d.side*u,Y),room=[],corridor=[],route=[...d.path,...d.tail],changes=new Map();let reason=null;
 outer:for(let t=front;t<=end;t++)for(let u=-tx;u<=tx;u++){const v=at(t,u,level-1);reason=natural(v,level-1,level-1+H);if(reason)break outer;room.push({t,u});}
 if(!reason)for(let t=rx+1;t<front;t++){const dy=Math.sign(rise)*Math.min(Math.abs(rise),Math.max(0,t-rx-3)),v=at(t,0,y+dy);for(const u of [-1,0,1]){const c=at(t,u,v.y);reason=natural(c,c.y-1,c.y+3);if(reason)break;corridor.push({c,u});}if(reason)break;route.push(v);}
 if(reason){reasons[reason]=(reasons[reason]??0)+1;continue;}
 const put=(v,m)=>{const old=w.cell(v.x,v.y,v.z);if(old!==m)changes.set(key(v.x,v.y,v.z),freeze({...v,old,material:m}));};
 const auth=new Map(target.cells.map(c=>[key(c.z,c.y,c.x),c.material])),floor=new Set(target.cells.filter(c=>c.y===0).map(c=>col(c.z,c.x)));
 for(const {t,u} of room)for(let dy=0;dy<=H;dy++){const v=at(t,u,level-1+dy),authored=auth.get(key(t-center,dy,u)),interior=floor.has(col(t-center,u)),entry=u===0&&t<=center&&dy>=1&&dy<=3;put(v,authored??(entry||interior&&dy>0&&dy<H-1?AIR:mat));}
 for(const {c,u} of corridor)for(let dy=-1;dy<=3;dy++)put({...c,y:c.y+dy},u===0&&dy>=0&&dy<3?AIR:mat);
 for(const v of d.door)changes.set(key(v.x,v.y,v.z),freeze({...v,old:w.cell(v.x,v.y,v.z),material:AIR}));
 for(let t=front;t<=center;t++)route.push(at(t,0,level));const gate=freeze([0,1,2].map(dy=>freeze(at(rx+2,0,y+dy)))),read=(x,Y,z)=>changes.get(key(x,Y,z))?.material??base.cell(x,Y,z);
 if(!supportedStairRoute54(read,route)||target.cells.some(c=>{const v=at(center+c.z,c.x,level-1+c.y);return read(v.x,v.y,v.z)!==c.material;})){reasons.route=(reasons.route??0)+1;continue;}
 const combined=new Set(base.changes.map(v=>key(v.x,v.y,v.z)));for(const v of [...changes.values(),...gate])combined.add(key(v.x,v.y,v.z));if(combined.size>96000){reasons.cap=(reasons.cap??0)+1;continue;}
 const plan=freeze({id:parent.id+':descendant60:'+kind+':'+[d.side,d.off,gap,rise].join(':'),kind,edge,parentId:parent.id,anchor:freeze(at(center,0,level)),route:freeze(route.map(freeze)),door:freeze(d.door.map(freeze)),gate,changes:changes.size,rise,authored:target.cells.length});issued.set(plan,{w,p,branches:Object.freeze([...branches]),changes:freeze([...changes.values()]),mat});return {reason:'admitted',plan,attempts,columns:memo.size,reasons,doors:doors.length};
 }
 return {...fail('no-placement'),attempts,columns:memo.size,reasons,doors:doors.length};
}
export function foldedDescendantOverlay60(w,p,branches,plan,{experimental=false,open=false}={}){
 const a=issued.get(plan);if(experimental!==true||a?.w!==w||a.p!==p||!Array.isArray(branches)||branches.length!==a.branches.length||branches.some((v,i)=>v!==a.branches[i])||typeof open!=='boolean')return null;
 const base=foldedCombined59(w,p,branches,{experimental:true,open:branches.map(v=>v.id)});if(!base)return null;const edits=new Map(base.changes.map(v=>[key(v.x,v.y,v.z),v])),door=new Set(plan.door.map(v=>key(v.x,v.y,v.z)));
 for(const v of a.changes){const k=key(v.x,v.y,v.z);if(edits.has(k)&&!door.has(k))return null;edits.set(k,v);}if(!open)for(const v of plan.gate)edits.set(key(v.x,v.y,v.z),freeze({...v,old:w.cell(v.x,v.y,v.z),material:a.mat}));if(edits.size>96000)return null;
 return freeze({changes:freeze([...edits.values()]),cell:(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z)});
}
