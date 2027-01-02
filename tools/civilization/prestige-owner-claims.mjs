// Detached preflight only. A queue observation can exclude a pose, never authorize it.
// Keep queue ownership separate from generated terrain reservations and player edits.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {consecutiveVillageRoadStages,openVillagePlacementStage,villagePlacementStageScope}
  from '../../src/civilization/placement-stage.mjs';

export const digest = value => createHash('sha256').update(value).digest('hex');
const hash = value => digest(JSON.stringify(value));
const integer = Number.isSafeInteger;
const pin = value => typeof value==='string' && /^[0-9a-f]{64}$/.test(value);
const point = (v,n=3) => Array.isArray(v) && v.length===n && v.every(integer);
const turn = n => integer(n) && n>=0 && n<4;
const key = (x,z) => x+','+z;
const area = ({origin:[x,,z],dimensions:[w,,d],turns}) =>
  [x,z,x+(turns%2?d:w),z+(turns%2?w:d)];
const contains = ([x,z,r,b],u,v) => x<=u&&u<r&&z<=v&&v<b;
const overlap = ([x,z,r,b],[u,v,s,t]) => x<s && u<r && z<t && v<b;
const identity = r => JSON.stringify([r.owner,r.version,r.seed,r.origin]);
const masks=new WeakSet();
const positive = new Set(['admitted','active','verified-ready','job-ready','catalog-in-progress','reserved']);
export function positiveOwnerClaim(row) {
  return positive.has(row.stage) && !/refus|reject|fail|released|parked|encounter returned|no verified job proof|supersed|withdraw|cancel|prospect|creature.displac/i.test(row.siteState??'');
}

function validate(row,allowMissingTurn=false) {
  assert(typeof row.owner==='string'&&row.owner.length&&pin(row.version),'Missing owner or source version');
  assert(integer(row.seed)&&row.seed===(row.seed|0)&&point(row.origin)&&point(row.dimensions)&&
    row.dimensions.every(n=>n>0&&n<=1024),'Invalid owner geometry');
  assert(turn(row.turns)||(allowMissingTurn&&row.turns===null),'Invalid owner turn');
  assert(Array.isArray(row.road)&&row.road.every(at=>point(at)),'Invalid owner road');
  assert(area(row).every(integer),'Out of range owner geometry');
}

// Decode the actual scope and single staged plot. Do not accept a request's
// proposed location or a diagnostic rendering as a replacement for either stage.
export function nativeOwnerGeometry(pair,contract,roadCourse) {
  if(pair?.cohort!==undefined){const members=readCohortOwnerMembers(pair),row=members.find(r=>r.owner===contract.canonicalId&&r.version===contract.sourceVersion);assert(row&&hash(contract)===row.contractSha256,'Foreign or changed cohort member contract');assert(roadCourse===undefined,'Cohort retains its own authenticated source road');const {contractSha256,...geometry}=row;return geometry;}
  const {placement,paving}=pair, scope=villagePlacementStageScope(placement);
  if(pair.scope)assert.deepEqual(pair.scope,scope,'Changed native scope');
  assert(scope?.generator==='mythwrought-world-ascension-v120' &&
    consecutiveVillageRoadStages(placement,paving,scope),'Invalid native pair');
  const {plots,road}=openVillagePlacementStage(paving,scope).stage;
  assert(plots.length===1&&road.length,'Expected one original with paved access');
  const [{canonicalId:owner,sourceVersion:version,origin,turns}]=plots;
  assert.equal(owner,contract.canonicalId);
  assert.equal(version,contract.sourceVersion);
  assert(contract.orientations.includes(turns),'Unauthorized source turn');
  const row={owner,version,seed:scope.seed,site:scope.site,origin,turns,dimensions:[...contract.dimensions],
    road:road.map(r=>r.at),placementSha256:digest(placement),pavingSha256:digest(paving)};
  // Include retained road ends only when this sealed pair records the
  // whole route. Preserve the true paver heights at every paved column.
  const proposal=pair.proposal?.road;
  if(proposal?.route)assert.deepEqual(proposal.cells,road,'Changed proposal pavement');
  for(const route of [proposal?.route,roadCourse]){
    if(route!==undefined)addCourse(row,route,road.map(r=>r.at));
  }
  validate(row);
  return row;
}

/** Verify source-specific geometry inside a real shared stage. The member's exact
 * standalone native pair and report define its own road. The shared receipt
 * authenticates the combined bytes, never a synthetic singleton Save. */
