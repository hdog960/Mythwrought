import {foldedTwelveOverlay62} from './folded-twelve-controller-sixtytwo.mjs';
import {foldedPrimaryLayout57} from './folded-primary-fiftyseven.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {deviceTrial23} from './puzzle-devices-twentythree.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {supportedStairRoute54} from './vertical-wing-fiftyfour.mjs';
import {certifyReturn62} from './folded-route-certificates-sixtytwo.mjs';
const A='aw:air',F=Object.freeze,K=(x,y,z)=>[x,y,z].join(','),C=(x,z)=>x+','+z,P=v=>K(v.x,v.y,v.z),D=[[1,0],[-1,0],[0,1],[0,-1]],issued=new WeakMap(),dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z),fail=(reason,s={})=>({reason,plan:null,...s});
function turn(x,z,r){for(let i=0;i<r;i++)[x,z]=[-z,x];return [x,z];}
export function shortcutOverlay63(w,p,bs,a,x,v,plans,{experimental=false,primary=[],open=[],returns=[]}={}){
 if(experimental!==true||!Array.isArray(plans)||plans.length>4||!Array.isArray(returns)||new Set(returns).size!==returns.length||returns.some(id=>!plans.some(q=>q.id===id))||!Array.isArray(open))return null;
 const base=foldedTwelveOverlay62(w,p,bs,a,x,v,{experimental:true,primary,open});if(!base)return null;
 const all=[...bs,a,...x,...v],edits=new Map(base.changes.map(c=>[P(c),c])),gates=new Set([...p.gates.flatMap(g=>g.cells),...all.flatMap(q=>q.gate)].map(P));
 for(let i=0;i<plans.length;i++){const q=plans[i],s=issued.get(q);if(!s||s.w!==w||s.p!==p||s.a!==a||s.bs.some((z,j)=>z!==bs[j])||s.x.some((z,j)=>z!==x[j])||s.v.some((z,j)=>z!==v[j])||s.prior.length!==i||s.prior.some((z,j)=>z!==plans[j]))return null;
 if(returns.includes(q.id)&&(!open.includes(q.sourceId)||primary.length!==3))return null;
 const door=new Set(q.door.map(P));for(const c of s.changes){const k=P(c);if(gates.has(k)||edits.has(k)&&!door.has(k))return null;edits.set(k,c);}
 for(const c of q.gate){const k=P(c);if(gates.has(k))return null;gates.add(k);if(!returns.includes(q.id))edits.set(k,F({...c,old:w.cell(c.x,c.y,c.z),material:s.mat}));}}
 if(edits.size>96000)return null;return F({changes:F([...edits.values()]),cell:(x,y,z)=>edits.get(K(x,y,z))?.material??base.cell(x,y,z)});
}
export function diagnoseShortcut63(w,p,bs,a,x,v,prior,{experimental=false,from,to,maxVisited=60000}={}){
 if(experimental!==true||!Array.isArray(prior)||!Number.isSafeInteger(maxVisited)||maxVisited<1||maxVisited>120000)return fail('boundary');
 const all=[...bs,a,...x,...v],open=all.map(q=>q.id),primary=[0,1,2],base=shortcutOverlay63(w,p,bs,a,x,v,prior,{experimental:true,primary,open,returns:prior.map(q=>q.id)});if(!base)return fail('base');
 const edge=dungeonGraph15(1).edges.find(e=>e.from===from&&e.to===to&&e.gate==='return-verified'),retrace=certifyReturn62(w,p,bs,a,x,v,{experimental:true,primary,open,from,to});if(!edge||!retrace||prior.some(q=>q.edge.from===from))return fail('graph');
 const rows=roomCatalog19(1),lay=foldedPrimaryLayout57(p.side),rooms=new Map(),occ=new Map(),protectedKeys=new Set(),mat=allocation17()[1].ids.at(-1),baseKeys=new Set(base.changes.map(P)),ar=w.arrival();
 const protect=(x,z,lo,hi)=>{const k=C(x,z),q=occ.get(k)??[];q.push([lo,hi]);occ.set(k,q);};
 function room(row,o,fx,fz,flip){const rx=Math.max(...row.cells.map(v=>Math.abs(v.x)))+1,rz=Math.max(...row.cells.map(v=>Math.abs(v.z)))+1,H=Math.max(...row.cells.map(v=>v.y))+1,at=(u,t,Y=o.y)=>({x:o.x+fx*t+flip*fz*u,y:Y,z:o.z+fz*t-flip*fx*u}),bounds=new Set(),floors=new Set(),solid=new Set();
 for(let t=-rz;t<=rz;t++)for(let u=-rx;u<=rx;u++){const c=at(u,t);bounds.add(C(c.x,c.z));protect(c.x,c.z,o.y-1,o.y-1+H);}
 for(const c of row.cells){const q=at(c.x,c.z,o.y-1+c.y);solid.add(P(q));if(c.y===0)floors.add(C(q.x,q.z));}rooms.set(row.id,{o,bounds,floors,solid});}
 for(let i=0;i<4;i++){const o=p.anchors[i],row=i===1?deviceTrial23(1):rows[i],[fx,fz]=turn(0,o.direction,p.rotation);room(row,o,fx,fz,1);}
 for(const q of all){const row=rows.find(r=>r.id===q.edge.to),o=q.anchor,b=q.route.at(-2);room(row,o,o.x-b.x,o.z-b.z,-1);}
 for(const c of lay.columns){const [dx,dz]=turn(c.x,c.z,p.rotation),o=p.route[0];protect(o.x+dx,o.z+dz,o.y-1,o.y-1+c.H);}
 for(const q of base.changes)protect(q.x,q.z,q.y,q.y);
 for(const q of [...p.route,...p.approach,...all.flatMap(q=>q.route),...prior.flatMap(q=>q.route)]){protect(q.x,q.z,q.y-1,q.y+3);for(let y=q.y-1;y<=q.y+3;y++)protectedKeys.add(K(q.x,y,q.z));}
 for(const q of [...p.gates.flatMap(g=>g.cells),...all.flatMap(g=>g.gate),...p.devices.flatMap(d=>[...d.cells,d.interaction,d.approach])])protectedKeys.add(P(q));
 const source=rooms.get(from),target=rooms.get(to);if(!source||!target)return fail('room');
 const cap=retrace.route.length-1,columns=new Map(),memo=new Map(),reasons={},stats={visited:0,starts:0,ends:0,attempts:0,retrace:retrace.route.length};
 const occupied=(x,z,lo,hi)=>occ.get(C(x,z))?.some(([l,u])=>lo<=u&&hi>=l)===true;
 function guard(x,z){const k=C(x,z);if(columns.has(k))return columns.get(k);let reason=null;const s=w.surface(x,z);if(s.biome!==p.biome)reason='mixed-biome';else if(Math.abs(x-Math.floor(ar.x))<=8&&Math.abs(z-Math.floor(ar.z))<=8)reason='arrival';
 if(!reason)for(let j=Math.floor((z-4)/256);j<=Math.floor((z+4)/256);j++)for(let i=Math.floor((x-5)/256);i<=Math.floor((x+5)/256);i++){const e=w.entrance(i,j);if(e&&x>=e.start-2&&x<=e.end+5&&z>=e.z-4&&z<=e.z+4)reason='ramp';}
 if(!reason)for(let j=Math.floor((z-2)/128);j<=Math.floor((z+2)/128);j++)for(let i=Math.floor((x-2)/128);i<=Math.floor((x+2)/128);i++)for(const q of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(Math.abs(q.x-x)<=2&&Math.abs(q.z-z)<=2)reason='deep-route';
 if(!reason&&w.wonderSite(Math.floor(x/192),Math.floor(z/192)))reason='wonder';columns.set(k,reason);return reason;}
 function natural(q){const k=P(q);if(memo.has(k))return memo.get(k);const {x,y,z}=q,s=w.surface(x,z);let reason=guard(x,z);
 if(!reason){if(y-1<-209||y+3>255)reason='height';else if(occupied(x,z,y-2,y+4))reason='prior-interval';else if(s.height<y+11)reason='cover';else if(w.cell(x,y+4,z)===A)reason='roof-void';else if(w.cell(x,y-2,z)===A)reason='floor-void';}
 if(!reason)for(let t=y-2;t<=y+4;t++){const m=w.cell(x,t,z);if(m!==A&&m!==s.stone){reason='protected-material';break;}}if(reason)reasons[reason]=(reasons[reason]??0)+1;memo.set(k,reason);return reason;}
 function ports(room){const {o,bounds,floors,solid}=room,walk=q=>floors.has(C(q.x,q.z))&&base.cell(q.x,q.y-1,q.z)!==A&&[0,1,2].every(j=>base.cell(q.x,q.y+j,q.z)===A);
 const queue=[o],prev=new Map([[P(o),null]]),out=new Map();if(!walk(o))return [];
 for(let n=0;n<queue.length;n++){const q=queue[n];for(const [dx,dz] of D){const near={x:q.x+dx,y:q.y,z:q.z+dz};if(!prev.has(P(near))&&walk(near)){prev.set(P(near),q);queue.push(near);}
 const door=[],tail=[];let ext=null,ok=true;for(let t=1;t<=6;t++){const z={x:q.x+dx*t,y:q.y,z:q.z+dz*t};if(!bounds.has(C(z.x,z.z))){ext=z;break;}if(base.cell(z.x,z.y-1,z.z)===A){ok=false;break;}tail.push(z);
 for(let j=0;j<3;j++){const f={...z,y:z.y+j},k=P(f),m=base.cell(f.x,f.y,f.z);if(protectedKeys.has(k)){ok=false;break;}if(m===A)continue;if(solid.has(k)&&floors.has(C(z.x+dx,z.z+dz))){ok=false;break;}if(!solid.has(k)&&m!==mat&&m!==w.surface(f.x,f.z).stone){ok=false;break;}door.push(f);}if(!ok)break;}
 if(!ok||!ext||!door.length||door.length>12||natural(ext))continue;const path=[];for(let v=q;v;v=prev.get(P(v)))path.push(v);path.reverse();const port={ext,dx,dz,door,path:[...path,...tail]},k=P(ext),old=out.get(k);if(!old||old.path.length>port.path.length)out.set(k,port);
 }}return [...out.values()];}
 const starts=ports(source),ends=ports(target);stats.starts=starts.length;stats.ends=ends.length;const report=reason=>fail(reason,{...stats,columns:columns.size,intervals:memo.size,reasons});if(!starts.length||!ends.length)return report('portal');
 const lower=Math.min(source.o.y,target.o.y),upper=Math.max(source.o.y,target.o.y),direction=Math.sign(target.o.y-source.o.y),endMap=new Map(ends.map(q=>[P(q.ext),q])),heuristic=q=>Math.min(...ends.map(t=>Math.max(dist(q,t.ext),Math.abs(q.y-t.ext.y))+t.path.length));
 const L=Math.min(source.o.x,target.o.x)-25,R=Math.max(source.o.x,target.o.x)+25,Fz=Math.min(source.o.z,target.o.z)-25,B=Math.max(source.o.z,target.o.z)+25,heap=[],best=new Map();
 function push(q){let i=heap.length;heap.push(q);while(i>0){const j=(i-1)>>1;if(heap[j].f<=q.f)break;heap[i]=heap[j];i=j;}heap[i]=q;}
 function pop(){const q=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;if(heap[j].f>=last.f)break;heap[i]=heap[j];i=j;}heap[i]=last;}return q;}
 for(const start of starts){const q=start.ext,k=P(q),g=start.path.length+1;if(g+heuristic(q)>cap)continue;if((best.get(k)??Infinity)>g){best.set(k,g);push({q,g,f:g+heuristic(q),prev:null,start});}}
 function construct(node,end){stats.attempts++;const spine=[];for(let n=node;n;n=n.prev)spine.push(n.q);spine.reverse();if(spine.length<5)return null;
 const route=[...node.start.path,...spine,...[...end.path].reverse()];if(route.length>cap||new Set(route.map(P)).size!==route.length)return null;
 const changes=new Map(),air=new Set(),solid=new Set(),doors=[...node.start.door,...end.door],doorKeys=new Set(doors.map(P)),put=(q,m)=>{const old=w.cell(q.x,q.y,q.z);if(old!==m||doorKeys.has(P(q)))changes.set(P(q),F({...q,old,material:m}));};
 for(const q of spine){for(let j=0;j<3;j++)air.add(K(q.x,q.y+j,q.z));solid.add(K(q.x,q.y-1,q.z));solid.add(K(q.x,q.y+3,q.z));}if([...air].some(k=>solid.has(k)))return null;
 for(const q of doors)air.add(P(q));for(const q of spine)for(let j=-1;j<=3;j++)put({...q,y:q.y+j},j===-1||j===3?mat:A);for(const q of doors)put(q,A);
 const endpointAir=new Set([...node.start.path,...end.path].flatMap(q=>[0,1,2].map(j=>K(q.x,q.y+j,q.z)))),walls=new Map();
 for(const q of spine)for(const [dx,dz] of D)for(let j=0;j<3;j++){const z={x:q.x+dx,y:q.y+j,z:q.z+dz},k=P(z);if(air.has(k)||solid.has(k)||endpointAir.has(k))continue;if(base.cell(z.x,z.y,z.z)!==A)continue;if(occupied(z.x,z.z,z.y,z.y)||guard(z.x,z.z)||baseKeys.has(k))return null;walls.set(k,z);}for(const q of walls.values())put(q,mat);
 let gate=null;for(const i of Array.from({length:spine.length-4},(_,i)=>i+2).sort((i,j)=>Math.abs(i-spine.length/2)-Math.abs(j-spine.length/2))){const a=spine[i-1],b=spine[i],c=spine[i+1];if(a.y!==b.y||c.y!==b.y||dist(a,c)!==2||a.x!==c.x&&a.z!==c.z)continue;
 const cut=new Set([0,1,2].map(j=>K(b.x,b.y+j,b.z))),seen=new Set([P(spine[0])]),queue=[spine[0]],map=new Map(spine.map(q=>[P(q),q]));for(let n=0;n<queue.length;n++){const q=queue[n];for(const [dx,dz] of D)for(const dy of [-1,0,1]){const k=K(q.x+dx,q.y+dy,q.z+dz);if(map.has(k)&&!seen.has(k)&&!cut.has(k)){seen.add(k);queue.push(map.get(k));}}}if(seen.has(P(spine.at(-1))))continue;gate=[0,1,2].map(j=>F({...b,y:b.y+j}));break;}
 if(!gate)return null;const read=(x,y,z)=>changes.get(K(x,y,z))?.material??base.cell(x,y,z),closed=(x,y,z)=>gate.some(q=>q.x===x&&q.y===y&&q.z===z)?mat:read(x,y,z);
 if([...changes.keys()].some(k=>baseKeys.has(k)&&!doorKeys.has(k))||gate.some(q=>baseKeys.has(P(q)))||!supportedStairRoute54(read,route)||!supportedStairRoute54(read,[...route].reverse())||supportedStairRoute54(closed,route)||all.some(q=>!supportedStairRoute54(read,q.route))||!supportedStairRoute54(read,p.route))return null;
 if(new Set([...baseKeys,...changes.keys(),...gate.map(P)]).size>96000)return null;
 const plan=F({id:from+':shortcut63:'+to+':'+P(spine[0])+':'+P(spine.at(-1)),edge,sourceId:all.find(q=>q.edge.to===from).id,route:F(route.map(F)),spine:F(spine.map(F)),door:F(doors.map(F)),gate:F(gate),changes:changes.size,wallCells:walls.size,retrace:retrace.route.length});issued.set(plan,{w,p,bs:F([...bs]),a,x:F([...x]),v:F([...v]),prior:F([...prior]),changes:F([...changes.values()]),mat});return plan;}
 while(heap.length&&stats.visited<maxVisited){const n=pop(),q=n.q,k=P(q);if(best.get(k)!==n.g)continue;stats.visited++;const end=endMap.get(k);if(end){const plan=construct(n,end);if(plan)return {...report('admitted'),plan};}
 for(const [dx,dz] of D)for(const dy of direction?[0,direction]:[0]){const z={x:q.x+dx,y:q.y+dy,z:q.z+dz},k=P(z),g=n.g+1;if(z.x<L||z.x>R||z.z<Fz||z.z>B||z.y<lower||z.y>upper||g>=(best.get(k)??Infinity))continue;const f=g+heuristic(z);if(f>cap||natural(z))continue;best.set(k,g);push({q:z,g,f,prev:n,start:n.start});}}
 return report(stats.visited>=maxVisited?'budget':'protected-route');
}
