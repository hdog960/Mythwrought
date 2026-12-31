import assert from'node:assert/strict';
/** Exact registered merchant choice; known candidates never fall through by first ID. */
export function selectExactRegisteredShopRow(sources,id,version,placementPin){
 assert(Array.isArray(sources)&&typeof id==='string','Exact registered shop identity required');
 const candidates=sources.filter(s=>s.canonicalId===id);
 if(!candidates.length){
  assert(!['magic-shop','potion-shop','tailor','butcher','pet-shop','general-store','bookshop','bookstore','manuscript-shop'].includes(id.split(':')[1]),'Unknown shop registration');
  return null; // Existing non-shop / institution village probes only.
 }
 assert(typeof version==='string','Exact registered shop version required'); const exact=candidates.filter(s=>s.sourceVersion===version&&(placementPin===undefined||s.placementSha256===placementPin));
 assert.equal(exact.length,1,'Shop registration differs from the source or contract, or is ambiguous');
 return exact[0];
}

