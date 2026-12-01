import {foldedPrimaryLayout57} from './folded-primary-fiftyseven.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {expansionOverlay61} from './folded-expansion-sixtyone.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {supportedStairRoute54} from './vertical-wing-fiftyfour.mjs';
const AIR='aw:air',F=Object.freeze,K=(x,y,z)=>[x,y,z].join(','),C=(x,z)=>x+','+z,issued=new WeakMap(),fail=reason=>({reason,plan:null});
const same=(a,b)=>a===b, pos=v=>K(v.x,v.y,v.z),dims=q=>({rx:Math.max(...q.cells.map(v=>Math.abs(v.x)))+1,rz:Math.max(...q.cells.map(v=>Math.abs(v.z)))+1,H:Math.max(...q.cells.map(v=>v.y))+1});
function turn(x,z,r){for(let i=0;i<r;i++)[x,z]=[-z,x];return [x,z];}
export function verticalOverlay62(w,p,branches,archive,expansions,prior,{experimental=false,primary=[0,1,2],baseOpen=[...branches,archive].map(v=>v.id),expansionOpen=expansions.map(v=>v.id),open=[]}={}){
 if(experimental!==true||!Array.isArray(prior)||prior.length>3||!Array.isArray(open)||new Set(open).size!==open.length||open.some(id=>!prior.some(q=>q.id===id)))return null;
 const base=expansionOverlay61(w,p,branches,archive,expansions,{experimental:true,primary,baseOpen,open:expansionOpen});if(!base)return null;
 const edits=new Map(base.changes.map(v=>[pos(v),v])),gates=new Set([...p.gates.flatMap(v=>v.cells),...[...branches,archive,...expansions].flatMap(v=>v.gate)].map(pos)),seen=new Set([...baseOpen,...expansionOpen]);
 for(let i=0;i<prior.length;i++){const q=prior[i],v=issued.get(q);if(!v||v.w!==w||v.p!==p||v.archive!==archive||v.branches.length!==branches.length||v.branches.some((x,j)=>x!==branches[j])||v.expansions.length!==expansions.length||v.expansions.some((x,j)=>x!==expansions[j])||v.prior.length!==i||v.prior.some((x,j)=>x!==prior[j]))return null;
 if(open.includes(q.id)&&!seen.has(q.parentId))return null;const door=new Set(q.door.map(pos));
 for(const d of v.changes){const k=pos(d);if(gates.has(k)||edits.has(k)&&!door.has(k))return null;edits.set(k,d);}
 for(const d of q.gate){const k=pos(d);if(gates.has(k))return null;gates.add(k);if(!open.includes(q.id))edits.set(k,F({...d,old:w.cell(d.x,d.y,d.z),material:v.mat}));}
 if(open.includes(q.id))seen.add(q.id);
 }
 if(edits.size>96000)return null;return F({changes:F([...edits.values()]),cell:(x,y,z)=>edits.get(K(x,y,z))?.material??w.cell(x,y,z)});
}
export function diagnoseVertical62(w,p,branches,archive,expansions,prior,{experimental=false,kind='council',maxAttempts=960,cohort='switchback'}={}){
 if(experimental!==true||!['council','vault','retreat'].includes(kind)||!['switchback','straight-stack'].includes(cohort)||!Number.isSafeInteger(maxAttempts)||maxAttempts<1||maxAttempts>1920||!Array.isArray(prior))return fail('boundary');
 const base=verticalOverlay62(w,p,branches,archive,expansions,prior,{experimental:true,open:prior.map(v=>v.id)});if(!base)return fail('base');
 const rows=roomCatalog19(1),[si,ti]={council:[6,7],vault:[7,10],retreat:[10,11]}[kind],source=rows[si],target=rows[ti],parent=kind==='council'?branches[1]:prior.at(-1),edge=dungeonGraph15(1).edges.find(v=>v.from===source.id&&v.to===target.id);
 if(!parent||parent.edge.to!==source.id||!edge)return fail('parent');
 const o=parent.anchor,y=o.y,last=parent.route.at(-2),fx=o.x-last.x,fz=o.z-last.z;if(Math.abs(fx)+Math.abs(fz)!==1)return fail('axis');
 const {rx,rz}=dims(source),{rx:tx,rz:tz,H}=dims(target),mat=allocation17()[1].ids.at(-1),ar=w.arrival(),memo=new Map(),reasons={},occupied=new Map(),reserved=new Set(),all=[...branches,archive,...expansions,...prior];
 function protect(x,z,lo,hi){const k=C(x,z),a=occupied.get(k)??[];a.push([lo,hi]);occupied.set(k,a);}
 // Exact source primary envelope and all authored room rectangles, including unchanged air.
 const lay=foldedPrimaryLayout57(p.side),start=p.route[0];
 for(const c of lay.columns){const [dx,dz]=turn(c.x,c.z,p.rotation);protect(start.x+dx,start.z+dz,start.y-1,start.y-1+c.H);}
 for(const v of base.changes)protect(v.x,v.z,v.y,v.y);
 for(const q of all){const row=rows.find(r=>r.id===q.edge.to),d=dims(row),a=q.anchor,b=q.route.at(-2),dx=a.x-b.x,dz=a.z-b.z;for(let t=-d.rz;t<=d.rz;t++)for(let u=-d.rx;u<=d.rx;u++)protect(a.x+dx*t-dz*u,a.z+dz*t+dx*u,a.y-1,a.y-1+d.H);}
 for(const v of [...p.route,...p.approach,...all.flatMap(q=>q.route)]){protect(v.x,v.z,v.y-1,v.y+3);reserved.add(C(v.x,v.z));}
 for(const v of p.devices.flatMap(d=>[...d.cells,d.approach,d.interaction]))reserved.add(C(v.x,v.z));
 const columns=new Map();let attempts=0,stacked=0;
 function columnGuard(x,z){const k=C(x,z);if(columns.has(k))return columns.get(k);let reason=null;const s=w.surface(x,z);
 if(s.biome!==p.biome)reason='mixed-biome';else if(Math.abs(x-Math.floor(ar.x))<=8&&Math.abs(z-Math.floor(ar.z))<=8)reason='arrival';
 if(!reason)for(let j=Math.floor((z-4)/256);j<=Math.floor((z+4)/256);j++)for(let i=Math.floor((x-5)/256);i<=Math.floor((x+5)/256);i++){const e=w.entrance(i,j);if(e&&x>=e.start-2&&x<=e.end+5&&z>=e.z-4&&z<=e.z+4)reason='ramp';}
 if(!reason)for(let j=Math.floor((z-2)/128);j<=Math.floor((z+2)/128);j++)for(let i=Math.floor((x-2)/128);i<=Math.floor((x+2)/128);i++)for(const v of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(Math.abs(v.x-x)<=2&&Math.abs(v.z-z)<=2)reason='deep-route';
 if(!reason&&w.wonderSite(Math.floor(x/192),Math.floor(z/192)))reason='wonder';columns.set(k,reason);return reason;}
 function natural(x,z,lo,hi){const k=K(x,lo,z)+':'+hi;if(memo.has(k))return memo.get(k);let reason=columnGuard(x,z);const s=w.surface(x,z),a=occupied.get(C(x,z));
 if(!reason){if(lo<-209||hi>255)reason='height';else if(a?.some(([l,u])=>lo-1<=u&&hi+1>=l))reason='prior-interval';else if(s.height<hi+8)reason='cover';else if(w.cell(x,hi+1,z)===AIR)reason='roof-void';else if(w.cell(x,lo-1,z)===AIR)reason='floor-void';}
 if(!reason)for(let Y=lo-1;Y<=hi+1;Y++){const m=w.cell(x,Y,z);if(m!==AIR&&m!==s.stone){reason='protected-material';break;}}
 memo.set(k,reason);return reason;}
 const local=(u,t,Y=y)=>({x:o.x+fx*t-fz*u,y:Y,z:o.z+fz*t+fx*u}),walk=v=>base.cell(v.x,y-1,v.z)!==AIR&&[0,1,2].every(d=>base.cell(v.x,y+d,v.z)===AIR),prev=new Map([[C(0,0),null]]),queue=[{u:0,t:0}],doors=[];
 for(let i=0;i<queue.length;i++){const v=queue[i];for(const [du,dt] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=v.u+du,t=v.t+dt,k=C(u,t);if(Math.abs(u)>=rx||Math.abs(t)>=rz||prev.has(k)||!walk(local(u,t)))continue;prev.set(k,v);queue.push({u,t});}}
 for(const [du,dt] of [[1,0],[-1,0],[0,1],[0,-1]]){const lim=du?rx:rz,wide=du?rz:rx;
 for(let off=-wide+3;off<=wide-3;off++){const a={u:du*(lim-2)-dt*off,t:dt*(lim-2)+du*off};if(!prev.has(C(a.u,a.t)))continue;const path=[];for(let v=a;v;v=prev.get(C(v.u,v.t)))path.push(local(v.u,v.t));path.reverse();const door=[];let ok=true;
 for(let i=lim-1;i<=lim;i++){const v=local(du*i-dt*off,dt*i+du*off);if(reserved.has(C(v.x,v.z))||base.cell(v.x,y-1,v.z)===AIR){ok=false;break;}path.push(v);for(let j=0;j<3;j++)if(base.cell(v.x,y+j,v.z)!==AIR)door.push({...v,y:y+j});}
 if(!ok||!door.length)continue;const ext=local(du*(lim+1)-dt*off,dt*(lim+1)+du*off),dx=fx*dt-fz*du,dz=fz*dt+fx*du;doors.push({ext,dx,dz,path,door});}}
 const out=reason=>({...fail(reason),attempts,columns:memo.size,guardColumns:columns.size,reasons,doors:doors.length,stacked});
 for(const rise of [-18,18,-24,24,-30,30])for(const lead of [4,7,10])for(const side of [-1,1])for(const d of doors){
 if(attempts>=maxAttempts)return out('budget');attempts++;
 const level=y+rise,at=(t,u,Y)=>({x:d.ext.x+d.dx*t-d.dz*u,y:Y,z:d.ext.z+d.dz*t+d.dx*u}),route=[...d.path],spine=[],sign=Math.sign(rise),width=Math.abs(rise)+3;let reason=null;
 // Flat departure, orthogonal stair flight, then reverse heading toward a room stacked over an earlier footprint.
 for(let t=0;t<=lead;t++)spine.push(at(t,0,y));
 if(cohort==='switchback'){for(let i=1;i<=width;i++)spine.push(at(lead,side*i,y+sign*Math.min(Math.abs(rise),Math.max(0,i-1))));}
 else {for(let i=1;i<=width;i++)spine.push(at(lead+i,0,y+sign*Math.min(Math.abs(rise),Math.max(0,i-1))));}
 const last=spine.at(-1),dx=cohort==='switchback'?-d.dx:d.dx,dz=cohort==='switchback'?-d.dz:d.dz,roomAt=(t,u,Y)=>({x:last.x+dx*t-dz*u,y:Y,z:last.z+dz*t+dx*u}),front=4,center=front+tz,end=center+tz,room=[];
 outer:for(let t=front;t<=end;t++)for(let u=-tx;u<=tx;u++){const v=roomAt(t,u,level-1);reason=natural(v.x,v.z,level-1,level-1+H);if(reason)break outer;room.push({t,u,v});}
 if(!reason){for(let t=1;t<front;t++)spine.push(roomAt(t,0,level));for(const v of spine){reason=natural(v.x,v.z,v.y-1,v.y+3);if(reason)break;}}
 if(reason){reasons[reason]=(reasons[reason]??0)+1;continue;}
 const changes=new Map(),put=(v,m)=>{const old=w.cell(v.x,v.y,v.z);if(old!==m)changes.set(pos(v),F({...v,old,material:m}));};
 const auth=new Map(target.cells.map(c=>[K(c.z,c.y,c.x),c.material])),floor=new Set(target.cells.filter(c=>c.y===0).map(c=>C(c.z,c.x)));
 const corridor=new Map(),roomKeys=new Set(room.map(v=>C(v.v.x,v.v.z)));for(const v of spine){if(corridor.has(C(v.x,v.z))||roomKeys.has(C(v.x,v.z))){reason='self-volume';break;}corridor.set(C(v.x,v.z),v);}
 if(reason){reasons[reason]=(reasons[reason]??0)+1;continue;}
 for(const {t,u} of room)for(let j=0;j<=H;j++){const v=roomAt(t,u,level-1+j),m=auth.get(K(t-center,j,u)),interior=floor.has(C(t-center,u));put(v,m??(u===0&&t<=center&&j>=1&&j<=3||interior&&j>0&&j<H-1?AIR:mat));}
 for(const v of spine)for(let j=-1;j<=3;j++)put({...v,y:v.y+j},j===-1||j===3?mat:AIR);
 for(const v of d.door)changes.set(pos(v),F({...v,old:w.cell(v.x,v.y,v.z),material:AIR}));
 route.push(...spine);for(let t=front;t<=center;t++)route.push(roomAt(t,0,level));
 const gate=F([0,1,2].map(j=>F(at(1,0,y+j)))),read=(x,Y,z)=>changes.get(K(x,Y,z))?.material??base.cell(x,Y,z),doorKeys=new Set(d.door.map(pos)),oldKeys=new Set(base.changes.map(pos));
 if([...changes.keys()].some(k=>oldKeys.has(k)&&!doorKeys.has(k))||gate.some(v=>oldKeys.has(pos(v))))reason='prior-cell';
 else if(!supportedStairRoute54(read,route)||!supportedStairRoute54(read,[...route].reverse())||target.cells.some(c=>{const v=roomAt(center+c.z,c.x,level-1+c.y);return read(v.x,v.y,v.z)!==c.material;}))reason='route';
 else if(new Set([...oldKeys,...changes.keys(),...gate.map(pos)]).size>96000)reason='cap';
 if(reason){reasons[reason]=(reasons[reason]??0)+1;continue;}
 stacked=room.filter(v=>occupied.has(C(v.v.x,v.v.z))).length;
 const plan=F({id:parent.id+':vertical62:'+kind+':'+cohort+':'+[d.ext.x,d.ext.z,d.dx,d.dz,rise,lead,side].join(':'),kind,edge,parentId:parent.id,anchor:F(roomAt(center,0,level)),route:F(route.map(F)),door:F(d.door.map(F)),gate,changes:changes.size,rise,authored:target.cells.length,stacked});
 issued.set(plan,{w,p,archive,branches:F([...branches]),expansions:F([...expansions]),prior:F([...prior]),changes:F([...changes.values()]),mat});return {...out('admitted'),plan};
 }
 return out('no-placement');
}
