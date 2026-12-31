import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
// Call before terrain/native work only for the canonical ordinary single-shop health lane.
// This is a preflight mirror, not a replacement for either actual stock runtime gate.
export function exactOrdinaryHealthSeedEligibility({seed, requiresCanonicalOrdinaryHealth, healthBytes, healthSha256, bootBytes, bootSha256}) {
  if (requiresCanonicalOrdinaryHealth !== true) return {eligible:true, applies:false};
  assert(Number.isSafeInteger(seed));
  assert.equal(sha(healthBytes), healthSha256); assert.equal(sha(bootBytes), bootSha256);
  const stockSeeds = (bytes,re) => {const matches=[...String(bytes).matchAll(re)]; assert.equal(matches.length,1,'canonical ordinary health seed guard missing or ambiguous'); const result=matches[0][1].split(',').map(Number);assert(result.every(Number.isSafeInteger)&&new Set(result).size===result.length);return result;};
  const a=stockSeeds(healthBytes,/\[(-?\d+(?:,-?\d+)*)\]\.includes\(scope\.seed\)/g);
  const b=stockSeeds(bootBytes,/\[(-?\d+(?:,-?\d+)*)\]\.includes\(ownerWorld\.seed\)/g);
  assert.deepEqual(a,b,'canonical ordinary health seed guards disagree');
  return {eligible:!a.includes(seed),applies:true,reason:a.includes(seed)?'stock-canonical-ordinary-health-seed-reserved':null,stockExcludedSeeds:a,seed,healthSha256,bootSha256};
}
// Derive region from the exact independently authenticated actual bank scope; never guess from a seed.
export function exactAuthenticatedBankRegion({scope,seed,expectedSite}) {
  assert(Number.isSafeInteger(seed)&&scope?.seed===seed&&scope.site===expectedSite);
  const m=/^civ:surface-v1:(-?\d+):(-?\d+):(-?\d+)$/.exec(scope.site);assert(m,'wrong exact actual bank scope');
  const values=m.slice(1).map(Number);assert(values.every(Number.isSafeInteger)&&values[0]===seed&&scope.site===`civ:surface-v1:${values.join(':')}`);
  return values.slice(1);
}
// Call for both initial and replacement prospective candidate lists before generating worlds.
// A previous accepted site occupies its seed slot; a rejected candidate never consumes one.
export function selectDistinctEligibleProspectSeeds({candidates, retainedSeeds=[], requiresDistinctSeeds, ...stock}) {
  assert(Array.isArray(candidates)&&Array.isArray(retainedSeeds)&&retainedSeeds.every(Number.isSafeInteger));
  if(requiresDistinctSeeds===true)assert.equal(new Set(retainedSeeds).size,retainedSeeds.length,'duplicate retained site seeds');
  const used=new Set(retainedSeeds),eligible=[],rejected=[];
  for(const candidate of candidates){
    assert(candidate&&Number.isSafeInteger(candidate.seed));
    const policy=exactOrdinaryHealthSeedEligibility({...stock,seed:candidate.seed});
    if(!policy.eligible){rejected.push({candidate,reason:policy.reason,policy});continue;}
    if(requiresDistinctSeeds===true&&used.has(candidate.seed)){rejected.push({candidate,reason:'distinct-catalog-world-seed-required',policy});continue;}
    eligible.push({candidate,policy});if(requiresDistinctSeeds===true)used.add(candidate.seed);
  }
  return {eligible,rejected};
}
