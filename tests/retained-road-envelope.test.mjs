import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import { encodeVillagePlacementStage, openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { saveFingerprint } from '../src/persistence.mjs';
import { settlementClassForSite } from '../src/civilization/settlement-identity.mjs';
import { inspectRetainedRoadEnvelope, matchRetainedRoadOwners, matchRetainedRoadEndpoint, sameRetainedPavingFootprint, retainedRoadEnvelopeSchema } from '../tools/civilization/inspect-retained-road-envelope.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
const archiveExpected='df0c9d024ad75852448f30cee8da7f59e45166e8ecbe3b7c63dfab5307982942';
const archive=await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-17/saffroncup-ordinary-town/native-stages.json.gz', import.meta.url));
assert.equal(sha(archive),archiveExpected);
const {placement:priorPlacement,paving:priorPaving}=JSON.parse(gunzipSync(archive));
const scope={site:'civ:surface-v1:2131249359:-3:-2',seed:2131249359,generator:'mythwrought-world-ascension-v120',classification:'town',biome:'desert'};
const predecessor={placementSha256:'b357ba3391f567679315d865c4d631cca9eed6837845c4d97a8390faa08c0f13',
  pavingSha256:'14e88e28dc3ffcbf07cf207c978173558e30165827b99ca3d869beabcab29735',
  finalImageSha256:'80e919011e1bf6962787aa9ea47efcefdd55bbd412b682d07799c8f0ce4d02f3',
  roadRowsSha256:'1a3c7e1efe23faff99c46eb7c49432da73b7d41b07d08b4d762e8c36ae99bd95'};
const envelope={schema:retainedRoadEnvelopeSchema,mode:'predecessor-only',scope,predecessor};
const run=(data=envelope,changes={})=>{
  const envelopeBytes=JSON.stringify(data);
  return inspectRetainedRoadEnvelope({envelopeBytes,expectedEnvelopeSha256:sha(envelopeBytes),priorPlacement,priorPaving,isCurrent:()=>true,...changes});
};
const reject=(code,data,changes)=>assert.rejects(run(data,changes),{code});
const placed=openVillagePlacementStage(priorPlacement,scope).stage;
const paved=openVillagePlacementStage(priorPaving,scope).stage;

test('real Ochrespan predecessor with cold replay confirms 874 owners but no qualification', async()=>{
  const result=await run();
  assert.deepEqual(result,{schema:retainedRoadEnvelopeSchema,state:'verified-predecessor-only',site:scope.site,
    pavers:874,reviewOnly:true,grantsPlacementAuthority:false,grantsAdmissionAuthority:false});
  assert.ok(Object.isFrozen(result));
  assert.equal(sha(priorPlacement),predecessor.placementSha256);
  assert.equal(sha(priorPaving),predecessor.pavingSha256);
});

test('independent envelope and predecessor pins, real stage ordering, class and stale leases fail closed',async()=>{
  const wrong='0'.repeat(64);
  await reject('envelope-pin',undefined,{expectedEnvelopeSha256:wrong});
  await reject('prior-pins',undefined,{priorPaving:priorPaving+' '});
  await reject('prior-pins',{...envelope,predecessor:{...predecessor,placementSha256:wrong}});
  await reject('prior-image-pins',{...envelope,predecessor:{...predecessor,finalImageSha256:wrong}});
  await reject('prior-image-pins',{...envelope,predecessor:{...predecessor,roadRowsSha256:wrong}});
  await reject('stale-lease',undefined,{isCurrent:()=>false});
  await reject('stale-lease',undefined,{isCurrent:(()=>{let n=0;return ()=>++n===1;})()});
  await reject('site-scope',{...envelope,scope:{...scope,classification:'city'}});
  await reject('native-site',{...envelope,scope:{...scope,biome:'snow'}});
  const otherSite='civ:surface-v1:2131249359:-2:-3';
  await reject('prior-stage-chain',{...envelope,scope:{...scope,site:otherSite,classification:settlementClassForSite(otherSite)}});
  await reject('prior-stage-chain',{...envelope,scope:{...scope,generator:'mythwrought-world-ascension-v55'}});
  await reject('prior-stage-chain',{...envelope,predecessor:{...predecessor,
    placementSha256:predecessor.pavingSha256,pavingSha256:predecessor.placementSha256}},
    {priorPlacement:priorPaving,priorPaving:priorPlacement});
});

test('focused test-only owner ports reject duplicate rows, missing, foreign, rotated and edited base',()=>{
  const row=paved.road[0], key=row.at.join(',');
  const fake={base:{get:()=>0,edits:new Map([[key,0]])},get:()=>row.state.id,getPack2State:()=>row.state};
  assert.equal(matchRetainedRoadOwners(fake,[row]),true);
  for(const world of [{...fake,getPack2State:()=>null},{...fake,getPack2State:()=>({id:999,rotation:0})},
    {...fake,getPack2State:()=>({...row.state,rotation:1-row.state.rotation})},
    {...fake,base:{...fake.base,get:()=>3}},{...fake,base:{...fake.base,edits:new Map()}}])
    assert.equal(matchRetainedRoadOwners(world,[row]),false);
  assert.equal(matchRetainedRoadOwners(fake,[row,row]),false);
});

test('test-only new-stage shapes cannot substitute historical paving, empty changes, a changed paver or unrelated endpoint',async()=>{
  // Adversarial controls only: nothing installed or counted. These strings use
  // stock encoders but the single edit is just a synthetic receipt-shape marker.
  const original={canonicalId:'r1:greenhouse:desert:medium:001',
    sourceVersion:'c24c7a2ea6acf8a02daf4b4673da7fc83bdfb9654b6847e1e0a4103b118f3ce0'};
  const pose={origin:[-1885,13,-1066],turns:0};
  const focus=[-1871,13,-1070], entrance={at:[-1871,14,-1065],facing:'north'};
  const contractBytes=JSON.stringify({...original,dimensions:[29,17,33],orientations:[0],
    entrances:[{at:[14,1,1],facing:'north',road:true}]});
  const lane=[[-1871,14,-1066],[-1871,13,-1067],[-1871,13,-1068],[-1871,13,-1069],focus];
  const source=structuredClone(paved.staged), mutated=structuredClone(source);
  const base=JSON.parse(mutated.base[0]);
  const free=[-1870,42,-1066,3];
  assert.ok(!base.edits.some(edit=>edit.slice(0,3).join(',')===free.slice(0,3).join(',')));
  base.edits.push(free);base.edits.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
  const raw=JSON.stringify(base);const staleJournal=structuredClone(mutated);staleJournal.base[0]=raw;
  mutated.base=[raw,JSON.stringify({version:1,seed:scope.seed,checksum:saveFingerprint(raw),raw}),source.base[0]];
  const stage=(before,staged,roster=placed.plots)=>encodeVillagePlacementStage({...scope,plans:[...roster,{...original,...pose}],before,staged});
  const make=(newPlacement,lanePoints=lane,overrides={})=>{
    const planBytes=JSON.stringify({kind:'mythwrought.settlement-prestige.v1',scope,original,pose,
      beforeSha256:predecessor.finalImageSha256,road:null,approaches:[lanePoints]});
    const addition={...original,...pose,entrance,roadEndpointFeet:focus,placementSha256:sha(newPlacement),planSha256:sha(planBytes),placementContractSha256:sha(contractBytes),...overrides};
    return [{...envelope,mode:'prospective-test-only',addition},{newPlacement,planBytes,contractBytes}];
  };
  await reject('addition-stage',...make(priorPaving));
  await reject('held-before-chain',...make(priorPlacement));
  assert.throws(()=>stage(source,staleJournal),/stage exceeds its save budget/);
  const markerStage=stage(source,mutated);
  assert.equal(JSON.parse(markerStage).version,11);
  assert.deepEqual(openVillagePlacementStage(markerStage,scope).stage.before,source);
  assert.deepEqual(openVillagePlacementStage(markerStage,scope).stage.staged,mutated);
  assert.throws(()=>stage(source,source),/Invalid staged village owner bytes/);
  await reject('placed-original',...make(markerStage,lane,{origin:[-1886,13,-1066]}));
  const moved=structuredClone(placed.plots);moved[0].origin[0]++;
  await reject('prior-plot-roster',...make(stage(source,mutated,moved)));
  await reject('prior-plot-roster',...make(stage(source,mutated,placed.plots.slice(1))));
  const alternativeEntrance={at:[-1871,14,-1064],facing:'north'}, alternativeLane=[[-1871,14,-1065],...lane];
  assert.equal(matchRetainedRoadEndpoint(paved.road,alternativeLane,focus,alternativeEntrance,scope),true);
  await reject('unrelated-entrance',...make(markerStage,alternativeLane,{entrance:alternativeEntrance}));
  const [trial, ports]=make(markerStage);
  await reject('envelope-schema',{...trial,mode:'inspect-addition'},ports);
  await reject('placement-contract-pin',trial,{...ports,contractBytes:contractBytes+' '});
  const unrelated=[-1963,7,-1301];
  assert.equal(matchRetainedRoadEndpoint(paved.road,lane,focus,entrance,scope),true);
  assert.equal(matchRetainedRoadEndpoint(paved.road,[...lane.slice(0,-1),unrelated],unrelated,entrance,scope),false);
  assert.equal(matchRetainedRoadEndpoint(paved.road,[lane[0],...lane],focus,entrance,scope),false);
  assert.equal(matchRetainedRoadEndpoint(paved.road,lane,focus,{...entrance,facing:'east'},scope),false);
  const changed=structuredClone(mutated), rows=JSON.parse(changed.pack2[0]);
  const match=rows.cells.find(row=>row.slice(0,3).join(',')===paved.road[0].at.join(','));
  match[4].rotation=1-match[4].rotation;
  changed.pack2[0]=JSON.stringify(rows);
  assert.equal(sameRetainedPavingFootprint(source,mutated),true);
  assert.equal(sameRetainedPavingFootprint(source,changed),false);
  assert.equal(sameRetainedPavingFootprint(source,placed.staged),false);
  await reject('changed-paving-footprint',...make(stage(source,changed)));
  await reject('unconnected-retained-road',...make(markerStage,lane.map((p,i)=>i===2?[p[0],42,p[2]]:p)));
});
