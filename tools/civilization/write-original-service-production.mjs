import {isReviewedPassiveInstitutionId} from './reviewed-passive-institution-policy.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { openProductionBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { assessOriginalProductionIntake } from './production-qualification-receipts.mjs';
import { requirePrestigeHandback } from './prestige-site-handback.mjs';

const handbackGuards = new WeakMap();
const freshSnowInnId='r1:inn:snow:large:001',approvedFreshSnowInnRows=new WeakSet();
const freshLunawoodInnId='r1:inn:enchanted-forest:large:001',approvedFreshLunawoodInnRows=new WeakSet();
const freshForestInnId='r1:inn:enchanted-forest:large:002',approvedFreshForestInnRows=new WeakSet();
const glimmerhookId='r1:fishing-lodge:enchanted-forest:medium:001',approvedGlimmerhookRows=new WeakSet();
const highcragId='r1:fishing-lodge:mountain:medium:001',approvedHighcragRows=new WeakSet();
const passiveReceivingPlans=new WeakMap();
const approvedDunespireRows=new WeakSet();
const approvedAlphaRows = new WeakMap();
const forestTownBathId='r1:bathhouse:enchanted-forest:large:001';
const approvedForestTownBathRows=new WeakSet();
const forestFiberBarnId='r1:farm-barn:enchanted-forest:large:001';
const fernharvestId='r1:farm-barn:enchanted-forest:large:003',approvedFernharvestRows=new WeakSet();
const approvedForestFiberBarnRows=new WeakSet();
const winterbrookHoarhollowId='r3a:mining-workshop:snow:small:2',approvedWinterbrookHoarhollowRows=new WeakSet();
const reviewedMountainCarpenterId='r3a:carpenter:mountain:small:1',approvedMountainCarpenterRows=new WeakSet();
const reviewedScout302Id='r3a:carpenter:desert:small:1',approvedScout302Rows=new WeakSet();
const reviewedScout303Id='r3a:carpenter:desert:small:2',approvedScout303Rows=new WeakSet();
const reviewedScout305Id='r3a:carpenter:enchanted-forest:medium:1',approvedScout305Rows=new WeakSet();
const reviewedScout312Id='r3a:carpenter:mountain:small:2',approvedScout312Rows=new WeakSet();
const reviewedScout307Id='r3a:carpenter:enchanted-forest:small:2',approvedScout307Rows=new WeakSet();
const reviewedTemperateCarpenter2Id='r3:carpenter:temperate:small:2',approvedTemperateCarpenter2Rows=new WeakSet();
const reviewedForestCarpenterId='r3a:carpenter:enchanted-forest:small:1',approvedForestCarpenterRows=new WeakSet();
const reviewedTemperateStonemasonId='r3a:stonemason:temperate:small:1',approvedTemperateStonemasonRows=new WeakSet();
const reviewedTemperateMediumStonemasonId='r3a:stonemason:temperate:medium:1',approvedTemperateMediumStonemasonRows=new WeakSet();
const reviewedDesertMediumStonemasonId='r3a:stonemason:desert:medium:1',approvedDesertMediumStonemasonRows=new WeakSet();
const reviewedDesertLargeStonemasonId='r3a:stonemason:desert:large:1',approvedDesertLargeStonemasonRows=new WeakSet();
const reviewedSnowLargeStonemasonId='r3a:stonemason:snow:large:1',approvedSnowLargeStonemasonRows=new WeakSet();
const reviewedSnowCarpenterSmall04Id='r3:carpenter:snow:small:4',approvedSnowCarpenterSmall04Rows=new WeakSet();
const reviewedForestCarpenterMedium02Id='r3:carpenter:enchanted-forest:medium:2',approvedForestCarpenterMedium02Rows=new WeakSet();
const reviewedMountainMedium1MiningId='r3a:mining-workshop:mountain:medium:1',approvedMountainMedium1MiningRows=new WeakSet();
const reviewedDesertSmall1MiningId='r3a:mining-workshop:desert:small:1',reviewedDesertSmall1MiningVersion='e0ef3944ef758edc6f42253cdfffab1c17bb873fcc14cb9a3ddb5e3e7f4504e8',approvedDesertSmall1MiningRows=new WeakSet();
const reviewedForestSmall1MasonId='r3a:stonemason:enchanted-forest:small:1',reviewedForestSmall1MasonVersion='0824599ea468662c1dd2da3fdbf6cfdef03d0bb92d56a6454a1840be5444055e',approvedForestSmall1MasonRows=new WeakSet();
const reviewedMoonthreadPracticalId='r2:tailor:enchanted-forest:medium:01',reviewedMoonthreadPracticalVersion='ae77f28d6dbb6c00356fa38112f2565b5f7c97323353706bf7e406431ee4010d',approvedMoonthreadPracticalRows=new WeakSet();
const reviewedTemperateLarge1CarpenterPracticalId='r3a:carpenter:temperate:large:1',reviewedTemperateLarge1CarpenterPracticalVersion='85d751edbc5a7060ee58b817e6634571c8557bd36a190ec25df835bf79cef39f',approvedTemperateLarge1CarpenterPracticalRows=new WeakSet();
const reviewedSnowSmall4MasonPracticalId='r3:stonemason:snow:small:4',reviewedSnowSmall4MasonPracticalVersion='28f68d1e2871e89b806b2ae7e5fbcf5152cbd68aa8ed36251cbe291f2e723539',approvedSnowSmall4MasonPracticalRows=new WeakSet();
const reviewedSnowMedium1MasonPracticalId='r3a:stonemason:snow:medium:1',reviewedSnowMedium1MasonPracticalVersion='ae9f7fb6bf1f2a1d17229a21498ac3d5f37f456e77da6e09baefe419414d2d8f',approvedSnowMedium1MasonPracticalRows=new WeakSet();
const reviewedForestMedium1PracticalId='r3a:mining-workshop:enchanted-forest:medium:1',reviewedForestMedium1PracticalVersion='3641b14c4b889991727d728ef623f46c1362561c4ebb686d4daf8127a96da3d4',approvedForestMedium1PracticalRows=new WeakSet();
const reviewedLucentOrePracticalId='r3a:mining-workshop:enchanted-forest:small:1',reviewedLucentOrePracticalVersion='015aeecffc97a2d8a08b30ff99101ca8b56a7bd5580c1817af0ca132d5423ead',approvedLucentOrePracticalRows=new WeakSet();
const reviewedMountainSmall1PracticalId='r3a:mining-workshop:mountain:small:1',reviewedMountainSmall1PracticalVersion='9826edaee3a8a949059ddf1dc601b97e11e4aa5bc0ac69f652ad31cd8720e4c4',approvedMountainSmall1PracticalRows=new WeakSet();
const reviewedWinterCarpenterPracticalId='r3a:carpenter:snow:large:1',reviewedWinterCarpenterPracticalVersion='1dc4027a19f59ee7a7c38095a7f578429950f2606dcdaab6798b6030ec6e9c0c',approvedWinterCarpenterPracticalRows=new WeakSet();
const reviewedDesertMedium4MasonPracticalId='r3:stonemason:desert:medium:4',reviewedDesertMedium4MasonPracticalVersion='5a3f711a244e4d88ae2e101bf1986312da65b4238be55f8bf5cee6f7816b1526',approvedDesertMedium4MasonPracticalRows=new WeakSet();
const reviewedDesertLarge1PracticalId='r3a:mining-workshop:desert:large:1',reviewedDesertLarge1PracticalVersion='ab455f5cf2adfa6bd62ed56fd0c3782018314b6c6432fcf357935650f82e8a11',approvedDesertLarge1PracticalRows=new WeakSet();
const reviewedTemperateLarge1MiningId='r3a:mining-workshop:temperate:large:1',approvedTemperateLarge1MiningRows=new WeakSet();
const reviewedTemperateMedium2MasonId='r3a:stonemason:temperate:medium:2',approvedTemperateMedium2MasonRows=new WeakSet();
const reviewedSnowMedium2MasonId='r3a:stonemason:snow:medium:2',approvedSnowMedium2MasonRows=new WeakSet();
const reviewedDesertCarpenterLarge01Id='r3a:carpenter:desert:large:1',approvedDesertCarpenterLarge01Rows=new WeakSet();
const reviewedMountainCarpenterLarge01Id='r3a:carpenter:mountain:large:1',approvedMountainCarpenterLarge01Rows=new WeakSet();
const reviewedSnowStonemasonId='r3a:stonemason:snow:small:1',approvedSnowStonemasonRows=new WeakSet();
const reviewedMountainStonemasonId='r3a:stonemason:mountain:small:1',approvedMountainStonemasonRows=new WeakSet();
const reviewedDesertStonemasonId='r3a:stonemason:desert:small:1',approvedDesertStonemasonRows=new WeakSet();
const reviewedTemperateCarpenterId='r3a:carpenter:temperate:small:1',approvedTemperateCarpenterRows=new WeakSet();
const pinewickGlazesteadId='r3a:carpenter:snow:small:1',approvedPinewickGlazesteadRows=new WeakSet();
const glimmerrootId='r1:farm-barn:enchanted-forest:large:002',approvedGlimmerrootRows=new WeakSet();
const reviewedSeedSortingIds=new Set(['r1:greenhouse:enchanted-forest:large:003','r1:greenhouse:desert:large:003','r1:greenhouse:temperate:large:004','r1:greenhouse:mountain:large:003','r1:greenhouse:mountain:medium:002']);
const approvedSeedSortingRows=new WeakSet();
const mosswhorlId='r1:farm-barn:enchanted-forest:medium:002',approvedMosswhorlRows=new WeakSet();
const forestLumberyardId='r3:lumberyard:enchanted-forest:small:1';
const approvedForestLumberyardRows=new WeakSet();
const approvedVillageLumberyardRows=new WeakSet();
const fourWindsMarketId='r2:market-square:snow:medium:01';
const approvedFourWindsMarketRows=new WeakSet();
const switchbackMarketId='r2:market-square:mountain:small:01',approvedSwitchbackMarketRows=new WeakSet();
const athenaeumLibraryId='r4:library:temperate:medium:01';
const approvedAthenaeumLibraryRows=new WeakSet();
const approvedRegisteredLibraryRows=new WeakSet();
const approvedRegisteredSchoolRows=new WeakSet();
const approvedWatchtowerLookoutRows=new WeakSet();
const gardenCourtId='r4:healers-house:temperate:medium:01';
const approvedGardenCourtRows=new WeakSet();
const approvedVillageHealerRows=new WeakSet();
const approvedVillageCivicClerkRows=new WeakSet();
const approvedRegisteredBankRows=new WeakSet();
const approvedFreshMountainGuildhallRows=new WeakSet();
const approvedFreshForestGuildhallRows=new WeakSet();
const approvedFreshArmorerRows=new WeakSet();
const approvedEmbassyClerkRows=new WeakSet();
const approvedReviewedGeneralStoreRows=new WeakSet();
const approvedVillageButcherRows=new WeakSet();
const approvedVillageBakeryRows=new WeakSet();
const approvedVillageTempleRows=new WeakSet();
const approvedResidenceRows=new WeakMap();
const rootlanternId='r1:stable:enchanted-forest:medium:002';
const verifiedStableRows=new WeakMap();
const sandwayId='r1:stable:desert:medium:002';
const ochreshadeId='r1:stable:desert:medium:001',approvedOchreshadeRows=new WeakSet();
import { originalRegionalStableShelters } from '../../src/civilization/original-stable-shelters.mjs';
const registeredStableIds=new Set(['r1:stable:desert:small:001','r1:stable:mountain:medium:002','r1:stable:enchanted-forest:large:003',...originalRegionalStableShelters.filter(p=>p.placementContractSha256).map(p=>p.canonicalId)]),approvedRegisteredStableRows=new WeakSet();
const duneshadeFourBayId='r1:stable:desert:small:004',approvedDuneshadeFourBayRows=new WeakSet();
const brambleclaspId='r1:stable:enchanted-forest:medium:005',approvedBrambleclaspRows=new WeakSet();
const hoarcurveId='r1:stable:snow:small:002';
const approvedHoarcurveRows=new WeakSet();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

export function originalServiceReceiptReferences(entry, decisionSha256) {
  return {
    structural: entry.native,
    functional: entry.functional,
    visual: entry.originalVisual ?? entry.functional,
    placement: entry.placementReceipt ?? entry.native,
    approval: 'sha256:' + decisionSha256 + '#' + entry.canonicalId,
  };
}

export async function openOriginalServiceProduction(directory, { builderHead, builderTree }) {
  const [{ pins }, catalogBytes, approvalBytes] = await Promise.all([
    import(pathToFileURL(resolve(directory, 'catalog-pins.mjs'))),
    readFile(resolve(directory, 'catalog.json.gz')).then(gunzipSync),
    readFile(resolve(directory, 'production-approvals.json.gz')).then(gunzipSync),
  ]);
  assert.deepEqual([builderHead, catalogBytes.length, sha(catalogBytes), approvalBytes.length, sha(approvalBytes)],
    [pins.expectedBuilderHead, pins.expectedIndexBytes, pins.expectedIndexSha256, pins.expectedApprovalBytes, pins.expectedApprovalSha256]);
  const catalog = JSON.parse(catalogBytes), packet = JSON.parse(approvalBytes);
  assert.deepEqual([catalog.geometry.builderTree, packet.indexSha256], [builderTree, pins.expectedIndexSha256]);
  return { catalog, packet, geometry: { ...pins.geometry }, authenticatedApprovalSha256:pins.expectedApprovalSha256 };
}

