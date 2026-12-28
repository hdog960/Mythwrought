// Offline evidence extraction, invoked once from the repository root. Never reserve
// a region or promote an unverified location based on a file name or owner name.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {closeSync,openSync,readFileSync,readSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {posix} from 'node:path';
import {positiveOwnerClaim,readCohortOwnerMembers} from './prestige-owner-claims.mjs';
import {legacyHashOwnerRows,matchesLegacyOwnerReference} from './legacy-hash-owner-rows.mjs';
import {gunzipSync} from 'node:zlib';
import {pins} from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const digest=value=>sha(JSON.stringify(value));
const hex=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const point=(v,n=3)=>Array.isArray(v)&&v.length===n&&v.every(Number.isSafeInteger);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const turn=t=>[0,1,2,3].includes(t);
const siteOf=(seed,region)=>'civ:surface-v1:'+seed+':'+region.join(':');
const identity=(id,version,site,origin)=>JSON.stringify([id,version,site,origin]);
const root='docs/developer-checkpoints/evidence/';
const approvalsPath='assets/civilization/ordinary-desert-production/production-approvals.json.gz';

// Read only paths recorded in the committed tree. Hash-check matching files against
// their Git object IDs before interpreting any proof, even in a working directory.
function evidenceFiles(){
  const raw=execFileSync('git',['--no-replace-objects','ls-tree','-rz','HEAD','--',root],{encoding:'utf8',maxBuffer:32*1024*1024});
  const files=[];
  for(const line of raw.split('\0')){
    const m=/^100(?:644|755) blob ([0-9a-f]+)\t(.+)$/.exec(line);
    if(m)files.push({oid:m[1],path:m[2],name:posix.basename(m[2])});
  }
  return files;
}
function committed(file){
  const bytes=readFileSync(file.path);
  const oid=createHash(file.oid.length===40?'sha1':'sha256').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(oid,file.oid,'Changed evidence file '+file.path);
  return bytes;
}
function parse(bytes){
  try{return JSON.parse(bytes);}catch{return null;}
}
function approvedEntries(){
  const bytes=gunzipSync(readFileSync(approvalsPath));
  assert.equal(bytes.length,pins.expectedApprovalBytes,'Unexpected production approvals size');
  assert.equal(sha(bytes),pins.expectedApprovalSha256,'Unexpected production approvals');
  const doc=JSON.parse(bytes);
  assert.equal(doc.builderHead,pins.expectedBuilderHead);
  assert.equal(doc.indexSha256,pins.expectedIndexSha256);
  return new Map(doc.admissions.map(a=>[a.canonicalId,a]));
}