export function readCohortOwnerMembers(pair){
 const {placement,paving,cohort}=pair,scope=villagePlacementStageScope(placement);
 assert(cohort?.schema==='mythwrought.material-cohort-owner-pair.v1'&&Array.isArray(cohort.members)&&cohort.members.length>=2&&cohort.members.length<=4);
 assert(scope?.generator==='mythwrought-world-ascension-v120'&&consecutiveVillageRoadStages(placement,paving,scope));
 const stage=openVillagePlacementStage(paving,scope).stage;
 assert.equal(stage.plots.length,cohort.members.length);assert(new Set(stage.plots.map(p=>p.canonicalId)).size===stage.plots.length);
 assert.deepEqual(pair.scope,scope);assert.deepEqual([cohort.placementSha256,cohort.pavingSha256],[digest(placement),digest(paving)]);
 assert(pin(cohort.sharedNativeSha256)&&pin(cohort.sharedReportSha256));
 const rows=[],paved=new Map(),ids=new Set();
 for(const member of cohort.members){
  const {nativeBytes,pairBytes,contract,contractSha256,nativeSha256,pairSha256}=member;
  assert.equal(digest(nativeBytes),nativeSha256);assert.equal(digest(pairBytes),pairSha256);assert.equal(hash(contract),contractSha256);
  const source=JSON.parse(pairBytes),native=JSON.parse(nativeBytes);assert(source.cohort===undefined,'Nested cohort geometry refused');assert.equal(native.site.id,scope.site);assert.equal(native.seed,scope.seed);assert.equal(native.generator,scope.generator);assert(native.saveUnchanged===true&&native.productionQualified===false&&native.results.length===1);
  const [n]=native.results,a=n.accepted;assert.deepEqual([n.canonicalId,n.sourceVersion,n.state,a.publicApproachCourse.contractSha256,a.stageSha256,a.pavedStageSha256],[contract.canonicalId,contract.sourceVersion,'native-placement',contractSha256,digest(source.placement),digest(source.paving)]);assert(a.publicApproachCourse.winner.forward.ok&&a.publicApproachCourse.winner.reverse.ok);
  const row=nativeOwnerGeometry(source,contract,a.institutionRoad?.network?.flat()??a.institutionRoad?.course);
  const plot=stage.plots.find(p=>p.canonicalId===row.owner);assert(plot&&!ids.has(row.owner));ids.add(row.owner);assert.deepEqual([row.version,row.origin,row.turns,row.site],[plot.sourceVersion,plot.origin,plot.turns,scope.site]);assert.deepEqual([a.origin,a.turns],[row.origin,row.turns]);
  const originalRoad=openVillagePlacementStage(source.paving,scope).stage.road;for(const cell of originalRoad){const k=cell.at.join();assert(!paved.has(k),'Cohort road cells assigned twice');paved.set(k,cell);}
  rows.push({...row,placementSha256:digest(placement),pavingSha256:digest(paving),contractSha256});
 }
 assert.equal(paved.size,stage.road.length);for(const cell of stage.road)assert.deepEqual(paved.get(cell.at.join()),cell,'Shared road differs from exact distinct source roads');
 for(const a of rows)for(const b of rows)if(a!==b){assert(!overlap(area(a),area(b)),'Cohort footprint collision');assert(!a.road.some(([x,,z])=>contains(area(b),x,z)),'Cohort road intersects another footprint');}
 return rows;
}

function addCourse(row,route,pavers=row.road){
  assert(Array.isArray(route)&&route.every(at=>point(at)),'Invalid road course');
  const paved=new Set(pavers.map(([x,,z])=>key(x,z)));
  const columns=new Set(route.map(([x,,z])=>key(x,z)));
  assert([...paved].every(k=>columns.has(k)),'Road missing a paved column');
  row.road.push(...route.filter(([x,,z])=>!paved.has(key(x,z))));
}

export function validateOwnerSnapshot(snapshot,queueRevision) {
  assert(snapshot?.schema==='mythwrought.local-claim-snapshot.v1'&&Array.isArray(snapshot.claims)&&
    Array.isArray(snapshot.reservations)&&Array.isArray(snapshot.unknown),'Invalid owner snapshot');
  assert(integer(queueRevision)&&queueRevision>=0&&snapshot.queueRevision===queueRevision,'Stale queue revision');
}

