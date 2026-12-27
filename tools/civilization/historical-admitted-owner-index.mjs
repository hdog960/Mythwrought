// Read-only reconstruction of *admitted* historical owner geometry from the
// canonical Git tree. No placement permission, queue write, or network fetch.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {nativeOwnerGeometry,digest} from './prestige-owner-claims.mjs';
import {inspectPrestigeCandidatePair} from './prestige-candidate-pair.mjs';

const evidenceRoot='docs/developer-checkpoints/evidence/';
const pin=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const hash=x=>digest(JSON.stringify(x));
const safeDir=x=>typeof x==='string'&&x.startsWith(evidenceRoot)&&x.split('/').every(p=>p&&p!=='.'&&p!=='..'&&/^[a-zA-Z0-9_.-]+$/.test(p));
const point=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(Number.isSafeInteger);
const siteFor=x=>'civ:surface-v1:'+x.seed+':'+x.region.join(':');
function receiptPin(ref,id){
  assert(typeof ref==='string'&&ref.startsWith('sha256:')&&ref.endsWith('#'+id),'Missing canonical receipt reference');
  const p=ref.slice(7,-id.length-1);assert(pin(p),'Invalid canonical receipt pin');return p;
}
function sameScope(a,b){assert.deepEqual(a,b,'Mismatched canonical site witness scope');}
function addApproach(row,pair){
  // A retained proposal is checked by the stock typed pair inspector before
  // these columns enter the exclusion geometry. No invented route.
  if(pair.proposal?.approach===undefined)return row;
  assert(Array.isArray(pair.proposal.approach)&&pair.proposal.approach.every(p=>point(p,3)), 'Invalid recorded approach');
  const out=structuredClone(row);
  for(const at of pair.proposal.approach)if(!out.road.some(q=>q[0]===at[0]&&q[2]===at[2]))out.road.push(at);
  return out;
}

/** Independently validate one exact canonical review directory and its two
 * genuine site receipts. The caller supplies only an immutable blob reader;
 * never pass arbitrary current working-copy files as canonical evidence. */