// Only the committed review containing the exact first placement receipt may
// contribute its other sites. Each site still needs its own matching stage pair.
function admittedSites(files,entries,stats){
  const byStage=new Map();
  for(const file of files){
    if(file.name!=='review.json')continue;
    const sites=parse(committed(file))?.sites;
    if(!Array.isArray(sites)||!sites.length)continue;
    const first=sites[0],owner=first?.subject?.canonicalId,entry=entries.get(owner);
    if(!entry||entry.receipts?.placement!=='sha256:'+digest(first)+'#'+owner)continue;
    const {sourceVersion:version,placement}=entry;
    if(first.subject.sourceVersion!==version||placement.canonicalId!==owner||
      placement.sourceVersion!==version||digest(placement)!==first.subject.placementContractSha256)continue;
    stats.reviews++;
    for(const receipt of sites){
      const scope=receipt?.scope;
      if(receipt?.kind!=='site'||!same(receipt.subject,first.subject)||!point(scope?.origin)||
        !turn(scope.turns)||!hex(scope.placementSha256)||!hex(scope.pavingSha256))continue;
      const parts=scope.site?.split(':')??[], region=parts.slice(-2).map(Number);
      if(!point(region,2)||!Number.isSafeInteger(scope.seed)||scope.site!==siteOf(scope.seed,region))continue;
      const key=scope.placementSha256+scope.pavingSha256;
      const prior=byStage.get(key)??[],proof={owner,version,dimensions:placement.dimensions,region,scope,
        roadPin:receipt.evidence?.road?.artifactSha256,gameplayPin:receipt.evidence?.gameplay?.artifactSha256,kind:'admitted'};
      byStage.set(key,[...prior.filter(x=>identity(x.owner,x.version,x.scope.site,x.scope.origin)!==identity(owner,version,scope.site,scope.origin)),proof]);
    }
  }
  return byStage;
}
function activeSites(claims,entries){
  const byPlot=new Map();
  for(const c of claims){
    if(!c||!positiveOwnerClaim(c)||
      !c.owner||!hex(c.version)||!Number.isSafeInteger(c.seed)||!point(c.region,2)||!point(c.origin)||
      !point(c.dimensions)||!c.dimensions.every(n=>n>0&&n<=1024)||(c.turns!=null&&!turn(c.turns)))continue;
    const entry=entries.get(c.owner);
    if(entry&&(entry.sourceVersion!==c.version||!same(entry.placement.dimensions,c.dimensions)))continue;
    const key=identity(c.owner,c.version,siteOf(c.seed,c.region),c.origin);
    const prior=byPlot.get(key);
    if(prior===null||prior&&(!same(prior.dimensions,c.dimensions)||
      prior.turns!=null&&c.turns!=null&&prior.turns!==c.turns)){byPlot.set(key,null);continue;}
    if(!prior||c.turns!=null)byPlot.set(key,{owner:c.owner,version:c.version,dimensions:[...c.dimensions],
      region:[...c.region],turns:c.turns,source:c.source,kind:'active'});
  }
  return byPlot;
}

function pinned(file,pin){
  if(!file||!hex(pin))return;
  const bytes=committed(file);
  if(sha(bytes)===pin)return parse(bytes);
}

// A road report needs a digest chain to a review or the exact active receipt.
// Keep its true feet values including retained natural ends, and require every
// staged paver in XZ order. Never borrow an entrance course or interior route.
function roadCourse(row,scope,proof,route,filesByHash,filesByPath){
  const read=pin=>pinned(filesByHash.get(pin),pin);
  let course;
  if(proof.roadPin===row.pairSha256)course=route;
  if(!course){
    let report;
    if(proof.kind==='admitted'){
      if(proof.roadPin!==row.pairSha256)report=read(proof.roadPin);
      if(!report?.results){
        const installed=read(proof.gameplayPin);
        if(installed?.pairSha256===row.pairSha256)report=read(installed.nativeSha256);
      }
    }else if(filesByPath.has(proof.source)){
      const receipt=parse(committed(filesByPath.get(proof.source)));
      const pin=receipt?.evidence?.native??receipt?.artifacts?.native;
      report=pinned(filesByPath.get(posix.join(posix.dirname(proof.source),'native.json')),pin);
    }
    if(report?.site?.id!==scope.site)return;
    const result=report.results?.find(r=>r.canonicalId===row.owner&&r.sourceVersion===row.version);
    const a=result?.accepted;
    if(a?.stageSha256!==row.placementSha256||a?.pavedStageSha256!==row.pavingSha256)return;
    course=a.institutionRoad?.course;
  }
  if(!Array.isArray(course)||!course.length||!course.every(at=>point(at)))return;
  let i=0;
  for(const [x,,z] of course)if(row.road[i]?.[0]===x&&row.road[i]?.[2]===z)i++;
  if(i===row.road.length)return course;
}

// Workers return only validated candidates, never decoded saves or owner decisions.
export function selectCohortOwnerRows(pair,bytes,file,proofs){
 const pairSha256=sha(bytes),members=readCohortOwnerMembers(pair),selected=[];
 assert(new Set(proofs.map(p=>identity(p.owner,p.version,p.scope.site,p.scope.origin))).size===proofs.length,'Duplicate cohort owner proof');
 for(const member of members){
  const proof=proofs.find(p=>p.owner===member.owner&&p.version===member.version&&p.scope.site===member.site&&same(p.scope.origin,member.origin)&&p.scope.turns===member.turns);
  if(!proof||proof.roadPin!==pairSha256||!same(proof.dimensions,member.dimensions)||proof.scope.placementSha256!==member.placementSha256||proof.scope.pavingSha256!==member.pavingSha256)continue;
  const {owner,version,seed,origin,dimensions,turns,road,placementSha256,pavingSha256}=member,scope=proof.scope;
  selected.push({row:{owner,version,seed,region:proof.region,origin,dimensions,turns,road,placementSha256,pavingSha256,pairSha256,pairPath:file.path,kind:proof.kind},scope,proof,route:road});
 }
 return selected;
}

