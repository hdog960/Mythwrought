// Bounded alternative support search: examine only existing within-target deck
// positions which can reach residual cells, with the original protected distance
// and four clear neighbors. Never change geometry or claim load certification.
export function auditResidualAlternatives(bp,target=5){
 const k=(x,y,z)=>[x,y,z].join(','),g=(x,z)=>[x,z].join(','),dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 const fixed=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v])),deck=bp.voxels.filter(v=>v.y===6&&v.material==='pack2:013'),available=new Set(deck.map(v=>g(v.x,v.z)));
 const clear=(x,z)=>fixed.get(k(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!fixed.has(k(x,y,z)));
 const entry=bp.openings.find(o=>o.type==='entrance'),protectedPoints=[...bp.openings,...bp.routeTargets,...bp.voxels.filter(v=>['fixture','decor','window'].includes(v.kind))];
 const flood=(seeds,cap=Infinity)=>{const q=seeds.map(v=>[v.x,v.z]),d=new Map(q.map(p=>[g(...p),0]));for(let i=0;i<q.length;i++){const [x,z]=q[i],n0=d.get(g(x,z));if(n0>=cap)continue;for(const [dx,dz] of dirs){const n=[x+dx,z+dz],id=g(...n);if(available.has(id)&&!d.has(id)){d.set(id,n0+1);q.push(n)}}}return d};
 const d=flood(deck.filter(v=>fixed.get(k(v.x,5,v.z))?.material==='pack2:013'));if(d.size!==deck.length)throw Error('disconnected deck');
 const residual=deck.filter(v=>d.get(g(v.x,v.z))>target).map(v=>({x:v.x,z:v.z,distance:d.get(g(v.x,v.z))}));
 const nearby=new Set();for(const v of residual)for(const q of flood([v],target).keys())nearby.add(q);
 const eligible=[],excluded={occupied:0,protected:0,adjacent:0,route:0},candidates=[];
 for(const v of deck){const id=g(v.x,v.z);if(!nearby.has(id)||d.get(id)>target)continue;
  if(![2,3,4,5].every(y=>!fixed.has(k(v.x,y,v.z)))||fixed.get(k(v.x,1,v.z))?.kind!=='floor'){excluded.occupied++;continue}
  if(protectedPoints.some(p=>Math.abs(p.x-v.x)+Math.abs(p.z-v.z)<3)){excluded.protected++;continue}
  if(!dirs.every(([dx,dz])=>clear(v.x+dx,v.z+dz))){excluded.adjacent++;continue}
  eligible.push({x:v.x,z:v.z});
  const walk=(x,z)=>(x!==v.x||z!==v.z)&&clear(x,z),q=[[entry.x,entry.z]],seen=new Set([g(...q[0])]);
  for(let i=0;i<q.length;i++)for(const [dx,dz] of dirs){const n=[q[i][0]+dx,q[i][1]+dz];if(walk(...n)&&!seen.has(g(...n))){seen.add(g(...n));q.push(n)}}
  if(!bp.voxels.filter(w=>w.kind==='floor'&&walk(w.x,w.z)).every(w=>seen.has(g(w.x,w.z)))||!bp.routeTargets.every(t=>seen.has(g(t.x,t.z)))){excluded.route++;continue}
  const n=flood([v],target),covered=residual.filter(w=>n.has(g(w.x,w.z))).map(w=>[w.x,w.z]);if(covered.length)candidates.push({x:v.x,z:v.z,roofElevation:6,covered,oldDistance:d.get(id)});
 }
 return {id:bp.id,cells:bp.voxels.length,residual,nearbyDeck:nearby.size,eligible:eligible.length,excluded,candidates:candidates.sort((a,b)=>b.covered.length-a.covered.length||a.z-b.z||a.x-b.x)};
}
