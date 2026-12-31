import assert from'node:assert/strict';
import{isExactAuthoredRoofMissProbe}from'./prestige-authored-roof-same-bin-probe.mjs';

/** Exact bounded whole-source silhouette preflight. Every populated 56×40
 * projected bin is sampled at its nearest authored cell centre. A coarse
 * face ray can overlook a tree at the silhouette edge; any foreign first
 * solid or Pack5 hit here is a strict refusal. No renderer or admission credit. */
export function screenDenseWholeSilhouetteWithExactRoofProbe(world,rows,view,aspect,{ray,stockCamera,roofProbe}={}){assert(typeof ray==="function"&&typeof stockCamera==="function"&&isExactAuthoredRoofMissProbe(roofProbe));
 assert(Array.isArray(rows)&&rows.length&&rows.every(r=>Array.isArray(r.at)&&r.at.length===3&&r.at.every(Number.isSafeInteger)));
 const{camera:{eye,forward,right,up,tan}}=stockCamera(view.seat,view.target,aspect),source=new Set(rows.map(r=>r.at.join(','))),bins=new Map();let skipped=0;
 for(const{at}of rows){const x=at[0]+.5-eye[0],y=at[1]+.5-eye[1],z=at[2]+.5-eye[2],dot=q=>x*q[0]+y*q[1]+z*q[2],depth=dot(forward);if(depth<=0){skipped++;continue;}const u=dot(right)/(depth*tan*aspect),v=dot(up)/(depth*tan);if(Math.max(Math.abs(u),Math.abs(v))>.95){continue;}const key=[Math.floor((1+u)*28),Math.floor((1+v)*20)].join(',');if(!bins.has(key)||depth<bins.get(key).depth)bins.set(key,{depth,d:[x,y,z],at,bin:key.split(",").map(Number)});}
 assert(bins.size<=2240);let hit=0,blocked=0,miss=0,foreign=[],originalMisses=0,recoveredRoofBins=[],unrecoveredTargets=[];for(const{d,at,bin}of bins.values()){const limit=Math.hypot(...d)+1,solid=ray(world,eye,d,limit,{includeNaturalPack2Water:true}),pack=world.pack5Layer?.raycast(eye,d,solid?.distance??limit),r=pack&&(!solid||pack.distance<solid.distance)?pack.cell:solid?.hit;if(!r){originalMisses++;const audit=roofProbe({target:at,bin,view,originalMiss:true,originalBlocked:false});if(audit?.ok===true&&audit.reason==="actual-same-roof-same-bin-first-hit"&&audit.target?.join()===at.join()&&audit.bin?.join()===bin.join()&&audit.attempts?.at(-1)?.hit?.join()===at.join()){hit++;recoveredRoofBins.push({bin,target:at,audit});}else{miss++;if(unrecoveredTargets.length<20)unrecoveredTargets.push({bin,target:at,audit});}}else if(source.has(r.join(',')))hit++;else{blocked++;if(foreign.length<10)foreign.push({hit:r,target:at});}}
 return{schema:'mythwrought.dense-whole-source-silhouette.v1',candidateOnly:true,grid:[56,40],bins:bins.size,hit,blocked,miss,behind:skipped,foreign,originalMisses,recoveredRoofBins,unrecoveredTargets,ready:bins.size>0&&hit>0&&blocked===0&&miss===0&&skipped===0};
}