function inspectOwnerBatch({files,admitted,active,filesByPath}){
  const results=[],header=Buffer.alloc(1024);
  for(const file of files){
    const artifact=hex(file.name),named=/pair.*\.json$/i.test(file.name);
    if(!artifact&&!named)continue;
    // Most artifacts are screenshots or reports. Avoid parsing unrelated archives.
    if(artifact){
      const fd=openSync(file.path,'r');
      try{if(!/"(?:placement"\s*:\s*"\{|proposal"\s*:)/.test(header.toString('utf8',0,readSync(fd,header))))continue;}
      finally{closeSync(fd);}
    }
    const bytes=committed(file),pair=parse(bytes);
    const placement=pair?.placement,paving=pair?.paving??pair?.paved;
    if(typeof placement!=='string'||typeof paving!=='string')continue;
    const placementSha256=sha(placement),pavingSha256=sha(paving);
    const key=placementSha256+pavingSha256;
    const reviewed=admitted.get(key)??[];
    if(pair.cohort!==undefined){
      // A committed typed owner review pins a specific member and the exact
      // shared wrapper. Never assign all cohort members from one proof.
      try{const pairSha256=sha(bytes);if(artifact&&pairSha256!==file.name)continue;
        const members=readCohortOwnerMembers(pair),activeProofs=[];
        for(const m of members){if(reviewed.some(p=>p.owner===m.owner&&p.version===m.version&&p.scope.site===m.site&&same(p.scope.origin,m.origin)))continue;
          const p=active.get(identity(m.owner,m.version,m.site,m.origin));if(!p||!filesByPath.has(p.source))continue;
          const job=parse(committed(filesByPath.get(p.source)));if(job?.schema!=='mythwrought.dot-verified-job-ready.v1'||job.verifiedFunctional!==true||job.admitted!==false||job.id!==m.owner||job.version!==m.version||job.scope?.site!==m.site||job.scope.seed!==m.seed||!same(job.origin??job.scope.origin,m.origin)||job.nativePairSha256!==pairSha256)continue;
          activeProofs.push({...p,scope:{site:m.site,seed:m.seed,generator:pair.scope.generator,origin:m.origin,turns:m.turns,placementSha256:m.placementSha256,pavingSha256:m.pavingSha256},roadPin:pairSha256});
        }
        results.push(...selectCohortOwnerRows(pair,bytes,file,[...reviewed,...activeProofs]));
      }catch{ /* Invalid cohort cannot create any owner row. */ }
      continue;
    }
    let proof=reviewed.length===1?reviewed[0]:undefined,scope=proof?.scope;
    if(!proof){
      if(!active.size)continue;
      // Cheap index hint only. The stock decoder below must authenticate it.
      const raw=parse(placement)?.raw;
      if(typeof raw!=='string')continue;
      const decoded=parse(raw);
      const {seed,site,generator,plots}=decoded?.packed??decoded??{};
      if(!Array.isArray(plots)||plots.length!==1)continue;
      const [plot]=plots;
      proof=active.get(identity(plot.canonicalId,plot.sourceVersion,site,plot.origin));
      if(!proof||site!==siteOf(seed,proof.region)||(proof.turns!=null&&proof.turns!==plot.turns))continue;
      scope={seed,site,generator,origin:plot.origin,turns:plot.turns};
    }
    if(scope.generator!=='mythwrought-world-ascension-v120'||
      pair.scope&&['site','seed','generator'].some(k=>pair.scope[k]!==scope[k]))continue;
    // An exact committed job receipt selects its actual scoped pair rather than
    // whichever raw wrapper happens to sort first. This preserves exact self-rechecks.
    if(proof.kind==='active'&&filesByPath.has(proof.source)){
      const job=parse(committed(filesByPath.get(proof.source)));
      if(job?.schema==='mythwrought.dot-verified-job-ready.v1'&&job.verifiedFunctional===true&&job.admitted===false&&
        job.id===proof.owner&&job.version===proof.version&&job.scope?.site===scope.site&&job.scope.seed===scope.seed&&
        same(job.origin??job.scope.origin,scope.origin)&&hex(job.nativePairSha256)){
        proof={...proof,roadPin:job.nativePairSha256};
      }
    }
    const {owner,version,dimensions,region,kind}=proof;
    const {origin,turns,seed}=scope;
    const pairSha256=sha(bytes);
    if(artifact&&pairSha256!==file.name)continue;
    if(!consecutiveVillageRoadStages(placement,paving,scope))continue;
    const {stage}=openVillagePlacementStage(paving,scope);
    if(stage.plots.length!==1||!stage.road?.length)continue;
    const [plot]=stage.plots;
    if(plot.canonicalId!==owner||plot.sourceVersion!==version||
      plot.turns!==turns||!same(plot.origin,origin)||!point(dimensions))continue;
    const row={owner,version,seed,region,origin,dimensions,turns,road:stage.road.map(c=>c.at),
      placementSha256,pavingSha256,pairSha256,pairPath:file.path,kind};
    results.push({row,scope,proof,route:proof.roadPin===pairSha256?pair.proposal?.road?.route:undefined});
  }
  return results;
}