// Archived rechecks require a specific live row AND independent, committed job
// evidence. Check uniqueness before the spatial index coalesces duplicate plots.
export function readArchivedNativeReport({owner,job,pairPath,standardPath,read,has}){
  const passive=job.schema==='mythwrought.dot-verified-job-ready.v1'&&job.workerFree===true&&job.role==='passive-public-access'&&/^r4:(arcane-academy|magical-research-institute):/.test(owner);
  // Exact committed alias used by Pixel passive qualification; prefer the existing standard.
  const path=passive&&pairPath.endsWith('/native-pair.json')&&!has(standardPath)?pairPath.replace(/\/native-pair\.json$/,'/native.json'):standardPath;
  const bytes=read(path);
  if(passive)assert.equal(digest(bytes),job.nativeReportSha256,'Changed committed passive native report');
  return bytes;
}
function archivedClaim(snapshot,pairs,candidate,contract,pairSha256,claimSha256){
  const same=r=>identity(r)===identity(candidate);
  const live=snapshot.claims.filter(r=>positiveOwnerClaim(r)&&same(r));
  const rows=pairs.filter(same);
  assert(live.length===1&&rows.length===1&&
    !snapshot.reservations.some(r=>positiveOwnerClaim(r)&&same(r)),'Missing or ambiguous self claim');
  const [claim]=live,[row]=rows;
  assert(hash(claim)===claimSha256&&['job-ready','verified-ready','catalog-in-progress','active'].includes(claim.stage)&&
    row.kind==='active'&&row.stage!=='admitted','Expected the exact active job claim');
  const {owner,version,seed,site,origin,dimensions,turns,road,placementSha256,pavingSha256}=candidate;
  assert(point(claim.region,2)&&site==='civ:surface-v1:'+seed+':'+claim.region.join(':'),'Different claim site');
  assert.deepEqual(row.region,claim.region);
  assert.deepEqual(claim.dimensions,dimensions,'Different claim footprint');
  const footprint=r=>hash([r.seed,r.origin,r.dimensions,r.turns,area(r)]);
  const footprintSha256=footprint(candidate),pairRoadSha256=hash(road);
  assert(row.pairSha256===pairSha256&&row.placementSha256===placementSha256&&
    row.pavingSha256===pavingSha256&&footprint(row)===footprintSha256&&hash(row.road)===pairRoadSha256,
    'Different archived pair, footprint or road');

  // The revision names the Git tree. Never trust an editable working copy or
  // infer a job from a neighbouring pair with the right source and position.
  const commit=snapshot.registry.commit;
  function evidence(path){
    assert(/^[a-f0-9]{40}$/.test(commit)&&/^docs\/developer-checkpoints\/evidence\/[\w.\/-]+\.json$/.test(path)&&
      !path.includes('..'),'Missing committed job evidence');
    return execFileSync('git',['cat-file','blob',commit+':'+path],{maxBuffer:16*1024*1024});
  }
  const receipt=evidence(claim.source),receiptSha256=digest(receipt),job=JSON.parse(receipt);
  const school=job.schema==='mythwrought.registered-school-one-site-job-proof.v1'&&owner.split(':')[1]==='schoolhouse';
  const scope=school?job.sites?.[0]?.scope:job.scope;
  const bakery=job.schema==='mythwrought.verified-village-bakery-job-site.v1'&&owner.split(':')[1]==='bakery';
  if(bakery)assert(job.installedFunctional===true&&job.cataloged===false&&job.source===owner&&job.nativeReportSha256&&job.pairSha256===pairSha256,'Unbound bakery proof');
  if(school){
    const d=claim.source.slice(0,claim.source.lastIndexOf('/'))+'/', e=job.sites?.[0]?.evidence;
    assert(job.ordinarySitesVerified===1&&job.catalogSitesRequired===2&&job.sites.length===1&&job.sourcePin===version&&job.entry?.role==='teacher'&&job.entry.placementContractSha256===hash(contract)&&hash(job.entry.placement)===hash(contract),'Unbound typed school receipt');
    const reportBytes=evidence(d+'stock-report.json'), report=JSON.parse(reportBytes), r=digest(reportBytes), m=digest(evidence(d+'nonblock-stage-assets.json'));assert.deepEqual(job.typedPins.slice(3),[report.exterior,report.hud]);
    assert.deepEqual(job.typedPins.slice(0,3),[r,pairSha256,m]);assert(job.typedPins.length===5&&job.typedPins.every(pin)&&scope.runtimeDependenciesSha256===m&&e.bearing.artifactSha256===pairSha256&&e.road.artifactSha256===pairSha256&&[e.gameplay,e.settingsSave,e.offlineRecovery].every(v=>v.artifactSha256===r),'Unbound typed school artifact chain');
  }
  assert(job.verifiedFunctional===true&&job.admitted===false&&integer(job.ordinarySitesVerified)&&job.ordinarySitesVerified>0&&
    (school?job.entry.canonicalId:bakery?job.source:job.id)===owner&&(school?job.entry.sourceVersion:job.version)===version&&(school?job.typedPins[1]:job.nativePairSha256)===pairSha256&&scope?.seed===seed&&
    (scope.site===site||point(scope.region,2)),'Unbound archived job receipt');
  assert.deepEqual(job.origin??scope.origin,origin);
  assert.equal(digest(evidence(row.pairPath)),pairSha256,'Changed committed pair');
  const path=row.pairPath.replace(/\/(native-)?pair\.json$/,(_,prefix)=>prefix||bakery?'/native-report.json':'/native.json');
  assert.notEqual(path,row.pairPath,'Missing archived native report');
  const bytes=readArchivedNativeReport({owner,job,pairPath:row.pairPath,standardPath:path,read:evidence,has:p=>{
    try{execFileSync('git',['cat-file','-e',commit+':'+p],{stdio:'ignore'});return true;}
    catch{return false;}
  }}),nativeReportSha256=digest(bytes),report=JSON.parse(bytes);
  assert(Array.isArray(report.results),'Missing archived native results');
  const matches=report.results.filter(r=>r.canonicalId===owner&&r.sourceVersion===version&&r.state==='native-placement');
  const accepted=matches[0]?.accepted,placementContractSha256=hash(contract);
  // Older reviewed shop proofs predate publicApproachCourse. Authenticate the exact
  // committed typed child receipt, companion artifacts, and same signed native pair;
  // never accept an arbitrary legacy report or infer a missing approach.
  let legacyShop=false;
  if(!accepted?.publicApproachCourse && job.schema==='mythwrought.dot-verified-job-ready.v1' && ['tailor','butcher'].includes(job.role)){
    const dir=claim.source.slice(0,claim.source.lastIndexOf('/'))+'/', flat=row.pairPath===dir+'native-pair.json'&&pin(job.originalReceiptSha256)&&job.verifiedOnPrivateMergedReceiver===true, prefix=flat?dir:dir+'site-1/';
    assert.equal(row.pairPath,prefix+'native-pair.json','Different legacy shop pair path');
    const typedBytes=evidence(prefix+(flat?'original-job-ready-receipt.json':'job-ready-receipt.json'));if(flat)assert.equal(digest(typedBytes),job.originalReceiptSha256);const typed=JSON.parse(typedBytes);
    assert(typed.schema==='mythwrought.verified-'+job.role+'-job-site.v1'&&typed.role===job.role&&typed.source===owner&&typed.version===version&&typed.contract===placementContractSha256&&typed.installedFunctional===true&&typed.admitted===false&&typed.ordinarySitesVerified===1&&typed.catalogSitesRequired===2,'Unbound historical shop receipt');
    assert.deepEqual(typed.scope,scope);assert.equal(typed.pins.pair,pairSha256);assert.equal(typed.pins.native,nativeReportSha256);assert.equal(typed.pins.report,job.reportSha256);assert.equal(typed.pins.manifest,job.manifestSha256);
    assert.equal(digest(evidence(prefix+'actual-job-report.json')),typed.pins.report);assert.equal(digest(evidence(dir+'private-manifest.json')),typed.pins.manifest);if(flat){assert.deepEqual([typed.pins.ledger,typed.pins.workdays,typed.pins.coldAudit],[job.ledgerSha256,job.workdaySha256,job.coldAuditSha256]);for(const [k,f]of Object.entries({ledger:'ledger.json',workdays:'workdays.json',coldAudit:'cold-audit.json'}))assert.equal(digest(evidence(dir+f)),typed.pins[k]);}
    legacyShop=true;
  }
  assert(matches.length===1&&report.site.id===site&&report.seed===seed&&
    report.generator==='mythwrought-world-ascension-v120'&&accepted?.stageSha256===placementSha256&&
    accepted.pavedStageSha256===pavingSha256&&(accepted.publicApproachCourse?.contractSha256===placementContractSha256||legacyShop),
    'Different native report or source contract');
  assert.deepEqual([accepted.origin,accepted.turns],[origin,turns]);
  // Compare the exact pair road first. Retained ends from the matching native
  // report can only add columns to check against all other owners.
  if(accepted.institutionRoad)addCourse(candidate,accepted.institutionRoad.network?.flat()??accepted.institutionRoad.course);
  const roadSha256=hash(road);
  const expected={pairSha256,nativePairSha256:pairSha256,placementSha256,pavingSha256,footprintSha256,
    pairRoadSha256,roadSha256,nativeReportSha256,receiptSha256,placementContractSha256,
    seed,site,origin,dimensions,region:claim.region,turns,generator:report.generator};
  for(const record of [claim,row,job,scope])for(const [key,value] of Object.entries(expected)){
    if(record===claim&&key==='turns'&&record.turns===null)continue;
    if(record[key]!==undefined)assert.deepEqual(record[key],value,'Different self evidence: '+key);
  }
  if(claim.road!==undefined)assert.deepEqual(claim.road,road);
  return {claimSha256,receiptSha256,pairSha256,nativeReportSha256,footprintSha256,pairRoadSha256,roadSha256};
}

