// Detached preflight only. A queue observation can exclude a pose, never authorize it.
// Keep queue ownership separate from generated terrain reservations and player edits.
import assert from 'node:assert/strict';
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
    if(route===undefined)continue;
    assert(Array.isArray(route)&&route.every(at=>point(at)),'Invalid road course');
    const paved=new Set(road.map(({at:[x,,z]})=>key(x,z)));
    const columns=new Set(route.map(([x,,z])=>key(x,z)));
    assert([...paved].every(k=>columns.has(k)),'Road missing a paved column');
    row.road.push(...route.filter(([x,,z])=>!paved.has(key(x,z))));
  }
  validate(row);
  return row;
}

export function validateOwnerSnapshot(snapshot,queueRevision) {
  assert(snapshot?.schema==='mythwrought.local-claim-snapshot.v1'&&Array.isArray(snapshot.claims)&&
    Array.isArray(snapshot.reservations)&&Array.isArray(snapshot.unknown),'Invalid owner snapshot');
  assert(integer(queueRevision)&&queueRevision>=0&&snapshot.queueRevision===queueRevision,'Stale queue revision');
}

// Private copies make a running search independent of mutations to the export.
// A missing turn has no inferred orientation. It can require owner review at
// intake but is never a precise exclusion mask.
export function createPrestigeOwnerIndex({ownerSnapshot,queueRevision,ownerPairs=[],snapshotSha256,archiveSha256}) {
  validateOwnerSnapshot(ownerSnapshot,queueRevision);
  const snapshots=new Map(), hints=new Map();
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
    if(row.stage==='admitted')previous.stage='admitted';
    if(row.pairSha256)Object.assign(previous,{pairSha256:row.pairSha256,placementSha256:row.placementSha256,
      pavingSha256:row.pavingSha256,kind:row.kind});
  };
  const hint=row=>{
    if(!integer(row.seed)||!point(row.region,2))return;
    const site=[row.seed,...row.region].join(':');
    if(!hints.has(site))hints.set(site,new Set());
    hints.get(site).add(row.owner);
  };
  for(const raw of ownerSnapshot.unknown)hint(raw);
  for(const rows of [ownerSnapshot.claims,ownerSnapshot.reservations])for(const raw of rows){
    if(!positiveOwnerClaim(raw)||raw.origin==null){hint(raw);continue;}
    if(rows===ownerSnapshot.reservations&&!pin(raw.version)){hint(raw);continue;}
    const {owner,version,seed,origin,turns=null,dimensions,stage,road=[]}=raw;
    const row=structuredClone({owner,version,seed,origin,turns,dimensions,stage,road});
    validate(row,true);
    remember(row);
  }
  for(const raw of ownerPairs){
    const row=structuredClone(raw);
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
  function forSeed(seed){
    assert(integer(seed));
    const rows=bySeed.get(seed)??[], columns=new Map();
    function insert(x,z){
      if(!columns.has(z))columns.set(z,new Set());
      columns.get(z).add(x);
    }
    for(const r of rows){
      if(r.turns!==null){
        const [x,z,right,bottom]=area(r);
        for(let v=z;v<bottom;v++)for(let u=x;u<right;u++)insert(u,v);
      }
      for(const [x,,z] of r.road)insert(x,z);
    }
    const occupied=(x,z)=>columns.get(z)?.has(x)??false;
    const intersects=(x,z,right,bottom)=>{
      const box=[x,z,right,bottom];
      return rows.some(r=>(r.turns!==null&&overlap(box,area(r)))||
        r.road.some(([a,,b])=>contains(box,a,b)));
    };
    function review(candidate,prior){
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
      for(const r of rows){
        const reference={owner:r.owner,version:r.version,origin:[...r.origin],turns:r.turns,pairSha256:r.pairSha256};
        // Re-reservation may recognize only the same active evidence, never
        // another turn, an admission, or a different placement by that owner.
        if(prior&&r.kind==='active'&&r.stage!=='admitted'&&identity(r)===identity(candidate)&&
          r.turns===candidate.turns&&hash(r.dimensions)===hash(candidate.dimensions)&&
          pin(candidate.placementSha256)&&pin(candidate.pavingSha256)&&
          r.placementSha256===candidate.placementSha256&&r.pavingSha256===candidate.pavingSha256&&
          r.road.every(([x,,z])=>candidate.road.some(([a,,b])=>a===x&&b===z))){
          existing.push(reference);continue;
        }
        const roadHit=r.road.find(([x,,z])=>contains(footprint,x,z));
        const crossed=candidate.road.find(([x,,z])=>r.road.some(([a,,b])=>a===x&&b===z));
        if(roadHit||crossed)conflicts.push({...reference,reason:roadHit?'plot-road':'road-road',at:[...(roadHit??crossed)]});
        const hits=box=>overlap(footprint,box)?'plot-plot':
          candidate.road.some(([x,,z])=>contains(box,x,z))?'road-plot':null;
        if(r.turns===null){
          if(hits(area({...r,turns:0}))||hits(area({...r,turns:1})))unresolved.push(reference);
        } else {
          const reason=hits(area(r));
          if(reason)conflicts.push({...reference,reason});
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
    return mask;
  }
  return Object.freeze({stamp,forSeed,size:snapshots.size});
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

export function readPinnedOwnerFile(path,sha256){
  const bytes=readFileSync(path);
  assert.equal(digest(bytes),sha256,'Owner file changed or wrong SHA-256');
  return JSON.parse(bytes);
}

// Consume only the dedicated options. A partial opt-in must fail closed.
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
  return {queueRevision,forSeed:index.forSeed,stamp:index.stamp,checkCurrent:()=>{read();}};
}
