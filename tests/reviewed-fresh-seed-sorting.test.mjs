import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {originalSeedSorting} from '../src/civilization/original-seed-sorting.mjs';
import {reviewedSeedSortingFor,verifyReviewedSeedSorting,inspectSeedSortingEvidence}
  from '../tools/civilization/reviewed-seed-sorting-two-site.mjs';
import {writeOriginalServiceProduction,writeQualifiedOriginalServiceProduction}
  from '../tools/civilization/write-original-service-production.mjs';
import {openProductionQualificationReceipt} from '../tools/civilization/production-qualification-receipts.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x));
const testBytes=Buffer.from('nonqualifying receipt routing test'),testPin=sha(testBytes);
const evidence=(keys,pin=testPin)=>Object.fromEntries(keys.map(assertion=>[assertion,{assertion,artifactSha256:pin}]));
const prefabKeys=['structure','collision','entrance','foundationContract','renderBudget','visual','authoredRole'];
const siteKeys=['bearing','road','gameplay','settingsSave','offlineRecovery'];
const docs='../docs/developer-checkpoints/evidence/2026-12-27/business-seed-sorting-1127/';
const originals={
  sunglass:[
    ['a9cfca6d155e687e9bc3f7a0b5890ce3aa96a73879c0efa14e8fdf9b27d1c224','a5561e91725a5ef31468ec38755f2d22e0608f4b02e5c36dcca1ee8cd4ae69bb'],
    ['2a6974939f8716814691823d65452eb8230acadd05909e3a14570422161df0e7','785f6d2f40a76b7aa9845dfa7d5bda23ad47f231f11babe01087acc57b033ee1']
  ]
};
const routingReceipt=async r=>{
  const bytes=Buffer.from(JSON.stringify({schema:'mythwrought.production-qualification-receipt.v1',...r}));
  return openProductionQualificationReceipt({bytes,expectedSha256:sha(bytes),readArtifact:()=>testBytes,
    verifyAssertion:({reference})=>reference.artifactSha256===testPin});
};
for(const [name,jobs] of Object.entries(originals)){
  const placement=JSON.parse(readFileSync(new URL(docs+name+'/contract.json',import.meta.url)));
  const {canonicalId,sourceVersion}=placement,biome=canonicalId.split(':')[2];
  const entry={canonicalId,sourceVersion,placement,role:'seed-sorter',turns:0,classes:['town'],biome,prefabDependenciesSha256:testPin};
  const subject={canonicalId,sourceVersion,role:entry.role,placementContractSha256:hash(placement),prefabDependenciesSha256:testPin};
  const prefab={kind:'prefab',subject,evidence:evidence(prefabKeys)};
  const artifacts={sites:jobs.map(([report,pair],i)=>({label:i?'B':'A2',report,pair}))};
  const sites=artifacts.sites.map(({report,pair},i)=>({kind:'site',subject,scope:{
    seed:i+5,site:'civ:surface-v1:'+(i+5)+':0:1',generator:'mythwrought-world-ascension-v120',
    classification:'town',biome,origin:[7,10,8],turns:0,placementAuthority:'ordinary',servicePath:'ordinary',
    placementSha256:testPin,pavingSha256:testPin,runtimeDependenciesSha256:testPin,baselineSha256:testPin},
    evidence:{...evidence(['road','bearing'],pair),...evidence(['gameplay','settingsSave','offlineRecovery'],report)}}));
  const params={entry,prefab,sites,artifacts};
  test(name+' matches only the exact authored role, contract and town',()=>{
    const expected=originalSeedSorting.find(x=>x.canonicalId===canonicalId);
    assert(expected);assert.deepEqual(reviewedSeedSortingFor(entry),expected);
    for(const alt of [{role:'seed-trader'},{sourceVersion:testPin},{classes:['town','city']},{biome:'snow'},{turns:2},
      {placement:{...placement,extra:true}},{classes:'town'}])assert.equal(reviewedSeedSortingFor({...entry,...alt}),undefined);
  });
  test(name+' cannot use the historical first-site path',async()=>{
    await assert.rejects(inspectSeedSortingEvidence({entry,site:{label:'A'},artifacts,readArtifact:()=>assert.fail('historical read')}),assert.AssertionError);
  });
  test(name+' cannot directly write an unqualified row',async()=>{
    await assert.rejects(writeOriginalServiceProduction({entries:[entry]}),/Registered seed sorter requires two actual workdays/);
  });
  test(name+' qualified writer dispatch rejects manufactured receipt pointers before output',async()=>{
    const openSites=await Promise.all(sites.map(s=>routingReceipt({...s,evidence:evidence(siteKeys)})));
    const packet={admissions:[]};
    await assert.rejects(writeQualifiedOriginalServiceProduction({packet,expectedApprovalSha256:hash(packet),reviewedEntries:[{
      entry,prefab:await routingReceipt(prefab),sites:openSites,expectedScopes:openSites.map(x=>x.scope),readStaffedArtifact:()=>testBytes,
      reviewedSeedSortingArtifacts:{sites:artifacts.sites.map(x=>({...x,pair:testPin,report:testPin}))}
    }]}),/Original report and pair pins required/);
  });
  test(name+' missing original bytes and changed payloads cannot be replaced by hashes',async()=>{
    for(const [readArtifact,reason] of [[()=>undefined,/Missing original/],[async()=>testBytes,/Changed seed sorter artifact/]]){
      const requests=[];
      await assert.rejects(verifyReviewedSeedSorting({...params,readArtifact:p=>{requests.push(p);return readArtifact(p)}}),reason);
      assert.deepEqual(requests,[jobs[0][0]]);
    }
  });
  for(const [condition,edit]of Object.entries({
    'one-site intake':p=>p.sites.pop(),
    'duplicate seed':p=>p.sites[1].scope.seed=p.sites[0].scope.seed,
    'duplicate site':p=>p.sites[1].scope.site=p.sites[0].scope.site,
    'substituted source':p=>p.prefab.subject.sourceVersion=testPin,
    'wrong role':p=>p.entry.role='seed-trader',
    'foreign staged plot':p=>p.sites[0].scope.placementAuthority='prestige',
    'old historical A':p=>p.artifacts.sites[0].label='A',
    'swapped native pairs':p=>p.artifacts.sites[0].pair=p.artifacts.sites[1].pair,
    'incomplete gameplay':p=>delete p.sites[0].evidence.gameplay,
    'borrowed report':p=>p.sites[0].evidence.gameplay.artifactSha256=p.artifacts.sites[1].report,
    'opaque Settings as receipt':p=>p.sites[0].evidence.settingsSave.artifactSha256='6f41b0793b4aab55dc06c367278073e9793778e66a34f2c73ef95ec2fe0d1b4a',
    'missing cold receipt':p=>delete p.sites[1].evidence.offlineRecovery,
    'unsigned road':p=>delete p.sites[1].evidence.road
  }))test(name+' rejects '+condition,async()=>{
    const data=structuredClone(params);edit(data);
    let calls=0;
    await assert.rejects(verifyReviewedSeedSorting({...data,readArtifact:()=>{calls++;return testBytes}}),assert.AssertionError);
    assert.equal(calls,0);
  });
}
