// These exact pairs had two fresh workdays. Neither can reuse a historical A.
// This outer gate only authenticates the input. Each receiver must also verify
// its complete job, custody, visual and independent review evidence.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {seedSortingFor} from '../../src/civilization/original-seed-sorting.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';

const eq=assert.deepStrictEqual,sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x));
const digest=/^[0-9a-f]{64}$/;
const fresh=new Map([
  ['r1:greenhouse:mountain:medium:002',{version:'d040f50f9d5cde4c7516fba17b50e0295da56ca5bb56fe485151817dfdfc150c', verify:async ports=>(await import('./reviewed-cairnleaf-final.mjs')).verifyReviewedCairnleafFinal(ports), labels:['A4','B4'], jobs:[["a777f433bfded8d04f25686dbe7b2e68501016213a6ef3f3a59e79f3c497d2d7","a2eb9dab744393f222fd71cf2926b18c0c33da80caaf0aa54d94b9b1ca55b766"],["741f665b0d5405193f47aee9bff7e00923258108b305bb0fef49a839fa08f340","93815785c7694a4f371b37d5bcaff455c937c3584591530079277510e9510be3"]]}],
  ['r1:greenhouse:desert:large:003',{
    version:'072ac3d8d49409484e8e2f9cfe833d0039b5bb29e418847abb03579418115938',
    verify:async ports=>(await import('./reviewed-sunglass-seed-sorting.mjs')).verifyReviewedSunglassSeedSorting(ports),
    jobs:[
      ['a9cfca6d155e687e9bc3f7a0b5890ce3aa96a73879c0efa14e8fdf9b27d1c224','a5561e91725a5ef31468ec38755f2d22e0608f4b02e5c36dcca1ee8cd4ae69bb'],
      ['2a6974939f8716814691823d65452eb8230acadd05909e3a14570422161df0e7','785f6d2f40a76b7aa9845dfa7d5bda23ad47f231f11babe01087acc57b033ee1']
    ]}],
  ['r1:greenhouse:enchanted-forest:large:003',{
    version:'0fb5b43a8e64cef4911fefc8a4f4b3666e397c115318db7e13304915f73226ed',
    verify:async ports=>(await import('./reviewed-moonwillow-final.mjs')).verifyReviewedMoonwillowFinal(ports),
    jobs:[
      ['adf49df302ae8dab9706217f02910e21b5332daf4c16650fccb48cccc914c9b1','b13e52be21502db42c117ff8c9f0803e866772dc87e91f66efbb4a650239edba'],
      ['9bc2704d8c116ce0ed9f1c7981fc6d56993f9eaa34e54e978725835be4542276','d31e6a9e93b22aee4a1eea61edfa44fd0ed7e8cba91ed9e4e6be240d206db8b2']
    ]}]
]);
export function freshSeedSortingFor(entry){
  const cfg=fresh.get(entry?.canonicalId);
  if(!cfg||entry.sourceVersion!==cfg.version||entry.turns!==0||entry.role!=='seed-sorter'||
    entry.biome!==entry.canonicalId.split(':')[2]||!Array.isArray(entry.classes)||entry.classes.length!==1||
    entry.classes[0]!=='town'||!entry.placement)return;
  const role=seedSortingFor(entry);
  if(role&&role.placementContractSha256===hash(entry.placement))return role;
}

export async function verifyFreshSeedSorting(ports){
  const {readArtifact}=ports;
  const {entry,prefab,sites,artifacts}=structuredClone({entry:ports.entry,prefab:ports.prefab,sites:ports.sites,artifacts:ports.artifacts});
  const role=freshSeedSortingFor(entry);
  assert(role&&Array.isArray(sites)&&sites.length===2&&artifacts?.sites?.length===2,'Two fresh seed sorter receipts required');
  assert(typeof readArtifact==='function');
  const cfg=fresh.get(entry.canonicalId);
  assert.match(entry.prefabDependenciesSha256,digest);
  const subject={canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,role:role.occupation,
    placementContractSha256:role.placementContractSha256,prefabDependenciesSha256:entry.prefabDependenciesSha256};
  eq(prefab?.subject,subject);
  eq(artifacts.sites.map(x=>x.label),cfg.labels??['A2','B']);
  for(const k of ['seed','site'])eq(new Set(sites.map(s=>s.scope[k])).size,2,'Two distinct ordinary worlds required');
  for(const [i,site] of sites.entries()){
    const {scope:s,evidence}=site,[report,pair]=cfg.jobs[i];
    eq(site.subject,subject);
    eq([s.classification,s.biome,s.turns,s.placementAuthority,s.servicePath],['town',entry.biome,0,'ordinary','ordinary']);
    eq([artifacts.sites[i].report,artifacts.sites[i].pair],[report,pair],'Original report and pair pins required');
    for(const k of ['bearing','road'])eq(evidence[k]?.artifactSha256,pair,k);
    for(const k of ['gameplay','settingsSave'])eq(evidence[k]?.artifactSha256,report,k);
    assert.match(evidence.offlineRecovery?.artifactSha256??'',digest);
  }
  const seen=new Set();
  function read(pin){
    assert.match(pin,digest);
    const check=bytes=>{
      assert(bytes!=null,'Missing original seed sorter artifact '+pin);
      const raw=Buffer.from(bytes);eq(sha(raw),pin,'Changed seed sorter artifact '+pin);
      seen.add(pin);return raw;
    };
    const value=readArtifact(pin);
    return value?.then?Promise.resolve(value).then(check):check(value);
  }
  for(const [i,[reportPin,pairPin]]of cfg.jobs.entries()){
    const report=JSON.parse(await read(reportPin)),pair=JSON.parse(await read(pairPin));
    const {scope,plot,manifestSha256}=report;
    eq(report.role,role);eq(pair.scope,scope);
    eq([plot.canonicalId,plot.sourceVersion,plot.turns,report.pairSha256],[entry.canonicalId,cfg.version,0,pairPin]);
    assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
    const base=openVillagePlacementStage(pair.placement,scope).stage;
    eq(openVillagePlacementStage(pair.paving,scope).stage.plots,[plot]);
    eq(sites[i].scope,{...scope,classification:'town',biome:entry.biome,turns:0,origin:plot.origin,
      placementAuthority:'ordinary',servicePath:'ordinary',placementSha256:sha(pair.placement),pavingSha256:sha(pair.paving),
      runtimeDependenciesSha256:manifestSha256,baselineSha256:hash(base.before)});
  }
  const pins=await cfg.verify({entry,prefab,sites,artifacts,readArtifact:read});
  assert(Array.isArray(pins)&&pins.length>0&&pins.every(p=>seen.has(p)),'Unverified receiver pins');
  for(const receipt of [prefab,...sites])for(const ref of Object.values(receipt.evidence))
    assert(seen.has(ref.artifactSha256),'Unverified evidence pointer '+ref.assertion);
  return [...seen];
}
