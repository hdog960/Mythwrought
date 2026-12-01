// S04 material-agnostic occupied XYZ comparison, all 8 planar D4 transforms.
// Exact normalized cell sets; no scale normalization, no semantic/layout threshold claim.
export function normalizedVolume(bp,turn=0,mirror=false){
 const pts=bp.placements.map(p=>{let [x,y,z]=p.at;if(mirror)x=-x;for(let i=0;i<turn;i++)[x,z]=[-z,x];return [x,y,z];});
 const lo=[0,1,2].map(i=>Math.min(...pts.map(p=>p[i])));
 return new Set(pts.map(p=>p.map((v,i)=>v-lo[i]).join(',')));
}
export function compareOccupiedD4(a,b){const v=normalizedVolume(a),rows=[];for(const mirror of [false,true])for(let turn=0;turn<4;turn++){const w=normalizedVolume(b,turn,mirror);let common=0;for(const k of w)if(v.has(k))common++;rows.push({mirror,turn,common,union:v.size+w.size-common,iou:common/(v.size+w.size-common),exact:common===v.size&&common===w.size});}return {a:a.id,b:b.id,maxIoU:Math.max(...rows.map(r=>r.iou)),exactClone:rows.some(r=>r.exact),transforms:rows};}
