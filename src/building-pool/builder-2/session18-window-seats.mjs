// Isolated S18 window seating sidecar. The Pack4 source and blueprint cells remain immutable.
// Candidate-only contact geometry, not a released mount, weather seal, or structural load certificate.
import {pack4BuilderAsset} from '../../block-packs/pack-4/builder-handoff.mjs';
import {pack2Shape} from '../../block-packs/pack-2/definitions.mjs';
const EPS=1e-8,K=a=>a.join(','),full=[0,0,0,1,1,1];
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>EPS);
const area=(a,b)=>Math.max(0,Math.min(a[3],b[3])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[5],b[5])-Math.max(a[2],b[2]));
const touchY=(a,b)=>Math.abs(a[4]-b[1])<EPS&&area(a,b)>EPS;
const translate=(b,at)=>b.map((v,i)=>v+at[i%3]);
const fence=new Set(['r1:lighthouse:desert:small:004','r1:lighthouse:snow:medium:002']);
function meshBox(b){
 const [x,y,z,X,Y,Z]=b,vs=[[x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]];
 const faces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];
 return faces.flatMap(([a,c,d,e])=>[...vs[a],...vs[c],...vs[d],...vs[a],...vs[d],...vs[e]]);
}
export function buildSession18WindowSeats(bp){
 if(!fence.has(bp.id))throw Error('ownership fence');
 const cells=new Map(bp.placements.map(p=>[K(p.at),p])), oak=pack2Shape(59,0).boxes;
 if(JSON.stringify(oak)!==JSON.stringify([full]))throw Error('oak producer drift');
 const seats=[],stats={id:bp.id,windows:0,seatBoxes:0,paneComparisons:0,neighborComparisons:0,seatPairComparisons:0,positiveContacts:0,meshTriangles:0,selectionBoxes:0,sourceUnchanged:true,failures:[],mountQualified:false,loadQualified:false,weatherQualified:false,livePlaced:false};
 for(const p of bp.placements.filter(p=>p.role==='window')){
  const w=pack4BuilderAsset(p.asset,{rotation:p.orientation}),[x,y,z]=p.at;
  if(p.asset!=='pack4:030'||w.id!==159||w.collision.length!==5||w.mount!=='opening')throw Error('window producer drift');
  const ymin=Math.min(...w.collision.map(b=>b[1])),ymax=Math.max(...w.collision.map(b=>b[4]));
  const lower=w.collision.filter(b=>Math.abs(b[1]-ymin)<EPS),upper=w.collision.filter(b=>Math.abs(b[4]-ymax)<EPS);
  // Use two actual extremal bevel/rail strips, not a made-up full-cell glass hull.
  const pick=rows=>[...rows].sort((a,b)=>area(b,b)-area(a,a))[0];
  const lo=pick(lower),hi=pick(upper);
  const boxes=[[lo[0],0,lo[2],lo[3],ymin,lo[5]],[hi[0],ymax,hi[2],hi[3],1,hi[5]]];
  const below=cells.get(K([x,y-1,z])),above=cells.get(K([x,y+1,z]));
  if(below?.asset!=='pack2:013'||above?.asset!=='pack2:013')throw Error('missing exact oak sill/lintel');
  for(const b of boxes){if(b.some(v=>v<0||v>1)||![0,1,2].every(i=>b[i+3]>b[i]))throw Error('invalid seat bounds');for(const a of w.collision){stats.paneComparisons++;if(overlap(a,b))stats.failures.push({at:p.at,reason:'glass overlap'});}const world=translate(b,p.at);for(const [dy,n] of [[-1,below],[1,above]])for(const a of oak){stats.neighborComparisons++;if(overlap(world,translate(a,n.at)))stats.failures.push({at:p.at,reason:'oak overlap'});}}
  stats.seatPairComparisons++;if(overlap(...boxes))stats.failures.push({at:p.at,reason:'seat overlap'});
  const [low,high]=boxes,contacts=[touchY(translate(full,below.at),translate(low,p.at)),lower.some(a=>touchY(low,a)),upper.some(a=>touchY(a,high)),touchY(translate(high,p.at),translate(full,above.at))];
  stats.positiveContacts+=contacts.filter(Boolean).length;if(contacts.some(v=>!v))stats.failures.push({at:p.at,reason:'unseated contact'});
  const mesh=boxes.flatMap(meshBox);stats.meshTriangles+=mesh.length/9;stats.windows++;stats.seatBoxes+=boxes.length;stats.selectionBoxes+=boxes.length;
  seats.push({at:[...p.at],candidateId:w.id,rotation:w.rotation,material:'candidate-oak-seating',collision:boxes,selection:boxes.map(b=>[...b]),mesh,contacts,productionPlacement:false});
 }
 return {id:bp.id,seats,stats};
}
