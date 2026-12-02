// S16: isolated candidate producer contact, window, and fall-edge audit.
// A connected physical contact graph is not engineering load approval.
import {joineryShape} from '../../block-packs/pack-2/joinery.mjs';
import {pack2Shape} from '../../block-packs/pack-2/definitions.mjs';
import {pack3RoofById} from '../../block-packs/pack-3/roofing-materials.mjs';
import {pack4BuilderAsset} from '../../block-packs/pack-4/builder-handoff.mjs';
const eps=1e-8,full=[0,0,0,1,1,1],K=a=>a.join(',');
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>eps);
const shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
const face=(a,b,axis)=>Math.abs(a[axis+3]-b[axis])<eps&&[0,1,2].filter(i=>i!==axis).every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>eps);
export function auditSession16Lighthouse(bp){
 if(!['r1:lighthouse:desert:small:004','r1:lighthouse:snow:medium:002'].includes(bp.id))throw Error('ownership fence');
 const cells=new Map(),windows=[],stats={id:bp.id,sourceCells:bp.placements.length,windowCount:0,windowCollisionBoxes:0,windowVisibleBoxes:0,windowNeighborComparisons:0,windowFrames:0,contactComparisons:0,contactEdges:0,groundedCells:0,unrooted:[],roofContacts:0,roofMissing:[],guardSamples:0,guardGaps:[],windowConflicts:[],loadQualified:false,controllerQualified:false,livePlaced:false};
 for(const p of bp.placements){let b;if(p.asset.startsWith('live:'))b=[full];else if(p.asset==='pack2:013')b=pack2Shape(59,0).boxes;else if(p.asset==='pack2:017')b=joineryShape(64,{rotation:p.joineryRotation,variant:'lower',open:false}).boxes;else if(p.asset==='pack3:023'||p.asset==='pack3:025')b=pack3RoofById(p.asset==='pack3:023'?109:111).collision.boxes;else if(p.asset==='pack4:030'){const w=pack4BuilderAsset(p.asset,{rotation:p.orientation});b=w.collision;windows.push(p);stats.windowCount++;stats.windowCollisionBoxes+=b.length;stats.windowVisibleBoxes+=w.visible.length;}else throw Error('unknown '+p.asset);if(cells.has(K(p.at)))throw Error('duplicate');cells.set(K(p.at),{p,boxes:b.map(v=>shift(v,p.at))});}
 const adj=new Map([...cells.keys()].map(k=>[k,[]])),roots=[];
 for(const [k,a] of cells){if(a.p.role==='foundation'&&a.p.at[1]===0)roots.push(k);for(const axis of [0,1,2]){const at=[...a.p.at];at[axis]++;const nk=K(at),b=cells.get(nk);if(!b)continue;let hit=false;for(const x of a.boxes)for(const y of b.boxes){stats.contactComparisons++;if(face(x,y,axis))hit=true;}if(hit){adj.get(k).push(nk);adj.get(nk).push(k);stats.contactEdges++;if(axis===1&&b.p.role==='roof')stats.roofContacts++;}else if(axis===1&&b.p.role==='roof')stats.roofMissing.push(b.p.at);}}
 const visited=new Set(roots),q=[...roots];for(let i=0;i<q.length;i++)for(const n of adj.get(q[i]))if(!visited.has(n)){visited.add(n);q.push(n);}stats.groundedCells=visited.size;for(const [k,c] of cells)if(!visited.has(k))stats.unrooted.push({at:c.p.at,role:c.p.role});
 for(const p of windows){const [x,y,z]=p.at,k=K(p.at),w=cells.get(k);const below=cells.get(K([x,y-1,z])),above=cells.get(K([x,y+1,z]));if(below&&above&&below.p.asset==='pack2:013'&&above.p.asset==='pack2:013')stats.windowFrames++;else stats.windowConflicts.push({at:p.at,reason:'missing oak lintel or sill'});for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dy&&!dz)continue;const n=cells.get(K([x+dx,y+dy,z+dz]));if(n)for(const a of w.boxes)for(const b of n.boxes){stats.windowNeighborComparisons++;if(overlap(a,b))stats.windowConflicts.push({at:p.at,neighbor:n.p.at,reason:'positive collision overlap'});}}}
 // Stair side-wall and enclosed gallery edge samples. Exempt only the two authored stair entry lanes.
 const stairs=bp.placements.filter(p=>p.role==='stair'),minZ=Math.min(...stairs.map(p=>p.at[2])),maxZ=Math.max(...stairs.map(p=>p.at[2]));
 function guard(at,axis,plane,y0,y1){stats.guardSamples++;const c=cells.get(K(at)),other=axis===0?2:0;const ok=c?.boxes.some(b=>b[axis]<=plane+eps&&b[axis+3]>=plane-eps&&b[1]<=y0+eps&&b[4]>=y1-eps&&b[other+3]-b[other]>=1-eps);if(!ok)stats.guardGaps.push({at,axis,plane,y0,y1});}
 for(const p of stairs){const [x,y,z]=p.at;if(z===minZ)guard([x,y+1,z-1],2,z,y+1,y+2);if(z===maxZ)guard([x,y+1,z+1],2,z+1,y+1,y+2);}
 const {min,max}=bp.upperNavigation.room,gy=min[1];for(let z=min[2]-1;z<=max[2];z++){if(z!==minZ&&z!==maxZ)guard([min[0]-1,gy,z],0,min[0],gy,gy+1);guard([max[0],gy,z],0,max[0],gy,gy+1);}for(let x=min[0];x<max[0];x++){guard([x,gy,min[2]-1],2,min[2],gy,gy+1);guard([x,gy,max[2]],2,max[2],gy,gy+1);}
 return stats;
}