// One immutable, sparse spatial index per observed seed. Bucket membership only
// narrows the search. The exact half-open plot and paved column predicates still
// decide every result. Unknown turns and legacy envelopes can cause review holds
// but are never treated as occupied terrain.
function spatialOwnerIndex(rows) {
  const bins=new Map(), broad=[], roads=new Map(), envelopes=new Map();
  const tile=n=>Math.floor(n/32);
  // Compact exact occupancy for the hot per-column rankers. A 32 x 32 tile
  // needs 128 bytes of bits, independent of the number of overlapping plots.
  const occupancy=new Map();
  const bits=(lo,hi)=>(-1<<(lo&31))&(-1>>>(31-(hi&31)));
  function mark(x,z,right,bottom){
    for(let v=tile(z);v<=tile(bottom-1);v++){
      let band=occupancy.get(v);
      if(!band)occupancy.set(v,band=new Map());
      for(let u=tile(x);u<=tile(right-1);u++){
        let words=band.get(u);
        if(!words)band.set(u,words=new Uint32Array(32));
        const mask=bits(Math.max(x,u*32),Math.min(right-1,u*32+31));
        const end=Math.min(bottom-1,v*32+31)&31;
        for(let i=Math.max(z,v*32)&31;i<=end;i++)words[i]|=mask;
      }
    }
  }
  function visit([x,z,right,bottom],fn) {
    const left=tile(x),top=tile(z),last=tile(right-1),end=tile(bottom-1);
    if((last-left+1)*(end-top+1)>2048)return false;
    for(let v=top;v<=end;v++)for(let u=left;u<=last;u++)fn(key(u,v));
    return true;
  }
  for(const [i,r] of rows.entries()){
    const add=k=>{
      let bucket=bins.get(k);
      if(!bucket)bins.set(k,bucket=new Set());
      bucket.add(i);
    };
    const box=area(r);
    visit(box,add); // Validated plot edges are <= 1024 blocks.
    if(r.turns===null)visit(area({...r,turns:1}),add);
    else mark(...box);
    const road=new Set(), envelope=[...box];
    for(const [x,,z] of r.road){
      road.add(key(x,z));
      mark(x,z,x+1,z+1);
      add(key(tile(x),tile(z)));
      envelope[0]=Math.min(envelope[0],x); envelope[1]=Math.min(envelope[1],z);
      envelope[2]=Math.max(envelope[2],x+1); envelope[3]=Math.max(envelope[3],z+1);
    }
    roads.set(r,road);
    if(r.turns!==null&&r.roadCoverage==='sealed-paved-cells-only'&&
        pin(r.legacyReviewSha256)&&pin(r.legacySiteReceiptSha256)){
      envelopes.set(r,envelope);
      // A disconnected historical course may span an arbitrary distance.
      if(!visit(envelope,add))broad.push(i);
    }
  }
  function nearby(box,course=[]){
    const ids=new Set(broad);
    const add=k=>{const bucket=bins.get(k); if(bucket)for(const i of bucket)ids.add(i);};
    if(!visit(box,add))return rows;
    for(const [x,,z] of course)add(key(tile(x),tile(z)));
    // Preserve the previous observation order for stable diagnostics and pins.
    return [...ids].sort((a,b)=>a-b).map(i=>rows[i]);
  }
  function occupied(x,z){
    if(!integer(x)||!integer(z))return false;
    const words=occupancy.get(tile(z))?.get(tile(x));
    return words!==undefined&&(words[z&31]&(1<<(x&31)))!==0;
  }
  function intersects(x,z,right,bottom){
    const box=[x,z,right,bottom];
    const matches=r=>(r.turns!==null&&overlap(box,area(r)))||
        r.road.some(([a,,b])=>contains(box,a,b));
    if(!box.every(integer)||right<=x||bottom<=z)return rows.some(matches);
    return nearby(box).some(matches);
  }
  return {nearby,roads,envelopes,occupied,intersects};
}

