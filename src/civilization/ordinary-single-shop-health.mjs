// Genuine player health for the signed isolated ordinary single-shop lease.
// Uses stock world health/strict gameplay transactions, not a QA health value.
// Ordinary Alpha, clinic/relic/temporal hosts and migration of prior owners are
// deliberately outside this first isolated receiver.
import {inventoryInspectionFor} from './original-inventory-inspection.mjs';
import {originalTownGrainBarns} from './original-grain-barns.mjs';
import {originalRegionalInns} from './original-regional-inns.mjs';
import {generalStoreSources} from './original-general-store.mjs';
import {originalVillagePublicans} from './original-village-publicans.mjs';
import {villageBakeries,villageBakeryForPlot} from './original-village-bakeries.mjs';
import {materialWorkshops} from './original-material-workshops.mjs';
import {familyForgeCandidates} from './original-blacksmith-family-candidates.mjs';
import {villageLumberyardForPlot} from './original-village-lumberyards.mjs';
import {stonemasons} from './original-stonemasons.mjs';
import {armorerReceivers as armorers} from './original-armorers.mjs';
import {settlementClassForSite} from './settlement-identity.mjs';
import {ledgerSource} from './ordinary-ledger-clerk.mjs';
import {settlementBiomeAt,settlementRegionContains} from './site-discovery.mjs';
import {registeredSchoolSource,isRegisteredSchoolId} from './ordinary-registered-school.mjs';
import {villageTempleForPlot} from './settlement-temple.mjs';
import {smallBarracksSource} from './small-barracks-sources.mjs';
// Health registration is narrower than the construction receiver. Only these
// signed village contracts may nominate the existing placed barracks guard.
const barracksHealthSources=Object.freeze([
  ['r3:barracks:desert:small:1','9a76bb72030012fba63166d1f085cec3c69510596168e912c263830924721da1','5538a590ed01b444cef44649983bfa400684b8643df403758e28b9f750cba98d'],
  ['r3:barracks:desert:medium:1','4daeb001d32edc89e94e785525efb87956ec4b69e17181a3a2cfeaf990550301','04cd758193bf1673ae9f7d4bd05a0a76ef2e3e8c31839479d4f49c27d4ffce92'],
  ['r3:barracks:snow:medium:1','81c02fe97bbaea745de56e05a986a2c26efbb45688369c60a7761dbb9ac22e5d','358476081755557bdaff6625bd84ee6c186647646d321229f4a59429db21bcaf'],
  ['r3:barracks:snow:medium:2','863e6508169461265128d3b9979a0c1c5dcf6c83d3e2c20ae23a07b8d8fc68fb','cfe47f9b11804b1b8bc47d49f02d5484682c4971ec1f5b758a16d3874ec7461d'],
  ['r3:barracks:temperate:medium:2','afc3cfd1b6b48832f70e7672d09db71c916995d4ff07bb58ce469d42abd7afb6','ca3580619a75fe0b8bf2cf2de8c70a998377d2d99b973990e31eaf6b5a90e176'],
  ['r3:barracks:enchanted-forest:medium:1','d91bf9f271baeb37dbbeaf180b3eb59b02f025a0188cc1076e294e7b17665b03','f173d1f53f80f689103d8fe2b9391e07e98b19a50fcc2d6582c3b152847a572f'],
  ['r3:barracks:enchanted-forest:medium:1','2b1fc6919b885432e276ec59c168dedafefa43ff8316176c46da7f97cb7c051f','938bb8ac79b017289c10ba3cf4fea8241b133515b4fdb0fe5e3dc5febcd56006'],
  ['r3:barracks:enchanted-forest:medium:2','8e8aa0a86c4fb8804d97d6cf2850f614279c9ee37dd433f21ca13574a074a790','7a41966137d1f82d54fc4205d0462b0da1799196d7c3ff3aa2a15b07ad7f5c57'],
].map(([canonicalId,sourceVersion,placementContractSha256])=>Object.freeze({
  canonicalId,sourceVersion,placementContractSha256,biome:canonicalId.split(':')[2],
  key:'barracks',occupation:'guard',classification:'village'
})).filter(s=>smallBarracksSource(s.canonicalId,s.sourceVersion,s.biome)));
const materialSources=Object.freeze([...materialWorkshops,...stonemasons,...armorers]);
const publicanSources=originalVillagePublicans;
const bakerySources=Object.freeze(villageBakeries.filter(s=>s.occupation==='baker'&&s.turns===0));
const townInnSources=originalRegionalInns.filter(s=>s.settlement==='town'&&s.occupation==='innkeeper'&&s.turns===0);
const saffronHealthSources=Object.freeze(originalTownGrainBarns.filter(s=>s.canonicalId==='r1:farm-barn:desert:large:004'&&s.sourceVersion==='15aaf1387ce623a95a1d1e78a12141569bc90abd5cbe7238d7e1d76bd606d7d6'&&s.placementContractSha256==='8a9459e5865a883c22bfb62d0511cdce55abaa9fddb06484ecc3014eb0b7a1ce'&&s.settlement==='town'&&s.occupation==='barn-worker'&&s.turns===0));
const alderfieldHealthSources=Object.freeze(originalTownGrainBarns.filter(s=>s.canonicalId==='r1:farm-barn:temperate:large:002'&&s.sourceVersion==='513789fee51015eb4c4f8b0ff216a0fa6d6a6d529696bb9246a822bf4e462493'&&s.placementContractSha256==='92b642afc1d1773e0ee99481f4cdc68759c68543cf086a40a5bd5ae186a05f43'&&s.settlement==='town'&&s.occupation==='barn-worker'&&s.turns===0));
// Exact fitted Town inspection successors only. Historical roles sharing the
// same worker key cannot nominate an older source for health.
const greenhouseHealthSources=Object.freeze([
  ['r1:greenhouse:snow:large:001','6ccbb17bb0381da85314fc2dd7c01f63d20c2ec1c938817260be0d3603bbf246','787cf33f97f2318b28372186105613cbef4d2f1121bc38c5f68dd89afe31a520'],
].flatMap(([canonicalId,sourceVersion,contract])=>{
  const role=inventoryInspectionFor({canonicalId,sourceVersion,turns:0});
  return role?.placementContractSha256===contract && role.settlement==='town' &&
    role.occupation==='inventory-clerk' && role.publicService==='inventory-inspection'
    ? [role] : [];
}));
const snowLumberyardHealthSources=Object.freeze([villageLumberyardForPlot({canonicalId:'r3:lumberyard:snow:small:3',sourceVersion:'2b94515773a257671e8ca20d4f24fc1665564c104bf264b6795487df3797b822',turns:0})].filter(r=>r?.placementContractSha256==='81298686da20f87a3a075d8a5c9e880b7d7b572c3304841b18ec9401a45fe089'&&r.classification==='village'&&r.biome==='snow'&&r.occupation==='lumber-worker'&&r.key==='snow-lumberyard-small-3'));
const desertLumberyardHealthSources=Object.freeze([villageLumberyardForPlot({canonicalId:'r3:lumberyard:desert:medium:3',sourceVersion:'2a26dd73d4887800567ac45dff143cdb74ff7dedadf48d7775808e1704282009',turns:0})].filter(r=>r?.placementContractSha256==='bdfc830823a1e21e762bf60636befd259e32c5e969755945253d2f9cb646ff4f'&&r.classification==='village'&&r.biome==='desert'&&r.occupation==='lumber-worker'&&r.key==='desert-lumberyard-medium-3'));
// Source-exact native-gated ordinary Forge health receiver; no general forge admission.
const desertLarge3ForgeHealthSources=Object.freeze(familyForgeCandidates.filter(r=>
 r.canonicalId==='r3:blacksmith:desert:large:3'&&
 r.sourceVersion==='968ecc8aea340c5ed65db21437b34b0d2a40b18ade31fae3b7d0b0b0d4182e6d'&&
 r.placementContractSha256==='a7bedfd66f87fccdd840e30b5b1e4ef98563b0cbae16bdc521ba8a943f749ccc'&&
 r.biome==='desert'&&r.classification==='town'&&r.turns===0&&r.priorRoleCredit===false&&r.priorPlacementCredit===false&&
 r.stockPolicyRevision==='adventure:ad6:desert-blacksmith-large3-workday-v1'
 ).map(r=>Object.freeze({...r,key:'blacksmith',occupation:'blacksmith',workerIdSuffix:'blacksmith'})));