/** Authenticate the assembled catalog through the live reader and write a reproducible service packet. */
import{insetMasonPilot as inset,insetDesertPilot as desertInset,insetMountainPilot as mountainInset}from'../../src/civilization/inset-mason-pilot.mjs';
const approvedInsetPilotRows=new WeakSet(),approvedDesertInsetRows=new WeakSet(),approvedMountainInsetRows=new WeakSet();
export async function writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads,
  candidateReceiving, candidateOnly = false }) {
  for(const e of entries)if(!candidateOnly&&e.canonicalId===inset.canonicalId&&e.sourceVersion===inset.sourceVersion)assert(approvedInsetPilotRows.has(e),'Inset pilot publication requires a separate Root-reviewed typed actual receiving gate');
  for(const e of entries)if(!candidateOnly&&e.canonicalId===desertInset.canonicalId&&e.sourceVersion===desertInset.sourceVersion)assert(approvedDesertInsetRows.has(e),'Desert inset pilot publication requires a separate Root-reviewed typed actual receiving gate');
  for(const e of entries)if(!candidateOnly&&e.canonicalId===mountainInset.canonicalId&&e.sourceVersion===mountainInset.sourceVersion)assert(approvedMountainInsetRows.has(e),'Mountain inset pilot publication requires a separate Root-reviewed typed actual receiving gate');
  if(!candidateOnly)for(const entry of entries)if(entry.canonicalId==='r1:lighthouse:desert:small:001'&&entry.sourceVersion==='e6a6c7352ab3ed5a0b696c709d25b415e5574449e5631e11dab664a39b2efbdc')assert(approvedDunespireRows.has(entry),'Dunespire requires exact two independent genuine installed and settled cold wall proof');
  if(!candidateOnly)for(const entry of entries)if(entry.canonicalId===freshSnowInnId)assert(approvedFreshSnowInnRows.has(entry),'Snow Inn requires two fresh installed role sites and exact complete-union visual qualification');
  if(!candidateOnly)for(const entry of entries)if(entry.canonicalId===freshLunawoodInnId)assert(approvedFreshLunawoodInnRows.has(entry),'Lunawood requires two fresh installed role sites and exact complete-union visual qualification');
  if(!candidateOnly)for(const entry of entries)if(entry.canonicalId===freshForestInnId)assert(approvedFreshForestInnRows.has(entry),'Forest Inn requires two fresh installed role sites and exact complete-union visual qualification');
  if(!candidateOnly)for(const entry of entries)if(entry.canonicalId===glimmerhookId)assert(approvedGlimmerhookRows.has(entry),'Glimmerhook requires exact approved successor and two genuine installed visitor lodge sites');
  if(!candidateOnly)for(const entry of entries)if(entry.canonicalId===highcragId)assert(approvedHighcragRows.has(entry),'Highcrag requires exact approved successor and two genuine installed visitor lodge sites');
  if(!candidateOnly){
    const {villageBakeries}=await import('../../src/civilization/original-village-bakeries.mjs');
    for(const entry of entries)if(villageBakeries.some(source=>source.canonicalId===entry.canonicalId))assert(approvedVillageBakeryRows.has(entry),'Village bakery requires typed real two-site worker and exterior verification');
  }
  for(const entry of entries)if(entry.canonicalId===athenaeumLibraryId&&!candidateOnly)
    assert.ok(approvedAthenaeumLibraryRows.has(entry),'Twin-Wing Athenaeum requires the typed exact two-site librarian owner writer');
  if(!candidateOnly)for(const entry of entries)if(entry.canonicalId==='r2:temple:temperate:small:01')
    assert(approvedHearthReligionRows.has(entry),'Hearth Sanctuary requires exact two-site self-service Religion verification');
  if(!candidateOnly)for(const entry of entries)if(entry.canonicalId==='r2:temple:desert:small:01')
    assert(approvedSunveilReligionRows.has(entry),'Sunveil Sanctuary requires exact two-site self-service Religion verification');
  if(!candidateOnly){
    const {villageCivicHallSources,townCivicHallSources}=await import('../../src/civilization/original-civic-hall.mjs');
    for(const entry of entries)if([...villageCivicHallSources,...townCivicHallSources].some(source=>source.canonicalId===entry.canonicalId))
      assert(approvedVillageCivicClerkRows.has(entry),'Small Village Civic Hall requires a typed actual two-site clerk owner writer');
  }
  if(!candidateOnly){
    const {bankSource}=await import('../../src/civilization/bank-source.mjs');
    for(const entry of entries)if(bankSource(entry))assert(approvedRegisteredBankRows.has(entry),'Registered bank requires exact two-site ledger clerk and whole-source visual evidence');
    for(const entry of entries)if(entry.canonicalId==='r4:guildhall:mountain:small:01')assert(approvedFreshMountainGuildhallRows.has(entry),'Mountain Guildhall requires exact independent actual clerk, Save/cold and complete normal exterior visual proof');
    for(const entry of entries)if(entry.canonicalId==='r4:guildhall:enchanted-forest:medium:01')assert(approvedFreshForestGuildhallRows.has(entry),'Forest Guildhall requires two fresh exact independent actual clerk, Save/cold and complete normal exterior visual proof');
    const {approvedArmorerRoofSuccessor}=await import('../../src/civilization/armorer-roof-successors.mjs');
    for(const entry of entries)if(approvedArmorerRoofSuccessor(entry.canonicalId)?.sourceVersion===entry.sourceVersion)assert(approvedFreshArmorerRows.has(entry),'Approved armorer roof successor requires two fresh actual worker/stock/save/cold and direct whole-source visual reviews');
    for(const entry of entries)if(['r4:embassy:temperate:medium:02','r4:embassy:enchanted-forest:small:01'].includes(entry.canonicalId))assert(approvedEmbassyClerkRows.has(entry),'Reviewed Embassy requires exact two-site ledger clerk and segmented source visual evidence');
  }
  if(!candidateOnly){
    const {generalStoreSources}=await import('../../src/civilization/original-general-store.mjs');
    for(const entry of entries)if(generalStoreSources.some(source=>source.canonicalId===entry.canonicalId))
      assert(approvedReviewedGeneralStoreRows.has(entry),'Reviewed general store requires typed actual two-site staffed purchase, sale and replenishment');
  }
  if(!candidateOnly){
    const {villageTempleServices}=await import('../../src/civilization/settlement-temple.mjs');
    for(const entry of entries)if(villageTempleServices.some(s=>s.canonicalId===entry.canonicalId))assert(approvedVillageTempleRows.has(entry),'Village temple requires exact typed two-world self-service altar verification');
  }
  if(!candidateOnly){
    const {villageButchers}=await import('../../src/civilization/original-village-butchers.mjs');
    for(const entry of entries)if(villageButchers.some(s=>s.canonicalId===entry.canonicalId))assert(approvedVillageButcherRows.has(entry),'Village butcher requires exact typed two-site paid workday verification');
  }
  if(!candidateOnly){
    const {registeredLibrarySources}=await import('../../src/civilization/ordinary-registered-library.mjs');
    for(const entry of entries)if(registeredLibrarySources.some(source=>source.canonicalId===entry.canonicalId))
      assert.ok(approvedRegisteredLibraryRows.has(entry),'Registered Library requires actual two-site librarian owner verification before catalog');
  }
  if(!candidateOnly){
    const {registeredSchoolFor}=await import('../../src/civilization/ordinary-registered-school.mjs');
    for(const entry of entries)if(registeredSchoolFor({...entry,turns:0}))
      assert.ok(approvedRegisteredSchoolRows.has(entry),'Registered School requires actual two-site teacher owner verification before catalog');
  }
  if(!candidateOnly){
    const {ordinaryVillageHealerSources}=await import('../../src/civilization/ordinary-village-healer.mjs');
    for(const entry of entries)if(ordinaryVillageHealerSources.some(source=>source.canonicalId===entry.canonicalId))
      assert.ok(approvedVillageHealerRows.has(entry),'Village healer requires the typed two-site treatment owner writer');
  }
  for(const entry of entries)if(entry.canonicalId===gardenCourtId&&!candidateOnly)
    assert.ok(approvedGardenCourtRows.has(entry),'Garden-Court requires the typed two-site Temperate Town treatment owner writer');
  for(const entry of entries)if(entry.canonicalId===fourWindsMarketId&&!candidateOnly)
    assert.ok(approvedFourWindsMarketRows.has(entry),'Four-Winds requires the typed exact two-site Snow City four-vendor owner writer');
  for(const entry of entries)if(entry.canonicalId===switchbackMarketId&&!candidateOnly)
    assert.ok(approvedSwitchbackMarketRows.has(entry),'Switchback requires the typed exact two-site Mountain Town four-vendor owner writer');
  for(const entry of entries)if(entry.canonicalId===forestTownBathId&&!candidateOnly)
    assert.ok(approvedForestTownBathRows.has(entry),'Elderwillow requires typed exact two-site Forest Town bath owner writer');
  for(const entry of entries)if(reviewedSeedSortingIds.has(entry.canonicalId)&&!candidateOnly)
    assert.ok(approvedSeedSortingRows.has(entry),'Registered seed sorter requires two actual workdays and complete exterior review');
  for(const entry of entries)if(entry.canonicalId===mosswhorlId&&!candidateOnly)
    assert.ok(approvedMosswhorlRows.has(entry),'Mosswhorl requires typed actual two-site seed sorting and exterior review');
  for(const entry of entries)if(entry.canonicalId===glimmerrootId&&!candidateOnly)
    assert.ok(approvedGlimmerrootRows.has(entry),'Glimmerroot requires typed actual two-site inventory inspection and exterior review');
  for(const entry of entries)if(entry.canonicalId===reviewedScout302Id&&entry.sourceVersion==='f83346395fb713b982ff837c8762edd1c74194409a9fa71435ac52ca5392fa8f'&&!candidateOnly)
    assert.ok(approvedScout302Rows.has(entry),'Scout302 needs exact two-world typed actual current-role and warm/cold exterior proof');
  for(const entry of entries)if(entry.canonicalId===reviewedScout303Id&&entry.sourceVersion==='af1efa89eb42561ddd217356e8c938e79692f94349e9db6d60e47c25126aa7dd'&&!candidateOnly)
    assert.ok(approvedScout303Rows.has(entry),'Scout303 needs exact two-world typed actual current-role and warm/cold exterior proof');
  for(const entry of entries)if(entry.canonicalId===reviewedScout305Id&&entry.sourceVersion==='40ff724a5636f1b6aa5d192776634124adaa96172b64c1c300c9246341e90397'&&!candidateOnly)
    assert.ok(approvedScout305Rows.has(entry),'Scout305 needs exact two-world typed actual current-role and warm/cold exterior proof');
  for(const entry of entries)if(entry.canonicalId===reviewedScout312Id&&entry.sourceVersion==='e4f59e42fa098bc352da5064d66ead96bcc2464fd6f28a0b62d9c27b694dc7d2'&&!candidateOnly)
    assert.ok(approvedScout312Rows.has(entry),'Scout312 needs exact two-world typed actual current-role and warm/cold exterior proof');
  for(const entry of entries)if(entry.canonicalId===reviewedScout307Id&&entry.sourceVersion==='1a7e7acc153f982fdeaeb57ac4385e1664015290771495af5db2aea618e60d71'&&!candidateOnly)
    assert.ok(approvedScout307Rows.has(entry),'Scout307 needs exact two-world typed actual current-role and warm/cold exterior proof');
  for(const entry of entries)if(entry.canonicalId===reviewedMountainCarpenterId&&entry.sourceVersion==='5c5d374b848849b78ff21c112bbd739ebfd949df57b93131e45d4465da9c383d'&&!candidateOnly)
    assert.ok(approvedMountainCarpenterRows.has(entry),'Mountain carpenter needs exact two-site actual typed role and both warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedTemperateCarpenter2Id&&entry.sourceVersion==='4bffebab6a655fbd537f8d1de0180a2b48f4d7398be17df448fc2ccf48b20e88'&&!candidateOnly)
    assert.ok(approvedTemperateCarpenter2Rows.has(entry),'Temperate carpenter 2 needs exact two-site actual typed role and both warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedForestCarpenterId&&entry.sourceVersion==='37b141a32794e3e0e51195ba804f31fc94144146d350800188db92d020cfe4c5'&&!candidateOnly)
    assert.ok(approvedForestCarpenterRows.has(entry),'Forest carpenter needs exact two-site actual typed role and both warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedTemperateStonemasonId&&entry.sourceVersion==='343dca485c8474f251668ca7fdf676f8522c7538f0472073fb5807483ea29598'&&!candidateOnly)
    assert.ok(approvedTemperateStonemasonRows.has(entry),'Temperate stonemason needs exact two-site actual typed role and both warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedTemperateMediumStonemasonId&&entry.sourceVersion==='f800c04400e30dfa0dc05a8fd8a086a63d014767998d2e349e73a9f9292c28ad'&&!candidateOnly)assert.ok(approvedTemperateMediumStonemasonRows.has(entry),'Temperate medium1 stonemason needs exact two-site actual typed role and warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedDesertMediumStonemasonId&&entry.sourceVersion==='969b037d3461e2ff77daeaa748afef8acfc8b5c48dff529707b9a3e96972aa02'&&!candidateOnly)assert.ok(approvedDesertMediumStonemasonRows.has(entry),'Desert medium1 stonemason needs exact two-site actual typed role and warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedDesertLargeStonemasonId&&entry.sourceVersion==='5f9a671e9209e2701faa41bcc6a8a7f7c6bb65ccbd900c34c6a23ac8ca64425a'&&!candidateOnly)assert.ok(approvedDesertLargeStonemasonRows.has(entry),'Desert large1 stonemason needs exact two-site actual typed role and warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedSnowLargeStonemasonId&&entry.sourceVersion==='be588d6e733301204942767d7b404c141309ea189dd05efe36934dba25d949c3'&&!candidateOnly)assert.ok(approvedSnowLargeStonemasonRows.has(entry),'Snow large1 stonemason needs exact two-site actual typed role and warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedSnowCarpenterSmall04Id&&entry.sourceVersion==='543f3c64ed451b2743b75e001d4029558a6110e77f960b4ba846a82bcb969acc'&&!candidateOnly)assert.ok(approvedSnowCarpenterSmall04Rows.has(entry),'Snow small4 carpenter needs exact two-site actual typed role and warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedForestCarpenterMedium02Id&&entry.sourceVersion==='6a18da11b94db9fe594f4ba8ee56322d99b6770c386761dd847da8de8df0fc83'&&!candidateOnly)assert.ok(approvedForestCarpenterMedium02Rows.has(entry),'Forest medium2 carpenter needs exact two-site actual typed role and warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedMountainMedium1MiningId&&entry.sourceVersion==='c096f9c8f6a25831f7bd11294c2ec9fc1c81d2ff80cb97cc2ca44b5d7c1ce18c'&&!candidateOnly)assert.ok(approvedMountainMedium1MiningRows.has(entry),'Mountain medium1 mining-workshop needs exact two-site actual typed role and warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedDesertSmall1MiningId&&entry.sourceVersion===reviewedDesertSmall1MiningVersion&&!candidateOnly)assert.ok(approvedDesertSmall1MiningRows.has(entry),'Desert Small1 mining-workshop requires exact paired current paid role, strict warm/cold source and health evidence');
  for(const entry of entries)if(entry.canonicalId===reviewedForestSmall1MasonId&&entry.sourceVersion===reviewedForestSmall1MasonVersion&&!candidateOnly)assert.ok(approvedForestSmall1MasonRows.has(entry),'Forest Small1 stonemason requires exact paired current paid role, strict warm/cold source and health evidence');
  for(const entry of entries)if(entry.canonicalId===reviewedMoonthreadPracticalId&&entry.sourceVersion===reviewedMoonthreadPracticalVersion&&!candidateOnly)assert.ok(approvedMoonthreadPracticalRows.has(entry),'Exact Moonthread requires two actual current paid finite-tailor and practical direct Root visual/Save/cold checks');
  for(const entry of entries)if(entry.canonicalId===reviewedTemperateLarge1CarpenterPracticalId&&entry.sourceVersion===reviewedTemperateLarge1CarpenterPracticalVersion&&!candidateOnly)assert.ok(approvedTemperateLarge1CarpenterPracticalRows.has(entry),'Exact Temperate Large1 Carpenter requires two actual current paid practical source, direct Root visual and warm/cold Save/health receipts');
  for(const entry of entries)if(entry.canonicalId===reviewedSnowSmall4MasonPracticalId&&entry.sourceVersion===reviewedSnowSmall4MasonPracticalVersion&&!candidateOnly)assert.ok(approvedSnowSmall4MasonPracticalRows.has(entry),'Exact Snow Small04 Stonemason requires two actual current paid practical source, direct Root visual and warm/cold Save/health receipts');
  for(const entry of entries)if(entry.canonicalId===reviewedSnowMedium1MasonPracticalId&&entry.sourceVersion===reviewedSnowMedium1MasonPracticalVersion&&!candidateOnly)assert.ok(approvedSnowMedium1MasonPracticalRows.has(entry),'Exact Snow Medium01 Stonemason requires two actual current paid practical source, direct Root visual and warm/cold Save/health receipts');
  for(const entry of entries)if(entry.canonicalId===reviewedForestMedium1PracticalId&&entry.sourceVersion===reviewedForestMedium1PracticalVersion&&!candidateOnly)assert.ok(approvedForestMedium1PracticalRows.has(entry),'Exact Forest Medium1 requires two actual current paid practical source, direct Root visual and warm/cold Save/health receipts');
  for(const entry of entries)if(entry.canonicalId===reviewedLucentOrePracticalId&&entry.sourceVersion===reviewedLucentOrePracticalVersion&&!candidateOnly)assert.ok(approvedLucentOrePracticalRows.has(entry),'Exact Lucent Ore corrected bearing successor requires two actual current paid practical source, direct Root visual and warm/cold Save/health receipts');
  for(const entry of entries)if(entry.canonicalId===reviewedMountainSmall1PracticalId&&entry.sourceVersion===reviewedMountainSmall1PracticalVersion&&!candidateOnly)assert.ok(approvedMountainSmall1PracticalRows.has(entry),'Exact Mountain Small01 corrected bearing successor requires two actual current paid practical source, direct Root visual and warm/cold Save/health receipts');
  for(const entry of entries)if(entry.canonicalId===reviewedWinterCarpenterPracticalId&&entry.sourceVersion===reviewedWinterCarpenterPracticalVersion&&!candidateOnly)assert.ok(approvedWinterCarpenterPracticalRows.has(entry),'Exact Winter Lumber Complex carpenter successor requires two actual current paid practical source, direct Root visual and warm/cold Save/health receipts');
  for(const entry of entries)if(entry.canonicalId===reviewedDesertMedium4MasonPracticalId&&entry.sourceVersion===reviewedDesertMedium4MasonPracticalVersion&&!candidateOnly)assert.ok(approvedDesertMedium4MasonPracticalRows.has(entry),'Exact Desert Medium04 stonemason successor requires two actual current paid practical source, direct Root visual and warm/cold Save/health receipts');
  for(const entry of entries)if(entry.canonicalId===reviewedDesertLarge1PracticalId&&entry.sourceVersion===reviewedDesertLarge1PracticalVersion&&!candidateOnly)assert.ok(approvedDesertLarge1PracticalRows.has(entry),'Exact Desert Large1 requires both independent current practical installed roles, source geometry and warm/cold complete drawn-owner coverage and Root direct review');
  for(const entry of entries)if(entry.canonicalId===reviewedTemperateLarge1MiningId&&entry.sourceVersion==='9b0c08407e553c272e68ca0ba974d6089b0227e3e93af5377631b1acac1609f1'&&!candidateOnly)assert.ok(approvedTemperateLarge1MiningRows.has(entry),'Temperate large1 mining-workshop needs exact two-site actual typed role and warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedTemperateMedium2MasonId&&entry.sourceVersion==='95cf7f7ab2e8d8c0d116deb5cb4471397268a3e9a6b43f2b0f14317e248a8b62'&&!candidateOnly)assert.ok(approvedTemperateMedium2MasonRows.has(entry),'Temperate medium2 stonemason needs exact two-site actual typed role and warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedSnowMedium2MasonId&&entry.sourceVersion==='93fd105933a5a94a098c252601ef4b912539a0add8c194f32e2c28ba3d236586'&&!candidateOnly)assert.ok(approvedSnowMedium2MasonRows.has(entry),'Snow medium2 stonemason needs exact two-site actual typed role and warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedDesertCarpenterLarge01Id&&entry.sourceVersion==='3f7a84d56fe2d6f1ef0bdae649adf904007a65d9dbd398435b7cf5cd5e69733a'&&!candidateOnly)assert.ok(approvedDesertCarpenterLarge01Rows.has(entry),'Desert large1 carpenter needs exact two-site actual typed role and warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedMountainCarpenterLarge01Id&&entry.sourceVersion==='28d3797cdf4545981cd815dde2583183a7d8b6ec443c033940ba657a24652d9b'&&!candidateOnly)assert.ok(approvedMountainCarpenterLarge01Rows.has(entry),'Mountain large1 carpenter needs exact two-site actual typed role and warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedMountainStonemasonId&&entry.sourceVersion==='82c94e8920d79b3bc24f50179aa61350314539186454fb0f3849428a8b3d0679'&&!candidateOnly) assert.ok(approvedMountainStonemasonRows.has(entry),'Mountain stonemason needs exact two actual direct-reviewed sites');
  for(const entry of entries)if(entry.canonicalId===reviewedDesertStonemasonId&&entry.sourceVersion==='2fe3af5f4d9e7f7e73a26f2070442ef52bc2ab2da0f2a756a5baafb190dab839'&&!candidateOnly) assert.ok(approvedDesertStonemasonRows.has(entry),'Desert stonemason needs exact two actual direct-reviewed sites');
  for(const entry of entries)if(entry.canonicalId===reviewedSnowStonemasonId&&entry.sourceVersion==='86cab3de4becfb1fedab41d0fcb37c8603ddfe82ad19f8df205f664135420fe6'&&!candidateOnly)
    assert.ok(approvedSnowStonemasonRows.has(entry),'Snow stonemason needs exact two-site actual typed role and both warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===reviewedTemperateCarpenterId&&entry.sourceVersion==='ae8186ffbac8ca4a0e4f80fd2420af93b81bd8d362f97eb37a4e1cde1234a296'&&!candidateOnly)
    assert.ok(approvedTemperateCarpenterRows.has(entry),'Temperate carpenter needs exact two-site actual typed role and both warm/cold visual review');
  for(const entry of entries)if(entry.canonicalId===pinewickGlazesteadId&&!candidateOnly)
    assert.ok(approvedPinewickGlazesteadRows.has(entry),'Pinewick/Glazestead requires exact typed two-site carpenter paid role and retained exterior review');
  for(const entry of entries)if(entry.canonicalId===winterbrookHoarhollowId&&!candidateOnly)
    assert.ok(approvedWinterbrookHoarhollowRows.has(entry),'Winterbrook/Hoarhollow requires exact typed two-site mining paid role and retained exterior review');
  for(const entry of entries)if(entry.canonicalId===fernharvestId&&!candidateOnly)
    assert.ok(approvedFernharvestRows.has(entry),'Fernharvest requires exact typed split-cold and two complete whole-source visual owner writer');
  for(const entry of entries)if(entry.canonicalId===forestFiberBarnId&&!candidateOnly)
    assert.ok(approvedForestFiberBarnRows.has(entry),'Briarhall requires the typed two-site Forest Town barn owner writer');
  for(const entry of entries)if((entry.canonicalId===forestLumberyardId||entry.role==='lumber-worker')&&!candidateOnly)
    assert.ok(approvedForestLumberyardRows.has(entry)||approvedVillageLumberyardRows.has(entry),'Lumberyard requires the typed two-site paid worker owner writer');
  for (const entry of entries) if (Object.hasOwn(entry, 'alphaSingleSitePolicySha256'))
    assert.ok(approvedAlphaRows.has(entry) && approvedAlphaRows.get(entry) === entry.alphaSingleSitePolicySha256 && !candidateOnly && !candidateReceiving,
      'Alpha single-site shortcut requires the typed owner writer');
  for(const entry of entries)if(entry.residentCapacity!==undefined)assert.equal(approvedResidenceRows.get(entry),entry.residentCapacity,'Residential capacity requires the typed owner writer');
  for(const entry of entries)if(entry.role==='lighthouse-signal'&&!candidateOnly)
    assert.ok(approvedLighthouseRows.has(entry),'Lighthouse roles require the typed owner writer');
  for(const entry of entries)if(entry.canonicalId===sandhemId&&!candidateOnly)
    assert.ok(approvedSandhemRows.has(entry),'Sandhem requires the typed staffed City owner writer');
  for(const entry of entries)if(entry.canonicalId===snowCivicHallId&&!candidateOnly)
    assert.ok(approvedSnowCivicHallRows.has(entry),'Snow Civic Hall requires the typed two-site clerk owner writer');
  for(const entry of entries)if(entry.canonicalId===snowLibraryId&&!candidateOnly)
    assert.ok(approvedSnowLibraryRows.has(entry),'Snow Library requires the typed two-site librarian owner writer');
  for(const entry of entries)if(entry.canonicalId===snowForgeId&&!candidateOnly)
    assert.ok(approvedSnowForgeRows.has(entry),'Snow Forge requires the typed two-site worker and stock owner writer');
  for(const entry of entries)if(entry.canonicalId===snowSmallForgeId&&!candidateOnly)
    assert.ok(approvedSnowSmallForgeRows.has(entry),'Snow Small Forge requires genuine typed two-site workday and stock owner review');
  for(const entry of entries)if(registeredMountainForgeIds.has(entry.canonicalId)&&!candidateOnly)
    assert.ok(approvedRegisteredMountainForgeRows.has(entry),'Registered Mountain Forge requires genuine typed two-site workday and stock owner review');
  for(const entry of entries)if(registeredFamilyForgeIds.has(entry.canonicalId)&&!candidateOnly)
    assert.ok(approvedFamilyForgeRows.has(entry),'Family Forge requires genuine typed two-site workday and stock owner review');
  for(const entry of entries)if(entry.canonicalId===temperateSmallForgeId&&!candidateOnly)
    assert.ok(approvedTemperateSmallForgeRows.has(entry),'Temperate Small Forge requires genuine typed two-site workday and stock owner review');
  for(const entry of entries)if(reviewedMediumBarracksIds.has(entry.canonicalId)&&!candidateOnly)
    assert.ok(approvedMediumBarracksRows.has(entry),'Medium barracks requires the typed exact two-site guard owner writer');
  for(const entry of entries)if(entry.canonicalId===barracksId&&!candidateOnly)
    assert.ok(approvedBarracksRows.has(entry),'Barracks requires the typed exact two-site guard owner writer');
  for(const entry of entries)if(entry.canonicalId===redDuneId&&!candidateOnly) assert(approvedRedDuneRows.has(entry),'Red Dune requires exact typed two-site guard and restored brick proof');
  for(const entry of entries)if(entry.canonicalId===suncutId&&!candidateOnly)
    assert(approvedSuncutRows.has(entry),'Suncut requires typed exact two-site guard and brick facade proof');
  for(const entry of entries)if(entry.role==='gatehouse-guard'&&!candidateOnly)
    assert.ok(approvedTemperateGatehouseRows.has(entry),'Original Gatehouse requires the typed two-site guard and gate owner writer');
  for(const entry of entries)if(entry.canonicalId==='r1:stable:enchanted-forest:small:001'&&!candidateOnly)assert(verifiedStableRows.has(entry),'Mossbridge requires exact typed two-site animal evidence');
  for(const entry of entries)if(entry.canonicalId==='r1:stable:snow:medium:002'&&!candidateOnly)assert(verifiedStableRows.has(entry),'Icepath requires exact typed two-site animal evidence');
  for(const entry of entries)if(entry.canonicalId===rootlanternId&&!candidateOnly)assert(verifiedStableRows.has(entry),'Rootlantern requires exact typed two-site animal evidence');
  for(const entry of entries)if(entry.canonicalId===hoarcurveId&&!candidateOnly)assert(approvedHoarcurveRows.has(entry),'Hoarcurve requires exact typed two-site animal evidence');
  for(const entry of entries)if(entry.canonicalId===brambleclaspId&&!candidateOnly)assert(approvedBrambleclaspRows.has(entry),'Brambleclasp requires exact typed two-site animal evidence');
  for(const entry of entries)if(registeredStableIds.has(entry.canonicalId)&&!candidateOnly)assert(approvedRegisteredStableRows.has(entry),'Registered stable requires exact two-site owned animal evidence');
  for(const entry of entries)if(entry.canonicalId===duneshadeFourBayId&&!candidateOnly)assert(approvedDuneshadeFourBayRows.has(entry),'Duneshade requires exact typed two-site animal evidence');
  for(const entry of entries)if(entry.canonicalId===ochreshadeId&&!candidateOnly)assert(approvedOchreshadeRows.has(entry),'Ochreshade requires exact typed two-site folding livestock evidence');
  for(const entry of entries)if(entry.canonicalId===sandwayId&&!candidateOnly)assert(verifiedStableRows.has(entry),'Sandway requires exact two-site controlled animal evidence');
  for(const entry of entries)if(entry.role==='watchtower-lookout'&&!candidateOnly) assert(approvedWatchtowerLookoutRows.has(entry),'Watchtower requires exact typed two-site lookout evidence');
  const before = packet.admissions.length;
  const pending = candidateOnly || Boolean(candidateReceiving);
  if (pending) assert.ok(entries.every(entry => entry.originalVisual), 'A receiving candidate requires its own visual receipt');
  else entries.forEach(requireNewAlphaBuilding);
  const parityPlans=pending?[]:entries.flatMap(e=>passiveReceivingPlans.has(e)?[passiveReceivingPlans.get(e)]:[]);
  const receivingGate=parityPlans.length?await import('./passive-production-receiving-parity.mjs'):null;
  const decisions = entries.map(row=>{const {placement,...entry}=row,proof=passiveReceivingPlans.get(row);return {...entry,placementContractSha256:sha(JSON.stringify(placement)),...(receivingGate&&proof&&{productionReceivingParity:receivingGate.receivingExpectation(row,proof.mounted)})};});
  const decision = JSON.stringify({ schema: 'mythwrought.original-service-production.v1', builderHead, builderTree,
    priorProductionVersions: before, ...(pending ? { status: 'pending-canonical-review', candidateVersions: decisions.length } :
      { newlyAdmitted: decisions.length }), entries: decisions }, null, 2) + '\n';
  const decisionSha256 = sha(decision);
  const index = JSON.stringify(catalog);
  packet.indexSha256 = sha(index);
  for (const entry of entries) {
    packet.admissions.push({ canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion,
      settlements: entry.classes, placement: entry.placement, ...(entry.residentCapacity!==undefined&&{residentCapacity:entry.residentCapacity}), receipts: originalServiceReceiptReferences(entry, decisionSha256),
      ...(approvedLighthouseRows.has(entry)&&{lighthouseSignalRole:approvedLighthouseRows.get(entry)}) });
  }
  const approvals = JSON.stringify(packet);
  const pins = { expectedBuilderHead: builderHead, expectedIndexBytes: Buffer.byteLength(index), expectedIndexSha256: sha(index),
    expectedApprovalBytes: Buffer.byteLength(approvals), expectedApprovalSha256: sha(approvals), geometry };
  let geometryReads = 0;
  const candidateGeometry = new Map(), candidateVersions = new Set(entries.map(entry=>entry.sourceVersion));
  const reopened = await openProductionBoundedSettlementCatalog('http://localhost/original-services/', { ...pins, createBuildingCatalog,
    fetchGeometry(url) {
      const name = url.pathname.split('/').at(-1);
      if (name === 'catalog.json') return new Response(index);
      if (name === 'production-approvals.json') return new Response(approvals);
      const version = name.slice(0, -5);
      assert(candidateVersions.has(version),'Unexpected non-candidate geometry read');
      // Placement and receiving parity independently consume the same immutable
      // candidate bytes. Count and fetch each exact payload once, not each reader.
      if (!candidateGeometry.has(version)) {
        candidateGeometry.set(version,payloads.get(version)); geometryReads++;
      }
      return new Response(candidateGeometry.get(version));
    },
  });
  assert.equal(reopened.qualifiedVersions, before + entries.length);
  assert.equal(reopened.catalog.query({}).length, 3030);
  assert.equal(geometryReads, 0);
  for (const { canonicalId, classes } of entries) {
    const { size } = reopened.catalog.get(canonicalId);
    assert.ok(classes.length && classes.every(classification => isSettlementSizeEligible(classification, size)),
      'Original building size has no selection weight for a requested production class: ' + canonicalId);
  }
  for (const entry of entries) assert.ok(await reopened.catalog.inspectPlacementSource(entry.canonicalId, entry.sourceVersion));
  let receivingParity;
  if(!pending){
    const {requiresPassiveReceivingParity,stagePassiveReceivingParity}=await import('./passive-production-receiving-parity.mjs');
    for(const entry of entries)if(requiresPassiveReceivingParity(entry))assert(passiveReceivingPlans.has(entry),'New passive lighthouse requires authenticated frozen production receiving parity');
    if(parityPlans.length)receivingParity=await stagePassiveReceivingParity({catalog:reopened.catalog,plans:parityPlans});
  }
  assert.equal(geometryReads, entries.length);
  if(receivingParity)assert.deepEqual(receivingParity.verified,decisions.flatMap(d=>d.productionReceivingParity?[d.productionReceivingParity]:[]),'Staged receiving parity differs from bound decision');
  for (const entry of entries) handbackGuards.get(entry)?.();
  const stableFixtures=entries.filter(e=>verifiedStableRows.has(e)).map(e=>[e.canonicalId,verifiedStableRows.get(e)]);
  let outputFixtures=candidateReceiving??receivingParity?.fixtures;
  if(stableFixtures.length){
    const {fixtureOverlays}=await import('../../assets/civilization/ordinary-desert-production/service-receiving.mjs');
    outputFixtures={...fixtureOverlays,...outputFixtures};
    for(const [id,fixture] of stableFixtures){assert(!Object.hasOwn(outputFixtures,id));outputFixtures[id]=fixture;}
  }
  await mkdir(output);
  const transferred = [...payloads].filter(([version]) => geometry[version] === 'ordinary-desert-production/services');
  if (transferred.length) {
    const target = resolve(output, 'services');
    await mkdir(target);
    await Promise.all(transferred.map(([version, payload]) =>
      writeFile(resolve(target, version + '.json.gz'), gzipSync(payload), { flag: 'wx' })));
  }
  await Promise.all([writeFile(resolve(output, 'catalog.json.gz'), gzipSync(index)),
    writeFile(resolve(output, 'production-approvals.json.gz'), gzipSync(approvals)),
    writeFile(resolve(output, 'catalog-pins.mjs'), 'export const pins = ' + JSON.stringify(pins, null, 2) + ';\n'),
    writeFile(resolve(output, 'decision.json'), decision),
    ...(outputFixtures&&(stableFixtures.length||candidateReceiving||receivingParity?.changed.length) ? [writeFile(resolve(output, 'service-receiving.mjs'),
      'export const fixtureOverlays = ' + JSON.stringify(outputFixtures, null, 2) + ';\n')] : [])]);
  const counts = pending ? { candidateVersions: entries.length } :
    { newlyAdmitted: entries.length, qualifiedVersions: reopened.qualifiedVersions };
  return { ...counts, geometryReads, decisionSha256, ...(receivingParity&&{productionReceivingParity:receivingParity.verified,receivingFixtureChanges:receivingParity.changed}) };
}

/** Only the receiving owner calls this after reviewing typed, independently pinned evidence. */
const approvedLighthouseRows=new WeakMap();
const approvedSandhemRows=new WeakMap();
const approvedTemperateGatehouseRows=new WeakSet();
const temperateGatehouseId='r3:gatehouse:temperate:small:1';
const approvedSnowLibraryRows=new WeakSet();
const approvedHearthReligionRows=new WeakSet();
const approvedSunveilReligionRows=new WeakSet();
const approvedSnowForgeRows=new WeakSet();
const snowForgeId='r3:blacksmith:snow:medium:1';
const temperateSmallForgeId='r3:blacksmith:temperate:small:1',approvedTemperateSmallForgeRows=new WeakSet();
const snowSmallForgeId='r3:blacksmith:snow:small:1',approvedSnowSmallForgeRows=new WeakSet();
import {familyForgeCandidates} from '../../src/civilization/original-blacksmith-family-candidates.mjs';
const registeredFamilyForgeIds=new Set(familyForgeCandidates.map(r=>r.canonicalId)),approvedFamilyForgeRows=new WeakSet();
const registeredMountainForgeIds=new Set(['r3:blacksmith:mountain:small:1','r3:blacksmith:mountain:medium:1']),approvedRegisteredMountainForgeRows=new WeakSet();
const snowLibraryId='r4:library:snow:medium:01';
const approvedSnowCivicHallRows=new WeakSet();
const approvedBarracksRows=new WeakSet();
const reviewedMediumBarracksIds=new Set(['r3:barracks:snow:medium:2','r3:barracks:desert:medium:1','r3:barracks:snow:medium:1','r3:barracks:temperate:medium:2','r3:barracks:enchanted-forest:medium:2']);
const approvedMediumBarracksRows=new WeakSet();
const barracksId='r3:barracks:temperate:small:1';
const redDuneId='r3:barracks:desert:small:1',approvedRedDuneRows=new WeakSet();
const suncutId='r3:barracks:desert:small:2',approvedSuncutRows=new WeakSet();
const snowCivicHallId='r4:civic-hall:snow:medium:01';
const sandhemId='r2:tailor:desert:large:03';
export async function writeQualifiedOriginalServiceProduction({ expectedApprovalSha256, reviewedEntries, reportVerification=false, ...ports }) {
  const started=performance.now(),timings={},roleEvidence=[],counts={writerSourceBinds:0,verifiedRoleEntries:0};
  const elapsed=at=>Math.round(performance.now()-at);
  const recordRole=(row,pins)=>{
    assert(Array.isArray(pins)&&pins.length>0&&pins.every(pin=>/^[a-f0-9]{64}$/.test(pin)),'Malformed verifier evidence pins');
    row.staffedJobEvidenceSha256=pins;
    if(reportVerification)roleEvidence.push({canonicalId:row.canonicalId,sourceVersion:row.sourceVersion,role:row.role,pins:[...pins]});
    counts.verifiedRoleEntries++;
  };
  assert.equal(sha(JSON.stringify(ports.packet)), expectedApprovalSha256, 'Production baseline changed before owner intake');
  const current = new Map(ports.packet.admissions.map(entry => [entry.canonicalId, entry]));
  assert.equal(current.size, ports.packet.admissions.length, 'Existing catalog contains duplicate identities');
  const entries = [];
  const seen = new Set();
  let pending,highcragTransfer,glimmerhookTransfer;
  if (ports.pendingBuilder !== undefined) {
    const { bindPendingWriterSources } = await import('./prestige-qualification-flow.mjs');
    const bindStarted=performance.now();
    counts.writerSourceBinds++;
    pending = await bindPendingWriterSources({ root: ports.root ?? process.cwd(), builder: ports.pendingBuilder, geometryDirectory: ports.geometryDirectory,
      entries: reviewedEntries.map(review => review.entry) });
    assert.equal(expectedApprovalSha256, pending.approvalsSha256, 'Pending source catalog baseline changed');
    assert.deepEqual([ports.builderHead, ports.builderTree], [pending.builderHead, pending.builderTree]);
    timings.writerSourceBindMs=elapsed(bindStarted);
  }
  const checksStarted=performance.now();
  let shopPins;
  if(ports.shopCohortReservation!==undefined || reviewedEntries.some(r=>r.shopCohortProofs!==undefined ||
      ['baker','butcher','blacksmith'].includes(r.entry.role) && r.sites?.some(s=>s.scope?.cohortOwnerPairSha256!==undefined))){
    const {verifyReviewedShopCohort}=await import('./reviewed-shop-cohort-writer.mjs');
    // Keep the original opened receipt identities and bind the subsequent write
    // to the same entries and pin sets checked before asynchronous artifact reads.
    reviewedEntries=reviewedEntries.map((r,i)=>({...r,entry:structuredClone({...r.entry,...pending?.bound[i]}),
      sites:[...r.sites],expectedScopes:structuredClone(r.expectedScopes),shopCohortProofs:structuredClone(r.shopCohortProofs),
      reviewedGeneralStoreArtifacts:structuredClone(r.reviewedGeneralStoreArtifacts),
      reviewedFamilyForgeArtifacts:structuredClone(r.reviewedFamilyForgeArtifacts),
      reviewedVillageBakeryArtifacts:structuredClone(r.reviewedVillageBakeryArtifacts)}));
    shopPins=await verifyReviewedShopCohort({reviews:reviewedEntries,current,reservation:structuredClone(ports.shopCohortReservation),
      forestVisualReviews:structuredClone(ports.forestVisualReviews)});
  }
  for (const [index, review] of reviewedEntries.entries()) {
    const { prefab, sites, expectedScopes, alphaSingleSitePolicy, reviewedBoulderfallCrossBuild } = review;
    const entry = pending ? { ...review.entry, ...pending.bound[index] } : review.entry;
    assert.ok(!seen.has(entry.canonicalId), 'Duplicate reviewed original: ' + entry.canonicalId);
    seen.add(entry.canonicalId);
    const result = assessOriginalProductionIntake({ entry, prefab, sites, expectedScopes, alphaSingleSitePolicy, reviewedBoulderfallCrossBuild, existing: current.get(entry.canonicalId) });
    if (result.state === 'existing') continue;
    assert.equal(result.state, 'ready-for-owner-write', JSON.stringify(result));
    assert.ok(!Object.hasOwn(entry, 'alphaSingleSitePolicySha256'), 'Candidate entry cannot supply an Alpha policy decision');
    assert(!Object.hasOwn(entry,'residentCapacity'),'Caller cannot supply residential capacity');
    assert(!Object.hasOwn(entry,'staffedJobEvidenceSha256'),'Caller cannot supply verified role evidence');
    const row = { ...entry, ...result.writerEvidence, prefabQualificationReceiptSha256: result.prefabReceiptSha256,
      siteQualificationReceiptsSha256: result.siteReceiptSha256, ...(result.reviewedCrossBuildSha256&&{reviewedCrossBuildSha256:result.reviewedCrossBuildSha256}) };
    const materialCohortSites=sites.filter(site=>site.scope.cohortOwnerPairSha256!==undefined);
    if(materialCohortSites.length && !shopPins){
      const {verifyReviewedMaterialCohort}=await import('./reviewed-material-cohort.mjs');
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2);
      const pins=await verifyReviewedMaterialCohort({entry,sites,proofs:review.materialCohortProofs,readArtifact:review.readMaterialCohortArtifact});
      const {verifyReviewedMaterialHistoricalPartners}=await import('./reviewed-material-historical-partner.mjs');
      const historical=await verifyReviewedMaterialHistoricalPartners({entry,sites,proofs:review.materialHistoricalPartnerProofs,readArtifact:review.readMaterialCohortArtifact});
      recordRole(row,[...new Set([...pins,...historical])]);
    }
    if(entry.role==='lighthouse-signal'){
      assert(/^r1:lighthouse:[a-z-]+:(small|medium|large):\d+$/.test(entry.canonicalId));
      assert.equal(result.siteReceiptSha256.length,2);
      assert(row.classes.includes('village')&&!result.alphaSingleSitePolicySha256);
      approvedLighthouseRows.set(row,{role:entry.role,canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,
        prefabReceiptSha256:result.prefabReceiptSha256,siteReceiptSha256:result.siteReceiptSha256});
    }
    if (result.alphaSingleSitePolicySha256) {
      row.alphaSingleSitePolicySha256 = result.alphaSingleSitePolicySha256;
      approvedAlphaRows.set(row, result.alphaSingleSitePolicySha256);
    }
    const prestige = sites.filter(site => site.scope.placementAuthority === 'prestige');
    if(entry.canonicalId===sandwayId){
      const {verifyReviewedSandway}=await import('./reviewed-sandway-stable.mjs');
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&prestige.length===2);
      const verified=await verifyReviewedSandway({entry,prefab,sites,builder:ports.pendingBuilder,readArtifact:review.readStableArtifact,approvalSha256:expectedApprovalSha256});
      verifiedStableRows.set(row,verified.fixture);row.stableEvidenceSha256=verified.pins;handbackGuards.set(row,verified.guard);
    }else if(entry.canonicalId==='r1:lighthouse:desert:small:001'&&entry.sourceVersion==='e6a6c7352ab3ed5a0b696c709d25b415e5574449e5631e11dab664a39b2efbdc'){
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&prestige.length===2);
      const {verifyReviewedDunespire}=await import('./reviewed-dunespire-two-site.mjs');
      const verified=await verifyReviewedDunespire({entry,prefab,sites,proof:review.dunespireProof,readArtifact:review.readDunespireArtifact,root:review.dunespireRoot,builder:review.dunespireBuilder,expectedApprovalSha256});
      approvedDunespireRows.add(row);handbackGuards.set(row,verified.guard);passiveReceivingPlans.set(row,{entry:row,sites,mounted:verified.mounted});recordRole(row,verified.pins);
    }else if (prestige.length && (await import('./reviewed-arrival-threshing-grain-job.mjs')).arrivalThreshingGrainFor(entry)) {
      const {verifyGrainCandidateHandback}=await import('./reviewed-grain-candidate-handback.mjs');
      const verified=await verifyGrainCandidateHandback({entry,prefab,sites,readArtifact:review.readStaffedArtifact,approvalSha256:expectedApprovalSha256});
      handbackGuards.set(row,verified.guard);
    }else if (prestige.length) {
      const { guard } = requirePrestigeHandback({ sites: prestige, prefab, approvals: expectedApprovalSha256,
        siteReviews: ports.siteReviews, verifySite: ports.verifySite });
      handbackGuards.set(row, guard);
    }
    if(entry.canonicalId==='r2:temple:temperate:small:01'){
      const {validateHearthExactWriter}=await import('./reviewed-hearth-sanctuary.mjs');
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2);
      await validateHearthExactWriter({entry,sites,prefab,readArtifact:review.readHearthArtifact,builder:review.hearthBuilder});
      approvedHearthReligionRows.add(row);
    }
    if(entry.canonicalId==='r2:temple:desert:small:01'){
      const {validateSunveilExactWriter}=await import('./reviewed-sunveil-sanctuary.mjs');
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2);
      await validateSunveilExactWriter({entry,sites,prefab,readArtifact:review.readSunveilArtifact,builder:review.sunveilBuilder});
      approvedSunveilReligionRows.add(row);
    }
    if(entry.canonicalId===sandhemId){
      const {verifySandhemStaffedTrial}=await import('./reviewed-sandhem-staffed-trial.mjs');
      assert.equal(result.siteReceiptSha256.length,2);
      assert.ok(!result.alphaSingleSitePolicySha256);
      const verified=verifySandhemStaffedTrial({...review.sandhemTrial,entry});
      assert.deepEqual(sites.map(s=>s.scope.site).sort(),verified.map(p=>p.site).sort());
      for(const proof of verified){
        const s=sites.find(x=>x.scope.site===proof.site);
        assert.deepEqual([s.scope.placementAuthority,s.scope.servicePath,s.scope.classification,s.scope.biome,s.scope.turns,
          s.scope.placementSha256,s.scope.pavingSha256,s.evidence.gameplay.artifactSha256,
          s.evidence.settingsSave.artifactSha256,s.evidence.offlineRecovery.artifactSha256],
          ['ordinary','ordinary','city','desert',1,proof.placement,proof.paving,proof.warm,proof.warm,proof.cold]);
      }
      recordRole(row,verified.flatMap(p=>[p.warm,p.cold]));
      approvedSandhemRows.set(row,verified);
    }
    const {villageCivicHallSources,townCivicHallSources}=await import('../../src/civilization/original-civic-hall.mjs');
    if([...villageCivicHallSources,...townCivicHallSources].some(source=>source.canonicalId===entry.canonicalId)){
      const {verifyReviewedVillageCivicClerk}=await import('./reviewed-village-civic-clerk.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=await verifyReviewedVillageCivicClerk({entry,prefab,sites,artifacts:review.villageCivicClerkArtifacts,readArtifact:review.readStaffedArtifact});
      recordRole(row,pins);approvedVillageCivicClerkRows.add(row);
    }
    if(entry.canonicalId.startsWith('r2:bank:')){
      const {isReviewedRegisteredBank,verifyReviewedRegisteredBank}=await import('./reviewed-registered-bank.mjs');
      assert(isReviewedRegisteredBank(entry)&&!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=await verifyReviewedRegisteredBank({entry,prefab,sites,readArtifact:review.readStaffedArtifact,expectedPayloadSha256:pending?.payloadPins?.[index]??entry.sourceVersion});
      recordRole(row,pins);approvedRegisteredBankRows.add(row);
    }
    if(entry.canonicalId==='r4:guildhall:mountain:small:01'){assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);const {verifyFreshMountainGuildhall}=await import('./reviewed-mountain-guildhall.mjs');const pins=await verifyFreshMountainGuildhall({entry,prefab,sites,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedFreshMountainGuildhallRows.add(row);}
    if(entry.canonicalId==='r4:guildhall:enchanted-forest:medium:01'){assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);const {verifyFreshForestGuildhall}=await import('./reviewed-forest-guildhall.mjs');const pins=await verifyFreshForestGuildhall({entry,prefab,sites,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedFreshForestGuildhallRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    const {approvedArmorerRoofSuccessor}=await import('../../src/civilization/armorer-roof-successors.mjs');
    if(approvedArmorerRoofSuccessor(entry.canonicalId)?.sourceVersion===entry.sourceVersion){
      const {verifyReviewedFreshArmorers}=await import('./reviewed-fresh-armorer-two-site.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=await verifyReviewedFreshArmorers({entry,prefab,sites,proofs:review.reviewedFreshArmorerProofs,readArtifact:review.readStaffedArtifact});
      recordRole(row,pins);approvedFreshArmorerRows.add(row);row.functional='sha256:'+pins[0]+'#'+entry.canonicalId;
    }
    if(entry.canonicalId==='r4:embassy:temperate:medium:02'){
      const {verifyReviewedEmbassy}=await import('./reviewed-embassy-clerk.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=await verifyReviewedEmbassy({entry,prefab,sites,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedEmbassyClerkRows.add(row);
    }
    if(entry.canonicalId==='r4:embassy:enchanted-forest:small:01'){
      const {verifyReviewedForestEmbassy}=await import('./reviewed-forest-embassy-clerk.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=await verifyReviewedForestEmbassy({entry,prefab,sites,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedEmbassyClerkRows.add(row);
    }
    const {generalStoreSources}=await import('../../src/civilization/original-general-store.mjs');
    if(generalStoreSources.some(source=>source.canonicalId===entry.canonicalId)){
      const {verifyReviewedGeneralStore}=await import('./reviewed-general-store.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      let pins;if(entry.canonicalId==='r2:pet-shop:desert:small:01'&&entry.sourceVersion==='e007cf1b55aec9d7c36b5e2ccb58c067f544593ea028bde58e62f47b97a14cc0'){assert(!shopPins&&entry.role==='pet-shop'&&sites.length===2);const {verifyDunepipPracticalSite}=await import('./reviewed-dunepip-practical.mjs');const proofs=review.reviewedDunepipPracticalProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactPracticalArchive==='function');const verified=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.expected;assert.deepEqual([e.id,e.version,e.contract,e.site,e.seed,e.seed===354319?e.combinedAuditSha256:e.reportSha256,e.nativeSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);const v=await verifyDunepipPracticalSite(p,review.readExactPracticalArchive);assert(v.verifiedFunctional&&v.actualInstalled&&v.practicalVisualApproved&&v.combinedFunctionalVerified&&!v.admitted&&!v.strictDenseCertified);if(e.seed===483343)assert(v.rawVerified&&v.rawExitCode===0);else assert(e.seed===354319&&!v.rawVerified&&v.rawExitCode===1&&v.supplementActualExitCode===0);verified.push(v);}assert(verified[0].seed!==verified[1].seed);pins=[...new Set(verified.flatMap(v=>v.rolePins))];}else pins=shopPins ? shopPins.get(entry.canonicalId) : await verifyReviewedGeneralStore({entry,prefab,sites,artifacts:review.reviewedGeneralStoreArtifacts,readArtifact:review.readStaffedArtifact});
      recordRole(row,pins);approvedReviewedGeneralStoreRows.add(row);
      if(shopPins&&entry.biome==='enchanted-forest')row.functional='sha256:'+pins[0]+'#'+entry.canonicalId;
    }
    const {villageButchers}=await import('../../src/civilization/original-village-butchers.mjs');
    const {villageBakeries}=await import('../../src/civilization/original-village-bakeries.mjs');
    if(villageBakeries.some(s=>s.canonicalId===entry.canonicalId)){
      const {verifyReviewedVillageBakery}=await import('./reviewed-village-bakery.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=shopPins ? shopPins.get(entry.canonicalId) : await verifyReviewedVillageBakery({entry,prefab,sites,artifacts:review.reviewedVillageBakeryArtifacts,readArtifact:review.readStaffedArtifact});
      recordRole(row,pins);approvedVillageBakeryRows.add(row);
    }
    if(villageButchers.some(s=>s.canonicalId===entry.canonicalId)){
      const {verifyReviewedVillageButcher}=await import('./reviewed-village-butcher.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=await verifyReviewedVillageButcher({entry,prefab,sites,artifacts:review.reviewedVillageButcherArtifacts,readArtifact:review.readStaffedArtifact});
      recordRole(row,pins);approvedVillageButcherRows.add(row);
    }
    const {villageTempleServices}=await import('../../src/civilization/settlement-temple.mjs');
    if(villageTempleServices.some(s=>s.canonicalId===entry.canonicalId)){
      const {verifyReviewedVillageTemple}=await import('./reviewed-village-temple.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=await verifyReviewedVillageTemple({entry,prefab,sites,artifacts:review.reviewedVillageTempleArtifacts,readArtifact:review.readStaffedArtifact});
      recordRole(row,pins);approvedVillageTempleRows.add(row);
    }
    if(entry.canonicalId===snowCivicHallId){
      const {verifyReviewedSnowCivicHall}=await import('./reviewed-snow-civic-hall.mjs');
      assert(!result.alphaSingleSitePolicySha256 && result.siteReceiptSha256.length===2);
      const pins=verifyReviewedSnowCivicHall({entry,sites,readArtifact:review.readSnowCivicHallArtifact});
      recordRole(row,pins.flat());
      approvedSnowCivicHallRows.add(row);
    }
    if(entry.canonicalId===snowLibraryId){
      const {verifyReviewedSnowLibrary}=await import('./reviewed-snow-library-job.mjs');
      assert(!result.alphaSingleSitePolicySha256 && result.siteReceiptSha256.length===2);
      const pins=verifyReviewedSnowLibrary({entry,sites,readArtifact:review.readSnowLibraryArtifact});
      recordRole(row,pins);
      approvedSnowLibraryRows.add(row);
    }
    if(entry.canonicalId===snowForgeId){
      const {verifyReviewedSnowForgeWorker}=await import('./reviewed-snow-forge-successor-receiver.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=verifyReviewedSnowForgeWorker({entry,sites,readArtifact:review.readSnowForgeArtifact,proofs:review.snowForgeProofs});
      recordRole(row,pins);
      row.functional='sha256:'+pins[0]+'#'+entry.canonicalId;
      approvedSnowForgeRows.add(row);
    }
    if(entry.canonicalId===snowSmallForgeId){
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2&&new Set(sites.map(s=>s.scope.seed)).size===2);
      const {verifySnowSmallForgeJob}=await import('./reviewed-snow-small-forge-job.mjs');
      const artifacts=review.snowSmallForgeArtifacts;assert(artifacts?.length===2&&new Set(artifacts.map(a=>a.report)).size===2);
      const pins=sites.flatMap((site,i)=>verifySnowSmallForgeJob({entry,site,artifacts:artifacts[i],readArtifact:review.readStaffedArtifact}));
      recordRole(row,pins);row.functional='sha256:'+artifacts[0].report+'#'+entry.canonicalId;approvedSnowSmallForgeRows.add(row);
    }
    if(registeredMountainForgeIds.has(entry.canonicalId)){
      const {verifyReviewedRegisteredMountainForge}=await import('./reviewed-registered-mountain-forge.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=await verifyReviewedRegisteredMountainForge({entry,prefab,sites,artifacts:review.reviewedRegisteredMountainForgeArtifacts,readArtifact:review.readStaffedArtifact});
      recordRole(row,pins); approvedRegisteredMountainForgeRows.add(row);row.functional='sha256:'+pins[0]+'#'+entry.canonicalId;
    }
    if(registeredFamilyForgeIds.has(entry.canonicalId)){
      const {verifyReviewedFamilyForge}=await import('./reviewed-family-forge.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      let pins;if(entry.canonicalId==='r3:blacksmith:desert:large:3'&&entry.sourceVersion==='968ecc8aea340c5ed65db21437b34b0d2a40b18ade31fae3b7d0b0b0d4182e6d'){assert(!shopPins&&entry.role==='blacksmith'&&entry.placementContractSha256==='a7bedfd66f87fccdd840e30b5b1e4ef98563b0cbae16bdc521ba8a943f749ccc'&&sites.length===2);const {verifyDesertLarge3ForgePracticalSite}=await import('./reviewed-desert-large3-forge-practical-DOT.mjs');const proofs=review.reviewedDesertLarge3ForgePracticalProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactPracticalArchive==='function');const xs=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.expected;assert.deepEqual([e.id,e.version,e.contract,e.site,e.seed,e.reportSha256,e.pairSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);const x=await verifyDesertLarge3ForgePracticalSite(p,review.readExactPracticalArchive);assert(x.verifiedFunctional&&x.actualInstalled&&x.rawVerified&&x.rawExitCode===0&&x.practicalVisualApproved&&!x.admitted&&!x.strictDenseCertified);xs.push(x);}assert(xs[0].seed!==xs[1].seed);pins=[...new Set(xs.flatMap(x=>x.rolePins))];}else pins=shopPins ? shopPins.get(entry.canonicalId) : await verifyReviewedFamilyForge({entry,prefab,sites,artifacts:review.reviewedFamilyForgeArtifacts,readArtifact:review.readStaffedArtifact});
      recordRole(row,pins);approvedFamilyForgeRows.add(row);row.functional='sha256:'+pins[0]+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===temperateSmallForgeId){
      const {verifyReviewedTemperateSmallForge}=await import('./reviewed-temperate-small-forge-job.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=verifyReviewedTemperateSmallForge({entry,sites,artifacts:review.temperateForgeArtifacts,readArtifact:review.readStaffedArtifact,closureSha256:review.temperateForgeClosureSha256});
      recordRole(row,pins);row.functional='sha256:'+review.temperateForgeArtifacts[0].report+'#'+entry.canonicalId;
      approvedTemperateSmallForgeRows.add(row);
    }
    if(reviewedMediumBarracksIds.has(entry.canonicalId)){
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const {verifyReviewedMediumBarracksGuard}=await import('./reviewed-medium-barracks-guard.mjs');
      const pins=entry.canonicalId==='r3:barracks:enchanted-forest:medium:2' ? await (await import('./reviewed-fernwatch-guard.mjs')).verifyReviewedFernwatchGuard({entry,prefab,sites,readArtifact:review.readStaffedArtifact}) : await verifyReviewedMediumBarracksGuard({entry,prefab,sites,readArtifact:review.readStaffedArtifact});
      recordRole(row,pins);approvedMediumBarracksRows.add(row);row.functional='sha256:'+pins[0]+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===barracksId){
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const {assertReviewedBarracksTypedSites}=await import('./reviewed-barracks-candidate-qa.mjs');
      recordRole(row,assertReviewedBarracksTypedSites({entry,sites,readArtifact:review.readBarracksArtifact}));
      approvedBarracksRows.add(row);
    }
    if(entry.canonicalId===redDuneId){assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);const {verifyReviewedRedDuneGuard}=await import('./reviewed-red-dune-guard.mjs');const pins=await verifyReviewedRedDuneGuard({entry,prefab,sites,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedRedDuneRows.add(row);row.functional='sha256:'+pins[0]+'#'+entry.canonicalId;}
    if(entry.canonicalId===suncutId){
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const {verifyReviewedSuncut}=await import('./reviewed-suncut-guard.mjs');
      const pins=await verifyReviewedSuncut({entry,prefab,sites,readArtifact:review.readStaffedArtifact});
      recordRole(row,pins);approvedSuncutRows.add(row);row.functional='sha256:'+pins[0]+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===temperateGatehouseId){
      const {verifyReviewedTemperateVillageGatehouse}=await import('./reviewed-temperate-gatehouse-job.mjs');
      assert(!result.alphaSingleSitePolicySha256 && result.siteReceiptSha256.length===2);
      const pins=verifyReviewedTemperateVillageGatehouse({entry,sites,readArtifact:review.readGatehouseArtifact});
      recordRole(row,pins.flat());
      approvedTemperateGatehouseRows.add(row);
    }
    if(entry.role==='gatehouse-guard'&&entry.canonicalId!==temperateGatehouseId){
      const {verifyReviewedOrdinaryGatehouse}=await import('./reviewed-ordinary-gatehouse-job.mjs');
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2);
      const pins=await verifyReviewedOrdinaryGatehouse({entry,sites,readArtifact:review.readStaffedArtifact});
      if(entry.canonicalId==='r3:gatehouse:desert:small:1'||review.reviewedGatehouseShellArtifacts){assert(review.reviewedGatehouseShellArtifacts,'Fresh source requires exact gatehouse shell proof');const{verifyReviewedGatehouseShellProof}=await import('./reviewed-gatehouse-shell-proof.mjs');pins.push(...await verifyReviewedGatehouseShellProof({entry,sites,artifacts:review.reviewedGatehouseShellArtifacts,readArtifact:review.readStaffedArtifact}));}
      recordRole(row,pins);approvedTemperateGatehouseRows.add(row);row.functional='sha256:'+pins[1]+'#'+entry.canonicalId;
    }
    if(entry.role==='watchtower-lookout'){
      const {verifyReviewedWatchtowerLookout}=await import('./reviewed-watchtower-lookout.mjs');
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2);
      const pins=await verifyReviewedWatchtowerLookout({entry,prefab,sites,readArtifact:review.readStaffedArtifact});
      recordRole(row,pins);approvedWatchtowerLookoutRows.add(row);row.functional='sha256:'+pins[0]+'#'+entry.canonicalId;
    }
    if(entry.role==='publican'){
      const {verifyReviewedPublican}=await import('./reviewed-publican-job.mjs');
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2);
      const jobPins=await verifyReviewedPublican({entry,prefab,sites,readArtifact:review.readStaffedArtifact,expectedPayloadSha256:pending?.payloadPins?.[index]??entry.sourceVersion});
      recordRole(row,jobPins);row.functional='sha256:'+jobPins[0]+'#'+entry.canonicalId;
    }
    if(entry.role==='innkeeper'){
      const {verifyReviewedRegisteredInn}=await import('./reviewed-registered-inn-job.mjs');
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2);
      const jobPins=await verifyReviewedRegisteredInn({entry,prefab,sites,readArtifact:review.readStaffedArtifact,expectedPayloadSha256:pending?.payloadPins?.[index]??entry.sourceVersion});
      if(entry.canonicalId===freshSnowInnId)approvedFreshSnowInnRows.add(row);
      if(entry.canonicalId===freshLunawoodInnId)approvedFreshLunawoodInnRows.add(row);
      if(entry.canonicalId===freshForestInnId)approvedFreshForestInnRows.add(row);
      recordRole(row,jobPins);row.functional='sha256:'+jobPins[0]+'#'+entry.canonicalId;
    }
    if(entry.role==='bath-attendant'){
      const registeredBath=await import('./reviewed-registered-bath-job.mjs');
      const verifier=registeredBath.registeredBathFor(entry) ? registeredBath.verifyReviewedRegisteredBath : entry.canonicalId===forestTownBathId ? (await import('./reviewed-forest-town-bath-job.mjs')).verifyReviewedForestTownBath : (await import('./reviewed-snow-bath-job.mjs')).verifyReviewedSnowBath;
      const jobPins=await verifier({entry,prefab,sites,readArtifact:review.readStaffedArtifact});
      if(entry.canonicalId===forestTownBathId)approvedForestTownBathRows.add(row);
      recordRole(row,jobPins);
      row.functional="sha256:"+jobPins[0]+"#"+entry.canonicalId;
    }
    if(entry.role==='barn-worker'){
      const feed=await import('./reviewed-livestock-feed-barn-job.mjs');
      const regionalFeed=await import('./reviewed-regional-feed-barn-job.mjs');
      const grain=await import('./reviewed-arrival-threshing-grain-job.mjs');
      const verifier=grain.arrivalThreshingGrainFor(entry) ? grain.verifyReviewedArrivalThreshingGrain : entry.canonicalId===forestFiberBarnId ? (await import('./reviewed-forest-fiber-barn-job.mjs')).verifyReviewedForestFiberBarn :
        regionalFeed.regionalFeedBarnFor(entry) ? regionalFeed.verifyReviewedRegionalFeedBarn : feed.livestockFeedBarnFor(entry) ? feed.verifyReviewedLivestockFeedBarn : (await import('./reviewed-snow-barn-job.mjs')).verifyReviewedSnowBarn;
      const jobPins=entry.canonicalId===fernharvestId ? await (await import('./reviewed-fernharvest-grain.mjs')).verifyReviewedFernharvestGrain({entry,prefab,sites,artifacts:review.reviewedFernharvestArtifacts,readArtifact:review.readStaffedArtifact}) : review.reviewedRegisteredTownGrainArtifacts===undefined ? await verifier({entry,prefab,sites,readArtifact:review.readStaffedArtifact}) : await (await import('./reviewed-registered-town-grain.mjs')).verifyReviewedRegisteredTownGrain({entry,prefab,sites,artifacts:review.reviewedRegisteredTownGrainArtifacts,readArtifact:review.readStaffedArtifact});
      if(entry.canonicalId===fernharvestId)approvedFernharvestRows.add(row);
      if(entry.canonicalId===forestFiberBarnId)approvedForestFiberBarnRows.add(row);
      recordRole(row,jobPins);
      const grainPrimary=review.reviewedRegisteredTownGrainArtifacts?.sites?.find(a=>a.site===sites[0].scope.site)?.report;
      if(review.reviewedRegisteredTownGrainArtifacts!==undefined)assert(grainPrimary&&jobPins.includes(grainPrimary)&&grainPrimary===sites[0].evidence.gameplay.artifactSha256,'Registered grain functional receipt must bind first actual gameplay report');
      row.functional='sha256:'+(grainPrimary??jobPins[0])+'#'+entry.canonicalId;
    }
    if(reviewedSeedSortingIds.has(entry.canonicalId)){
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const {verifyReviewedSeedSorting}=await import('./reviewed-seed-sorting-two-site.mjs');
      const artifacts=structuredClone(review.reviewedSeedSortingArtifacts);
      const pins=await verifyReviewedSeedSorting({entry,prefab,sites,artifacts,readArtifact:review.readStaffedArtifact});
      const primary=sites[0].evidence.gameplay.artifactSha256;
      assert(primary===artifacts.sites[0].report&&pins.includes(primary),'Seed sorter must bind first actual gameplay report');
      recordRole(row,pins);
      row.functional='sha256:'+primary+'#'+entry.canonicalId;
      approvedSeedSortingRows.add(row);
    }
      if(entry.canonicalId===mosswhorlId){
        const {verifyReviewedMosswhorl}=await import('./reviewed-mosswhorl-two-site.mjs');
        assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
        const pins=await verifyReviewedMosswhorl({entry,prefab,sites,artifacts:review.reviewedMosswhorlArtifacts,readArtifact:review.readStaffedArtifact});
        recordRole(row,pins);approvedMosswhorlRows.add(row);
      }
      if(entry.canonicalId===glimmerrootId){
        const {verifyReviewedGlimmerroot}=await import('./reviewed-glimmerroot-two-site.mjs');
        assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
        const pins=await verifyReviewedGlimmerroot({entry,prefab,sites,artifacts:review.reviewedGlimmerrootArtifacts,readArtifact:review.readStaffedArtifact});
        recordRole(row,pins);approvedGlimmerrootRows.add(row);
      }
      if(entry.canonicalId===pinewickGlazesteadId){
        const {verifyReviewedPinewickGlazestead}=await import('./reviewed-pinewick-glazestead.mjs');
        assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
        const pins=await verifyReviewedPinewickGlazestead({entry,prefab,sites,artifacts:review.reviewedPinewickGlazesteadArtifacts,readArtifact:review.readStaffedArtifact});
        recordRole(row,pins);approvedPinewickGlazesteadRows.add(row);
      }
      if(entry.canonicalId===winterbrookHoarhollowId){
        const {verifyReviewedWinterbrookHoarhollow}=await import('./reviewed-winterbrook-hoarhollow.mjs');
        assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
        const pins=await verifyReviewedWinterbrookHoarhollow({entry,prefab,sites,artifacts:review.reviewedWinterbrookHoarhollowArtifacts,readArtifact:review.readStaffedArtifact});
        recordRole(row,pins);approvedWinterbrookHoarhollowRows.add(row);
      }
    if(entry.canonicalId===reviewedScout302Id&&entry.sourceVersion==='f83346395fb713b982ff837c8762edd1c74194409a9fa71435ac52ca5392fa8f'){
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);
      const {verifyReviewedScout302}=await import('./reviewed-scout302-direct.mjs');
      const pins=await verifyReviewedScout302({entry,sites,artifacts:review.reviewedScout302Artifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedScout302Rows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===reviewedScout303Id&&entry.sourceVersion==='af1efa89eb42561ddd217356e8c938e79692f94349e9db6d60e47c25126aa7dd'){
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);
      const {verifyReviewedScout303}=await import('./reviewed-scout303-direct.mjs');
      const pins=await verifyReviewedScout303({entry,sites,artifacts:review.reviewedScout303Artifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedScout303Rows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===reviewedScout305Id&&entry.sourceVersion==='40ff724a5636f1b6aa5d192776634124adaa96172b64c1c300c9246341e90397'){
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);
      const {verifyReviewedScout305}=await import('./reviewed-scout305-direct.mjs');
      const pins=await verifyReviewedScout305({entry,sites,artifacts:review.reviewedScout305Artifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedScout305Rows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===reviewedScout312Id&&entry.sourceVersion==='e4f59e42fa098bc352da5064d66ead96bcc2464fd6f28a0b62d9c27b694dc7d2'){
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);
      const {verifyReviewedScout312}=await import('./reviewed-scout312-direct.mjs');
      const pins=await verifyReviewedScout312({entry,sites,artifacts:review.reviewedScout312Artifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedScout312Rows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===reviewedScout307Id&&entry.sourceVersion==='1a7e7acc153f982fdeaeb57ac4385e1664015290771495af5db2aea618e60d71'){
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);
      const {verifyReviewedScout307}=await import('./reviewed-scout307-direct.mjs');
      const pins=await verifyReviewedScout307({entry,sites,artifacts:review.reviewedScout307Artifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedScout307Rows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===reviewedMountainCarpenterId&&entry.sourceVersion==='5c5d374b848849b78ff21c112bbd739ebfd949df57b93131e45d4465da9c383d'){
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);
      const {verifyReviewedMountainCarpenter}=await import('./reviewed-mountain-carpenter-direct.mjs');
      const pins=await verifyReviewedMountainCarpenter({entry,sites,artifacts:review.reviewedMountainCarpenterArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedMountainCarpenterRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===reviewedTemperateCarpenter2Id&&entry.sourceVersion==='4bffebab6a655fbd537f8d1de0180a2b48f4d7398be17df448fc2ccf48b20e88'){
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);
      const {verifyReviewedTemperateCarpenter2}=await import('./reviewed-temperate-carpenter2-direct.mjs');
      const pins=await verifyReviewedTemperateCarpenter2({entry,sites,artifacts:review.reviewedTemperateCarpenter2Artifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedTemperateCarpenter2Rows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===reviewedForestCarpenterId&&entry.sourceVersion==='37b141a32794e3e0e51195ba804f31fc94144146d350800188db92d020cfe4c5'){
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);
      const {verifyReviewedForestCarpenter}=await import('./reviewed-forest-carpenter-direct.mjs');
      const pins=await verifyReviewedForestCarpenter({entry,sites,artifacts:review.reviewedForestCarpenterArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedForestCarpenterRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===reviewedTemperateMediumStonemasonId&&entry.sourceVersion==='f800c04400e30dfa0dc05a8fd8a086a63d014767998d2e349e73a9f9292c28ad'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedTemperateMediumStonemason}=await import('./reviewed-temperate-medium-stonemason-direct.mjs');const pins=await verifyReviewedTemperateMediumStonemason({entry,sites,artifacts:review.reviewedTemperateMediumStonemasonArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedTemperateMediumStonemasonRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedDesertMediumStonemasonId&&entry.sourceVersion==='969b037d3461e2ff77daeaa748afef8acfc8b5c48dff529707b9a3e96972aa02'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedDesertMediumStonemason}=await import('./reviewed-desert-medium-stonemason-direct.mjs');const pins=await verifyReviewedDesertMediumStonemason({entry,sites,artifacts:review.reviewedDesertMediumStonemasonArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedDesertMediumStonemasonRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedDesertLargeStonemasonId&&entry.sourceVersion==='5f9a671e9209e2701faa41bcc6a8a7f7c6bb65ccbd900c34c6a23ac8ca64425a'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedDesertLargeStonemason}=await import('./reviewed-desert-large-stonemason-direct.mjs');const pins=await verifyReviewedDesertLargeStonemason({entry,sites,artifacts:review.reviewedDesertLargeStonemasonArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedDesertLargeStonemasonRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedSnowLargeStonemasonId&&entry.sourceVersion==='be588d6e733301204942767d7b404c141309ea189dd05efe36934dba25d949c3'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedSnowLargeStonemason}=await import('./reviewed-snow-large-stonemason-direct.mjs');const pins=await verifyReviewedSnowLargeStonemason({entry,sites,artifacts:review.reviewedSnowLargeStonemasonArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedSnowLargeStonemasonRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedSnowCarpenterSmall04Id&&entry.sourceVersion==='543f3c64ed451b2743b75e001d4029558a6110e77f960b4ba846a82bcb969acc'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedSnowCarpenterSmall04}=await import('./reviewed-snow-small4-carpenter-direct.mjs');const pins=await verifyReviewedSnowCarpenterSmall04({entry,sites,artifacts:review.reviewedSnowCarpenterSmall04Artifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedSnowCarpenterSmall04Rows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedForestCarpenterMedium02Id&&entry.sourceVersion==='6a18da11b94db9fe594f4ba8ee56322d99b6770c386761dd847da8de8df0fc83'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedForestCarpenterMedium02}=await import('./reviewed-forest-medium2-carpenter-direct.mjs');const pins=await verifyReviewedForestCarpenterMedium02({entry,sites,artifacts:review.reviewedForestCarpenterMedium02Artifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedForestCarpenterMedium02Rows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedMountainMedium1MiningId&&entry.sourceVersion==='c096f9c8f6a25831f7bd11294c2ec9fc1c81d2ff80cb97cc2ca44b5d7c1ce18c'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedMountainMedium1Mining}=await import('./reviewed-mountain-medium1-mining-direct.mjs');const pins=await verifyReviewedMountainMedium1Mining({entry,sites,artifacts:review.reviewedMountainMedium1MiningArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedMountainMedium1MiningRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedDesertSmall1MiningId&&entry.sourceVersion===reviewedDesertSmall1MiningVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length&&entry.role==='mining-workshop');const proofs=review.reviewedDesertSmall1MiningProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactMaterialArchive==='function');const {verifyCurrentDenseMaterialWorkshop}=await import('./reviewed-material-workshop-current-strict-dense.mjs');const verified=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.spec.expected;assert.deepEqual([e.id,e.version,e.contractSha256,e.site,e.seed,e.reportSha256,e.pairSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);assert.deepEqual(p.spec.contract,entry.placement);const x=await verifyCurrentDenseMaterialWorkshop(p.spec,review.readExactMaterialArchive,p.bytes);assert(x.verifiedFunctional&&!x.admitted);verified.push(x);}assert(verified[0].seed!==verified[1].seed);recordRole(row,[...new Set(verified.flatMap(x=>x.rolePins))]);approvedDesertSmall1MiningRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedForestSmall1MasonId&&entry.sourceVersion===reviewedForestSmall1MasonVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length&&entry.role==='stonemason');const proofs=review.reviewedForestSmall1MasonProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactMaterialArchive==='function');const {verifyCurrentDenseMaterialWorkshop}=await import('./reviewed-material-workshop-current-strict-dense.mjs');const verified=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.spec.expected;assert.deepEqual([e.id,e.version,e.contractSha256,e.site,e.seed,e.reportSha256,e.pairSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);assert.deepEqual(p.spec.contract,entry.placement);const x=await verifyCurrentDenseMaterialWorkshop(p.spec,review.readExactMaterialArchive,p.bytes);assert(x.verifiedFunctional&&!x.admitted);verified.push(x);}assert(verified[0].seed!==verified[1].seed);recordRole(row,[...new Set(verified.flatMap(x=>x.rolePins))]);approvedForestSmall1MasonRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedMoonthreadPracticalId&&entry.sourceVersion===reviewedMoonthreadPracticalVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&entry.role==='tailor');const {verifyReviewedTailor}=await import('./reviewed-tailor.mjs'),{verifyMoonthreadPracticalSite}=await import('./reviewed-moonthread-practical.mjs');const proofs=review.reviewedMoonthreadPracticalProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactPracticalArchive==='function'&&typeof review.readTailorArtifact==='function'&&Array.isArray(review.tailorArtifacts));const rolePins=await verifyReviewedTailor({entry,prefab,sites,artifacts:review.tailorArtifacts,readArtifact:review.readTailorArtifact}),verified=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.expected;assert.deepEqual([e.id,e.version,e.contract,e.site,e.seed,e.reportSha256,e.nativeSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);const x=await verifyMoonthreadPracticalSite(p,review.readExactPracticalArchive);assert(x.verifiedFunctional&&!x.admitted&&x.actualInstalled&&x.practicalVisualApproved&&!x.strictDenseCertified);verified.push(x);}assert(verified[0].seed!==verified[1].seed&&verified.every(x=>x.rawExitCode===0&&x.rawVerified));recordRole(row,[...new Set([...rolePins,...verified.flatMap(x=>x.rolePins)])]);approvedMoonthreadPracticalRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedTemperateLarge1CarpenterPracticalId&&entry.sourceVersion===reviewedTemperateLarge1CarpenterPracticalVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length&&entry.role==='carpenter');const proofs=review.reviewedTemperateLarge1CarpenterPracticalProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactPracticalArchive==='function');const {verifyPracticalMaterialSite}=await import('./reviewed-material-workshop-practical-union.mjs');const verified=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.expected;assert.deepEqual([e.id,e.version,e.contract,e.site,e.seed,e.reportSha256,e.pairSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);const x=await verifyPracticalMaterialSite(p,review.readExactPracticalArchive);assert(x.verifiedFunctional&&!x.admitted&&x.actualInstalled&&x.practicalVisualApproved&&!x.strictDenseCertified);verified.push(x);}assert(verified[0].seed!==verified[1].seed&&verified.every(x=>x.rawExitCode===0&&x.rawVerified));recordRole(row,[...new Set(verified.flatMap(x=>x.rolePins))]);approvedTemperateLarge1CarpenterPracticalRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedSnowSmall4MasonPracticalId&&entry.sourceVersion===reviewedSnowSmall4MasonPracticalVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length&&entry.role==='stonemason');const proofs=review.reviewedSnowSmall4MasonPracticalProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactPracticalArchive==='function');const {verifyPracticalMaterialSite}=await import('./reviewed-material-workshop-practical-union.mjs');const verified=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.expected;assert.deepEqual([e.id,e.version,e.contract,e.site,e.seed,e.reportSha256,e.pairSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);const x=await verifyPracticalMaterialSite(p,review.readExactPracticalArchive);assert(x.verifiedFunctional&&!x.admitted&&x.actualInstalled&&x.practicalVisualApproved&&!x.strictDenseCertified);verified.push(x);}assert(verified[0].seed!==verified[1].seed&&verified.every(x=>x.rawExitCode===0&&x.rawVerified));recordRole(row,[...new Set(verified.flatMap(x=>x.rolePins))]);approvedSnowSmall4MasonPracticalRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedSnowMedium1MasonPracticalId&&entry.sourceVersion===reviewedSnowMedium1MasonPracticalVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length&&entry.role==='stonemason');const proofs=review.reviewedSnowMedium1MasonPracticalProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactPracticalArchive==='function');const {verifyPracticalMaterialSite}=await import('./reviewed-material-workshop-practical-union.mjs');const verified=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.expected;assert.deepEqual([e.id,e.version,e.contract,e.site,e.seed,e.reportSha256,e.pairSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);const x=await verifyPracticalMaterialSite(p,review.readExactPracticalArchive);assert(x.verifiedFunctional&&!x.admitted&&x.actualInstalled&&x.practicalVisualApproved&&!x.strictDenseCertified);verified.push(x);}assert(verified[0].seed!==verified[1].seed&&verified.every(x=>x.rawExitCode===0&&x.rawVerified));recordRole(row,[...new Set(verified.flatMap(x=>x.rolePins))]);approvedSnowMedium1MasonPracticalRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedForestMedium1PracticalId&&entry.sourceVersion===reviewedForestMedium1PracticalVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length&&entry.role==='mining-workshop');const proofs=review.reviewedForestMedium1PracticalProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactPracticalArchive==='function');const {verifyPracticalMaterialSite}=await import('./reviewed-material-workshop-practical-union.mjs');const verified=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.expected;assert.deepEqual([e.id,e.version,e.contract,e.site,e.seed,e.reportSha256,e.pairSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);const x=await verifyPracticalMaterialSite(p,review.readExactPracticalArchive);assert(x.verifiedFunctional&&!x.admitted&&x.actualInstalled&&x.practicalVisualApproved&&!x.strictDenseCertified);verified.push(x);}assert(verified[0].seed!==verified[1].seed&&verified.every(x=>x.rawExitCode===0&&x.rawVerified));recordRole(row,[...new Set(verified.flatMap(x=>x.rolePins))]);approvedForestMedium1PracticalRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedLucentOrePracticalId&&entry.sourceVersion===reviewedLucentOrePracticalVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length&&entry.role==='mining-workshop');const proofs=review.reviewedLucentOrePracticalProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactPracticalArchive==='function');const {verifyPracticalMaterialSite}=await import('./reviewed-material-workshop-practical-union.mjs');const verified=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.expected;assert.deepEqual([e.id,e.version,e.contract,e.site,e.seed,e.reportSha256,e.pairSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);const x=await verifyPracticalMaterialSite(p,review.readExactPracticalArchive);assert(x.verifiedFunctional&&!x.admitted&&x.actualInstalled&&x.practicalVisualApproved&&!x.strictDenseCertified);verified.push(x);}assert(verified[0].seed!==verified[1].seed&&verified.every(x=>x.rawExitCode===0&&x.rawVerified));recordRole(row,[...new Set(verified.flatMap(x=>x.rolePins))]);approvedLucentOrePracticalRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedMountainSmall1PracticalId&&entry.sourceVersion===reviewedMountainSmall1PracticalVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length&&entry.role==='mining-workshop');const proofs=review.reviewedMountainSmall1PracticalProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactPracticalArchive==='function');const {verifyPracticalMaterialSite}=await import('./reviewed-material-workshop-practical-union.mjs');const verified=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.expected;assert.deepEqual([e.id,e.version,e.contract,e.site,e.seed,e.reportSha256,e.pairSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);const x=await verifyPracticalMaterialSite(p,review.readExactPracticalArchive);assert(x.verifiedFunctional&&!x.admitted&&x.actualInstalled&&x.practicalVisualApproved&&!x.strictDenseCertified);verified.push(x);}assert(verified[0].seed!==verified[1].seed&&verified.every(x=>x.rawExitCode===0&&x.rawVerified));recordRole(row,[...new Set(verified.flatMap(x=>x.rolePins))]);approvedMountainSmall1PracticalRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedWinterCarpenterPracticalId&&entry.sourceVersion===reviewedWinterCarpenterPracticalVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length&&entry.role==='carpenter');const proofs=review.reviewedWinterCarpenterPracticalProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactPracticalArchive==='function');const {verifyWinterCarpenterPracticalSite}=await import('./reviewed-winter-carpenter-practical-DOT.mjs');const verified=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.expected;assert.deepEqual([e.id,e.version,e.contract,e.site,e.seed,e.reportSha256,e.pairSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);const x=await verifyWinterCarpenterPracticalSite(p,review.readExactPracticalArchive);assert(x.verifiedFunctional&&!x.admitted&&x.actualInstalled&&x.practicalVisualApproved&&!x.strictDenseCertified);verified.push(x);}assert(verified[0].seed!==verified[1].seed&&verified.every(x=>x.rawExitCode===0&&x.rawVerified));recordRole(row,[...new Set(verified.flatMap(x=>x.rolePins))]);approvedWinterCarpenterPracticalRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedDesertMedium4MasonPracticalId&&entry.sourceVersion===reviewedDesertMedium4MasonPracticalVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length&&entry.role==='stonemason');const proofs=review.reviewedDesertMedium4MasonPracticalProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactPracticalArchive==='function');const {verifyDesertMedium4MasonPracticalSite}=await import('./reviewed-desert-medium4-mason-practical-DOT.mjs');const {verifyDesertMasonRetainedCombinedA}=await import('./reviewed-desert-medium4-mason-retained-three-part-A-DOT-v2.mjs');const verified=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.expected;assert.deepEqual([e.id,e.version,e.contract,e.site,e.seed,e.seed===41928?p.artifacts['semantic-audit.json'].sha256:e.reportSha256,e.pairSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);const x=e.seed===41928?await verifyDesertMasonRetainedCombinedA(p,review.readExactPracticalArchive):await verifyDesertMedium4MasonPracticalSite(p,review.readExactPracticalArchive);assert(x.verifiedFunctional&&!x.admitted&&x.actualInstalled&&x.practicalVisualApproved&&!x.strictDenseCertified);verified.push(x);}assert(verified[0].seed!==verified[1].seed&&verified.every(x=>x.seed===41928?x.rawExitCode===1&&!x.rawVerified&&x.paidSupplementRawExitCode===1&&!x.paidSupplementRawVerified&&x.supplementActualExitCode===1&&x.actualColdCompleteDespiteNamedArrayVerifierExit1&&x.combinedFunctionalVerified:x.seed===354319&&x.rawExitCode===0&&x.rawVerified));recordRole(row,[...new Set(verified.flatMap(x=>x.rolePins))]);approvedDesertMedium4MasonPracticalRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedDesertLarge1PracticalId&&entry.sourceVersion===reviewedDesertLarge1PracticalVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length&&entry.role==='mining-workshop');const proofs=review.reviewedDesertLarge1PracticalProofs;assert(Array.isArray(proofs)&&proofs.length===2&&typeof review.readExactPracticalArchive==='function');const {verifyPracticalMaterialSite}=await import('./reviewed-material-workshop-practical-union.mjs');const verified=[];for(const [i,p]of proofs.entries()){const site=sites[i],e=p.expected;assert.deepEqual([e.id,e.version,e.contract,e.site,e.seed,e.reportSha256,e.pairSha256],[entry.canonicalId,entry.sourceVersion,entry.placementContractSha256,site.scope.site,site.scope.seed,site.evidence.gameplay.artifactSha256,site.evidence.bearing.artifactSha256]);const x=await verifyPracticalMaterialSite(p,review.readExactPracticalArchive);assert(x.verifiedFunctional&&!x.admitted&&x.actualInstalled&&x.practicalVisualApproved&&!x.strictDenseCertified);verified.push(x);}assert(verified[0].seed!==verified[1].seed&&verified[0].rawExitCode===1&&!verified[0].rawVerified&&verified[1].rawExitCode===0&&verified[1].rawVerified);recordRole(row,[...new Set(verified.flatMap(x=>x.rolePins))]);approvedDesertLarge1PracticalRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedTemperateLarge1MiningId&&entry.sourceVersion==='9b0c08407e553c272e68ca0ba974d6089b0227e3e93af5377631b1acac1609f1'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedTemperateLarge1Mining}=await import('./reviewed-temperate-large1-mining-direct.mjs');const pins=await verifyReviewedTemperateLarge1Mining({entry,sites,artifacts:review.reviewedTemperateLarge1MiningArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedTemperateLarge1MiningRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedTemperateMedium2MasonId&&entry.sourceVersion==='95cf7f7ab2e8d8c0d116deb5cb4471397268a3e9a6b43f2b0f14317e248a8b62'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedTemperateMedium2Mason}=await import('./reviewed-temperate-medium2-mason-direct.mjs');const pins=await verifyReviewedTemperateMedium2Mason({entry,sites,artifacts:review.reviewedTemperateMedium2MasonArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedTemperateMedium2MasonRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedSnowMedium2MasonId&&entry.sourceVersion==='93fd105933a5a94a098c252601ef4b912539a0add8c194f32e2c28ba3d236586'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedSnowMedium2Mason}=await import('./reviewed-snow-medium2-mason-direct.mjs');const pins=await verifyReviewedSnowMedium2Mason({entry,sites,artifacts:review.reviewedSnowMedium2MasonArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedSnowMedium2MasonRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedDesertCarpenterLarge01Id&&entry.sourceVersion==='3f7a84d56fe2d6f1ef0bdae649adf904007a65d9dbd398435b7cf5cd5e69733a'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedDesertCarpenterLarge01}=await import('./reviewed-desert-large1-carpenter-direct.mjs');const pins=await verifyReviewedDesertCarpenterLarge01({entry,sites,artifacts:review.reviewedDesertCarpenterLarge01Artifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedDesertCarpenterLarge01Rows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedMountainCarpenterLarge01Id&&entry.sourceVersion==='28d3797cdf4545981cd815dde2583183a7d8b6ec443c033940ba657a24652d9b'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedMountainCarpenterLarge01}=await import('./reviewed-mountain-large1-carpenter-direct.mjs');const pins=await verifyReviewedMountainCarpenterLarge01({entry,sites,artifacts:review.reviewedMountainCarpenterLarge01Artifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedMountainCarpenterLarge01Rows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedTemperateStonemasonId&&entry.sourceVersion==='343dca485c8474f251668ca7fdf676f8522c7538f0472073fb5807483ea29598'){
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);
      const {verifyReviewedTemperateStonemason}=await import('./reviewed-temperate-stonemason-direct.mjs');
      const pins=await verifyReviewedTemperateStonemason({entry,sites,artifacts:review.reviewedTemperateStonemasonArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedTemperateStonemasonRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===reviewedMountainStonemasonId&&entry.sourceVersion==='82c94e8920d79b3bc24f50179aa61350314539186454fb0f3849428a8b3d0679'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedMountainStonemason}=await import('./reviewed-mountain-stonemason-direct.mjs');const pins=await verifyReviewedMountainStonemason({entry,sites,artifacts:review.reviewedMountainStonemasonArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedMountainStonemasonRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===inset.canonicalId&&entry.sourceVersion===inset.sourceVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedInset222}=await import('./reviewed-inset222-direct.mjs');const pins=await verifyReviewedInset222({entry,sites,artifacts:review.reviewedInset222Artifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedInsetPilotRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===desertInset.canonicalId&&entry.sourceVersion===desertInset.sourceVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedInset227}=await import('./reviewed-inset227-direct.mjs');const pins=await verifyReviewedInset227({entry,sites,artifacts:review.reviewedInset227Artifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedDesertInsetRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===mountainInset.canonicalId&&entry.sourceVersion===mountainInset.sourceVersion){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedInset218}=await import('./reviewed-inset218-direct.mjs');const pins=await verifyReviewedInset218({entry,sites,artifacts:review.reviewedInset218Artifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedMountainInsetRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedDesertStonemasonId&&entry.sourceVersion==='2fe3af5f4d9e7f7e73a26f2070442ef52bc2ab2da0f2a756a5baafb190dab839'){assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);const {verifyReviewedDesertStonemason}=await import('./reviewed-desert-stonemason-direct.mjs');const pins=await verifyReviewedDesertStonemason({entry,sites,artifacts:review.reviewedDesertStonemasonArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedDesertStonemasonRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;}
    if(entry.canonicalId===reviewedSnowStonemasonId&&entry.sourceVersion==='86cab3de4becfb1fedab41d0fcb37c8603ddfe82ad19f8df205f664135420fe6'){
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);
      const {verifyReviewedSnowStonemason}=await import('./reviewed-snow-stonemason-direct.mjs');
      const pins=await verifyReviewedSnowStonemason({entry,sites,artifacts:review.reviewedSnowStonemasonArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedSnowStonemasonRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===reviewedTemperateCarpenterId&&entry.sourceVersion==='ae8186ffbac8ca4a0e4f80fd2420af93b81bd8d362f97eb37a4e1cde1234a296'){
      assert(!result.alphaSingleSitePolicySha256&&sites.length===2&&!materialCohortSites.length);
      const {verifyReviewedTemperateCarpenter}=await import('./reviewed-temperate-carpenter-direct.mjs');
      const pins=await verifyReviewedTemperateCarpenter({entry,sites,artifacts:review.reviewedTemperateCarpenterArtifacts,readArtifact:review.readStaffedArtifact});recordRole(row,pins);approvedTemperateCarpenterRows.add(row);row.functional='sha256:'+sites[0].evidence.gameplay.artifactSha256+'#'+entry.canonicalId;
    }
    if(entry.role==='healer'&&entry.canonicalId!==gardenCourtId){
      const {verifyReviewedVillageHealer}=await import('./reviewed-village-healer-job.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const jobPins=await verifyReviewedVillageHealer({entry,prefab,sites,readArtifact:review.readStaffedArtifact});
      approvedVillageHealerRows.add(row);
      recordRole(row,jobPins);
      row.functional='sha256:'+jobPins[0]+'#'+entry.canonicalId;
    }
    const {villageLumberyards}=await import('../../src/civilization/original-village-lumberyards.mjs');
    if(villageLumberyards.some(source=>source.canonicalId===entry.canonicalId)){
      const {verifyReviewedVillageLumberyard}=await import('./reviewed-village-lumberyard.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=await verifyReviewedVillageLumberyard({entry,prefab,sites,artifacts:review.reviewedVillageLumberyardArtifacts,readArtifact:review.readStaffedArtifact});
      recordRole(row,pins);approvedVillageLumberyardRows.add(row);row.functional='sha256:'+pins[0]+'#'+entry.canonicalId;
    }else if(entry.canonicalId===forestLumberyardId||entry.role==='lumber-worker'){
      const {verifyReviewedForestLumberyard}=await import('./reviewed-forest-lumberyard-job.mjs');
      const jobPins=await verifyReviewedForestLumberyard({entry,prefab,sites,readArtifact:review.readStaffedArtifact});
      approvedForestLumberyardRows.add(row);
      recordRole(row,jobPins);
      row.functional='sha256:'+jobPins[0]+'#'+entry.canonicalId;
    }
    if(entry.role==='librarian'&&(await import('../../src/civilization/ordinary-registered-library.mjs')).registeredLibraryFor(entry)){
      const {verifyReviewedRegisteredLibrary}=await import('./reviewed-registered-library-job.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=await verifyReviewedRegisteredLibrary({entry,prefab,sites,readArtifact:review.readStaffedArtifact});
      approvedRegisteredLibraryRows.add(row);recordRole(row,pins);row.functional='sha256:'+pins[0]+'#'+entry.canonicalId;
    }
    if(entry.role==='teacher'&&(await import('../../src/civilization/ordinary-registered-school.mjs')).registeredSchoolFor({...entry,turns:0})){
      const {verifyReviewedRegisteredSchool}=await import('./reviewed-registered-school-job.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=await verifyReviewedRegisteredSchool({entry,prefab,sites,readArtifact:review.readStaffedArtifact});
      approvedRegisteredSchoolRows.add(row);recordRole(row,pins);row.functional='sha256:'+pins[0]+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===athenaeumLibraryId){
      const {verifyReviewedAthenaeum}=await import('./reviewed-athenaeum-librarian-job.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const jobPins=await verifyReviewedAthenaeum({entry,prefab,sites,readArtifact:review.readStaffedArtifact});
      approvedAthenaeumLibraryRows.add(row);
      recordRole(row,jobPins);
      row.functional='sha256:'+jobPins[0]+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===gardenCourtId){
      const {verifyReviewedGardenCourt}=await import('./reviewed-garden-court-healer-job.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const jobPins=await verifyReviewedGardenCourt({entry,prefab,sites,readArtifact:review.readStaffedArtifact});
      approvedGardenCourtRows.add(row);
      recordRole(row,jobPins);
      row.functional='sha256:'+jobPins[0]+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===switchbackMarketId){
      const {verifyReviewedSwitchbackMarket}=await import('./reviewed-switchback-market-job.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const jobPins=await verifyReviewedSwitchbackMarket({entry,prefab,sites,readArtifact:review.readStaffedArtifact});
      approvedSwitchbackMarketRows.add(row);recordRole(row,jobPins);row.functional='sha256:'+jobPins[0]+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===fourWindsMarketId){
      const {verifyReviewedFourWinds}=await import('./reviewed-four-winds-market-job.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const jobPins=await verifyReviewedFourWinds({entry,prefab,sites,readArtifact:review.readStaffedArtifact});
      approvedFourWindsMarketRows.add(row);
      recordRole(row,jobPins);
      row.functional='sha256:'+jobPins[0]+'#'+entry.canonicalId;
    }
    if(entry.canonicalId===hoarcurveId){
      const {verifyReviewedHoarcurve}=await import('./reviewed-hoarcurve-stable.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      row.stableEvidenceSha256=await verifyReviewedHoarcurve({entry,prefab,sites,readArtifact:review.readStableArtifact});
      approvedHoarcurveRows.add(row);
    }
    if(entry.canonicalId==='r1:stable:enchanted-forest:small:001'){
      const {verifyReviewedMossbridge}=await import('./reviewed-mossbridge-stable.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const verified=await verifyReviewedMossbridge({entry,prefab,sites,readArtifact:review.readStableArtifact,builder:ports.pendingBuilder,geometryDirectory:ports.geometryDirectory});
      verifiedStableRows.set(row,verified.fixture);
      row.stableEvidenceSha256=verified.pins;
    }
    if(entry.canonicalId==='r1:stable:snow:medium:002'){
      const {verifyReviewedIcepath}=await import('./reviewed-icepath-stable.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const verified=await verifyReviewedIcepath({entry,prefab,sites,readArtifact:review.readStableArtifact,builder:ports.pendingBuilder,geometryDirectory:ports.geometryDirectory});
      verifiedStableRows.set(row,verified.fixture);
      row.stableEvidenceSha256=verified.pins;
    }
    if(entry.canonicalId===rootlanternId){
      const {verifyReviewedRootlantern}=await import('./reviewed-rootlantern-stable.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const verified=await verifyReviewedRootlantern({entry,prefab,sites,readArtifact:review.readStableArtifact,builder:ports.pendingBuilder});
      verifiedStableRows.set(row,verified.fixture);
      row.stableEvidenceSha256=verified.pins;
    }
    if(entry.canonicalId===ochreshadeId){
      const {verifyReviewedOchreshade}=await import('./reviewed-ochreshade-folding-stable.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      row.stableEvidenceSha256=await verifyReviewedOchreshade({entry,prefab,sites,readArtifact:review.readStableArtifact,builder:ports.pendingBuilder});
      approvedOchreshadeRows.add(row);
    }
    if(registeredStableIds.has(entry.canonicalId)){
      const {verifyReviewedRegisteredStable}=await import('./reviewed-registered-stable.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      row.stableEvidenceSha256=await verifyReviewedRegisteredStable({entry,prefab,sites,readArtifact:review.readStableArtifact,expectedPayloadSha256:pending?.payloadPins?.[index]??entry.sourceVersion});
      approvedRegisteredStableRows.add(row);
    }
    if(entry.canonicalId===duneshadeFourBayId){
      const {verifyReviewedDuneshadeFourBay}=await import('./reviewed-duneshade-four-bay-stable.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      row.stableEvidenceSha256=await verifyReviewedDuneshadeFourBay({entry,prefab,sites,readArtifact:review.readStableArtifact,builder:ports.pendingBuilder});
      approvedDuneshadeFourBayRows.add(row);
    }
    if(entry.canonicalId===brambleclaspId){
      const {verifyReviewedBrambleclasp}=await import('./reviewed-brambleclasp-stable.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      row.stableEvidenceSha256=await verifyReviewedBrambleclasp({entry,prefab,sites,readArtifact:review.readStableArtifact,builder:ports.pendingBuilder});
      approvedBrambleclaspRows.add(row);
    }
    if(entry.canonicalId===highcragId){
      assert(!pending&&!result.alphaSingleSitePolicySha256&&sites.length===2&&reviewedEntries.length===1);
      const {verifyReviewedHighcrag,highcragTransport}=await import('./reviewed-highcrag-visitor.mjs');
      const verified=await verifyReviewedHighcrag({entry,prefab,sites,proof:review.highcragProof,readArtifact:review.readStaffedArtifact,builder:review.highcragBuilder});
      highcragTransfer=highcragTransport({...verified,ports});approvedHighcragRows.add(row);recordRole(row,verified.pins);
      passiveReceivingPlans.set(row,{entry:row,sites,mounted:verified.mounted});
    }
    if(isReviewedPassiveInstitutionId(entry.canonicalId)){
      const {verifyReviewedPassiveInstitution}=await import('./reviewed-passive-institution.mjs');
      assert(!result.alphaSingleSitePolicySha256&&result.siteReceiptSha256.length===2);
      const pins=await verifyReviewedPassiveInstitution({entry,prefab,sites,readArtifact:review.readStaffedArtifact});
      recordRole(row,pins);
    }
    if(entry.role==='residence'){
      const {reviewedResidentialCapacity}=await import('./reviewed-residential-capacity.mjs');
      row.residentCapacity=await reviewedResidentialCapacity({entry,prefab,sites,readArtifact:review.readResidentialArtifact});
      approvedResidenceRows.set(row,row.residentCapacity);
    }
    if(entry.canonicalId===glimmerhookId){
      assert(!pending&&!result.alphaSingleSitePolicySha256&&sites.length===2&&reviewedEntries.length===1);
      const {verifyReviewedGlimmerhook,glimmerhookTransport}=await import('./reviewed-glimmerhook-visitor.mjs');
      const verified=await verifyReviewedGlimmerhook({entry,prefab,sites,proof:review.glimmerhookProof,readArtifact:review.readStaffedArtifact,builder:review.glimmerhookBuilder});
      glimmerhookTransfer=glimmerhookTransport({...verified,ports});approvedGlimmerhookRows.add(row);recordRole(row,verified.pins);
      passiveReceivingPlans.set(row,{entry:row,sites,mounted:verified.mounted});
    }
    if(entry.role==='passive-public-access'&&pending?.receivingMounts[index])passiveReceivingPlans.set(row,{entry:row,sites,mounted:pending.receivingMounts[index]});
    if(review.expectedRoleEvidencePins!==undefined){
      const proved=roleEvidence.find(r=>r.canonicalId===row.canonicalId&&r.sourceVersion===row.sourceVersion&&r.role===row.role);
      assert(proved,'Expected role pins require actual guarded verification and reporting');
      assert.deepEqual(proved.pins,review.expectedRoleEvidencePins,'Guarded role verifier pins differ from owner expectation');
    }
    entries.push(row);
  }
  timings.ownerEntryChecksMs=elapsed(checksStarted);
  const withReport=result=>reportVerification?{...result,verification:{roleEvidence,counts,timings:{...timings,totalMs:elapsed(started)}}}:result;
  if (entries.length === 0) return withReport({ newlyAdmitted: 0, qualifiedVersions: current.size, geometryReads: 0 });
  const exportStarted=performance.now();
  const { catalog, geometry, payloads } = glimmerhookTransfer??highcragTransfer??(pending ? pending.prepareTransfer(ports) : ports);
  const packet = structuredClone(ports.packet);
  assert.equal(sha(JSON.stringify(packet)), expectedApprovalSha256, 'Production baseline changed during owner intake');
  const written=await writeOriginalServiceProduction({
    output: ports.output, builderHead: ports.builderHead, builderTree: ports.builderTree,
    catalog, packet, geometry, payloads, entries,
  });
  timings.liveCatalogReadbackAndExportMs=elapsed(exportStarted);
  return withReport(written);
}