// Private copies make a running search independent of mutations to the export.
// A missing turn has no inferred orientation. It can require owner review at
// intake but is never a precise exclusion mask.
export function createPrestigeOwnerIndex({ownerSnapshot,queueRevision,ownerPairs=[],snapshotSha256,archiveSha256}) {
  validateOwnerSnapshot(ownerSnapshot,queueRevision);
  ownerSnapshot=structuredClone(ownerSnapshot);
  ownerPairs=structuredClone(ownerPairs);
  const snapshots=new Map(), hints=new Map();
  const legacyResolved = ownerPairs.filter(row=>row.kind==='admitted'&&pin(row.legacyReviewSha256)&&pin(row.legacySiteReceiptSha256)&&point(row.region,2)&&pin(row.pairSha256));
  const remember=row=>{
    const id=identity(row), previous=snapshots.get(id);
    if(!previous){snapshots.set(id,row);return;}
    assert.deepEqual(row.dimensions,previous.dimensions,'Conflicting owner dimensions');
    if(row.turns!==null&&previous.turns!==null)assert.equal(row.turns,previous.turns,'Conflicting owner turns');
    previous.turns??=row.turns;
    const seen=new Set(previous.road.map(([x,,z])=>key(x,z)));
    for(const at of row.road){
      const k=key(at[0],at[2]);
      if(!seen.has(k)){previous.road.push(at);seen.add(k);}
    }
    // An active wrapper cannot supersede an admitted plot when evidence
    // coalesces at the same identity, even if it was listed last.
    if(row.stage==='admitted'||row.kind==='admitted'||previous.kind==='admitted')previous.stage='admitted';
    if(row.pairSha256&&previous.pairSha256&&row.pairSha256!==previous.pairSha256)
      previous.ambiguousPair=true;
    if(row.pairSha256)Object.assign(previous,{pairSha256:row.pairSha256,placementSha256:row.placementSha256,
      pavingSha256:row.pavingSha256,kind:row.kind,roadCoverage:row.roadCoverage,legacyReviewSha256:row.legacyReviewSha256,legacySiteReceiptSha256:row.legacySiteReceiptSha256});
  };
  const hint=row=>{
    if(!integer(row.seed)||!point(row.region,2))return;
    // Only the same canonical admitted historical reference is resolved. A released or foreign hint survives.
    if(row.stage==='admitted'&&row.origin==null&&legacyResolved.some(r=>r.owner===row.owner&&r.version===row.version&&r.seed===row.seed&&JSON.stringify(r.region)===JSON.stringify(row.region)&&JSON.stringify(r.dimensions)===JSON.stringify(row.dimensions)&&(row.turns==null||row.turns===r.turns)&&[row.pairSha256,row.nativePairSha256].every(p=>p==null||p===r.pairSha256)))return;
    const site=[row.seed,...row.region].join(':');
    if(!hints.has(site))hints.set(site,new Set());
    hints.get(site).add(row.owner);
  };
  for(const raw of ownerSnapshot.unknown)hint(raw);
  for(const rows of [ownerSnapshot.claims,ownerSnapshot.reservations])for(const raw of rows){
    if(!positiveOwnerClaim(raw)||raw.origin==null){hint(raw);continue;}
    if(rows===ownerSnapshot.reservations&&!pin(raw.version)){hint(raw);continue;}
    const {owner,version,seed,origin,turns=null,dimensions,stage,road=[]}=raw;
    const row={owner,version,seed,origin,turns,dimensions,stage,road:[...road]};
    validate(row,true);
    remember(row);
  }
  for(const raw of ownerPairs){
    const row={...raw,road:[...raw.road]};
    validate(row);
    assert(pin(row.pairSha256)&&pin(row.placementSha256)&&pin(row.pavingSha256)&&row.road.length,
      'Unpinned owner pair');
    assert(row.kind==='admitted'||(row.kind==='active'&&snapshots.has(identity(row))),'Unbound active pair');
    remember(row);
  }
  const stamp=Object.freeze({queueRevision,snapshotSha256:snapshotSha256??hash(ownerSnapshot),
    archiveSha256:archiveSha256??hash(ownerPairs)});
  assert(pin(stamp.snapshotSha256)&&pin(stamp.archiveSha256));
  const bySeed=new Map();
  for(const r of snapshots.values()){
    if(!bySeed.has(r.seed))bySeed.set(r.seed,[]);
    bySeed.get(r.seed).push(r);
  }
  const compiled=new Map(), cachedMasks=new Map();
  function forSeed(seed,self){
    assert(integer(seed));
    if(!self&&cachedMasks.has(seed))return cachedMasks.get(seed);
    const rows=bySeed.get(seed)??[];
    if(!compiled.has(seed))compiled.set(seed,spatialOwnerIndex(rows));
    const {nearby,roads,envelopes,occupied,intersects}=compiled.get(seed);
    function review(candidate,prior){
      if(prior?.self)assert.deepEqual(self,prior.self,'Archived claim identity changed');
      validate(candidate);
      assert.equal(candidate.seed,seed,'Different candidate seed');
      const geometrySha256=hash([identity(candidate),candidate.site,candidate.dimensions,candidate.turns,candidate.road,
        candidate.placementSha256,candidate.pavingSha256]);
      if(prior){
        assert.equal(prior.state,'pending-root-reservation','Previous observation was blocked');
        assert.equal(prior.geometrySha256,geometrySha256,'Candidate changed since preflight');
        assert(integer(prior.queueRevision)&&prior.queueRevision<=queueRevision,'Queue revision rolled back');
        if(prior.queueRevision===queueRevision)assert(prior.snapshotSha256===stamp.snapshotSha256&&
          prior.archiveSha256===stamp.archiveSha256,'Owner snapshot changed without a revision');
      }
      const footprint=area(candidate), conflicts=[],unresolved=[],existing=[];
      for(const r of nearby(footprint,candidate.road)){
        const reference={owner:r.owner,version:r.version,origin:[...r.origin],turns:r.turns,pairSha256:r.pairSha256};
        const beforeConflicts=conflicts.length;
        // Re-reservation may recognize only the same active evidence, never
        // another turn, an admission, or a different placement by that owner.
        if((self||prior)&&!r.ambiguousPair&&r.kind==='active'&&r.stage!=='admitted'&&identity(r)===identity(candidate)&&
          (!prior?.pairSha256||prior.pairSha256===r.pairSha256)&&
          r.turns===candidate.turns&&hash(r.dimensions)===hash(candidate.dimensions)&&
          pin(candidate.placementSha256)&&pin(candidate.pavingSha256)&&
          r.placementSha256===candidate.placementSha256&&r.pavingSha256===candidate.pavingSha256&&
          r.road.every(([x,,z])=>candidate.road.some(([a,,b])=>a===x&&b===z))){
          existing.push(reference);continue;
        }
        const roadHit=r.road.find(([x,,z])=>contains(footprint,x,z));
        const crossed=roadHit?undefined:candidate.road.find(([x,,z])=>roads.get(r).has(key(x,z)));
        if(roadHit||crossed)conflicts.push({...reference,reason:roadHit?'plot-road':'road-road',at:[...(roadHit??crossed)]});
        const hits=box=>overlap(footprint,box)?'plot-plot':
          candidate.road.some(([x,,z])=>contains(box,x,z))?'road-plot':null;
        if(r.turns===null){
          if(hits(area({...r,turns:0}))||hits(area({...r,turns:1})))unresolved.push(reference);
        } else {
          const reason=hits(area(r));
          if(reason)conflicts.push({...reference,reason});
          // Old signed pairs may retain only paved cells, not their full natural
          // access. Refuse ambiguous proximity conservatively, never mark that
          // unknown rectangle as an actual road or erase its real owner.
          if(conflicts.length===beforeConflicts&&envelopes.has(r)){
            const envelope=envelopes.get(r);
            if(overlap(footprint,envelope)||candidate.road.some(([a,,b])=>contains(envelope,a,b)))
              unresolved.push({...reference,reason:'historical-road-access-envelope'});
          }
        }
      }
      const advanced=!!prior&&prior.queueRevision<queueRevision;
      const state=conflicts.length?(advanced?'late-owner-overlap':'owner-overlap'):
        unresolved.length?'unresolved-owner-turn':'pending-root-reservation';
      const site=candidate.site?.split('v1:')[1];
      return {...stamp,geometrySha256,state,advanced,conflicts,unresolved,existing,hints:[...(hints.get(site)??[])],
        grantsPlacementAuthority:false};
    }
    const mask=Object.freeze({seed,stamp,occupied,intersects,review});
    masks.add(mask);
    if(!self)cachedMasks.set(seed,mask);
    return mask;
  }
  function recheck(bytes,contract,claimSha256,prior){
    const candidate=nativeOwnerGeometry(JSON.parse(bytes),contract);
    const self=archivedClaim(ownerSnapshot,ownerPairs,candidate,contract,digest(bytes),claimSha256);
    if(prior?.pairSha256)assert.equal(prior.pairSha256,self.pairSha256,'Changed pair since preflight');
    const result=forSeed(candidate.seed,self).review(candidate,prior);
    assert.equal(result.existing.length,1,'Unresolved archived owner');
    return {...result,self,candidate};
  }
  // Batch candidates cover the complete verified edit/approach set as well as
  // the paved road. Keep these separate from actual pavers and the identity
  // in a prior owner check. Never use them as inferred placement authority.
  const extraBySeed=new Map();
  function checkColumns(candidate,columns,observation,pairSha256){
    const {seed}=candidate;
    assert.equal(observation.queueRevision,queueRevision);
    assert.equal(observation.snapshotSha256,stamp.snapshotSha256);
    assert.equal(observation.archiveSha256,stamp.archiveSha256);
    assert(pin(pairSha256)&&Array.isArray(columns)&&columns.length);
    const full=new Set(columns);
    assert(full.size===columns.length,'Duplicate ownership column');
    const course=columns.map(k=>{
      const [x,z]=k.split(',').map(Number);
      assert(integer(x)&&integer(z)&&k===key(x,z),'Invalid ownership column');
      return [x,0,z];
    });
    if(!extraBySeed.has(seed)){
      const lists=[];
      for(const r of [ownerSnapshot.claims,ownerSnapshot.reservations,ownerPairs].flat()){
        if(r.seed!==seed||r.orderedXzList==null)continue;
        assert(Array.isArray(r.orderedXzList)&&hash(r.orderedXzList)===r.columnSha256,
          'Stale ordered ownership columns');
        lists.push(r);
      }
      extraBySeed.set(seed,lists);
    }
    const self=r=>observation.existing.length===1&&identity(r)===identity(candidate)&&
      r.turns===candidate.turns&&r.pairSha256===pairSha256&&
      r.placementSha256===candidate.placementSha256&&r.pavingSha256===candidate.pavingSha256;
    const hits=[];
    for(const r of extraBySeed.get(seed)){
      if(self(r))continue;
      const k=r.orderedXzList.find(k=>full.has(k));
      if(k)hits.push({owner:r.owner,reason:'reserved-column',column:k});
    }
    forSeed(seed);
    const {nearby,roads,envelopes}=compiled.get(seed);
    for(const r of nearby(area(candidate),course)){
      if(self(r))continue;
      const boxes=r.turns===null?[area(r),area({...r,turns:1})]:[area(r)];
      const envelope=envelopes.get(r);
      for(const [x,,z] of course){
        const k=key(x,z);
        const reason=roads.get(r).has(k)?'column-road':boxes.some(b=>contains(b,x,z))?
          (r.turns===null?'unknown-turn-column':'column-plot'):
          envelope&&contains(envelope,x,z)?'historical-road-access-envelope':null;
        if(reason){hits.push({owner:r.owner,reason,column:k});break;}
      }
    }
    return hits;
  }
  return Object.freeze({stamp,forSeed:seed=>forSeed(seed),recheck,checkColumns,size:snapshots.size});
}

