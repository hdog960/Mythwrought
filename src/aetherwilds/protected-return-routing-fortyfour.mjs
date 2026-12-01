// Bounded candidate-only portal routing; no terrain mutation or owner unlock.
const AIR='aw:air',dirs=[[1,0],[-1,0],[0,1],[0,-1]],col=(x,z)=>x+','+z,key=(x,y,z)=>[x,y,z].join(','),integer=v=>Number.isSafeInteger(v),point=v=>v&&[v.x,v.y,v.z].every(integer),inside=(b,x,z)=>x>=b.L&&x<=b.R&&z>=b.F&&z<=b.B;
const frozen=v=>Object.freeze(v),fail=(reason,extra={})=>frozen({reason,plan:null,...extra});
export function reachableReturnPortals44(base,room,plan,{protectedKeys=new Set(),occupied=new Set(),shellAllows,maxVisited=2048}={}){
 if(!base||typeof base.cell!=='function'||!Array.isArray(room?.cells)||!point(plan?.anchor)||!Array.isArray(plan.route)||typeof shellAllows!=='function'||!integer(maxVisited)||maxVisited<1||maxVisited>2048)return [];
 const o=plan.anchor,last=plan.route.at(-2);if(!point(last))return [];const fx=o.x-last.x,fz=o.z-last.z;if(Math.abs(fx)+Math.abs(fz)!==1)return [];
 const floors=new Set(),solids=new Set(),pts=[];for(const c of room.cells){if(!point(c))return [];const x=o.x+fx*c.z-fz*c.x,z=o.z+fz*c.z+fx*c.x;solids.add(key(x,o.y-1+c.y,z));if(c.y===0){floors.add(col(x,z));pts.push({x,z});}}
 if(!pts.length||pts.length>2048)return [];const b={L:Math.min(...pts.map(v=>v.x))-1,R:Math.max(...pts.map(v=>v.x))+1,F:Math.min(...pts.map(v=>v.z))-1,B:Math.max(...pts.map(v=>v.z))+1};
 const walk=(x,z)=>floors.has(col(x,z))&&base.cell(x,o.y-1,z)!==AIR&&[0,1,2].every(d=>base.cell(x,o.y+d,z)===AIR);
 if(!walk(o.x,o.z))return [];const q=[o],prev=new Map([[col(o.x,o.z),null]]),out=new Map();
 for(let i=0;i<q.length;i++){if(q.length>maxVisited)return [];const v=q[i];for(const [dx,dz] of dirs){const x=v.x+dx,z=v.z+dz,k=col(x,z);if(walk(x,z)&&!prev.has(k)){prev.set(k,v);q.push({x,y:o.y,z});}
 // Only the outward boundary of the original authored floor can be cut.
 const door=[],tail=[];let ext=null,ok=true;for(let t=1;t<=5;t++){const X=v.x+dx*t,Z=v.z+dz*t;if(!inside(b,X,Z)){ext={x:X,y:o.y,z:Z};break;}if(base.cell(X,o.y-1,Z)===AIR){ok=false;break;}tail.push({x:X,y:o.y,z:Z});for(let d=0;d<3;d++){const K=key(X,o.y+d,Z),m=base.cell(X,o.y+d,Z);if(protectedKeys.has(K)){ok=false;break;}if(m===AIR)continue;if(solids.has(K)?floors.has(col(X+dx,Z+dz)):!shellAllows(X,o.y+d,Z,m)){ok=false;break;}door.push({x:X,y:o.y+d,z:Z});}if(!ok)break;}
 if(!ok||!ext||!door.length||door.length>12||occupied.has(col(ext.x,ext.z)))continue;
 const path=[];for(let u=v;u;u=prev.get(col(u.x,u.z)))path.push(u);path.reverse();const id=col(ext.x,ext.z)+':'+dx+':'+dz;if(!out.has(id))out.set(id,frozen({ext:frozen(ext),door:frozen(door.map(frozen)),path:frozen([...path,...tail].map(v=>frozen({...v})))}));
 }}
 return frozen([...out.values()]);
}
// Route only over preflight-approved exterior centerlines. Total expansions bounded across all attempts.
export function protectedReturnRoute44(starts,ends,bounds,allowed,{minLength=7,maxLength=110,maxVisited=24000,maxPorts=128}={}){
 if(!Array.isArray(starts)||!Array.isArray(ends)||!bounds||!['L','R','F','B'].every(k=>integer(bounds[k]))||bounds.L>bounds.R||bounds.F>bounds.B||typeof allowed!=='function'||![minLength,maxLength,maxVisited,maxPorts].every(integer)||minLength<3||maxLength<minLength||maxLength>160||maxVisited<1||maxVisited>24000||maxPorts<1||maxPorts>128)return fail('boundary');
 if(!starts.length||!ends.length)return fail('portal');if(starts.length>maxPorts||ends.length>maxPorts||[...starts,...ends].some(p=>!point(p.ext)))return fail('portal-cap');
 const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z),memo=new Map();let visited=0,attempts=0;
 const pass=(x,z)=>{if(!inside(bounds,x,z))return false;const k=col(x,z);if(!memo.has(k))memo.set(k,allowed(x,z)===true);return memo.get(k);};
 const sorted=[...starts].sort((a,b)=>Math.min(...ends.map(e=>dist(a.ext,e.ext)))-Math.min(...ends.map(e=>dist(b.ext,e.ext)))||a.ext.x-b.ext.x||a.ext.z-b.ext.z);
 for(const start of sorted){const s=start.ext;if(!pass(s.x,s.z))continue;const q=[{...s}],prev=new Map([[col(s.x,s.z),null]]),depth=new Map([[col(s.x,s.z),1]]);
 for(let i=0;i<q.length;i++){if(++visited>maxVisited)return fail('budget',{visited:maxVisited,attempts,columns:memo.size});const v=q[i],k=col(v.x,v.z),d=depth.get(k);if(d>=maxLength)continue;for(const [dx,dz] of dirs){const x=v.x+dx,z=v.z+dz,n=col(x,z);if(!prev.has(n)&&pass(x,z)){prev.set(n,v);depth.set(n,d+1);q.push({x,y:s.y,z});}}}
 for(const end of ends){const e=end.ext,k=col(e.x,e.z);if(e.y!==s.y||!prev.has(k)||depth.get(k)<minLength)continue;attempts++;const route=[];for(let v=e;v;v=prev.get(col(v.x,v.z)))route.push({...v});route.reverse();
 const set=new Set(route.map(v=>col(v.x,v.z))),gate=route[Math.floor(route.length/2)],cut=col(gate.x,gate.z),seen=new Set([col(s.x,s.z)]),f=[s];for(let i=0;i<f.length;i++)for(const [dx,dz] of dirs){const x=f[i].x+dx,z=f[i].z+dz,k=col(x,z);if(k!==cut&&set.has(k)&&!seen.has(k)){seen.add(k);f.push({x,z});}}
 if(seen.has(k))continue;return frozen({reason:'admitted',plan:frozen({start,end,route:frozen(route.map(frozen)),gate:frozen({...gate})}),visited,attempts,columns:memo.size});
 }}
 return fail('protected-route',{visited,attempts,columns:memo.size});
}
