import assert from 'node:assert/strict';
const at=value=>{const n=Date.parse(value);assert(Number.isFinite(n),'Exact UTC timestamp required');return n;};
/** Exclude only verified inactive intervals, never active diagnosis or ordinary wait. Merge overlaps once. */
export function activeCatalogClock({firstDispatch,publishedUtc,usagePauses=[],fixWaits=[]}){
 const started=at(firstDispatch),finished=at(publishedUtc);assert(finished>=started);
 const ranges=[];let usageMs=0,fixMs=0;
 for(const [kind,rows] of [['usage',usagePauses],['shared-fix',fixWaits]])for(const row of rows){
  assert(row.startUtc&&row.endUtc&&row.evidence&&row.resumeEvidence,'Verified pause and resume required');
  if(kind==='shared-fix'){assert(row.owner&&row.blocker&&row.schema==='mythwrought.catalog-fix-wait.v1','Exact shared fix owner and blocker required');}
  const a=at(row.startUtc),b=at(row.endUtc);assert(a>=started&&b<=finished&&b>=a,'Pause outside active assignment');ranges.push([a,b]);if(kind==='usage')usageMs+=b-a;else fixMs+=b-a;
 }
 ranges.sort((a,b)=>a[0]-b[0]);const union=[];for(const r of ranges){const last=union.at(-1);if(last&&r[0]<=last[1])last[1]=Math.max(last[1],r[1]);else union.push([...r]);}
 const excludedMs=union.reduce((n,[a,b])=>n+b-a,0),wallMs=finished-started;return {wallMs,activeMs:wallMs-excludedMs,excludedMs,usageMs,fixMs,overlapMs:usageMs+fixMs-excludedMs,union};
}
