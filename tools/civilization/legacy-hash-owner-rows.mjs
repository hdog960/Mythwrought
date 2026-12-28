import assert from 'node:assert/strict';
import { verifyHistoricalAdmittedReview } from './historical-admitted-owner-index.mjs';

// The old writer stored site receipt hashes, not embedded receipt objects.
// Never interpret a hash as geometry. Read the exact committed slot and use the
// existing full historical verifier, including approved role/contract/pair.
export function legacyHashOwnerRows({admission,base,readBlob}) {
  const raw=readBlob(base+'/review.json'), review=JSON.parse(raw);
  assert(Array.isArray(review.sites)&&review.sites.length===2&&
    review.sites.every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)),
    'Not an exact two-slot legacy hash review');
  const verified=verifyHistoricalAdmittedReview({admission,base,readBlob});
  const entry=review.entry??JSON.parse(readBlob(base+'/entry.json'));
  assert(typeof entry.role==='string'&&entry.role.length,'Missing official legacy role');
  for(let i=0;i<review.sites.length;i++){const receipt=JSON.parse(readBlob(base+'/site'+(i+1)+'.json'));assert.equal(receipt.subject.role,entry.role,'Foreign legacy site role');}
  return verified.actual.map(s=>{
    const g=s.full, region=s.scope.site.split(':').slice(-2).map(Number);
    assert.deepEqual([g.owner,g.version,g.scope?.site??g.site], [admission.canonicalId,admission.sourceVersion,s.scope.site]);
    assert.deepEqual([g.seed,g.origin,g.turns],[s.scope.seed,s.scope.origin,s.scope.turns]);
    return {owner:g.owner,version:g.version,seed:g.seed,region,origin:g.origin,dimensions:g.dimensions,
      turns:g.turns,road:g.road,placementSha256:g.placementSha256,pavingSha256:g.pavingSha256,
      pairSha256:s.pairPin,pairPath:s.pairArtifact,kind:'admitted',roadCoverage:s.roadCoverage,
      legacyReviewSha256:verified.reviewSha256,legacySiteReceiptSha256:s.siteReceiptSha256};
  });
}

// A marker can nominate an old receipt; it cannot supply its geometry or authorize a site.
export function matchesLegacyOwnerReference(ref,row,{positive=false}={}) {
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  if(ref.stage!=='admitted'||ref.owner!==row.owner||ref.version!==row.version||ref.seed!==row.seed||!same(ref.region,row.region)||!same(ref.dimensions,row.dimensions)||![ref.pairSha256,ref.nativePairSha256].every(p=>p==null||p===row.pairSha256))return false;
  if(!positive)return ref.origin==null&&(ref.turns==null||ref.turns===row.turns);
  return same(ref.origin,row.origin)&&ref.turns===row.turns&&ref.legacyReviewSha256===row.legacyReviewSha256&&ref.legacySiteReceiptSha256===row.legacySiteReceiptSha256;
}
