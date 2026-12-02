// S15 isolated geometric roof backing candidate. Not structural/load or native approval.
const K=(x,z)=>x+','+z, P=(x,y,z)=>[x,y,z].join(','), dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const full=p=>p&&['live:stone','pack2:013'].includes(p.asset)&&['foundation','support','wall','partition','floor','roof'].includes(p.role);
export function buildS15RoofBacking(base){
 if(!['r1:lighthouse:temperate:large:003','r1:lighthouse:mountain:large:003'].includes(base.id)||!base.upperNavigation||![10049,9158].includes(base.placements.length))throw Error('wrong gallery version');
 const m=new Map(base.placements.map(p=>[p.at.join(','),p])), walk=new Set(base.walkable.map(p=>K(p[0],p[2]))), added=[], rejected=[], at=(x,y,z)=>m.get(P(x,y,z));
 const nodes=new Set(base.placements.filter(p=>p.at[1]===6&&full(p)).map(p=>K(p.at[0],p.at[2])));
 const roofs=base.placements.filter(p=>p.at[1]===7&&p.asset.startsWith('pack3:')).map(p=>K(p.at[0],p.at[2]));
 const coords=k=>k.split(',').map(Number);
 const direct=(k,top)=>{const [x,z]=coords(k);for(let y=0;y<top;y++)if(!full(at(x,y,z)))return false;return true};
 function distances(set,top){const d=new Map(),q=[];for(const k of set)if(direct(k,top)){d.set(k,0);q.push(k)}for(let i=0;i<q.length;i++){const [x,z]=coords(q[i]);for(const [a,b] of dirs){const k=K(x+a,z+b);if(set.has(k)&&!d.has(k)){d.set(k,d.get(q[i])+1);q.push(k)}}}return d}
 const summarize=(d,targets)=>({targets:targets.length,unreachable:targets.filter(k=>!d.has(k)).length,overFive:targets.filter(k=>(d.get(k)??Infinity)>5).length,max:Math.max(0,...targets.map(k=>d.get(k)??0)),direct:targets.filter(k=>d.get(k)===0).length});
 const initial=summarize(distances(nodes,6),roofs);
 const protect=base.placements.filter(p=>['window','furnishing','stair'].includes(p.role)||p.galleryGuard||p.galleryPier).map(p=>[p.at[0],p.at[2]]).concat(base.portals.map(p=>[p.at[0],p.at[2]]));
 const [ux,,uz]=base.upperNavigation.entry;
 const allowed=k=>{const [x,z]=coords(k);if(!walk.has(k)||!full(at(x,0,z))||!full(at(x,6,z)))return false;for(let y=1;y<=5;y++)if(at(x,y,z))return false;if(x>=ux-2&&x<=ux+15&&Math.abs(z-uz)<=5)return false;return !protect.some(([a,b])=>Math.max(Math.abs(a-x),Math.abs(b-z))<=2)};
 function connected(){const start=K(base.portals[0].at[0],base.portals[0].at[2]),seen=new Set([start]),q=[start];if(!walk.has(start))return false;for(let i=0;i<q.length;i++){const [x,z]=coords(q[i]);for(const [a,b] of dirs){const k=K(x+a,z+b);if(walk.has(k)&&!seen.has(k)){seen.add(k);q.push(k)}}}return seen.size===walk.size&&base.portals.every(p=>walk.has(K(p.at[0],p.at[2])))&&base.rooms.every(r=>[...walk].some(k=>{const [x,z]=coords(k);return x>=r.min[0]&&x<r.max[0]&&z>=r.min[2]&&z<r.max[2]}))}
 const blocked=new Set();
 for(let step=0;step<150;step++){const d=distances(nodes,6),bad=roofs.filter(k=>(d.get(k)??Infinity)>5);if(!bad.length)break;
 const candidates=[...nodes].filter(k=>!blocked.has(k)&&allowed(k)&&(d.get(k)??Infinity)>5).sort((a,b)=>(d.get(b)??1e6)-(d.get(a)??1e6)||a.localeCompare(b));
 if(!candidates.length)break;let found=false;for(const k of candidates){walk.delete(k);if(!connected()){walk.add(k);blocked.add(k);rejected.push(k);continue}const [x,z]=coords(k);for(let y=1;y<=5;y++){const p={at:[x,y,z],role:'support',asset:'live:stone',orientation:'none',occupancy:{kind:'full-cell',bounds:[0,0,0,1,1,1]},roofBackingPier:true};m.set(P(x,y,z),p);added.push(p)}found=true;break}if(!found)break}
 const final=summarize(distances(nodes,6),roofs),high=new Set(base.placements.filter(p=>p.at[1]===14&&p.role==='roof'&&full(p)).map(p=>K(p.at[0],p.at[2]))),upper=summarize(distances(high,14),[...high]);
 const out={...base,placements:[...m.values()],walkable:base.walkable.filter(p=>walk.has(K(p[0],p[2]))),architecturalIdentity:{...base.architecturalIdentity,roofBackingGeometryCandidate:true,structuralApproval:false}};
 if(!connected()||out.placements.length!==base.placements.length+added.length||new Set(out.placements.map(p=>p.at.join(','))).size!==out.placements.length)throw Error('candidate invariant');
 return {out,added,rejected,initial,final,upper,connected:walk.size,scope:'Four-neighbor symbolic full-cell backing graph, threshold five grid steps; additive grounded piers; no load, weather, physical producer or native certification.'};
}
