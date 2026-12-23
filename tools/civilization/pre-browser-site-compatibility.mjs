import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { auditCandidateSiteCompatibility } from './candidate-site-compatibility.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const same=(a,b)=>a?.seed===b?.seed&&a?.site===b?.site&&a?.generator===b?.generator;
const result=(action,reason,extra={})=>({action,reason,catalogAuthority:false,placementAuthority:false,...extra});

export function preBrowserDisposition(audit,expected){
  if(!Array.isArray(audit?.scope)||audit.scope.length!==2||!audit.scope.every(s=>same(s,expected.scope))||
     audit.subjects?.[0]?.canonicalId!==expected.canonicalId||audit.subjects[0].sourceVersion!==expected.sourceVersion)
    return result('review','not-the-same-exact-site-and-source');
  if(audit.status==='exact-contact-refuse-historical-reuse')
    return result('stop-before-browser','exact-pinned-site-contact',{audit});
  if(audit.status==='observed-geometry-disjoint')
    return result('continue-diagnostic-only','observed-geometry-disjoint-not-owner-parity',{audit});
  return result('review','incomplete-or-contact-needs-review',{audit});
}

// Optional launcher diagnostic: a missing/invalid witness cannot grant or
// refuse the ordinary stock flow. Only an authenticated actual conflict stops.
export async function runPreBrowserCompatibility({builder,specPath,specSha256,expected},audit=auditCandidateSiteCompatibility){
  try{
    const bytes=await readFile(specPath);
    if(!/^[a-f0-9]{64}$/.test(specSha256??'')||sha(bytes)!==specSha256)return result('review','unmatched-compatibility-spec-pin');
    const spec=JSON.parse(bytes),candidate=spec.candidate;
    if(!candidate||candidate.pairSha256!==expected.pairSha256||candidate.canonicalId!==expected.canonicalId)
      return result('review','spec-not-bound-to-launcher-pair');
    const observed=await audit(builder,candidate,spec.incumbent);
    return preBrowserDisposition(observed,expected);
  }catch(error){return result('review','compatibility-evidence-unavailable-or-invalid',{detail:error.message});}
}