export function verifyHistoricalAdmittedReview({admission,base,readBlob}){
  assert(safeDir(base),'Unsafe canonical review directory');
  const {canonicalId:id,sourceVersion:version,placement}=admission;
  assert(pin(version)&&placement.canonicalId===id&&placement.sourceVersion===version,'Wrong admitted source');
  const refs=Object.fromEntries(['structural','functional','visual','placement','approval'].map(k=>[k,receiptPin(admission.receipts[k],id)]));
  const read=name=>{const b=readBlob(base+'/'+name);assert(Buffer.isBuffer(b),'Missing canonical blob');return b;};
  const artifact=p=>{assert(pin(p),'Invalid witness pin');const b=read('artifacts/'+p);assert.equal(digest(b),p,'Changed official artifact');return b;};
  const reviewRaw=read('review.json'),review=JSON.parse(reviewRaw);
  assert(review.ownerReviewed===true||(review.authority===true&&review.writerInvoked===true&&review.state==='independently-reviewed-owner-write'),'Unreviewed historical record');
  const entry=review.entry??JSON.parse(read('entry.json'));
  assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.placementContractSha256],[id,version,hash(placement)],'Wrong reviewed source/contract');
  assert.deepEqual(entry.placement,placement);
  if(entry.native!==undefined)for(const [k,v] of Object.entries({structural:entry.native,functional:entry.functional,visual:entry.originalVisual??entry.functional,placement:entry.placementReceipt??entry.native}))assert.equal(receiptPin(v,id),refs[k],'Foreign canonical review');
  // This directory was discovered by the admitted structural artifact, not a
  // settlement-name guess. Its gameplay and visual pins also belong to it.
  for(const p of new Set([refs.structural,refs.functional,refs.visual]))artifact(p);
  const directBarn=entry.role==='barn-worker'&&review.proofPin===refs.structural&&Array.isArray(review.rows)&&review.rows.length===2&&!review.witnesses;const witnesses=directBarn?review.rows:review.witnesses;assert(Array.isArray(review.sites)&&review.sites.length===2&&Array.isArray(witnesses)&&witnesses.length===2,'Incomplete official two-site review');
  const sitePins=[],sites=review.sites.map((ref,i)=>{
    if(typeof ref==='string'){
      assert(pin(ref));const b=read('site'+(i+1)+'.json');assert.equal(digest(b),ref,'Changed typed historical site document');sitePins.push(ref);return JSON.parse(b);
    }
    assert(ref&&typeof ref==='object');sitePins.push(hash(ref));return ref;
  });
  assert.equal(sitePins[0],refs.placement,'Review is not bound to canonical placement receipt');
  assert.equal(new Set(sites.map(s=>s.scope?.seed)).size,2,'Not independent official sites');
  assert.equal(sites[0].evidence?.gameplay?.artifactSha256,refs.functional,'Wrong canonical gameplay pin');
  const actual=sites.map((s,i)=>{
    assert.equal(s.schema,'mythwrought.production-qualification-receipt.v1');assert.equal(s.kind,'site');
    assert.deepEqual([s.subject.canonicalId,s.subject.sourceVersion,s.subject.placementContractSha256],[id,version,hash(placement)]);
    const scope=s.scope;assert(point(scope.origin,3)&&Number.isSafeInteger(scope.seed)&&scope.generator==='mythwrought-world-ascension-v120'&&scope.site.startsWith('civ:surface-v1:'+scope.seed+':')&&placement.orientations.includes(scope.turns),'Invalid approved site scope');
    assert(['ordinary','prestige','reviewed-site','source-bound-native'].includes(scope.placementAuthority)&&scope.servicePath==='ordinary'&&admission.settlements.includes(scope.classification),'Unsupported historical site authority');
    const matching=witnesses.filter(w=>(directBarn?w.site:w.scope?.site)===scope.site);assert.equal(matching.length,1,'Ambiguous official witness');
    const witness=matching[0];if(!directBarn)sameScope(witness.scope,scope);
    const bearing=s.evidence.bearing,road=s.evidence.road,game=s.evidence.gameplay;
    assert.equal(bearing.assertion,'bearing');assert.equal(road.assertion,'road');assert.equal(game.assertion,'gameplay');
    assert.equal(bearing.artifactSha256,road.artifactSha256,'Unbound road proof');
    const gameBytes=artifact(game.artifactSha256);if(entry.role==='owned animal shelter'&&witness.bundle===game.artifactSha256){const bundle=JSON.parse(gameBytes);for(const k of ['nativePlayer','visual','animal','native','visuals'])assert.deepEqual(bundle[k],witness[k],'Changed shelter bundle witness');}else assert.equal(witness.report,game.artifactSha256,'Wrong official gameplay witness');
    const proofPin=bearing.artifactSha256,proof=JSON.parse(artifact(proofPin));
    let pairPin=proofPin;
    if(typeof proof.placement!=='string'||typeof proof.paving!=='string'){
      // A native report is not itself a pair. Only the exact reviewed witness
      // may bind its pair. A filename, same seed or neighboring report cannot.
      assert(!directBarn,'Barn row requires direct sealed pair');assert.equal(witness.native,proofPin,'Native report not bound to this witness');
      assert(pin(witness.pair),'Missing exact native pair witness');pairPin=witness.pair;
      assert.deepEqual([proof.seed,proof.generator,proof.site?.id],[scope.seed,scope.generator,scope.site],'Changed native report scope');
      const results=proof.results?.filter(r=>r.canonicalId===id&&r.sourceVersion===version&&r.accepted);
      assert.equal(results?.length,1,'Native report missing exact accepted original');
      const a=results[0].accepted;
      assert.deepEqual([a.origin,a.turns,a.stageSha256,a.pavedStageSha256],[scope.origin,scope.turns,scope.placementSha256,scope.pavingSha256],'Native report differs from official site');
    } else assert.equal(witness.pair,proofPin,'Pair not bound to this witness');
    const pairBytes=artifact(pairPin),pair=JSON.parse(pairBytes);
    const inspected=inspectPrestigeCandidatePair(pairBytes,pairPin,admission);
    assert.deepEqual([inspected.scope.site,inspected.scope.seed,inspected.scope.generator,inspected.plot.origin,inspected.plot.turns,inspected.placementSha256,inspected.pavingSha256],[scope.site,scope.seed,scope.generator,scope.origin,scope.turns,scope.placementSha256,scope.pavingSha256],'Native pair disagrees with official site');
    const geometry=nativeOwnerGeometry(pair,placement),full=addApproach(geometry,pair);
    return {scope,siteReceiptSha256:sitePins[i],bearingPin:proofPin,pairPin,pairArtifact:base+'/artifacts/'+pairPin,geometry,full,
      roadCoverage:pair.proposal?.road?.route?'sealed-paved-route-and-recorded-approach':'sealed-paved-cells-only'};
  });
  return {id,version,reviewPath:base+'/review.json',reviewSha256:digest(reviewRaw),actual,authority:false};
}

/** Canonical-tree reader. Index paths once; refuse missing, corrupt or ambiguous
 * evidence. No lazy Git fetch and no arbitrary current checkout content. */
