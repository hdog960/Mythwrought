import assert from'node:assert/strict';

/** Exact bounded whole-source silhouette preflight. Every populated 56×40
 * projected bin is sampled at its nearest authored cell centre. A coarse
 * face ray can overlook a tree at the silhouette edge; any foreign first
 * solid or Pack5 hit here is a strict refusal. No renderer or admission credit. */
export function screenDenseWholeSilhouette(world,rows,view,aspect,{ray,stockCamera}={}){assert(typeof ray==="function"&&typeof stockCamera==="function");
 assert(Array.isArray(rows)&&rows.length&&rows.every(r=>Array.isArray(r.at)&&r.at.length===3&&r.at.every(Number.isSafeInteger)));
 const{camera:{eye,forward,right,up,tan}}=stockCamera(view.seat,view.target,aspect),source=new Set(rows.map(r=>r.at.join(','))),bins=new Map();let skipped=0;
 for(const{at}of rows){const x=at[0]+.5-eye[0],y=at[1]+.5-eye[1],z=at[2]+.5-eye[2],dot=q=>x*q[0]+y*q[1]+z*q[2],depth=dot(forward);if(depth<=0){skipped++;continue;}const u=dot(right)/(depth*tan*aspect),v=dot(up)/(depth*tan);if(Math.max(Math.abs(u),Math.abs(v))>.95){continue;}const key=[Math.floor((1+u)*28),Math.floor((1+v)*20)].join(',');if(!bins.has(key)||depth<bins.get(key).depth)bins.set(key,{depth,d:[x,y,z],at});}
 assert(bins.size<=2240);let hit=0,blocked=0,miss=0,foreign=[];for(const{d,at}of bins.values()){const limit=Math.hypot(...d)+1,solid=ray(world,eye,d,limit,{includeNaturalPack2Water:true}),pack=world.pack5Layer?.raycast(eye,d,solid?.distance??limit),r=pack&&(!solid||pack.distance<solid.distance)?pack.cell:solid?.hit;if(!r)miss++;else if(source.has(r.join(',')))hit++;else{blocked++;if(foreign.length<10)foreign.push({hit:r,target:at});}}
 return{schema:'mythwrought.dense-whole-source-silhouette.v1',candidateOnly:true,grid:[56,40],bins:bins.size,hit,blocked,miss,behind:skipped,foreign,ready:bins.size>0&&hit>0&&blocked===0&&miss===0&&skipped===0};
}
export function denseWholeSilhouetteClear(p){return p?.schema==='mythwrought.dense-whole-source-silhouette.v1'&&p.candidateOnly===true&&p.ready===true&&p.bins>0&&p.bins<=2240&&p.hit===p.bins&&p.blocked===0&&p.miss===0&&p.behind===0&&p.foreign.length===0;}
/** Run on cheap-scored shortlist only, max 40 candidates; never waive a failed view. */
export function denseWholeSilhouetteShortlist(world,rows,ordered,aspect,{maxCandidates=40,maxPasses=12,expired=()=>false,ray,stockCamera}={}){assert(Number.isSafeInteger(maxCandidates)&&maxCandidates>0&&maxCandidates<=40&&Number.isSafeInteger(maxPasses)&&maxPasses>0&&maxPasses<=40);const ready=[],refused=[],groups=Array.from({length:8},()=>[]);for(const v of ordered){const angle=Number.isFinite(v.angle)?v.angle:0;groups[Math.floor(((angle%(2*Math.PI)+2*Math.PI)%(2*Math.PI))/(Math.PI/4))].push(v);}const balanced=[];for(let i=0;balanced.length<maxCandidates&&groups.some(g=>i<g.length);i++)for(const g of groups)if(g[i]&&balanced.length<maxCandidates)balanced.push(g[i]);let examined=0;for(const v of balanced){if(examined>=maxCandidates||ready.length>=maxPasses||expired())break;examined++;const denseSilhouette=screenDenseWholeSilhouette(world,rows,v,aspect,{ray,stockCamera});if(denseWholeSilhouetteClear(denseSilhouette))ready.push({...v,denseSilhouette});else refused.push({label:v.label,blocked:denseSilhouette.blocked,miss:denseSilhouette.miss,bins:denseSilhouette.bins});}return{ready,refused,examined,bounded:examined<=maxCandidates};}


/** Existing sealed camera plans also gate before any actual launch. This is
 * runtime recomputation over the authenticated mounted bank, never mere
 * acceptance of prefilled diagnostic fields. */
export function requireDenseWholeSourcePlan(world,rows,plan,{ray,stockCamera}={}){assert(plan?.ready&&Array.isArray(plan.views)&&plan.views.length>=2&&plan.views.slice(0,2).every(v=>!v.kind));const proofs=plan.views.slice(0,2).map(v=>screenDenseWholeSilhouette(world,rows,v,plan.aspect,{ray,stockCamera}));assert(proofs.every(denseWholeSilhouetteClear),'Dense whole-source silhouette preflight refused a foreground or missed source ray');return proofs;}
