import test from 'node:test';
import {generalStoreSources} from '../src/civilization/original-general-store.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPrestigeOwnerIndex,digest,readPinnedOwnerFile} from '../tools/civilization/prestige-owner-claims.mjs';
import {bufferedBiome,checkHillLog,lotOwners,nominateFreshLot,orderFreshSites,verifyReplacement,verifySource}
  from '../tools/civilization/fresh-prestige-lots.mjs';

import {collectOwnerPairs} from '../tools/civilization/collect-prestige-owner-pairs.mjs';

const root='docs/developer-checkpoints/evidence/2026-12-25/';
const arc=root+'business-pool-02-arcane-nine-verified/';
const json=p=>JSON.parse(readFileSync(p));
const candidates=json(arc+'handoff.json').workingJobCandidates;
function source(candidate){
  const dir=arc+candidate.evidence.receiptPath.split('/')[1]+'/';
  const receipt=dir+'job-ready-receipt.json',job=json(receipt);
  return {id:candidate.id,version:candidate.version,receipt,receiptSha256:digest(readFileSync(receipt)),
    firstPair:dir+'native-pair.json',firstPairSha256:candidate.evidence.nativePairSha256,
    geometry:dir+'original-source.json',contractPath:dir+'contract-DOT.json',
    contractSha256:job.placementContractSha256,dimensions:json(dir+'contract-DOT.json').dimensions,
    blockedOrigin:job.origin,blockedSite:job.scope.site};
}
test('all nine real Arcane job receipts retain their pinned foreign-overlap reports',()=>{
  assert.equal(candidates.length,9);
  for(const item of candidates){
    const row=source(item),{first}=verifySource(row);
    const record=json(row.receipt.replace('job-ready-receipt','current-owner-DOT'));
    assert.deepEqual(record.candidate,first);
    assert.equal(record.state,'owner-overlap');
    assert.equal(record.queueRevision,986);
    assert.equal(record.pairSha256,row.firstPairSha256);
    assert.equal(record.contractSha256,row.contractSha256);
    assert(record.conflicts.some(c=>c.owner!==row.id));
    assert.equal(record.grantsPlacementAuthority,false);
  }
});
test('committed native source, receipt, contract, version and old origin are inseparable',()=>{
  const row=source(candidates[0]),other=source(candidates[1]);
  for(const field of ['id','version','receiptSha256','firstPairSha256','geometry','contractPath','blockedOrigin']){
    assert.throws(()=>verifySource({...row,[field]:other[field]}),field);
  }
});
test('timed out, changed, incomplete or original pair cannot become a replacement',()=>{
  const row=source(candidates[0]),{first,contract}=verifySource(row);
  const pair=json(row.firstPair),report=json(row.receipt.replace('job-ready-receipt','native-report'));
  const data={pair,report,first,contract,elapsedMs:123};
  for(const elapsedMs of [0,NaN,Infinity,90001])assert.throws(()=>verifyReplacement({...data,elapsedMs}),/deadline/);
  assert.throws(()=>verifyReplacement({...data,elapsedMs:90000}),/Original seed/);
  assert.throws(()=>verifyReplacement({...data,pair:{placement:pair.placement}}),/Invalid native pair/);
  assert.throws(()=>verifyReplacement({...data,pair:{...pair,paving:json(source(candidates[1]).firstPair).paving}}));
  const a=report.results[0].accepted;
  a.publicApproachCourse.contractSha256='f'.repeat(64);
  assert.throws(()=>verifyReplacement(data),/strictly deep-equal/);
});

// Unit geometry exercises queue fences without creating a live reservation.
const other={owner:'fixture/a',version:'a'.repeat(64),seed:42,stage:'active',turns:1,
  origin:[10,7,10],dimensions:[2,6,5],road:[[20,5,20],[21,6,20]]};
const lot={owner:'fixture/b',version:'b'.repeat(64),seed:42,site:'civ:surface-v1:42:0:0',
  origin:[15,9,10],turns:0,dimensions:[3,8,2],road:[[22,5,20]]};
