// EN14 same-ID source successor: enclose Sundial approach instead of punching an exterior hole.
import {getEn12ReinforcedBuildings,lintelContactPaths} from './en12-physical-overlays.mjs';
import {auditEn13Pairs} from './en13-physical-overlays.mjs';
import {getEn14Buildings} from './en14-buildings.mjs';
const k=(x,y,z)=>[x,y,z].join(','),dirs=[[0,-1],[1,0],[0,1],[-1,0]];
export function repairSundialApproach(bp){
 if(bp.id!=='r2:market-square:desert:medium:02'||bp.reinforcement?.sites?.length!==2)throw Error('wrong effective predecessor');
 const m=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v])),removed=[],added=[];
 for(const x of [37,38])for(let y=2;y<=4;y++){const id=k(x,y,29),v=m.get(id);if(v?.kind!=='wall'||v.material!=='pack2:013'||v.role!=='exterior')throw Error('unexpected obstruction');removed.push(v);m.delete(id);}
 for(const x of [36,37,38])for(let y=0;y<=7;y++){
  const id=k(x,y,28);if(m.has(id))throw Error('occupied extension');
  const v={x,y,z:28,kind:y===0?'foundation':y===1?'floor':y<=5?'wall':'roof',material:y===0?'pack1:002':y===7?'pack3:023':'pack2:013',...(y>=2&&y<=5?{role:'EN14 exterior enclosure'}:y===6?{role:'full oak deck'}:y===7?{role:'deck-backed roof covering'}:{})};
  m.set(id,v);added.push(v);
 }
 const floor=new Set([...m.values()].filter(v=>v.kind==='floor').map(v=>k(v.x,1,v.z))),entrances=new Set(bp.openings.filter(o=>o.type==='entrance').map(o=>k(o.x,1,o.z)));
 for(const f of floor){const [x,,z]=f.split(',').map(Number);if(dirs.some(([dx,dz])=>!floor.has(k(x+dx,1,z+dz)))&&!entrances.has(f))for(let y=2;y<=4;y++)if(!m.has(k(x,y,z)))throw Error('unintended exterior aperture '+f);}
 const walk=(x,z)=>floor.has(k(x,1,z))&&[2,3,4].every(y=>!m.has(k(x,y,z)));
 const e=bp.openings.find(o=>o.type==='entrance'),q=[[e.x,e.z]],seen=new Set([k(e.x,1,e.z)]);
 for(let i=0;i<q.length;i++)for(const [dx,dz] of dirs){let x=q[i][0]+dx,z=q[i][1]+dz,id=k(x,1,z);if(walk(x,z)&&!seen.has(id)){q.push([x,z]);seen.add(id);}}
 for(const f of floor){const [x,,z]=f.split(',').map(Number);if(walk(x,z)&&!seen.has(f))throw Error('disconnected floor');}
 for(const t of [...bp.routeTargets,...bp.openings.filter(o=>o.type!=='window')])if(!seen.has(k(t.x,1,t.z)))throw Error('blocked target');
 return {...bp,voxels:[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...[36,37,38].map(x=>({x,z:28,roofElevation:6}))],approachRepair:{originalId:bp.id,quotaDelta:0,sourceOnly:true,removed,added,reachable:seen.size}};
}
export function getEn14Sundial(){return repairSundialApproach(getEn12ReinforcedBuildings()[0]);}
export function getEn14AffectedDoorAudit(api){
 const b=getEn14Sundial(),pair=b.openings.filter(o=>o.type==='internal-doorway'&&o.x===39&&(o.z===29||o.z===30));
 return [...auditEn13Pairs({...b,openings:pair},api,['internal-doorway']),...getEn14Buildings().flatMap(bp=>auditEn13Pairs(bp,api))];
}
export function getEn14AffectedLintels(api){return lintelContactPaths(getEn14Sundial(),api).filter(p=>p.at[0]===39&&[29,30].includes(p.at[2]));}
