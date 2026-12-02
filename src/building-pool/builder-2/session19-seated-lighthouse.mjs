// Isolated effective consumer of the S18 seat geometry. No registry, runtime or save ABI changes.
import {getBuilder2Session16BeaconBearing} from './session16-beacon-bearing.mjs';
import {buildSession18WindowSeats} from './session18-window-seats.mjs';
import {joineryShape} from '../../block-packs/pack-2/joinery.mjs';
import {pack2Shape} from '../../block-packs/pack-2/definitions.mjs';
import {pack3RoofById} from '../../block-packs/pack-3/roofing-materials.mjs';
import {pack4BuilderAsset} from '../../block-packs/pack-4/builder-handoff.mjs';
const E=1e-7,K=a=>a.join(','),full=[0,0,0,1,1,1],shift=(b,a)=>b.map((v,i)=>v+a[i%3]);
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>E);
const face=(a,b,i)=>Math.abs(a[i+3]-b[i])<E&&[0,1,2].filter(j=>j!==i).every(j=>Math.min(a[j+3],b[j+3])-Math.max(a[j],b[j])>E);
const contact=(a,b)=>[0,1,2].some(i=>face(a,b,i)||face(b,a,i));
function boxMesh(b){const out=[];for(let ax=0;ax<3;ax++)for(const side of [0,1]){const u=(ax+1)%3,v=(ax+2)%3,n=[0,0,0];n[ax]=side?1:-1;const q=[[0,0],[1,0],[1,1],[0,1]].map(([i,j])=>{const p=[0,0,0];p[ax]=b[ax+side*3];p[u]=b[u+i*3];p[v]=b[v+j*3];return p});for(const i of side?[0,1,2,0,2,3]:[0,2,1,0,3,2])out.push(...q[i],...n,.56,.34,.18,1);}return out;}
function sameBox(a,b){return a.length===6&&a.every((v,i)=>Math.abs(v-b[i])<E);}
function validateSeatMesh(b,mesh){if(mesh.length!==360)throw Error('seat mesh stride');let triangles=0;for(let i=0;i<mesh.length;i+=30){const p=[mesh.slice(i,i+3),mesh.slice(i+10,i+13),mesh.slice(i+20,i+23)],n=mesh.slice(i+3,i+6),u=p[1].map((v,j)=>v-p[0][j]),v=p[2].map((v,j)=>v-p[0][j]),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(cross.reduce((s,x,j)=>s+x*n[j],0)<=E||p.some(a=>a.some((x,j)=>x<b[j]-E||x>b[j+3]+E)))throw Error('mesh winding/bounds');triangles++;}return triangles;}
export function buildSeatedLighthouse(bp){
 const seats=buildSession18WindowSeats(bp),bySeat=new Map(seats.seats.map(s=>[K(s.at),s])),cells=new Map(),windows=[];
 const stats={id:bp.id,cells:bp.placements.length,windows:0,windowBoxes:0,seatBoxes:0,selectionChecks:0,seatTriangles:0,originalMeshVertices:0,contactComparisons:0,contactEdges:0,rooted:0,unrooted:[],windowNeighborComparisons:0,windowInternalComparisons:0,windowInternalConnected:0,roofContacts:0,conflicts:[],productionPlaced:false,loadQualified:false,controllerQualified:false};
 for(const p of bp.placements){let boxes,physical=null;if(p.asset.startsWith('live:'))boxes=[full];else if(p.asset==='pack2:013')boxes=pack2Shape(59,0).boxes;else if(p.asset==='pack2:017')boxes=joineryShape(64,{rotation:p.joineryRotation,variant:'lower',open:false}).boxes;else if(['pack3:023','pack3:025'].includes(p.asset))boxes=pack3RoofById(p.asset==='pack3:023'?109:111).collision.boxes;else if(p.asset==='pack4:030'){
 const w=pack4BuilderAsset(p.asset,{rotation:p.orientation}),s=bySeat.get(K(p.at));if(!s||s.rotation!==w.rotation||s.candidateId!==w.id)throw Error('seat lineage mismatch');
 const seatMesh=s.collision.flatMap((b,i)=>{if(!sameBox(b,s.selection[i]))throw Error('seat selection drift');stats.selectionChecks++;const m=boxMesh(b);stats.seatTriangles+=validateSeatMesh(b,m);return m;});
 boxes=[...w.collision,...s.collision];const opaque=new Float32Array(w.previewMesh.opaque.length+seatMesh.length);opaque.set(w.previewMesh.opaque);opaque.set(seatMesh,w.previewMesh.opaque.length);
 physical={collision:boxes,selection:[...w.selection,...s.selection],visible:[...w.visible,...s.collision],mesh:{opaque,translucent:w.previewMesh.translucent.slice(),stride:10},state:{id:w.id,rotation:w.rotation},sidecarVersion:1,productionPlacement:false};
 stats.originalMeshVertices+=(w.previewMesh.opaque.length+w.previewMesh.translucent.length)/10;stats.windows++;stats.windowBoxes+=boxes.length;stats.seatBoxes+=s.collision.length;
 // Every glass or bevel box must connect to the seated union; pre-existing overlapping glass boxes are intentional.
 const seen=new Set([0]),q=[0];for(let i=0;i<q.length;i++)for(let j=0;j<boxes.length;j++){if(j===q[i])continue;stats.windowInternalComparisons++;if(!seen.has(j)&&(overlap(boxes[q[i]],boxes[j])||contact(boxes[q[i]],boxes[j]))){seen.add(j);q.push(j);}}if(seen.size!==boxes.length)throw Error('disconnected interior window component');stats.windowInternalConnected++;
 }else throw Error('unsupported source asset '+p.asset);
 if(cells.has(K(p.at)))throw Error('duplicate source cell');const c={p,boxes:boxes.map(b=>shift(b,p.at)),physical};cells.set(K(p.at),c);if(physical)windows.push(c);}
 const adj=new Map([...cells.keys()].map(k=>[k,[]])),roots=[];
 for(const [k,a] of cells){if(a.p.role==='foundation'&&a.p.at[1]===0)roots.push(k);for(let axis=0;axis<3;axis++){const at=[...a.p.at];at[axis]++;const nk=K(at),b=cells.get(nk);if(!b)continue;let hit=false;for(const x of a.boxes)for(const y of b.boxes){stats.contactComparisons++;if(face(x,y,axis))hit=true;}if(hit){adj.get(k).push(nk);adj.get(nk).push(k);stats.contactEdges++;if(axis===1&&b.p.role==='roof')stats.roofContacts++;}}}
 const seen=new Set(roots),q=[...roots];for(let i=0;i<q.length;i++)for(const n of adj.get(q[i]))if(!seen.has(n)){seen.add(n);q.push(n);}stats.rooted=seen.size;for(const [k,c] of cells)if(!seen.has(k))stats.unrooted.push(c.p.at);
 for(const w of windows){const [x,y,z]=w.p.at;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dy&&!dz)continue;const n=cells.get(K([x+dx,y+dy,z+dz]));if(n)for(const a of w.boxes)for(const b of n.boxes){stats.windowNeighborComparisons++;if(overlap(a,b))stats.conflicts.push({window:w.p.at,neighbor:n.p.at});}}}
 if(stats.unrooted.length||stats.conflicts.length||stats.windows!==seats.seats.length)throw Error(JSON.stringify(stats));
 return {id:bp.id,stats,getPhysical(at){return cells.get(K(at))?.physical??null;},getCollision(at){return cells.get(K(at))?.boxes??null;}};
}
export function getSession19SeatedLighthouses(){return getBuilder2Session16BeaconBearing().map(buildSeatedLighthouse);}