export function createHistoricalAdmittedOwnerReader({commit,cwd=process.cwd()}){
  assert(/^[a-f0-9]{40}$/.test(commit),'Expected exact canonical Git commit');
  const env={...process.env,GIT_NO_LAZY_FETCH:'1',GIT_OPTIONAL_LOCKS:'0'};
  const git=(...args)=>execFileSync('git',['--no-replace-objects',...args],{cwd,env,maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe']});
  const approvalBytes=git('cat-file','blob',commit+':assets/civilization/ordinary-desert-production/production-approvals.json.gz');
  const {admissions}=JSON.parse(gunzipSync(approvalBytes));assert(Array.isArray(admissions));
  const approved=new Map(admissions.map(a=>[a.canonicalId,a]));assert.equal(approved.size,admissions.length);
  const paths=git('ls-tree','-rz','--name-only',commit,'--',evidenceRoot).toString('utf8').split('\0').filter(Boolean);
  const locations=new Map();
  for(const path of paths){const m=/^(.*)\/artifacts\/([a-f0-9]{64})$/.exec(path);if(m&&safeDir(m[1])){const d=locations.get(m[2])??[];d.push(m[1]);locations.set(m[2],d);}}
  const pathSet=new Set(paths),readBlob=path=>{assert(pathSet.has(path)&&safeDir(path),'Missing canonical-tree artifact');return git('cat-file','blob',commit+':'+path);};
  const cache=new Map();
  function resolve(id,version){
    const key=id+'#'+version;if(cache.has(key))return cache.get(key);
    const admission=approved.get(id);assert(admission?.sourceVersion===version,'Source is not canonically admitted');
    const structural=receiptPin(admission.receipts.structural,id),attempts=[],verified=[];
    for(const base of [...new Set(locations.get(structural)??[])])try{verified.push(verifyHistoricalAdmittedReview({admission,base,readBlob}));}catch(e){attempts.push({base,reason:e.message});}
    assert.equal(verified.length,1,'Missing or ambiguous exact canonical historical review: '+JSON.stringify(attempts));
    const result=verified[0];cache.set(key,result);return result;
  }
  function classify(ref,{pairedRejectedRef}={}){
    // Older released reservation rows sometimes lack a source seal. These
    // may be classified only via a second exact, same-site rejected claim.
    if(ref?.version==null&&/^released\b/i.test(ref?.stage??'')&&ref.origin==null&&pairedRejectedRef&&ref.owner===pairedRejectedRef.owner&&ref.seed===pairedRejectedRef.seed&&point(ref.region,2)&&JSON.stringify(ref.region)===JSON.stringify(pairedRejectedRef.region)&&pin(pairedRejectedRef.version)&&/reject|refus|fail/i.test(pairedRejectedRef.siteState??'')){
      const checked=classify(pairedRejectedRef);if(checked.status==='historical-only')return {...checked,ref,pairedRejectedRef};
    }
    if(!ref||!Number.isSafeInteger(ref.seed)||!point(ref.region,2)||!pin(ref.version)||ref.origin!=null||!['admitted','released'].includes(ref.stage)&&!/^released\b/i.test(ref.stage??''))return {status:'unresolved',ref,authority:false,reason:'Not an origin-null admitted/released reference'};
    try{
      const review=resolve(ref.owner,ref.version),site=siteFor(ref),actual=review.actual.find(s=>s.scope.site===site);
      if(actual)return {status:'verified-owner',ref,reviewPath:review.reviewPath,reviewSha256:review.reviewSha256,...actual,authority:false};
      if(/refus|reject|released|fail|withdraw|cancel/i.test(ref.siteState??ref.stage??''))return {status:'historical-only',ref,reviewPath:review.reviewPath,reviewSha256:review.reviewSha256,approvedSites:review.actual.map(s=>s.scope.site),authority:false};
      return {status:'unresolved',ref,authority:false,reason:'Unverified nominal site, not an explicitly failed/released reference'};
    }catch(e){return {status:'unresolved',ref,authority:false,reason:e.message};}
  }
  return {commit,resolve,classify,authority:false};
}

// Exact plot and recorded road exclusion; never treat no conflict as approval.
// Older pairs lacking an exterior route remain conservative boundary hints
// when the candidate approaches the rectangle spanning plot and paved cells.
export function compareHistoricalOwner(candidate,owner){
  const area=g=>{const [x,,z]=g.origin,[w,,d]=g.dimensions;return [x,z,x+(g.turns%2?d:w),z+(g.turns%2?w:d)];};
  const inside=(r,[x,,z])=>x>=r[0]&&x<r[2]&&z>=r[1]&&z<r[3],overlap=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
  const other=owner.full??owner.geometry,A=area(candidate),B=area(other),sameSeed=candidate.seed===other.seed;
  const conflicts=sameSeed?[...overlap(A,B)?['plot-plot']:[],...candidate.road.some(p=>inside(B,p))?['road-plot']:[],...other.road.some(p=>inside(A,p))?['plot-road']:[],...candidate.road.some(p=>other.road.some(q=>p[0]===q[0]&&p[2]===q[2]))?['road-road']:[]]:[];
  const envelope=[Math.min(B[0],...other.road.map(p=>p[0])),Math.min(B[1],...other.road.map(p=>p[2])),Math.max(B[2],...other.road.map(p=>p[0]+1)),Math.max(B[3],...other.road.map(p=>p[2]+1))];
  const unresolvedAccess=sameSeed&&owner.roadCoverage==='sealed-paved-cells-only'&&conflicts.length===0&&(overlap(A,envelope)||candidate.road.some(p=>inside(envelope,p)));
  return {conflicts,unresolvedAccess,authority:false};
}
