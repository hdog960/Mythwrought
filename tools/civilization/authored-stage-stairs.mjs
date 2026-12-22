import {createHash} from 'node:crypto';
import {BLOCK,collides} from '../../src/voxel.mjs';
import {orientedTradeShape} from '../../src/civilization/trade-materializer.mjs';

const exactOriginals=new Map([['r2:theater:enchanted-forest:medium:01',{
  digest:'4dcfbda9320fd0748b1cbb1c9b23fa728d40bc828a661b8e48d6b356cfdb0a13',anchors:['7,2,13','21,2,13'],
}]]);
const STAIR='pack1:008', quant=20, half=10;
const deny=reason=>({ok:false,reason,grantsAuthority:false});
const exactPoint=p=>p&&['x','y','z'].every(k=>Number.isSafeInteger(p[k]));
const key=p=>[p.x,p.y,p.z].join();

function checkSourceClearance(blueprint,stair,orientation,variant){
  const {x,y,z,lowerLanding:lo,upperLanding:hi}=stair;
  const cells=blueprint.voxels.filter(v=>Math.abs(v.x-x)<=3&&Math.abs(v.z-z)<=3&&v.y>=y-2&&v.y<y+4);
  const geometry=cells.flatMap(v=>{
    const candidate=v===stair;
    const shape=orientedTradeShape(v.material,candidate?orientation:v.orientation??0,0,candidate?variant:v.physicalVariant);
    return shape.collisionBoxes.map(box=>box.map((n,i)=>n+[v.x,v.y,v.z][i%3]));
  });
  const world={get:()=>BLOCK.AIR,stagedNonblockCollision:q=>geometry.some(r=>
    [0,1,2].every(i=>q[i+3]>r[i]+1e-5&&q[i]<r[i+3]-1e-5))};
  return checkStageStairRoute(world,(point)=>point,{at:[x,y,z],
    lowerTarget:[lo.x+.5,lo.y+1,lo.z+.5],upperTarget:[hi.x+.5,hi.y+1,hi.z+.5]});
}

// Run the same local half-step witness against the actual placed native collision
// owners when called by mounted qualification. Transform continuous coordinates.
export function checkStageStairRoute(world,transform,{at:[x,y,z],lowerTarget,upperTarget},capture=false){
  const collision=(a,b,c)=>collides(world,...transform([a/quant,b/quant,c/quant],0));
  const stand=([a,b,c])=>!collision(a,b,c)&&collision(a,b-.04,c);
  const pose=point=>point.map(n=>n*quant);
  const path=(start,goal)=>{
    if(!stand(start)||!stand(goal))return false;
    const queue=[start],seen=new Set([String(start)]),prev=new Map([[String(start),null]]);
    for(const p of queue){
      if(String(p)===String(goal)){if(!capture)return true;const path=[];for(let v=p;v;v=prev.get(String(v)))path.unshift(v);return path.map(v=>transform(v.map(n=>n/quant),0));}
      for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]])for(const b of [p[1],p[1]+half,p[1]-half]){
        const q=[p[0]+dx,b,p[2]+dz],s=Math.max(b,p[1]),k=String(q);
        if(q[0]<(x-1)*quant||q[0]>(x+2)*quant||q[2]<z*quant-14||q[2]>z*quant+14||
           b<y*quant||b>(y+1)*quant||seen.has(k)||!stand(q)||collision(p[0],s,p[2])||
           collision(p[0]+dx/2,s,p[2]+dz/2)||collision(q[0],s,q[2]))continue;
        seen.add(k);prev.set(k,p);queue.push(q);
      }
    }
    return false;
  };
  return {forward:path(pose(lowerTarget),pose(upperTarget)),reverse:path(pose(upperTarget),pose(lowerTarget))};
}

// Only exact authorized source identity and marked stage stairs. Use authored
// upper landing direction, not fallback yaw or a visually workable detour.
export function resolveAuthoredStageStairs(blueprint,sourceVersion){
  const accepted=exactOriginals.get(blueprint?.id);
  if(!accepted||sourceVersion!==accepted.digest||blueprint.category!=='theater'||!Array.isArray(blueprint.voxels)||
     createHash('sha256').update(JSON.stringify(blueprint)).digest('hex')!==sourceVersion)return deny('unproved-stage-stair-source');
  const candidates=blueprint.voxels.filter(v=>v.role==='stage-stair-candidate');
  if(candidates.map(key).sort().join(';')!==[...accepted.anchors].sort().join(';'))return deny('changed-stage-stair-anchors');
  const choices=[];
  for(const stair of candidates){
    const {x,y,z,lowerLanding:lo,upperLanding:hi}=stair;
    if(stair.material!==STAIR||stair.kind!=='fixture'||stair.shapeRotationStatus!=='unresolved-symbolic'||
       stair.intendedFacing!=='stage'||stair.orientation!==undefined||stair.physicalVariant!==undefined||
       !exactPoint(lo)||!exactPoint(hi)||lo.y!==y-1||hi.y!==y||lo.x!==x||lo.z!==z-1||
       hi.z!==z||Math.abs(hi.x-x)!==1)return deny('unproved-stage-stair-direction');
    const edge=hi.x>x?1:0;
    const options=[0,1,2,3].filter(orientation=>{
      const {collisionBoxes}=orientedTradeShape(STAIR,orientation,0,'lower');
      // High tread must be flush along the complete authored lateral stage edge.
      return collisionBoxes.some(r=>r[1]===.5&&r[4]===1&&r[2]===0&&r[5]===1&&r[edge?3:0]===edge);
    });
    if(options.length!==1)return deny('ambiguous-stage-stair-edge');
    const orientation=options[0],variant='lower';
    let proof;
    try{proof=checkSourceClearance(blueprint,stair,orientation,variant);}catch{return deny('unknown-local-stock-geometry');}
    if(!proof.forward||!proof.reverse)return deny('no-bidirectional-stage-stair-clearance');
    choices.push({at:[x,y,z],asset:STAIR,orientation,variant,sourceClearance:proof});
  }
  return {ok:true,sourceVersion,choices,nativeIntrinsic:'not-run',grantsAuthority:false};
}