if(!isMainThread&&workerData?.ownerBatchModule===import.meta.url)
  parentPort.postMessage(inspectOwnerBatch(workerData));

// No cross-revision cache. Share just the active receipt paths and immutable
// review/claim lookups. A failed worker invalidates the entire extraction.
async function inspectEvidence(files,admitted,active,filesByPath){
  const candidates=files.filter(f=>hex(f.name)||/pair.*\.json$/i.test(f.name));
  const count=Math.min(4,availableParallelism(),Math.ceil(candidates.length/256));
  if(count<2)return inspectOwnerBatch({files:candidates,admitted,active,filesByPath});
  const sources=new Map();
  for(const p of active.values())if(p&&filesByPath.has(p.source))sources.set(p.source,filesByPath.get(p.source));
  const batches=Array.from({length:count},()=>[]);
  candidates.forEach((file,i)=>batches[i%count].push(file));
  const workers=[];
  try{
    const parts=await Promise.all(batches.map(batch=>new Promise((resolve,reject)=>{
      const worker=new Worker(new URL(import.meta.url),
        {workerData:{ownerBatchModule:import.meta.url,files:batch,admitted,active,filesByPath:sources}});
      workers.push(worker);
      let result;
      worker.once('message',rows=>{result=rows;});
      worker.once('error',reject);
      worker.once('exit',code=>code===0&&Array.isArray(result)?resolve(result):reject(Error('Incomplete owner batch')));
    })));
    const order=new Map(candidates.map((f,i)=>[f.path,i]));
    return parts.flat().sort((a,b)=>order.get(a.row.pairPath)-order.get(b.row.pairPath));
  }finally{await Promise.all(workers.map(worker=>worker.terminate()));}
}