function observed(claims=[],queueRevision=1,seed=42){
  const ownerSnapshot={schema:'mythwrought.local-claim-snapshot.v1',queueRevision,claims,unknown:[],reservations:[]};
  return createPrestigeOwnerIndex({ownerSnapshot,queueRevision}).forSeed(seed);
}
test('rotated plots, retained road ends and sideways road crossings block both committed and local proposals',()=>{
  for(const args of [[[other],[]],[[],[other]]]){
    const mask=lotOwners(42,observed(),...args);
    assert(mask.occupied(14,11)&&mask.occupied(21,20));
    assert(mask.review(lot).clear);
    assert.equal(mask.review(lot).grantsPlacementAuthority,false);
    for(const change of [{origin:[14,5,11]},{origin:[21,7,19]},{road:[[12,55,11]]},{road:[[20,35,20]]}]){
      const hit=mask.review({...lot,...change});
      assert.equal(hit.clear,false);
      assert.equal(hit.blockers.length,1);
    }
  }
});
test('mask retains unknown-turn holds, rejects a later owner and never grants a self waiver',()=>{
  const before=lotOwners(42,observed(),[]).review(lot);
  const change={...other,origin:lot.origin};
  const next=observed([change],2);
  assert.equal(next.review(lot,before.observation).state,'late-owner-overlap');
  assert(!lotOwners(42,next,[]).review(lot).clear);
  assert(!lotOwners(42,observed([{...change,turns:null}]),[]).review(lot).clear);
  assert(!lotOwners(42,observed([{...lot,stage:'active'}]),[]).review(lot).clear);
  assert.throws(()=>lotOwners(43,next,[]));
  assert.throws(()=>lotOwners(42,next,[{...other,turns:null}]));
});
test('seven original guildhall plots remain blocked by authentic foreign geometry',async()=>{
  const {rows}=await collectOwnerPairs({claims:[]});
  const archive=readPinnedOwnerFile(root+'prestige-owner-preflight/owners953.json',
    'cc5683d7613c9c1b026019545bcd508506c68879eb175a02e64a155ac77e313b');
  for(const name of ['mountain-medium-01','mountain-medium-02','snow-medium-01','snow-medium-02-c',
    'snow-small-02-b','temperate-medium-01','temperate-medium-02']){
    const job=json(root+'business-pool-03-finance/'+name+'/job-ready-receipt.json');
    const first=archive.rows.find(r=>r.pairSha256===job.nativePairSha256);
    const old=lotOwners(first.seed,observed([],1,first.seed),rows);
    assert(old.review(first).blockers.some(r=>r.owner!==first.owner),name);
  }
});
test('biome buffer is checked at the receiver shift, including a real narrow edge miss',()=>{
  assert(!bufferedBiome(27379,'mountain',16608,6425,40,36));
  assert(bufferedBiome(27379,'mountain',-11153,21165,40,36));
  assert(!bufferedBiome(27194,'snow',1009,21225,18,19));
  assert(bufferedBiome(27194,'snow',-11258,-17169,18,19));
  assert(!bufferedBiome(27194,'enchanted-forest',25780,-2058,19,18));
});
test('ordered villages skip prior seed, failed site, duplicates, wet sites and other biomes',()=>{
  const id=x=>'civ:surface-v1:42:'+x+':0';
  const shop=generalStoreSources.find(s=>s.key==='moonfrost');
  const entry={seed:42,site:{classification:'village',biome:'snow',bearingSamples:25,minY:4,maxY:6,
    surfaceMaterials:[1],waterSamples:0,id:id(0)}};
  const update=fields=>({...entry,site:{...entry.site,...fields}});
  const list=[update({id:id(1),minY:1}),entry,entry,update({id:id(2)}),update({id:id(4),waterSamples:1}),
    update({id:id(5),biome:'enchanted-forest'}),{...entry,seed:43}];
  const result=orderFreshSites(list,{owner:shop.canonicalId,version:shop.sourceVersion,seed:43},[id(2)]);
  assert.deepEqual(result.map(r=>r.site.id),[id(0),id(1)]);
});
test('a spent scouting budget cannot launch a new native attempt',()=>{
  const {contract}=verifySource(source(candidates[0]));
  const site={id:'civ:surface-v1:42:0:0',center:[10,8,10],biome:contract.canonicalId.split(':')[2],waterSamples:0};
  assert.equal(nominateFreshLot({seed:42},site,contract,lotOwners(42,observed(),[]),{deadline:0}),null);
});
test('hill log binds the accepted pose and cannot extend the five-block safe cut',()=>{
  const pose={origin:[-11153,14,21165],turns:0},accepted={...pose,institutionRoad:{}};
  const log=(maxCut,maxFill)=>JSON.stringify({institutionHillHeightPick:{pose,selection:{
    baseY:14,padY:13,maxCut,maxFill}}});
  assert.equal(checkHillLog(log(5,10),accepted).maxCut,5);
  for(const text of ['',log(6,10),log(5,11)])assert.throws(()=>checkHillLog(text,accepted));
  assert.throws(()=>checkHillLog(log(4,5),{...accepted,turns:1}));
});
