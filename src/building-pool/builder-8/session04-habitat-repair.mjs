// B8 same-ID bounded bearing successor. Actual producer obstacles and source route preservation.
// Manhattan span proxy is not structural load acceptance.
const ids=['r2:pet-shop:desert:large:01','r2:pet-shop:mountain:large:02'];
const k=(x,y,z)=>[x,y,z].join(','),shift=(b,p)=>b.map((n,i)=>n+p[i%3]),hit=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>1e-8),dirs=[[0,-1],[1,0],[0,1],[-1,0]];
export function repairOwnedHabitat(bp,pairs,api,audit){
 if(!ids.includes(bp.id))throw Error('B8 identity fence');
 const m=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v])),floor=bp.voxels.filter(v=>v.kind==='floor'),full=api.pack2Shape(59,0).boxes;
 if(full.length!==1||full[0].join(',')!=='0,0,0,1,1,1')throw Error('oak producer drift');
 const before=audit(bp),fixtures=[],doorBoxes=[],sweeps=[],avoid=[...bp.routeTargets,...bp.openings.filter(o=>o.type!=='window'),...bp.voxels.filter(v=>v.kind==='fixture'||v.kind==='decor')];
 for(const v of bp.voxels.filter(v=>/^pack[45]:/.test(v.material))){
 let boxes,delta=0,rot=0;
 if(v.material==='pack4:030'){let normals=dirs.map(([dx,dz],i)=>({dx,dz,i})).filter(({dx,dz})=>m.get(k(v.x+dx,1,v.z+dz))?.kind!=='floor'&&m.get(k(v.x-dx,1,v.z-dz))?.kind==='floor');if(normals.length!==1)throw Error('window normal');rot=normals[0].i;boxes=api.windowShape(159,rot).collision;}
 else if(v.material==='pack4:035')boxes=api.lightingShape(165,0).collision;
 else if(v.material==='pack4:057')boxes=api.furnishingShape(170,0).collision;
 else if(v.material==='pack5:086'||v.material==='pack5:087'){let f=api.getShopFixture(v.material,v.material==='pack5:086'?'ledger-service':'curio-arcade');if(f.parts.length!==1||f.parts[0].cell.some(x=>x!==0))throw Error('fixture extent');boxes=f.parts[0].collisionBoxes;delta=-Math.min(...boxes.map(b=>b[1]));}
 else throw Error('unknown fixture '+v.material);
 fixtures.push(...boxes.map(b=>shift(b,[v.x,v.y+delta,v.z])));
 }
 for(const p of pairs){if(!p.chosen?.openClear||!p.chosen.closedBlocks||p.conflicts)throw Error('unqualified door');const [a,b]=p.at,axis=a[0]===b[0]?'x':'z',cx=(a[0]+b[0]+1)/2,cz=(a[2]+b[2]+1)/2;sweeps.push([cx-(axis==='x'?1.8:.8),a[1],cz-(axis==='z'?1.8:.8),cx+(axis==='x'?1.8:.8),a[1]+1.78,cz+(axis==='z'?1.8:.8)]);
 for(let i=0;i<2;i++)for(let dy=0;dy<3;dy++)for(let open of [false,true])doorBoxes.push(...api.joineryShape(67,{rotation:p.chosen.rotations[i],open}).boxes.map(b=>shift(b,[p.at[i][0],p.at[i][1]+dy,p.at[i][2]])));
 }
 const obstacles=[...fixtures,...doorBoxes,...sweeps],supports=floor.filter(v=>m.get(k(v.x,0,v.z))?.material==='pack1:002'&&[1,2,3,4,5,6].every(y=>m.get(k(v.x,y,v.z))?.material==='pack2:013')),distance=(v,s)=>Math.abs(v.x-s.x)+Math.abs(v.z-s.z);
 const ds=floor.map(v=>Math.min(...supports.map(s=>distance(v,s))));
 const legal=floor.filter(v=>m.get(k(v.x,0,v.z))?.material==='pack1:002'&&[1,6].every(y=>m.get(k(v.x,y,v.z))?.material==='pack2:013')&&[2,3,4,5].every(y=>!m.has(k(v.x,y,v.z)))&&avoid.every(t=>distance(v,t)>=3));
 let selectedChecks=0,rejectedRoutes=0,rejectedPhysical=0;const added=[],sites=[];
 function reach(){const walk=(x,z)=>m.get(k(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!m.has(k(x,y,z))),e=bp.openings.find(o=>o.type==='entrance'),q=[[e.x,e.z]],seen=new Set([k(e.x,1,e.z)]);if(!walk(e.x,e.z))return 0;for(let i=0;i<q.length;i++)for(let [dx,dz] of dirs){let x=q[i][0]+dx,z=q[i][1]+dz,id=k(x,1,z);if(walk(x,z)&&!seen.has(id)){seen.add(id);q.push([x,z]);}}if(!floor.every(v=>!walk(v.x,v.z)||seen.has(k(v.x,1,v.z)))||![...bp.routeTargets,...bp.openings.filter(o=>o.type!=='window')].every(v=>seen.has(k(v.x,1,v.z))))return 0;return seen.size;}
 const initialReach=reach();if(!initialReach)throw Error('predecessor route');
 for(let iter=0;iter<70&&ds.some(d=>d>5);iter++){
 let rank=legal.filter(v=>!m.has(k(v.x,2,v.z))).map(v=>({v,score:floor.reduce((s,t,i)=>s+(ds[i]>5&&distance(v,t)<=5?1:0),0)})).filter(x=>x.score).sort((a,b)=>b.score-a.score||a.v.z-b.v.z||a.v.x-b.v.x);let did=false;
 for(const {v} of rank){const trial=[2,3,4,5].map(y=>({x:v.x,y,z:v.z,kind:'wall',material:'pack2:013',role:'B8 S04 grounded bearing pier'}));let conflict=false;for(const t of trial)for(const b of obstacles){selectedChecks++;if(hit(shift(full[0],[t.x,t.y,t.z]),b))conflict=true;}if(conflict){rejectedPhysical++;continue;}
 for(let t of trial)m.set(k(t.x,t.y,t.z),t);if(!reach()){for(let t of trial)m.delete(k(t.x,t.y,t.z));rejectedRoutes++;continue;}
 added.push(...trial);sites.push([v.x,v.z]);for(let i=0;i<floor.length;i++)ds[i]=Math.min(ds[i],distance(v,floor[i]));did=true;break;}
 if(!did)break;
 }
 const voxels=[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),after=audit({...bp,voxels});if(after.over5>=before.over5||after.max>before.max||!reach())throw Error('bearing failed');
 return {...bp,voxels,sourceSupportAudits:[...bp.sourceSupportAudits,...sites.map(([x,z])=>({x,z,roofElevation:6}))],b8S04Bearing:{sourceOnly:true,quotaDelta:0,sites,added,before,after,initialReach,reachable:reach(),fixtureBoxes:fixtures.length,doorBoxes:doorBoxes.length,sweeps:sweeps.length,selectedChecks,rejectedPhysical,rejectedRoutes}};
}

