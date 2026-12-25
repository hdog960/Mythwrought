// Isolated preboot input for prepare-initial-prestige --pending-theater.
// An independently pinned detached summary binds the request and both raw stages.
// It is neither a typed plan nor permission to install on an existing save.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {openOrdinaryDesertProduction} from '../../src/civilization/ordinary-desert-production.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {describeProceduralSettlement} from '../../src/civilization/settlement-identity.mjs';
import {tradePlacementTransform} from '../../src/civilization/trade-materializer.mjs';
import {openPendingTheater,theaterInputs,theaterTurnBasisLabel,pairedTheaterLinks} from '../../tools/civilization/paired-theater-frontage.mjs';
import {recoverScopedSettlementFixture} from './civ-reviewed-offline-stage.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
const digest=value=>sha(JSON.stringify(value));

export async function prepareOrdinaryTheaterInstall({builder,request,summary,pair},summaryPin) {
  assert.equal(sha(summary),summaryPin,'unverified summary');
  const s=JSON.parse(summary);
  assert(s.ok===true && s.state==='detached-ordinary-theater' && s.authority==='detached-only' &&
    s.sourceUnchanged===true && s.admitted===false && !('planSha256' in s),'expected detached ordinary output');
  assert.equal(sha(request),s.inputSha256,'changed request');
  assert.equal(sha(pair),s.ordinarySha256,'changed ordinary pair');
  const {seed,site,before,source,producer,beforeSha256,siteSha256}=JSON.parse(request);
  const {scope,placement,paving,...extra}=JSON.parse(pair);
  assert.deepEqual(extra,{},'not a plain ordinary pair');
  assert.equal(producer,'frozen-builder');
  assert.deepEqual(source,s.source);
  assert.deepEqual([digest(site),digest(before)],[siteSha256,beforeSha256]);
  assert.deepEqual([siteSha256,beforeSha256],[s.siteSha256,s.beforeSha256]);
  assert.deepEqual(scope,{seed,site:site.id,generator:'mythwrought-world-ascension-v120'},'different site');
  const identity=describeProceduralSettlement(site);
  // theaterInputs below holds the exact source to its own one of these.
  assert(['village','town'].includes(identity?.classification) && site.id.startsWith('civ:surface-v1:'+seed+':'));
  assert(consecutiveVillageRoadStages(placement,paving,scope),'foreign or nonconsecutive stages');
  const P=openVillagePlacementStage(placement,scope).stage,R=openVillagePlacementStage(paving,scope).stage;
  assert.deepEqual(P.before,before);
  assert.deepEqual(Object.keys(before).sort(),['base','manual14','pack2','pack3','pack5','profile']);
  assert.deepEqual(JSON.parse(before.base[0]).edits,[]);
  for(const k of ['manual14','pack2','pack3','pack5'])assert(before[k].every(v=>v===null));
  const {canonicalId,sourceVersion}=source;
  assert.deepEqual(P.plots,[{canonicalId,sourceVersion,origin:s.pose.origin,turns:s.pose.turns}],'different original or pose');
  assert.deepEqual(R.plots,P.plots);
  const [plot]=P.plots;
  const handle=await openPendingTheater(builder,source);
  assert.deepEqual(s.pendingTheater,handle);
  const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(await readFile(new URL('../../assets/civilization/'+new URL(path).pathname.slice(1),import.meta.url)))});
  const row=stock.catalog.get(canonicalId);
  assert(row?.category==='theater' && row.size===handle.size && row.biome===handle.biome &&
    !row.sourceVersion && !row.placement && !row.settlements.length,'expected original pending roster row');
  const input=theaterInputs(handle,source,site);
  const contract=(input.placements??[input.placement]).find(c=>c.orientations.includes(plot.turns));
  assert(contract,'unsupported original turn');
  if(input.placements)assert.deepEqual(s.selectedContract,{basis:theaterTurnBasisLabel(handle),
    turns:plot.turns,turnBasisSha256:handle.turnBasisSha256,placementContractSha256:digest(contract)},'different rotation basis');
  else assert.equal(s.selectedContract,undefined);
  const at=tradePlacementTransform(input.blueprint,plot);
  const entrances=contract.entrances.map(d=>({at:at(d.at),facing:['north','east','south','west'][plot.turns],road:true}));
  pairedTheaterLinks({...input,placement:contract},{plan:{...plot,entrances},approaches:s.approaches},s.route);
  assert.deepEqual(s.entrances,entrances.map(({at,facing},index)=>({door:{index,at,facing},forward:true,reverse:true})));
  const road=s.route.slice(1,-1).map(([x,y,z])=>[x,y-1,z].join(','));
  assert(R.road.length && R.road.every(cell=>road.includes(cell.at.join(','))),'off-route paving');

  // The stock index takes caller-supplied hashes. Derive them here, then keep the
  // write inputs private so changing the returned diagnostic cannot redirect recovery.
  const expected=[sha(placement),sha(paving)];
  const fixture={identity:scope,placement,paving,expected,name:identity.name};
  return {review:structuredClone({scope,plot,expected,entrances,pairSha256:s.ordinarySha256,
    contractSha256:digest(contract),authority:s.authority}),
    async recover(page) {
      assert(/^http:\/\/127\.0\.0\.1:\d+\/preboot$/.test(page.url()),'isolated preboot required');
      assert.deepEqual(await page.evaluate(async()=>[localStorage.length,(await indexedDB.databases()).length]),[0,0]);
      return recoverScopedSettlementFixture(page,fixture);
    }};
}