export async function collectOwnerPairs(snapshot){
  assert(Array.isArray(snapshot?.claims),'Expected an ownership snapshot with claims');
  const files=evidenceFiles(), entries=approvedEntries(), active=activeSites(snapshot.claims,entries);
  const stats={approvals:entries.size,reviews:0,reviewSites:0,activeClaims:active.size,
    admitted:0,active:0,retainedCourses:0};
  const admitted=admittedSites(files,entries,stats);
  stats.reviewSites=[...admitted.values()].reduce((n,rows)=>n+rows.length,0);
  const filesByHash=new Map(files.filter(f=>hex(f.name)).map(f=>[f.name,f]));
  const filesByPath=new Map(files.map(f=>[f.path,f]));
  const rows=new Map(),courses=new Set();
  // Only this ordered reduction selects wrappers, resolves precedence and reads roads.
  for(const {row,proof,scope,route} of await inspectEvidence(files,admitted,active,filesByPath)){
    const {owner,version,origin,kind,pairSha256}=row;
    const id=identity(owner,version,scope.site,origin);
    const prior=rows.get(id);
    // Prefer reviewed sites over matching snapshot hints. If there are several
    // wrappers of the same stages, prefer the review's actual road artifact.
    if(prior?.kind==='admitted'&&kind==='active')continue;
    if(prior?.kind===kind&&pairSha256!==proof.roadPin)continue;
    const course=roadCourse(row,scope,proof,route,filesByHash,filesByPath);
    if(course)courses.add(id);else courses.delete(id);
    rows.set(id,{...row,road:course??row.road});
  }
  // Older approved reviews stored hashes of two separate typed site documents.
  // Reconstruct only exact origin-null admitted references, preserving both
  // authenticated sites and their real overlaps. No inferred owner or broad waiver.
  const legacyHints=(snapshot.unknown??[]).filter(ref=>ref.stage==='admitted'&&
    ref.origin==null&&hex(ref.version)&&entries.get(ref.owner)?.sourceVersion===ref.version);
  // Metadata CAS may have superseded the original null-location hint with a
  // fully authenticated legacy claim. Re-read the original official review
  // again on every export; the marker only nominates, never authenticates it.
  const legacyClaims=(snapshot.claims??[]).filter(ref=>ref.stage==='admitted'&&
    point(ref.origin)&&hex(ref.legacyReviewSha256)&&hex(ref.legacySiteReceiptSha256)&&
    hex(ref.version)&&entries.get(ref.owner)?.sourceVersion===ref.version);
  const legacyIds=new Set([...legacyHints,...legacyClaims].map(ref=>ref.owner));
  for(const owner of legacyIds){
    const admission=entries.get(owner),ref=admission.receipts?.structural;
    const match=/^sha256:([a-f0-9]{64})#(.+)$/.exec(ref??'');
    if(!match||match[2]!==owner)continue;
    const verified=[];
    for(const file of files.filter(f=>f.name===match[1])){
      if(posix.basename(posix.dirname(file.path))!=='artifacts')continue;
      const base=posix.dirname(posix.dirname(file.path));
      if(!filesByPath.has(base+'/review.json'))continue;
      try{verified.push(legacyHashOwnerRows({admission,base,readBlob:path=>{
        const pinnedFile=filesByPath.get(path);assert(pinnedFile,'Missing committed historical evidence');return committed(pinnedFile);
      }}));}catch{ /* An incomplete or forged review retains its unresolved hint. */ }
    }
    if(verified.length!==1)continue;
    if(!verified[0].some(row=>legacyHints.some(ref=>matchesLegacyOwnerReference(ref,row))||
      legacyClaims.some(ref=>matchesLegacyOwnerReference(ref,row,{positive:true}))))continue;
    for(const row of verified[0]){
      const id=identity(row.owner,row.version,siteOf(row.seed,row.region),row.origin),prior=rows.get(id);
      if(prior?.kind==='admitted'){
        // Modern exact owner proof takes precedence. Do not conflate differing pairs.
        if(prior.pairSha256!==row.pairSha256||!same(prior.dimensions,row.dimensions)||prior.turns!==row.turns)continue;
        rows.set(id,{...row,...prior,legacyReviewSha256:row.legacyReviewSha256,
          legacySiteReceiptSha256:row.legacySiteReceiptSha256,roadCoverage:prior.road.length>row.road.length?'sealed-paved-route-and-recorded-approach':row.roadCoverage});
      }else rows.set(id,row);
      if(row.roadCoverage!=='sealed-paved-cells-only')courses.add(id);
    }
  }
  const out=[...rows.values()];
  for(const row of out)stats[row.kind]++;
  stats.retainedCourses=courses.size;
  return {rows:out,stats};
}