// Both rankers may use a precompiled per-seed mask or a caller's explicit
// read-only snapshot and revision. Neither input changes legacy terrain guards.
export function ownerMask(seed,{ownerSnapshot,queueRevision,ownerPairs,owners}){
  if(owners!==undefined){
    assert(masks.has(owners),'Use a compiled owner mask');
    assert.equal(owners.seed,seed);
    assert.equal(owners.stamp.queueRevision,queueRevision);
    assert(ownerSnapshot===undefined&&ownerPairs===undefined);
    return owners;
  }
  if(ownerSnapshot===undefined&&queueRevision===undefined&&ownerPairs===undefined)return;
  return createPrestigeOwnerIndex({ownerSnapshot,queueRevision,ownerPairs}).forSeed(seed);
}

export function readPinnedOwnerBytes(path,sha256){
  const bytes=readFileSync(path);
  assert.equal(digest(bytes),sha256,'Owner file changed or wrong SHA-256');
  return bytes;
}
export function readPinnedOwnerFile(path,sha256){
  return JSON.parse(readPinnedOwnerBytes(path,sha256));
}

// Consume only the dedicated options. A partial opt-in must fail closed.
/** Resolve only the exact current descriptor-only reservation, never an
 * unknown/historical hint, never another same-name source or real geometry. */
