import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectOrdinaryHealthBinding } from '../tools/civilization/prestige-player-health-preflight.mjs';
import { ordinaryQualificationHealthSource, resolveOrdinaryQualificationHealthCandidate } from '../src/civilization/ordinary-single-shop-health.mjs';

// Historical pairs exercise the stock wiring selector only. No lease, placement,
// worker, measured player health or publication is produced by this preflight.
const fernwatch=[
  'r3:barracks:enchanted-forest:medium:2',
  '8e8aa0a86c4fb8804d97d6cf2850f614279c9ee37dd433f21ca13574a074a790',
  '7a41966137d1f82d54fc4205d0462b0da1799196d7c3ff3aa2a15b07ad7f5c57',
];
const fixtures=[
  ["r3:barracks:desert:medium:1","4daeb001d32edc89e94e785525efb87956ec4b69e17181a3a2cfeaf990550301","04cd758193bf1673ae9f7d4bd05a0a76ef2e3e8c31839479d4f49c27d4ffce92","civ:surface-v1:9337112:-2:1",[-1141,10,1037],"e474d03cc668619e1bbcc962e5200921ad510399a36d597ee039afedc9670655","dadc906193fdeb67c2ba1d97ab14b6f8aebe411ea3a3071f33129ba0175966ef",[[-1113,10,1100],[-1114,10,1100],[-1115,9,1100],[-1112,11,1100],[-1116,10,1100]]],
  ["r3:barracks:snow:medium:1","81c02fe97bbaea745de56e05a986a2c26efbb45688369c60a7761dbb9ac22e5d","358476081755557bdaff6625bd84ee6c186647646d321229f4a59429db21bcaf","civ:surface-v1:9337112:2:-3",[1874,9,-1986],"32ad9e6d577aab818db39bd61981125385b731bb68cd947e6bc10706f52166b7","28c044e928a061592c8281c9e37f34d9210696d9ba9c303dcd7780ab81eaf0d3",[[1900,9,-1921],[1899,9,-1921],[1898,8,-1921],[1901,10,-1921],[1897,9,-1921]]],
  ["r3:barracks:snow:medium:2","863e6508169461265128d3b9979a0c1c5dcf6c83d3e2c20ae23a07b8d8fc68fb","cfe47f9b11804b1b8bc47d49f02d5484682c4971ec1f5b758a16d3874ec7461d","civ:surface-v1:9337112:1:4",[1105,8,3448],"6fccd6e52f94754ff032ce9c427a2119bf4c97e285794e50a587b5f1b1804513","9b4d13a2ebafddc57ae34daa831c2652db37f1ed723c2a4635a629673089a043",[[1134,7,3519],[1133,7,3519],[1132,7,3519],[1135,8,3519],[1131,8,3519]]],
  ["r3:barracks:temperate:medium:2","afc3cfd1b6b48832f70e7672d09db71c916995d4ff07bb58ce469d42abd7afb6","ca3580619a75fe0b8bf2cf2de8c70a998377d2d99b973990e31eaf6b5a90e176","civ:surface-v1:9337112:-1:4",[-423,8,3543],"79f584ce94c97cc2bcaa3efa9c43953b5dad3a97033f554000b641beffcebcb7","50f2cda0f690329c77d3db73a3414812dfe33b9fda9e5e61453e59b51ac4586c",[[-390,8,3616],[-391,8,3616],[-392,8,3616],[-389,9,3616],[-393,9,3616]]],
  ["r3:barracks:enchanted-forest:medium:1","d91bf9f271baeb37dbbeaf180b3eb59b02f025a0188cc1076e294e7b17665b03","f173d1f53f80f689103d8fe2b9391e07e98b19a50fcc2d6582c3b152847a572f","civ:surface-v1:9011662:-4:5",[-2786,8,4194],"201d2d89bf8e8fb351397cd6f84983843a19a577af41255e19d5317c63af1610","67dc391cda2c9ac9e19960df2260d4d150941c7ae11e76944125f3021438d178",[[-2756,6,4264],[-2757,6,4264],[-2758,6,4264]]],
  [...fernwatch,"civ:surface-v1:9337112:-5:4",[-3478,10,3380],"b0e2db7ac1b23e8f65808e10c5dae64e90aa57ce8519de57bcd68a2e8cd89028","0fbb0974b93f6bc3dfc9a9f410e036fbf72e9efd1adfc631fb2c69eaead7d9ff",[[-3448,10,3470],[-3449,10,3470],[-3450,10,3470]]],
  [...fernwatch,"civ:surface-v1:167826651:-6:-1",[-4121,10,-577],"fd8a0dae283512263fadc995c25a65b02fc0a04f90a18d182bf2f810c46fb1a0","c4b7bd52338c67fde380957c3a961af50f5510608ba445e21ca4414af3002b8f",[[-4091,10,-487],[-4092,10,-487],[-4093,10,-487]]],
];
const bad='0'.repeat(64);
for(const [canonicalId,sourceVersion,placementContractSha256,site,origin,placementSha256,pavedStageSha256,roads] of fixtures){
 test(canonicalId+' at '+site+' isolates health to its exact signed guard and village',()=>{
  const seed=Number(site.split(':')[2]),generator='mythwrought-world-ascension-v120';
  const scope={seed,site,generator,isolated:true},plot={canonicalId,sourceVersion,origin,turns:0};
  const declared={mode:'staffed',occupation:'guard',placementContractSha256};
  const input={scope,plot,declared,placementSha256,pavedStageSha256,roads,routeVerified:true};
  const hit=inspectOrdinaryHealthBinding(input),id=site+':barracks:guard';
  assert.equal(hit.ready,true,hit.state);
  assert.equal(hit.registration.contractSha256,placementContractSha256);
  assert.equal(hit.binding.workerId,id);
  assert.equal(hit.actualHealth,false);
  assert.equal(hit.authority,false);
  assert.equal(hit.binding.scope.worldId,'world:'+seed);
  assert.deepEqual([hit.binding.source,hit.binding.sourceVersion,hit.binding.site],[canonicalId,sourceVersion,site]);
  assert.equal(inspectOrdinaryHealthBinding({...input,scope:{...scope,seed:seed+1}}).state,'canonical-health-site-binding-refused');
  for(const change of [{placementContractSha256:bad},{occupation:'clerk'},{mode:'worker-free'}])
    assert.equal(inspectOrdinaryHealthBinding({...input,declared:{...declared,...change}}).ready,false);
  for(const change of [{roads:[]},{routeVerified:false},{placementSha256:''},{pavedStageSha256:''}])
    assert.equal(inspectOrdinaryHealthBinding({...input,...change}).ready,false);
  const qualification={...scope,active:true,naturalBirthAllowed:false,placementSha256,pavedStageSha256};
  const location={scope,roads,placementSha256,pavedStageSha256},citizen={id,isCurrent:()=>true};
  const owner={site,citizens:[citizen],isCurrent:()=>true};
  const world={seed,base:{generationProfile:{generator}}};
  const request={qualification,location,scope,world,plots:[plot],owner,indexSites:[location],competingHost:false};
  assert.deepEqual(resolveOrdinaryQualificationHealthCandidate(request),hit.binding);
  for(const change of [{turns:1},{sourceVersion:bad},{placementContractSha256:bad},{origin:[0,8,0]},{origin:[origin[0],1.25,origin[2]]}])
    assert.equal(resolveOrdinaryQualificationHealthCandidate({...request,plots:[{...plot,...change}]}),null);
  for(const change of [{site:'wrong'},{isCurrent:()=>false},{citizens:[]},{citizens:[citizen,citizen]},
    {citizens:[{...citizen,id:site+':gatehouse:guard'}]},{citizens:[{...citizen,isCurrent:()=>false}]}])
    assert.equal(resolveOrdinaryQualificationHealthCandidate({...request,owner:{...owner,...change}}),null);
  for(const change of [{world:{...world,seed:seed+1}},{qualification:{...qualification,seed:seed+1}},
    {competingHost:true},{plots:[plot,plot]},{indexSites:[]},
    {qualification:{...qualification,placementSha256:bad}},{qualification:{...qualification,pavedStageSha256:bad}}])
    assert.equal(resolveOrdinaryQualificationHealthCandidate({...request,...change}),null);
 });
}
test('Fernwatch refuses the sibling barracks ID, version or contract in isolation',()=>{
 const [canonicalId,sourceVersion,placementContractSha256]=fernwatch;
 const [siblingId,siblingVersion,siblingContract]=fixtures.find(([id])=>id==='r3:barracks:enchanted-forest:medium:1');
 const plot={canonicalId,sourceVersion,placementContractSha256,turns:0};
 for(const change of [{canonicalId:siblingId},{sourceVersion:siblingVersion},{placementContractSha256:siblingContract}])
   assert.equal(ordinaryQualificationHealthSource({...plot,...change}),null);
});
test('construction registration alone does not authorize barracks health',()=>{
 for(const [canonicalId,sourceVersion] of [
  ['r3:barracks:enchanted-forest:small:2','38ada84875abc66e3df08ef5b679f64c19cc8084c120ad471e760640e04cd961'],
  ['r3:barracks:desert:small:1','9a76bb72030012fba63166d1f085cec3c69510596168e912c263830924721da1']])
   assert.equal(ordinaryQualificationHealthSource({canonicalId,sourceVersion,turns:0}),null);
});
test('the right guard key cannot bypass village classification or source biome',()=>{
 const [canonicalId,sourceVersion,placementContractSha256,,,,,roads]=fixtures[0];
 const declared={mode:'staffed',occupation:'guard',placementContractSha256};
 const [, , , snowVillage,snowOrigin]=fixtures[1];
 const seed=9337112,generator='mythwrought-world-ascension-v120';
 for(const [site,origin] of [[snowVillage,snowOrigin],['civ:surface-v1:9337112:-7:0',[-4992,8,384]]]){
  const plot={canonicalId,sourceVersion,turns:0,origin};
  const input={scope:{seed,generator,site},plot,declared,roads,routeVerified:true,
   placementSha256:fixtures[0][5],pavedStageSha256:fixtures[0][6]};
  assert.equal(inspectOrdinaryHealthBinding(input).state,'canonical-health-site-binding-refused');
 }
});