const icemeadowHealth = originalTownGrainBarns.find(r=>r.canonicalId==='r1:farm-barn:snow:large:004'&&r.sourceVersion==='a36b0f18be8866cd03a9dd040cce90f9b843089e9a0a208194c7b8968998b02b'&&r.placementContractSha256==='ff5588024698f9df447e3137f91e3ac7bcc9571e0d25fd401c4586a758c2b946'&&r.settlement==='town'&&r.occupation==='barn-worker'&&r.turns===0)
const icemeadowSites = [["civ:surface-v1:1949032:-8:-3",[-5856,9,-1947],"e92e3ca6e4349f22109e8cd0fda049529fbe9ae2864d715fa14c382a5ca97231","95afbc98cb44e61311db7b06377905bc784d34bfed3fec408adc699c50d681f4"],["civ:surface-v1:1949033:3:1",[2702,10,1123],"cfdce1596ae30574c07bb95397cc9a0cb5a7ea55381605f70d59c31eee20896e","b1226cc556cfa4166b9469c768f44105b44a120b7f2ee2dc1e5a2d2f7ded6da3"]]
const signedShopSources=Object.freeze([...(icemeadowHealth?[icemeadowHealth]:[]),...desertLarge3ForgeHealthSources,...desertLumberyardHealthSources,...snowLumberyardHealthSources,...greenhouseHealthSources,...barracksHealthSources,...saffronHealthSources,...alderfieldHealthSources,...generalStoreSources,...materialSources,...publicanSources,...townInnSources,...bakerySources]);
import {GAMEPLAY_DB,GAMEPLAY_STORE,openGameplayTransactions} from '../age-of-integration/gameplay-transactions.mjs';
import {createWorldHealthHost,validWorldHealth} from '../age-of-integration/world-health-owner.mjs';
import {WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR as generator} from '../environment-ground.mjs';
const namespace='civ-ordinary-single-shop',actorId='ordinary-player',digest=/^[a-f0-9]{64}$/;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),validHealth=v=>Number.isFinite(v)&&v>=0&&v<=100;
export const ordinarySingleShopHealthScope=seed=>Object.freeze({worldId:'world:'+seed,profileId:generator,generation:'civ:ordinary-single-shop-player-health'});
const sourceWorker=(scope,source)=>desertLarge3ForgeHealthSources.includes(source)?scope.site+':blacksmith':scope.site+':'+source.key+':'+(source.worker?.occupation??source.occupation??'shopkeeper');
function registeredSchoolTeacherId(scope,id){
 if(typeof id!=='string'||typeof scope?.site!=='string'||!id.startsWith(scope.site+':'))return false;
 const m=/^r4-schoolhouse-(mountain|snow|temperate|desert|enchanted-forest)-(small|medium|large)-(\d{2}):teacher$/.exec(id.slice(scope.site.length+1));
 return !!m&&isRegisteredSchoolId('r4:schoolhouse:'+m.slice(1).join(':'));
}
// Bank clerk ID only nominates a potential owner; the full candidate below must bind a registered exact bank source/version and ordinary class.
const bankWorker=(scope)=>scope.site+':bank:clerk';
const embassyWorker=(scope)=>scope.site+':embassy:clerk';
// Exact nominated Mountain Small01 guildhall only. A real registered clerk and
// ordinary isolated qualification lease remain mandatory; no new health authority.
const guildhallHealth=Object.freeze({id:'r4:guildhall:mountain:small:01',version:'1601703cdffc514da44572bfd8bcc325c6009642eaad47aeb6825010a6878e41',contract:'705bd602a2430855eecff4b02d5b470f9969b60187fb815007b8e3ee5223fd0f',sites:Object.freeze(['civ:surface-v1:27194:15:1','civ:surface-v1:27379:-3:-6'])});
const forestGuildhallHealth=Object.freeze({id:'r4:guildhall:enchanted-forest:medium:01',version:'172626777dd8e686bdfc47667e7b9a8866ad5c2385c22bc9c1e9a541350a9e36',contract:'969b3fb576d4a733e57c49b0d72def610df18fe002379228853c02513ae5817b',sites:Object.freeze([
 Object.freeze(['civ:surface-v1:9337112:1:0',Object.freeze([1200,7,472]),'774643d80e7bdfa0c9b9e29ba9dc86400a13eecef76b0cb0fdb350a38442103f','9a353a45fa5def2e83a60da72de1ddc03c84ff0175e7c51f6713c35c82e1d6b4']),
 Object.freeze(['civ:surface-v1:27194:2:-3',Object.freeze([1921,10,-1872]),'d19dff32573a6d03a105d9799f080c477b8e2e571a52bffd7ab42202c8fd545a','417384f1eb9f84bc657a39f80ff4caac45a9d55b2d55a9398b7a5f99f322ef21'])
])});
const guildhallHealthSource=(ledger,plot)=>[guildhallHealth,forestGuildhallHealth].find(s=>ledger?.category==='guildhall'&&ledger.canonicalId===s.id&&ledger.sourceVersion===s.version&&ledger.placementSha256===s.contract&&(plot.placementContractSha256===undefined||plot.placementContractSha256===s.contract));
const guildhallWorker=scope=>scope.site+':guildhall:clerk';
function registeredBankClerkId(scope,id){return typeof scope?.site==='string'&&scope.site.startsWith('civ:surface-v1:'+scope.seed+':')&&(id===bankWorker(scope)||id===embassyWorker(scope)||(guildhallHealth.sites.includes(scope.site)||forestGuildhallHealth.sites.some(([site])=>site===scope.site))&&id===guildhallWorker(scope));}
export function registeredOrdinaryShopOwner(scope,owner){return owner?.site===scope?.site&&Array.isArray(owner.citizens)&&(signedShopSources.some(source=>owner.citizens.some(c=>c.id===sourceWorker(scope,source)))||owner.citizens.some(c=>registeredSchoolTeacherId(scope,c.id)||registeredBankClerkId(scope,c.id)));}
function ordinaryHealthLeaseMatches({world,scope,plots,qualification,location,indexSites,competingHost}){
 if(competingHost!==false||!qualification?.active||qualification.naturalBirthAllowed!==false||world?.seed!==scope?.seed||scope.generator!==generator||world.base?.generationProfile?.generator!==generator||world.base.authoredTerrain||world.base.aetherwildsGatewaySite?.artifactEligible===true||[-88,27193].includes(scope.seed)||!Number.isSafeInteger(scope.seed)||scope.isolated!==true||!Array.isArray(indexSites)||indexSites.length!==1||!same(indexSites[0],location)||!same(location?.scope,scope)||!Array.isArray(plots)||plots.length!==1||!Array.isArray(location.roads)||!location.roads.length||qualification.seed!==scope.seed||qualification.site!==scope.site||qualification.generator!==generator||!digest.test(location.placementSha256)||!digest.test(location.pavedStageSha256)||qualification.placementSha256!==location.placementSha256||qualification.pavedStageSha256!==location.pavedStageSha256)return false;
 return true;
}
function registeredStaffedHealthSource(plot){
  const bakery=villageBakeryForPlot(plot),school=registeredSchoolSource(plot),ledger=ledgerSource(plot),bank=['bank','embassy'].includes(ledger?.category)||guildhallHealthSource(ledger,plot)?ledger:null,source=signedShopSources.find(s=>s.canonicalId===plot?.canonicalId&&s.sourceVersion===plot?.sourceVersion&&(!bakerySources.includes(s)||s===bakery))??(school?{canonicalId:plot.canonicalId,sourceVersion:plot.sourceVersion,key:plot.canonicalId.replaceAll(':','-'),occupation:'teacher',classification:school.settlement}:null)??(bank?{canonicalId:bank.canonicalId,sourceVersion:bank.sourceVersion,key:bank.category,occupation:'clerk',classification:bank.settlement,biome:bank.biome}:null);
 if(desertLarge3ForgeHealthSources.includes(source)&&(plot.turns!==0||(plot.placementContractSha256!==undefined&&plot.placementContractSha256!==source.placementContractSha256)))return {};
 if(desertLumberyardHealthSources.includes(source) && (plot.turns!==0 || (plot.placementContractSha256!==undefined&&plot.placementContractSha256!==source.placementContractSha256)))return {};
 if(snowLumberyardHealthSources.includes(source) && (plot.turns!==0 || (plot.placementContractSha256!==undefined&&plot.placementContractSha256!==source.placementContractSha256)))return {};
 if(greenhouseHealthSources.includes(source) && (plot.turns!==0 ||
    (plot.placementContractSha256!==undefined && plot.placementContractSha256!==source.placementContractSha256)))return {};
 if(barracksHealthSources.includes(source)&&plot.placementContractSha256!==undefined&&plot.placementContractSha256!==source.placementContractSha256)return {};
   if(alderfieldHealthSources.includes(source)&&(plot.turns!==0||(plot.placementContractSha256!==undefined&&plot.placementContractSha256!==source.placementContractSha256)))return {};
 return {bakery,school,bank,source};
}
export function ordinarySingleShopHealthCandidate({world,scope,plots,qualification,location,owner,indexSites,competingHost}){
 if(!ordinaryHealthLeaseMatches({world,scope,plots,qualification,location,indexSites,competingHost}))return null;
 const plot=plots[0],{bakery,school,bank,source}=registeredStaffedHealthSource(plot);
 if(!source||plot.turns!==0||!Array.isArray(plot.origin)||plot.origin.length!==3||!plot.origin.every(Number.isSafeInteger)||source.occupation==='healer'||owner?.site!==scope.site||owner.clinic||owner.isCurrent?.()!==true)return null;
 // Material roles must agree with the stock class derived from the signed site;
 // an exact source version and live source-bound citizen remain mandatory.
 if((materialSources.includes(source)||school||bank)&&(!scope.site.startsWith(`civ:surface-v1:${scope.seed}:`)||settlementClassForSite(scope.site)!==source.classification))return null;
 if(desertLarge3ForgeHealthSources.includes(source)){
  if(typeof scope.site!=='string')return null;
  const [rx,rz]=scope.site.split(':').slice(3).map(Number);
  if(![rx,rz].every(Number.isSafeInteger)||scope.site!==`civ:surface-v1:${scope.seed}:${rx}:${rz}`||settlementClassForSite(scope.site)!==source.classification||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!==source.biome)return null;
  const citizen=owner.blacksmith?.citizen;
  if(!citizen||citizen.id!==sourceWorker(scope,source)||citizen.isCurrent?.()!==true||!owner.citizens?.includes(citizen))return null;
 }
 if(desertLumberyardHealthSources.includes(source)){
  if(typeof scope.site!=='string')return null;
  const [rx,rz]=scope.site.split(':').slice(3).map(Number);
  if(![rx,rz].every(Number.isSafeInteger)||scope.site!==`civ:surface-v1:${scope.seed}:${rx}:${rz}`||settlementClassForSite(scope.site)!=='village'||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!=='desert')return null;
 }
 if(snowLumberyardHealthSources.includes(source)){
  if(typeof scope.site!=='string')return null;
  const [rx,rz]=scope.site.split(':').slice(3).map(Number);
  if(![rx,rz].every(Number.isSafeInteger)||scope.site!==`civ:surface-v1:${scope.seed}:${rx}:${rz}`||settlementClassForSite(scope.site)!=='village'||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!=='snow')return null;
 }
 if(greenhouseHealthSources.includes(source)){
  if(typeof scope.site!=='string')return null;
  const [rx,rz]=scope.site.split(':').slice(3).map(Number);
  if(![rx,rz].every(Number.isSafeInteger)||scope.site!==`civ:surface-v1:${scope.seed}:${rx}:${rz}`||
     settlementClassForSite(scope.site)!==source.settlement||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||
     settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!==source.canonicalId.split(':')[2])return null;
 }
 if(barracksHealthSources.includes(source)){
  if(typeof scope.site!=='string')return null;
  const [rx,rz]=scope.site.split(':').slice(3).map(Number);
  if(![rx,rz].every(Number.isSafeInteger)||scope.site!==`civ:surface-v1:${scope.seed}:${rx}:${rz}`||
     settlementClassForSite(scope.site)!==source.classification||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||
     settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!==source.biome)return null;
 }
 if(armorers.includes(source)){const [,,rx,rz]=scope.site.split(':' ).slice(1).map(Number);if(![rx,rz].every(Number.isSafeInteger)||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!==source.biome)return null;}
 if(bank){if(bank.category==='guildhall'){const g=guildhallHealthSource(bank,plot);if(g===guildhallHealth){if(!g.sites.includes(scope.site))return null;}else if(g===forestGuildhallHealth){if(!g.sites.some(([site,origin,placement,paving])=>site===scope.site&&same(origin,plot.origin)&&placement===location.placementSha256&&paving===location.pavedStageSha256))return null;}else return null;}const [, ,rx,rz]=scope.site.split(':').slice(1).map(Number);if(![rx,rz].every(Number.isSafeInteger)||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!==bank.biome)return null;}
 if(townInnSources.includes(source)){const [,,rx,rz]=scope.site.split(':').slice(1).map(Number);const biome=source.canonicalId.split(':')[2];if(![rx,rz].every(Number.isSafeInteger)||settlementClassForSite(scope.site)!==source.settlement||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!==biome)return null;} 
 if(icemeadowHealth && source===icemeadowHealth){
   if(!icemeadowSites.some(([site,origin,p,q])=>scope.site===site&&same(origin,plot.origin)&&p===location.placementSha256&&q===location.pavedStageSha256))return null
   const [rx,rz]=scope.site.split(':').slice(3).map(Number)
   if(!scope.site.startsWith('civ:surface-v1:'+scope.seed+':')||settlementClassForSite(scope.site)!=='town'||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!=='snow')return null
   if(plot.placementContractSha256!==undefined&&plot.placementContractSha256!==source.placementContractSha256)return null
 }
 if(saffronHealthSources.includes(source)){const [,,rx,rz]=scope.site.split(':').slice(1).map(Number);if(![rx,rz].every(Number.isSafeInteger)||settlementClassForSite(scope.site)!=='town'||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!=='desert')return null;}
 if(alderfieldHealthSources.includes(source)){const [,,rx,rz]=scope.site.split(':').slice(1).map(Number);if(![rx,rz].every(Number.isSafeInteger)||scope.site!=='civ:surface-v1:'+scope.seed+':'+rx+':'+rz||settlementClassForSite(scope.site)!=='town'||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!=='temperate')return null;}
 if(publicanSources.includes(source)&&(!scope.site.startsWith('civ:surface-v1:'+scope.seed+':')||settlementClassForSite(scope.site)!==source.settlement))return null;
 if(bakerySources.includes(source)){const [,,rx,rz]=scope.site.split(':').slice(1).map(Number);if(source!==bakery||source.occupation!=='baker'||!scope.site.startsWith('civ:surface-v1:'+scope.seed+':')||![rx,rz].every(Number.isSafeInteger)||settlementClassForSite(scope.site)!=='village'||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!==source.biome)return null;}
 const workerId=sourceWorker(scope,source);
 if(!Array.isArray(owner.citizens)||owner.citizens.filter(c=>c.id===workerId&&c.isCurrent?.()===true).length!==1)return null;
 return Object.freeze({scope:ordinarySingleShopHealthScope(scope.seed),site:scope.site,source:source.canonicalId,sourceVersion:source.sourceVersion,placementSha256:location.placementSha256,pavedStageSha256:location.pavedStageSha256,workerId});
}
// Exact user-approved worker-free visitor lodges. This is a player-health host only;
// it grants no resident, service, role, stock or Alpha admission. Unregistered
// passive originals and ordinary Alpha remain outside this narrow receiver.
const passiveLodgeHealthSources=Object.freeze([
 ['r1:fishing-lodge:enchanted-forest:medium:001','86bef3f97491a24e118008dfce800268126cc74db8dc88e287f982b36fa371f3','enchanted-forest'],
 // Creator-approved repaired exact Glimmerhook source; old row remains historical save compatibility only.
 ['r1:fishing-lodge:enchanted-forest:medium:001','391854791d0bedd531979153ebff2cae4f44e2a3687a7eed650586b19674559a','enchanted-forest','f641091981338cc2d3ae9a9790a1fa4648180dd2fcca7512c077f4afd98278b3'],
 ['r1:fishing-lodge:mountain:medium:001','025c51fdbe9e158c25198f82e66b3f96b2126b0d9cc227e30b282fd586e91209','mountain'],
 ['r1:fishing-lodge:snow:small:004','f60a2b13b8f6b59f996b93ad8e281ac0edc7544ba8e5f6812b1f906f1aab00ad','snow'],
 ['r1:fishing-lodge:mountain:medium:002','296ef29fc72ed3214138701ec75fa3bd687bb0aa798348580b23a4e0e1d7ed96','mountain','dd74683ca5f4868d752b3d27c12ba9c3c6810994cfabcecfeca75005c12b564c'],
 ['r1:fishing-lodge:enchanted-forest:large:002','6f136a7bf58dc03aff7e085aa6061bb58db3520379ac58ad2e0652050cf696ea','enchanted-forest','a8c3f45b8f109e99dc4c7ec926e69cf6469ab31fff86b39b0576b0a5a99dc992','town'],
 ['r1:fishing-lodge:enchanted-forest:small:004','5a73f99d66cc3e7425c542b5ab78ccfb0ca037cff0249060a986cdc29217171a','enchanted-forest','aa6c1a9c68ac115ce156bb16f3cc05093c0dc976df6445de292e9d1376dd8a12','village'],
 ['r1:fishing-lodge:snow:medium:003','9e843524f8d042500be5cc1539fe54eb71f393b393372f3d62bef30cf33f07a7','snow','a31b0ead144863f1bf94d932a639fbbc6db531f1dd54cc3d896bff6e5f785973','village'],
 ['r1:fishing-lodge:mountain:small:003','9529f492ffc4542a2008f296e5abb8cf977f9c43ce27609ba7617cdb6e7546aa','mountain','04ce2fc0676f377404638ccca096dab87018e2689c0381c8b2c1582cda645e92','village'],
 ['r1:fishing-lodge:snow:small:001','2ebca2a2a8ef38d19b819ef9bfdf83bcd1d9d5944a60c0b31d903bc187920aea','snow','b3753b669aa6de6d784967f59a10fb8a5638928dc9dfb0e15a91a033362b824c','village'],
 ['r1:fishing-lodge:temperate:medium:001','07ac9992ca2c1dda472649dfdf26db0efb1c0611b4b80adb1174ebcec4444407','temperate','395d765cd3d6fb594c9fbe975002c9051ee75f01913ca84d6834da7ff022aa85','village'],
 ['r1:fishing-lodge:mountain:large:001','f542604b8c2ad8e8d328b758c70f284775a1776511aa595025fd0879e17be40f','mountain','d0d97f5d71af219487e694b1e145c3fff54fb8d08b5bcaffd6a97c60186c56ec','town'],
 ['r1:harbor-office:enchanted-forest:medium:003','674e258b7aee9ccc647c90802c4f54ece754379bcbb573860b6beacfad8e3788','enchanted-forest','180248387d18a46a4364ad1b637880cda6aa6dbd5d4f682c04faa6f6730b4cec','village'],
 ['r1:harbor-office:mountain:large:001','17ddc7d4f248c4259636c3b1a9f5dc4061544898f76b714a9920b1b41bdb81cf','mountain','33ca792a19190826a171b89d5bb4129befec73998ddf06cb91b3a54aebbdcb0f','town'],
 ['r1:harbor-office:desert:large:002','f408da5df320b6024165547fabcbc4e62dd72f474ae84deaeef058fc127009c7','desert','08dc7e991785aea88eeaff4f7f396919e4c5d9b629b3541c74234929b8ee15a9','town'],
 ['r1:harbor-office:mountain:small:001','f71853c51bbd365fc63c6d1d71e64876358f9706f3b4c48c543f7714fb81cd79','mountain','931a17c1fa7d485b061ffc996b9ff7cf257ec7b39771488487c7b94dd6cc8ca2','village'],
 ["r1:harbor-office:mountain:small:002","f9e6078d5396445d6c267f9997f2a6ed20a4e284c046ef06390633f2150b8a1e","mountain","7a9b7d01d679e160a9ac926ed394bee2cf11f34e114b4b052eb43f379461c87c","village"],
 ["r1:harbor-office:snow:medium:003","8cc469456c231d2e0d668279f6e35dd3c2a21fb7ba70d8454da2ffa37dc500af","snow","8e20def58c092e7cca52b2fed5e4dcce623c6272948a8aa4aab96c8c2dd0a245","village"],
 ["r1:lighthouse:enchanted-forest:medium:002","f806d59d5757aa6dc116fa2c57276d10f5a3a74827648990d95960a83a688ca9","enchanted-forest","4a7c14dc0e29b94ec64ca4698b6ba9c3ca1064a35bdc26951acf611e8c0f991b","village"],
 ["r1:lighthouse:mountain:small:002","86a4a49d0878783130e748c93db131d4b17b8cbae21ddc192c1c143b8b06edad","mountain","63bb3e5c220faf0e4bc79711569d1bced89adffc344571d523764ba25796b785","village"],
 ["r1:lighthouse:mountain:large:002","eb1ec5c14346c63612681a72e67778658d4abfa9cfeeb97d038f63ebb3d9c9ea","mountain","0ccc7209af455d8f4755f24d807cd735fd41d32ad8232cb04e48de008096c446","town"],
 ["r1:lighthouse:temperate:large:001","a3a6eb80b13afe77bb1b6cc3b03cf9d8cc9766c18254ff640790818b117a1369","temperate","07db79c2d6c8b7aef45f4b25425b8b00e05d5c97a2f125b0bace6fafa7f2978a","town"],
 ["r1:harbor-office:snow:large:002","783e6705d4a2aeb06a5b9519b8ed7517087858dec351914c9d5c896a47825c1f","snow","1258515826514f480451d676feced0059d4cc91756811aa4c7acbc5417e126cb","town"],
 ["r1:lighthouse:temperate:small:001","6c4f573da6bf86d8b76bd08704cc50c7b0252f6ee51fbb2122b76f4b264100f1","temperate","761934b92f21206ccd28fef2059f20812f7637dacc7f5a318f80d1647d25eaa9","village"],
 ["r1:harbor-office:temperate:medium:001","db0cb419a587469bc624c404448d8068bf9fc98c62984926b6078f9652556e41","temperate","a82c4fe366ff0b8608967a30a2776cc0b429300315121a05b637d35ce431868f","village"],
 ['r1:lighthouse:enchanted-forest:small:001','66dc3ccacbed3b1d904d337c1e11f80690b4bdfaaa3bf50b489e63299d385242','enchanted-forest','387ba0a8a9659ea148a8e890acd4a9164c3932d11fd726c450c5651017e8df1d','village'],
 ['r1:lighthouse:enchanted-forest:small:003','0023b9d44c00f91d62c975f406d50ae1394a1c3a5c3d871fbf815dfb76168379','enchanted-forest','af411880ddb7b513c4c8761cb43bd84bf4e10de1be0e922edff8bfb71f09cfdf','village'],
 ['r1:lighthouse:temperate:medium:001','f854ad73879d8458e29aa03745cdccb2833fcb66ef1917a3b1640e9c98fa6458','temperate','bd021f5758ca5c59428a0c1e3cff3edec7c4f8219c460145f2e8181b738747c5','village'],
 ['r1:lighthouse:enchanted-forest:large:001','719fe6695091952301df9f5377f1fab5ed038d8ea7e8f602f9451a2f4519655b','enchanted-forest','d62f7e108723be4fe2dd467308f7740bbed107f8c7da4f370a441a273fd657e9','town'],
 ['r1:lighthouse:snow:large:001','614e2eb4e9fe757ad838cf3b2fef891a5d22b08c4916000d09253aa5857e3a1e','snow','f117331dadcaad798e5cc405b1240ffcc4c3303948d17a74596f64f7998ab5e8','town'],
 ['r1:lighthouse:desert:large:001','47883d8589c561a21a194d15737ad072780e43471d838bc066c22ce14a9c22d3','desert','8d00f47e5bed3b8d7545c3a6fcb943452863164b9e5b98177a3ca7d77fb238b4','town'],
 ['r1:harbor-office:temperate:small:002','6a42706f1b179da9a646d7d5e60f5929bfb73c21276fe1272e3b6fd323124bc7','temperate','21493354aecfe356a8f9e678993c40bb6c955e0872ebb6e2f6013a846e8c02d3','village'],
 ['r1:harbor-office:snow:large:001','de77d70a90839c90f7b963f94e01de610a0e3ffc2065f88f8242d02417cad902','snow','876d09afce94b186499c0bf9059e884f2341e8ad2870fec2adcb057893fa9d1c','town'],
 ['r1:harbor-office:temperate:small:001','265a0407bda3869528089594e0d3d8f9df0231206778c5b0dde8d8a710aaa07d','temperate','3e817c599330f97236bc290f40ba458c2b9692b9ad091c132df52fc79323fb31','village'],
 ['r1:fishing-lodge:enchanted-forest:medium:003','5b139a7c055e20c24a1312599bfec7996fff1ef344eba1a01e9e230453c1421c','enchanted-forest','f389ededa474b915cd4813b636d02ea6985493dbf08a87f88680721a6b8f6d90','village'],
].map(Object.freeze));
export function ordinaryPassiveLodgeHealthCandidate({world,scope,plots,qualification,location,owner,indexSites,competingHost,verifiedPlacement}){
 if(verifiedPlacement!==true||!ordinaryHealthLeaseMatches({world,scope,plots,qualification,location,indexSites,competingHost}))return null;
 const plot=plots[0],source=passiveLodgeHealthSources.find(([id,version])=>plot?.canonicalId===id&&plot.sourceVersion===version);
 if(!source||plot.turns!==0||!Array.isArray(plot.origin)||plot.origin.length!==3||!plot.origin.every(Number.isSafeInteger)||settlementClassForSite(scope.site)!==(source[4]??'village'))return null;
 const [, ,rx,rz]=scope.site.split(':').slice(1).map(Number);if(!scope.site.startsWith('civ:surface-v1:'+scope.seed+':')||![rx,rz].every(Number.isSafeInteger)||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!==source[2])return null;
 // No fictitious employee: absent owner or an actual empty live owner only.
 if(owner!=null&&(owner.site!==scope.site||owner.clinic||owner.isCurrent?.()!==true||!Array.isArray(owner.citizens)||owner.citizens.length!==0))return null;
 return Object.freeze({scope:ordinarySingleShopHealthScope(scope.seed),site:scope.site,source:source[0],sourceVersion:source[1],placementSha256:location.placementSha256,pavedStageSha256:location.pavedStageSha256,workerFree:true});
}
// Registered self-service Village altars use the same real leased player
// health host, not an invented attendant, shop/customer or ritual state.
export function ordinaryPassiveTempleHealthCandidate({world,scope,plots,qualification,location,owner,indexSites,competingHost,verifiedPlacement}){
 if(verifiedPlacement!==true||!ordinaryHealthLeaseMatches({world,scope,plots,qualification,location,indexSites,competingHost}))return null;
 const plot=plots[0],source=villageTempleForPlot(plot);
 if(!source||plot.turns!==0||!Array.isArray(plot.origin)||plot.origin.length!==3||!plot.origin.every(Number.isSafeInteger)||settlementClassForSite(scope.site)!=='village')return null;
 const [, ,rx,rz]=scope.site.split(':').slice(1).map(Number),biome=source.canonicalId.split(':')[2];if(!scope.site.startsWith('civ:surface-v1:'+scope.seed+':')||![rx,rz].every(Number.isSafeInteger)||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!==biome)return null;
 if(owner!=null&&(owner.site!==scope.site||owner.clinic||owner.isCurrent?.()!==true||!Array.isArray(owner.citizens)||owner.citizens.length!==0))return null;
 return Object.freeze({scope:ordinarySingleShopHealthScope(scope.seed),site:scope.site,source:source.canonicalId,sourceVersion:source.sourceVersion,placementSha256:location.placementSha256,pavedStageSha256:location.pavedStageSha256,workerFree:true});
}
// Source-exact worker-free qualification health for the two reviewed passive B10
// Village circuits, limited further to the four exact native placement receipts.
// This only nominates the existing genuine health host; it never grants placement,
// creates a citizen, changes health, enables fixtures, or admits a source.
const passiveB10HealthSources=Object.freeze([
 {"id":"r4:magical-research-institute:enchanted-forest:medium:01","contract":"5aa003a596d88009e66c6ec37400cde05320fd5e78fc2c39ab3e1a4b70905f2b","version":"5669d5159c925e13433d5c365b89d876b46a0f8d1a6f2a00340d83c37537ed0c","biome":"enchanted-forest","sites":[["civ:surface-v1:41928:341:-592",[262382,6,-454295],"1bd54aa736d249f1ecd2d0e17b71d3ddba327578e5d7f4f42a6872d0362ce21c","8fc0e8981a0a44e1948eb80d2ca7d86a1dd3ca6b9c8b07212b1d9ee424fb77df"],["civ:surface-v1:167826651:30:90",[23246,8,69358],"47a81d5a2ea893ae27f17842aaaf0174caed6e221f91afd666500a21490b50b4","5456151fc1ecb5671a39933aa544aa135da78abb33812b4c3de2ede7fe54d28c"]]},
 {id:'r4:arcane-academy:snow:small:01',version:'26d764f2901172bf07087427c0436f15e2017e8e783c48b3bc1c3661cc1de1fb',contract:'e9515ffa1b869dd247682c06b1a0e74e3d86b83315b9b4143d5a32c77b330bf7',biome:'snow',sites:[
  ['civ:surface-v1:1417612859:52:43',[40146,7,33401],'8e94b7e88a5085d97a6a5ed10e8b5e114fa83ba38bb5690f4143b10726cb8230','fcc5d9e45326caff7ac2dec7a2a722784f73efac8801c3726925dd1f3e4e3a90'],
  ['civ:surface-v1:27051:-13:6',[-9525,10,4966],'50bc3e06dd7b69518edcf5969eee65aa545a5143bb1b1d0f57fedc611729ac8b','839ade4796257090a8a56bba6f9f6a0c1983e4e4adb05dbe8c355b87399775df']]},
 {id:'r4:magical-research-institute:desert:small:01',version:'1953e9bd78c0485785b60313afb580359a746fed51d68c13c99525188ab17f4d',contract:'c564aefca92fc5ccec30b9f6ca0605d1b8d613c505b94b3c3d964f985c98bb8c',biome:'desert',sites:[
  ['civ:surface-v1:1417612859:69:-19',[53256,10,-14138],'0d02a610c5fdb8ca4e89e1d350e3f460e664ac4174fec12f0462b70d55006bd9','3ea181e5ffaae67c99f4ccc6254cf6119ba91e4acb81608402d4cc426c6f745d'],
  ['civ:surface-v1:167826651:-72:-45',[-55219,11,-33953],'ce5e2daf4a155df35caf8c5bd23c417720635a21b76ac3b8bf80465145d970de','5dcff7140cec0cf44acf4f40e996518f5305b1904378255b438587bd09045155']]}
].map(s=>Object.freeze({...s,sites:Object.freeze(s.sites.map(([site,origin,paving,road])=>Object.freeze([site,Object.freeze(origin),paving,road])))})));
function passiveB10HealthSource(plot){
 if(!plot||plot.turns!==0)return null;
 return passiveB10HealthSources.find(x=>x.id===plot.canonicalId&&x.version===plot.sourceVersion&&(plot.placementContractSha256===undefined||plot.placementContractSha256===x.contract))??null;
}
export function ordinaryPassiveB10HealthCandidate({world,scope,plots,qualification,location,owner,indexSites,competingHost,verifiedPlacement}){
 if(verifiedPlacement!==true||!ordinaryHealthLeaseMatches({world,scope,plots,qualification,location,indexSites,competingHost}))return null;
 const plot=plots[0],s=passiveB10HealthSource(plot);
 if(!s||!Array.isArray(plot.origin)||plot.origin.length!==3||!plot.origin.every(Number.isSafeInteger)||typeof scope.site!=='string'||settlementClassForSite(scope.site)!=='village')return null;
 const exact=s.sites.find(([site,origin,placement,paving])=>site===scope.site&&same(origin,plot.origin)&&placement===location.placementSha256&&paving===location.pavedStageSha256);
 if(!exact)return null;
 const [rx,rz]=scope.site.split(':').slice(3).map(Number);
 if(![rx,rz].every(Number.isSafeInteger)||scope.site!==`civ:surface-v1:${scope.seed}:${rx}:${rz}`||
 !settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||settlementBiomeAt(plot.origin[0],plot.origin[2],scope.seed)!==s.biome)return null;
 if(owner!=null&&(owner.site!==scope.site||owner.clinic||owner.isCurrent?.()!==true||!Array.isArray(owner.citizens)||owner.citizens.length!==0))return null;
 return Object.freeze({scope:ordinarySingleShopHealthScope(scope.seed),site:scope.site,source:s.id,sourceVersion:s.version,placementSha256:location.placementSha256,pavedStageSha256:location.pavedStageSha256,workerFree:true});
}
// Same pure selection as the runtime; metadata inspection is never an actual health sample or placement authority.
export function ordinaryQualificationHealthSource(plot){
 if(!plot||plot.turns!==0)return null;
 const {source}=registeredStaffedHealthSource(plot);
 if(source)return Object.freeze({mode:'staffed',source:source.canonicalId,version:source.sourceVersion,occupation:source.worker?.occupation??source.occupation??'shopkeeper',workerKey:source.key,...(desertLarge3ForgeHealthSources.includes(source)?{workerIdSuffix:'blacksmith'}:{}),contractSha256:source.placementContractSha256??null});
 const lodge=passiveLodgeHealthSources.find(([id,version])=>plot.canonicalId===id&&plot.sourceVersion===version),temple=villageTempleForPlot(plot),b10=passiveB10HealthSource(plot);
 if(lodge||temple||b10)return Object.freeze({mode:'worker-free',source:plot.canonicalId,version:plot.sourceVersion,occupation:null,workerKey:null,contractSha256:lodge?.[3]??temple?.placementContractSha256??b10?.contract??null});
 return null;
}
export function resolveOrdinaryQualificationHealthCandidate(candidate){
 const staffed=registeredOrdinaryShopOwner(candidate?.scope,candidate?.owner);
 if(staffed)return ordinarySingleShopHealthCandidate(candidate);
 const owner=candidate?.owner;
 if(owner!=null&&(!Array.isArray(owner.citizens)||owner.citizens.length!==0))return null;
 return ordinaryPassiveLodgeHealthCandidate(candidate)??ordinaryPassiveTempleHealthCandidate(candidate)??ordinaryPassiveB10HealthCandidate(candidate);
}
const keyOf=s=>JSON.stringify([s.worldId,s.profileId,s.generation]);
// A prior ward/relic/other health aggregate is not overwritten or guessed.
// Scan only same-world records in the same isolated database. Unknown/malformed
// or legacy-health namespace records are hard migration refusals.
export function reviewOrdinaryHealthOwnerRecords(records,scope){
 if(!Array.isArray(records)||records.length>96)return false;
 const own=keyOf(scope),seen=new Set();
 for(const row of records){try{
  if(!row||typeof row.key!=='string'||seen.has(row.key)||typeof row.raw!=='string')return false;seen.add(row.key);
  const keys=JSON.parse(row.key);if(!Array.isArray(keys)||keys[0]!==scope.worldId||![2,3].includes(keys.length))return false;
  const raw=JSON.parse(row.raw);
  if(keys.length===2){if(raw.version!==1||raw.profile!==row.key||!Array.isArray(raw.generations)||raw.generations.some(g=>typeof g!=='string'||/health/i.test(g))||keys[1]==='private-aetherwilds')return false;continue;}
  if(raw.scope!==row.key||typeof raw.state!=='string'||!Array.isArray(raw.receipts))return false;
  const state=JSON.parse(raw.state);if(row.key===own){if(!state||!validWorldHealth(state))return false;continue;}
  if(/health/i.test(keys[2])||keys[1]==='private-aetherwilds'||state&&typeof state==='object'&&(Object.hasOwn(state,'health')||Object.hasOwn(state,'healthPending')))return false;
 }catch{return false;}}
 return true;
}
export async function readOrdinaryHealthOwnerRecords(indexedDB,scope,keyRange=globalThis.IDBKeyRange){
 if(!indexedDB?.open||typeof keyRange?.bound!=='function')throw Error('Health owner discovery unavailable');
 const db=await new Promise((resolve,reject)=>{let missing=false,abandoned=false;const req=indexedDB.open(GAMEPLAY_DB,1);req.onupgradeneeded=()=>{missing=true;req.transaction.abort();};req.onerror=()=>missing?resolve(null):reject(req.error);req.onblocked=()=>{abandoned=true;reject(Error('Health owner discovery blocked'));};req.onsuccess=()=>{if(abandoned)req.result.close();else resolve(req.result);};});
 if(!db)return [];
 try{return await new Promise((resolve,reject)=>{const tx=db.transaction(GAMEPLAY_STORE,'readonly'),rows=[],prefix=JSON.stringify([scope.worldId]).slice(0,-1)+',';let failure;const req=tx.objectStore(GAMEPLAY_STORE).openCursor(keyRange.bound(prefix,prefix+'\uffff',false,true));req.onsuccess=()=>{const c=req.result;if(!c)return;if(rows.length===96){failure=Error('Health owner discovery capacity');tx.abort();return;}rows.push({key:c.key,raw:c.value});c.continue();};tx.oncomplete=()=>resolve(rows);tx.onabort=()=>reject(failure??tx.error??Error('Health owner discovery aborted'));tx.onerror=()=>{};});}finally{db.close();}
}
// Pure host factory also supports exact stock transaction controls. The
// runtime supplies only the real leased, unpublished live mob session.
export function createOrdinarySingleShopHealthHost(binding,{session,isCurrent,authorizeDamage,candidateRespawn}){
 if(!binding?.scope||typeof session?.status!=='function'||![isCurrent,authorizeDamage,candidateRespawn].every(f=>typeof f==='function'))throw Error('Missing real ordinary health ports');
 const subject={site:binding.site,source:binding.source,sourceVersion:binding.sourceVersion,placementSha256:binding.placementSha256,pavedStageSha256:binding.pavedStageSha256},scope=binding.scope;
 const current=()=>isCurrent()===true;
 const validateState=raw=>{try{const s=JSON.parse(raw);return s&&Object.keys(s).every(k=>Object.hasOwn(subject,k)||['health','healthPending'].includes(k))&&Object.entries(subject).every(([k,v])=>s[k]===v)&&validWorldHealth(s);}catch{return false;}};
 const base={scope,readContext:()=>({...scope,actorId,mode:'survival',active:current(),writable:current()}),canInitialize:current,initialState:JSON.stringify(subject),validateState,plan:()=>null,commitGuard:()=>false};
 return createWorldHealthHost(base,{namespace,actorId,legacyHealth:()=>{const s=session.status();return s.enabled===true&&!s.readonly&&!s.damaged&&s.healthAuthority===undefined&&s.elapsed===0?s.health:null;},authorizeDamage,candidateRespawn,now:()=>Math.floor(session.status().elapsed*1000),eagerInitialize:true});
}
export async function openOrdinarySingleShopHealth({indexedDB,binding,session,isCurrent,authorizeDamage,candidateRespawn}){
 if(!binding||!isCurrent())return null;
 const initial=session.status();if(initial.enabled!==true||initial.readonly||initial.damaged||initial.healthAuthority!==undefined||initial.elapsed!==0||!validHealth(initial.health))return null;
 const records=await readOrdinaryHealthOwnerRecords(indexedDB,binding.scope);
 if(!isCurrent()||!reviewOrdinaryHealthOwnerRecords(records,binding.scope))return null;
 const {host,bind}=createOrdinarySingleShopHealthHost(binding,{session,isCurrent,authorizeDamage,candidateRespawn});
 const tx=await openGameplayTransactions({indexedDB,...host});let health,attached=false;
 try{const saved=await tx.read();if(!saved.ok&&(saved.reason!=='missing-profile'||!(await tx.initialize()).ok))return null;
  health=await bind(tx);if(!health||!isCurrent()||!validHealth(health.project()?.health)||session.status().elapsed!==0)return null;
  // A lazy fallback or an old mixed runtime cannot masquerade as an eagerly
  // initialized durable owner. Exact persisted aggregate readback required.
  const durable=await tx.read(),state=durable.ok?JSON.parse(durable.state):null;
  if(!state?.health||state.healthPending!=null||!validWorldHealth(state)||!same(state.health,health.project())||!isCurrent()||session.status().elapsed!==0||!session.useCanonicalHealth(health))return null;
  const measured=session.status();if(measured.healthAuthority!=='canonical'||measured.health!==health.project()?.health||!validHealth(measured.health)||!isCurrent())return null;
  attached=true;return Object.freeze({health,close(){health.retire();tx.close();}});
 }finally{if(!attached){health?.retire();tx.close();}}
}


