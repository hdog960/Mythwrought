// Read-only S11 support-path witnesses. Never fill inherited openings or equipment.
import {getBuilderCSession10InheritedRepairs} from './session10-inherited-footings.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
export function auditInterruptedBulkheads(bp){
 const cells=new Map(bp.modules.flatMap(m=>m.cells.map(c=>[key(...c.slice(0,3)),{material:c[3],role:m.role}])));
 const footings=new Set(bp.bulkheadFootingSuccessor.footings), wall=bp.biome==='snow'?'pack1:002':'pack5:080';
 const get=(x,y,z)=>cells.get(key(x,y,z));
 const result=[];
 for(const [x,y,z] of bp.bulkheadFootingSuccessor.excludedInterruptedColumns){
  if(y!==7||get(x,y-1,z)?.material!==wall||get(x,y-2,z)?.material!==wall)throw Error('lintel scope changed');
  const equipment=get(x,2,z)?.role==='equipment-store'&&get(x,3,z)?.role==='equipment-store';
  const opening=[2,3,4].every(yy=>!get(x,yy,z));
  if(equipment===opening)throw Error('ambiguous protected interruption');
  const queue=[{at:[x,z],path:[[x,z]]}],seen=new Set([key(x,0,z)]),anchors=[];
  for(let n=0;n<queue.length;n++){
   const {at:[xx,zz],path}=queue[n];
   if(footings.has(key(xx,1,zz))){
    if(get(xx,1,zz)?.material!=='pack1:002'||get(xx,0,zz)?.material!=='builtin:stone'||!Array.from({length:y-2},(_,i)=>get(xx,i+2,zz)?.material===wall).every(Boolean))throw Error('invalid anchor');
    anchors.push({at:[xx,zz],path,distance:path.length-1});
   }
   for(const [dx,dz] of dirs){const nx=xx+dx,nz=zz+dz,k=key(nx,0,nz);
    if(!seen.has(k)&&get(nx,y-1,nz)?.material===wall&&get(nx,y-2,nz)?.material===wall){seen.add(k);queue.push({at:[nx,nz],path:[...path,[nx,nz]]});}
   }
  }
  if(anchors.length<2||anchors[0].distance!==1||anchors[1].distance>2)throw Error('bounded lateral anchor witness missing');
  result.push({at:[x,y,z],type:equipment?'equipment':'opening',reachableAnchors:anchors.length,anchors:anchors.slice(0,2)});
 }
 if(result.length!==12||result.filter(r=>r.type==='opening').length!==8)throw Error('interruption scope changed');
 return {id:bp.id,witnesses:result,quotaDelta:0,changedCells:0,structuralStrengthQualified:false,terrainContactQualified:false};
}
export function getBuilderCSession11SupportWitnesses(){return getBuilderCSession10InheritedRepairs().map(auditInterruptedBulkheads);}