export function exactOrdinaryDescriptorReservation(snapshot,archive,{source,site,seed,requestSha256,descriptorSha256,dimensions}){
 assert(pin(requestSha256)&&pin(descriptorSha256)&&pin(source.sourceVersion)&&Array.isArray(dimensions));
 const region=site.id.split(':').slice(-2).map(Number);assert.deepEqual(site.id,'civ:surface-v1:'+seed+':'+region.join(':'));
 const matches=x=>x.seed===seed&&(String(x.region)===String(region)||x.site===site.id);
 const rows=snapshot.reservations.filter(matches);
 if(rows.length!==1||snapshot.claims.some(matches)||snapshot.unknown.some(matches)||archive.some(matches))return null;
 const x=rows[0];
 if(x.owner!==source.canonicalId||x.candidate!==source.canonicalId||x.version!==source.sourceVersion||x.site!==site.id||x.requestSha256!==requestSha256||x.descriptorSha256!==descriptorSha256||x.origin!==null||x.turns!==null||!Array.isArray(x.road)||x.road.length||x.stage!=='reserved exact mounted descriptor; no lot yet'||JSON.stringify(x.dimensions)!==JSON.stringify(dimensions)||!Number.isSafeInteger(x.reservationRevision)||x.reservationRevision>snapshot.queueRevision)return null;
 return Object.freeze({owner:x.owner,version:x.version,seed:x.seed,site:x.site,requestSha256:x.requestSha256,descriptorSha256:x.descriptorSha256,reservationRevision:x.reservationRevision,grantsPlacementAuthority:false});
}
export function ownerFileOptions(args){
  const keys=['queue-revision','owner-snapshot','owner-sha256','owner-pairs','owner-pairs-sha256'];
  const values={};
  for(let i=args.length-1;i>=0;i--){
    const k=keys.find(k=>args[i].startsWith('--'+k+'='));
    if(!k)continue;
    assert(!Object.hasOwn(values,k),'Duplicate owner option');
    values[k]=args.splice(i,1)[0].slice(k.length+3);
  }
  if(!Object.keys(values).length)return;
  assert(keys.every(k=>values[k])&&/^\d+$/.test(values['queue-revision']),'Incomplete owner options');
  const queueRevision=Number(values['queue-revision']),snapshotSha256=values['owner-sha256'],
    archiveSha256=values['owner-pairs-sha256'];
  const read=()=>{
    const snapshot=readPinnedOwnerFile(values['owner-snapshot'],snapshotSha256);
    validateOwnerSnapshot(snapshot,queueRevision);
    const archive=readPinnedOwnerFile(values['owner-pairs'],archiveSha256);
    assert(archive.schema==='mythwrought.owner-pairs.v1'&&archive.snapshotSha256===snapshotSha256&&
      archive.queueRevision===queueRevision&&archive.commit===snapshot.registry.commit&&Array.isArray(archive.rows),
      'Different owner pair evidence');
    return {ownerSnapshot:snapshot,ownerPairs:archive.rows,queueRevision,snapshotSha256,archiveSha256};
  };
  const index=createPrestigeOwnerIndex(read());
  // Both files were decoded and validated on open. At delivery, fence their
  // complete byte streams again without reparsing an unchanged archive.
  const checkCurrent=()=>{
    readPinnedOwnerBytes(values['owner-snapshot'],snapshotSha256);
    readPinnedOwnerBytes(values['owner-pairs'],archiveSha256);
  };
  return {queueRevision,forSeed:index.forSeed,recheck:index.recheck,stamp:index.stamp,
    checkColumns:index.checkColumns,checkCurrent,exactDescriptorReservation:query=>{const current=read();return exactOrdinaryDescriptorReservation(current.ownerSnapshot,current.ownerPairs,query);}};
}
