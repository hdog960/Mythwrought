// Opt-in receiver for signed, single-plot whole-source captures. No authority or visual credit.
// Run preflightWholeSourceRunner before opening a profile. Use its receipt for the
// installed bank comparison and preload each view before starting fresh draw witnesses.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {physicalBodyRegions} from '../../src/world-height.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {preflightInstalledDispatch} from './prestige-installed-dispatch.mjs';

const eq=assert.deepEqual, sha=b=>createHash('sha256').update(b).digest('hex');
const sorted=a=>[...a].sort(), unique=a=>sorted(new Set(a));
function pinned(raw,pin,label){
  assert.match(pin,/^[a-f0-9]{64}$/);
  assert.equal(sha(raw),pin,'Stale '+label);
  return JSON.parse(raw);
}

// The callback evaluates the runner's actual lexical bindings now, not on the first
// installed read. Never infer missing receipt variables from the files under test.
export function bindWholeSourceReceipt(readReceipt,signed,plot){
  const {placementSha256,pavingSha256}=readReceipt();
  for(const pin of [placementSha256,pavingSha256])assert.match(pin,/^[a-f0-9]{64}$/,'Missing receipt digest');
  eq([placementSha256,pavingSha256],[signed.placementSha256,signed.pavingSha256],'Changed receipt');
  return {placementSha256,pavedStageSha256:pavingSha256,plots:[plot]};
}

export function wholeSourceInputs({pins,raw,readReceipt}){
  const owner=pinned(raw.owner,pins.ownerSha256,'owner review');
  const {check,limits}=pinned(raw.candidate,pins.candidateSha256,'candidate');
  const {scope,plot,owners,views,manifestSha256}=check.plan;
  assert(Number.isSafeInteger(pins.queueRevision)&&pins.queueRevision>0);
  for(const k of ['snapshotSha256','archiveSha256','geometrySha256','reservationSha256'])assert.match(pins[k],/^[a-f0-9]{64}$/);
  const receipt=bindWholeSourceReceipt(readReceipt,owner.signed,plot);
  eq([owner.queueRevision,owner.snapshotSha256,owner.archiveSha256,owner.geometrySha256,owner.reservationSha256],
     [pins.queueRevision,pins.snapshotSha256,pins.archiveSha256,pins.geometrySha256,pins.reservationSha256],'Stale reservation');
  assert(owner.queueChecked&&owner.exactSelfOnly&&owner.foreign.geometrySha256===pins.geometrySha256);
  for(const k of ['conflicts','unresolved','hints','existing'])eq(owner.foreign[k],[]);
  eq([scope.site,scope.seed,plot.canonicalId,plot.sourceVersion,plot.origin,plot.turns],
     [owner.site,owner.seed,owner.owner,owner.version,owner.origin,owner.turns]);
  eq([plot.sourceVersion,manifestSha256,check.plan.pairSha256,check.plan.nativeReportSha256],
     [pins.sourceVersion,pins.manifestSha256,owner.pairSha256,owner.nativeSha256]);
  eq(pinned(raw.source,pins.sourceVersion,'source').id,plot.canonicalId);
  pinned(raw.native,owner.nativeSha256,'native');
  eq(sha(JSON.stringify(JSON.parse(raw.contract))),owner.contractSha256);
  const pair=pinned(raw.pair,owner.pairSha256,'pair');
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
  eq([sha(pair.placement),sha(pair.paving),openVillagePlacementStage(pair.paving,scope).stage.plots],
     [receipt.placementSha256,receipt.pavedStageSha256,receipt.plots]);
  eq(views.map(v=>v.seat),owner.seats);
  eq(check.plan.sourceVersion,plot.sourceVersion);
  eq([owner.full.snapshotSha256,owner.full.archiveSha256,owner.full.geometrySha256,owner.full.queueRevision],
     [pins.snapshotSha256,pins.archiveSha256,pins.geometrySha256,pins.queueRevision]);
  assert(views.length>=2&&owners.length&&limits.totalOwners<=64&&limits.upperOwners<=24&&limits.residentBytes<=64*1024*1024);
  eq(unique(owners),owners);
  const seats=views.map((v,i)=>{
    const projection=check.seatChecks[i];
    eq([projection.label,projection.seat,projection.target],[v.label,v.seat,v.target]);
    assert(!v.kind);eq(sorted(v.visible),owners);
    const [x,feet,z]=v.seat,body=physicalBodyRegions({x:x+.5,feet,z:z+.5});
    const stock=sorted(projection.projections[0].wanted);
    const allowed=unique([...stock,...owners,...body.map(r=>r.key)]);
    eq(stock,unique(stock));
    assert(stock.length&&stock.length<=25&&allowed.length<=limits.totalOwners&&
      allowed.filter(k=>k.startsWith('sky:')).length<=limits.upperOwners);
    for(const p of projection.projections){
      eq(sorted(p.wanted),stock);eq(p.union,allowed);
      assert(p.selectionFits&&p.staticPacketFits&&!p.rejected.length&&p.staticPacketBytes<=limits.residentBytes);
    }
    return {scope,plot,seat:v.seat,owners,stock,allowed,limits,manifestSha256,pairSha256:owner.pairSha256,receipt};
  });
  return {receipt,seats};
}

export function preflightWholeSourceRunner(input,dispatch){
  const bound=wholeSourceInputs(input);
  eq(dispatch.manifestSha256,input.pins.manifestSha256);
  // Reuse the installed runner's sealed shell, transitive modules and package/executable probe.
  assert(input.pins.runnerDependencies?.[dispatch.runner]===dispatch.runnerSha256&&dispatch.runnerSha256,'Missing pinned runner');
  const checked=preflightInstalledDispatch(dispatch);
  eq(checked.pins,input.pins.runnerDependencies,'Runner dependency pins changed');
  return {...bound,dispatch:checked};
}


export {readWholeSourceTerrain,terrainResident,preloadWholeSource} from './prestige-whole-source-terrain.mjs';
