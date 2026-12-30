import {graniteglow450Successor,deriveGraniteglow450Successor,requireGraniteglow450Successor} from './pending-graniteglow450-source-local.mjs';
import {fittedBearingRuntime as fitted} from '../../src/civilization/fitted-bearing-runtime.mjs';
import {exactCarpenterSeat} from '../../src/civilization/carpenter-seat-pins.mjs';
import {deriveCarpenterSeatSource,requireCarpenterSeatSuccessor} from './pending-carpenter-seat-source.mjs';
import {sourceLocalDeveloperRequest,openExactSourceLocalDeveloperSource} from './pending-source-local-three.mjs';
import {barracksStockAlcoveSource,deriveBarracksStockAlcove} from './pending-barracks-stock-alcove.mjs';
import {frost,deriveFrostwake} from './exact-frostwake.mjs';
import {exactWorkshop} from '../../src/civilization/exact-workshop-lineage.mjs';
import {exactGreenhousePotion} from '../../src/civilization/exact-greenhouse-potion-lineage.mjs';
import {deriveGreenhousePotion} from './exact-greenhouse-potion.mjs';
import {exactBank} from '../../src/civilization/exact-bank-lineage.mjs';
import {deriveBank} from './exact-bank.mjs';
import {deriveWorkshop} from './exact-workshop.mjs';
import{insetMasonPilots,insetDesertPilot,insetMountainPilot}from'../../src/civilization/inset-mason-pilot.mjs';
import{deriveInsetMasonPilot,deriveInsetDesertPilot,deriveInsetMountainPilot}from'./inset-mason-pilot-source.mjs';
import {deriveMasonStockThree} from './pending-mason-stock-three.mjs';
import {masonStockThreeSource} from '../../src/civilization/mason-stock-three-lineage.mjs';
import {exactStockWorkshop} from '../../src/civilization/exact-stock-workshop-lineage.mjs';
import {deriveStockWorkshop,requireStockWorkshopSuccessor} from './exact-stock-workshop.mjs';
import {guildFascia} from '../../src/civilization/guild-fascia-lineage.mjs';
import {deriveGuildFascia} from './guild-fascia.mjs';
import {poolEnvelopeLineage,derivePoolEnvelope} from './pool-envelope-successor.mjs';
import {palecreekLineage,derivePalecreek} from './palecreek-successor.mjs';
import {desertShopLineage} from '../../src/civilization/desert-shop-lineage.mjs';
import {deriveDesertShop} from './desert-shop-successor.mjs';
import {arcaneRimLineage} from '../../src/civilization/arcane-rim-lineage.mjs';
import{miningInsetLineage}from'../../src/civilization/mining-inset-source-lineage.mjs';
import{deriveMiningInsetSource}from'./pending-mining-inset-source.mjs';
import {deriveArcaneRim} from './arcane-rim-successor.mjs';
import {isReviewedPassiveInstitutionId,requireReviewedPassiveSource} from './reviewed-passive-institution-policy.mjs';
import { caravanShelters } from '../../src/civilization/caravan-shelters.mjs';
import {isRegisteredTownPetShop} from '../../src/civilization/original-pet-shops.mjs';
import {registeredTownTailorSource} from '../../src/civilization/original-general-store.mjs';
import {isOpenRecess,openRecessPlacement} from './open-hearth-recess.mjs';
// Developer input for the existing read-only frontage screen. No catalog admission or site authority.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { orientFoundationContact } from '../../src/civilization/settlement-foundation-centers.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { buildReviewedHearthOverlay, inventoryWorktableOverrides } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { villagePublicanForPlot, hasPublicanTable } from '../../src/civilization/original-village-publicans.mjs';
import { isHearthLiveMaterial, resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';
import {approvedArmorerRoofSuccessor,deriveApprovedArmorerRoofSuccessor} from './pending-armorer-roof-successor.mjs';
import {approvedMediumBakerySuccessor,deriveApprovedMediumBakerySuccessor} from './pending-medium-bakery-successor.mjs';
import {approvedHighrockRoofSuccessor,deriveApprovedHighrockRoofSuccessor} from './pending-highrock-roof-successor.mjs';
import {hailweftStockSuccessor,deriveHailweftStockSuccessor} from './pending-hailweft-stock-successor.mjs';
import {approvedArcaneRoofSuccessors,deriveApprovedArcaneRoofSuccessor} from './pending-four-arcane-roof-successors.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources, readPinnedHearthDoors, readPinnedBlueprint, standardDoorsMatchPinned } from './pinned-builder-sources.mjs';
import { inspectPack5SourceAdmissibility } from './prestige-pack5-source-precheck.mjs';
import { isTwoDoorOriginal, twoDoorContract } from './two-door-plan.mjs';
import { publicTradeCategories } from './derived-trade-contract.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const hash=value=>sha(JSON.stringify(value));
const check=(ok,message)=>{if(!ok)throw Error(message);};
const classes=['village','town','city'];
// The stage codec rejects a repeated original type except for houses (placement-stage.mjs).
// Reject an already occupied type before opening terrain. No match here is never a site grant.
export function occupiedOriginalType(plots,id) {
  const type=key=>/^r[1-4][ab]?:([a-z0-9-]+):[a-z-]+:(small|medium|large):\d+$/.exec(key)?.[1];
  const wanted=type(id);
  return wanted && wanted!=='house' ? plots.find(plot=>type(plot.canonicalId)===wanted)?.canonicalId : undefined;
}

// Source consistency only. auditLighthouseNavigation still owns mounted collision,
// ground support, clearance and actual player access. No inferred stair facing.
export function checkAuthoredUpperRoute(blueprint,mounted,turns) {
  const identity=blueprint.architecturalIdentity;
  if(!Object.hasOwn(identity??{},'upperRoute'))return;
  const {approach,stairs,upperWalk}=identity.upperRoute??{};
  const cell=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger);
  const same=(p,q)=>cell(p)&&p.every((n,i)=>n===q[i]);
  check(cell(approach)&&blueprint.walkable?.some(p=>same(p,approach)),'upper-route-missing-ground-approach');
  check(Array.isArray(stairs)&&stairs.length&&Array.isArray(upperWalk)&&cell(upperWalk[0]),'upper-route-incomplete');
  const {width,depth}=blueprint.footprint;
  check([0,1,2,3].includes(turns),'upper-route-invalid-turn');
  const orient=([x,y,z])=>{
    const [u,v]=orientFoundationContact(x,z,width,depth,turns);
    return [u,y,v];
  };
  const stairAt=(rows,at)=>{
    const matches=rows.filter(p=>same(p.at,at));
    if(matches.length===1&&matches[0].role==='stair'&&matches[0].asset==='pack2:017')return matches[0];
  };
  let previous=orient(approach);
  for(const [i,step] of stairs.entries()){
    const {at,yaw,landing}=step??{};
    const where=' step '+(i+1)+' at '+JSON.stringify(at);
    check(cell(at)&&cell(landing),'upper-route-incomplete'+where);
    const raw=stairAt(blueprint.placements,at),active=stairAt(mounted.staticPlacements,at);
    check(raw&&active,'upper-route-missing-or-ambiguous-stair'+where);
    check([0,1,2,3].includes(yaw)&&raw.orientation!=null&&raw.orientation!=='none',
      'upper-route-unresolved-direction'+where);
    check(raw.orientation===active.orientation&&resolveHearthCell(active).orientation===yaw,
      'upper-route-direction-mismatch'+where);
    // The high half of Pack 2 stair 017 lies opposite its facing.
    const [dx,dz]=[[0,1],[-1,0],[0,-1],[1,0]][(yaw+turns)%4];
    const [x,y,z]=orient(at);
    check(same(previous,[x-dx,y,z-dz]),'upper-route-disconnected-approach'+where);
    previous=orient(landing);
    check(same(previous,[x+dx,y+1,z+dz]),'upper-route-inconsistent-landing'+where);
  }
  check(same(previous,orient(upperWalk[0])),'upper-route-disconnected-upper-walk');
  return {state:'source-consistent',stairs:stairs.length,turns};
}

// Run once per batch. All code loaded below comes from the pinned checkout, never an input export name.
export async function openPendingPrestigeSources(builder,production,{geometryDirectory}={}) {
  const frozen=await openPinnedBuilderSources(builder);
  check(frozen.builderHead===pins.expectedBuilderHead,'foreign-builder');
  const load=name=>import(pathToFileURL(resolve(builder,name)));
  const {createHearthFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs');
  const {planBuildingPlacement,createPlacementContract}=await load('src/building-pool/unified/placement.mjs');
  const overlays=new Map();
  async function inspect(canonicalId) {
    const original=frozen.sources.get(canonicalId), registered=production.catalog.get(canonicalId);
    check(original && registered,'unknown-original');
    if(canonicalId==='r3a:mining-workshop:enchanted-forest:medium:1')throw Error('Mining327 original structural hold and private entry weather exposure unresolved');
    const localRequest=sourceLocalDeveloperRequest(canonicalId);if(localRequest)return openExactSourceLocalDeveloperSource({request:localRequest,original,registered,frozen,geometryDirectory});
    const {approvedSaffronRiverbendSuccessor,deriveApprovedSaffronRiverbendSuccessor}=await import('./pending-approved-saffron-riverbend-successor.mjs');
    const repaired=approvedSaffronRiverbendSuccessor(canonicalId);
    if(repaired)check(original.version===repaired.predecessor&&original.versionBasis!=='compiled-cells-and-source','changed-frozen-approved-structural-predecessor');
    const mossglen=canonicalId==='r2:butcher:enchanted-forest:large:04'?await import('./pending-mossglen-successor.mjs'):null;
    if(mossglen)check(original.version===mossglen.mossglenSuccessor.predecessor&&original.versionBasis!=='compiled-cells-and-source','changed-frozen-mossglen-predecessor');
    const bakeryRepair=approvedMediumBakerySuccessor(canonicalId);if(bakeryRepair)check(original.version===bakeryRepair.predecessor&&original.versionBasis!=='compiled-cells-and-source','changed-frozen-medium-bakery-predecessor');
    const armorerRepair=approvedArmorerRoofSuccessor(canonicalId);if(armorerRepair)check(original.version===armorerRepair.predecessor&&original.versionBasis!=='compiled-cells-and-source','changed-frozen-armorer-roof-predecessor');
    const hailweftRepair=canonicalId===hailweftStockSuccessor.canonicalId?hailweftStockSuccessor:null;if(hailweftRepair)check(original.version===hailweftRepair.predecessor&&original.versionBasis!=='compiled-cells-and-source','changed-frozen-hailweft-predecessor');
    const arcaneRepair=canonicalId===approvedHighrockRoofSuccessor.canonicalId?approvedHighrockRoofSuccessor:approvedArcaneRoofSuccessors.find(r=>r.canonicalId===canonicalId);if(arcaneRepair)check(original.version===arcaneRepair.predecessor&&original.versionBasis!=='compiled-cells-and-source','changed-frozen-arcane-roof-predecessor');
    const shopRepair=desertShopLineage(canonicalId),rimRepair=arcaneRimLineage(canonicalId);
    const palecreekRepair=palecreekLineage(canonicalId);
    const envelopeRepair=poolEnvelopeLineage(canonicalId);
    const fascia=guildFascia(canonicalId);if(fascia)check(original.version===fascia.previous&&original.versionBasis!=='compiled-cells-and-source','wrong-guildhall-predecessor');
    const gp=exactGreenhousePotion(canonicalId);if(gp)check(original.version===gp.frozen&&original.versionBasis!=='compiled-cells-and-source','wrong-greenhouse-potion-frozen-predecessor');
    const bankRepair=exactBank(canonicalId);if(bankRepair)check(original.version===bankRepair.old&&original.versionBasis!=='compiled-cells-and-source','wrong-bank-predecessor');
    const barracksRepair=barracksStockAlcoveSource(canonicalId);if(barracksRepair)check(original.version===barracksRepair.predecessor&&original.versionBasis!=='compiled-cells-and-source','wrong-barracks-alcove-predecessor');
    const miningRepair=miningInsetLineage(canonicalId);if(miningRepair)check(original.version===miningRepair.previous&&original.versionBasis!=='compiled-cells-and-source','wrong-mining-inset-predecessor');
    const fittedRepair=fitted.profiles.find(p=>p.canonicalId===canonicalId);if(fittedRepair)check(original.version===fittedRepair.previous&&original.versionBasis!=='compiled-cells-and-source','wrong-fitted-bearing-predecessor');
    const graniteRepair=canonicalId===graniteglow450Successor.canonicalId?graniteglow450Successor:null;if(graniteRepair)check(original.version===graniteRepair.predecessor&&original.versionBasis!=='compiled-cells-and-source','changed-frozen-graniteglow450-predecessor');
    const carpenterRepair=exactCarpenterSeat(canonicalId);if(carpenterRepair)check(original.version===carpenterRepair.previous&&original.versionBasis!=='compiled-cells-and-source','wrong-carpenter-seat-predecessor');
    const stock=exactStockWorkshop(canonicalId);if(stock)check(original.version===stock.old&&original.versionBasis!=='compiled-cells-and-source','wrong-stock-workshop-predecessor');
    const inset=insetMasonPilots.find(p=>p.canonicalId===canonicalId),insetRepair=Boolean(inset);if(insetRepair)check(original.version===inset.previous,'wrong inset masonry predecessor');
    const w=exactWorkshop(canonicalId);if(w)check(original.version===w.old&&original.versionBasis!=='compiled-cells-and-source','wrong-workshop-predecessor');
    const beacon=canonicalId===frost.id;if(beacon)check(original.version===frost.old&&original.versionBasis!=='compiled-cells-and-source','wrong-frostwake-source');
    const sourceVersion=graniteRepair?graniteRepair.sourceVersion:fittedRepair?fittedRepair.sourceVersion:carpenterRepair?carpenterRepair.sourceVersion:barracksRepair?barracksRepair.sourceVersion:miningRepair?miningRepair.sourceVersion:insetRepair?inset.sourceVersion:beacon?frost.next:gp?.next??bankRepair?.next??stock?.next??w?.next??fascia?.version??envelopeRepair?.sourceVersion??palecreekRepair?.sourceVersion??shopRepair?.sourceVersion??rimRepair?.sourceVersion??hailweftRepair?.sourceVersion??arcaneRepair?.sourceVersion??armorerRepair?.sourceVersion??repaired?.sourceVersion??(mossglen?mossglen.mossglenSuccessor.sourceVersion:bakeryRepair?bakeryRepair.sourceVersion:original.version), subject={canonicalId,sourceVersion};
    requireNewAlphaBuilding(subject);
    check(!registered.sourceVersion && !registered.placement && registered.settlements.length===0,'occupied-production-row');
    check(frozen.git('rev-parse',frozen.builderHead+':'+original.sourcePath)===original.sourceBlob,'changed-producer');
    let inspected;
    if(geometryDirectory&&original.versionBasis!=='compiled-cells-and-source'&&canonicalId.startsWith('r4:schoolhouse:')){
      const entry=frozen.inherited.get(canonicalId),fixturePath='docs/building-pool/unified/qualification/fixture-placement-candidates.json'; check(frozen.git('hash-object',fixturePath)===frozen.git('rev-parse',frozen.builderHead+':'+fixturePath),'changed-fixture-index'); const fixtureIndex=JSON.parse(await readFile(resolve(builder,fixturePath),'utf8'));
      check(fixtureIndex.schema==='mythwrought.unified-fixture-placement-candidates.v1'&&Array.isArray(fixtureIndex.rows),'unverified-fixture-index');
      const matching=fixtureIndex.rows.filter(r=>r.canonicalId===canonicalId&&r.sourceVersion===sourceVersion);
      if(entry?.sourceVersion===sourceVersion&&entry.category==='schoolhouse'&&!matching.length){
        const {blueprint}=await readPinnedBlueprint(frozen.inherited,original,geometryDirectory);
        inspected={entry,fixture:null,blueprint};
      }
    }
    if(geometryDirectory&&canonicalId==='r1:stable:enchanted-forest:small:001'){const source=await readPinnedBlueprint(frozen.inherited,original,geometryDirectory);inspected={entry:frozen.inherited.get(canonicalId),fixture:null,blueprint:source.blueprint};}
    inspected??=await frozen.inherited.inspectPlacementSource(canonicalId,original.version);
    const {entry}=inspected,fixture=(gp||bankRepair||repaired||arcaneRepair||hailweftRepair||graniteRepair||palecreekRepair||envelopeRepair)?null:inspected.fixture;
    const originalBlueprint=inspected.blueprint, predecessorPayload=authenticatePinnedBlueprint(originalBlueprint,original);
    const blueprintBeforeGP=graniteRepair?deriveGraniteglow450Successor(originalBlueprint):fittedRepair?{...structuredClone(originalBlueprint),...(fittedRepair.stockPosts?{placements:[...structuredClone(originalBlueprint.placements),...structuredClone(fittedRepair.stockPosts)]}:{}),localBearings:structuredClone(fittedRepair.profile)}:carpenterRepair?deriveCarpenterSeatSource(canonicalId,originalBlueprint):barracksRepair?deriveBarracksStockAlcove(originalBlueprint):miningRepair?deriveMiningInsetSource(originalBlueprint):insetRepair?(inset===insetMountainPilot?deriveInsetMountainPilot(originalBlueprint) :inset===insetDesertPilot?deriveInsetDesertPilot(originalBlueprint):masonStockThreeSource(canonicalId)?deriveMasonStockThree(originalBlueprint):deriveInsetMasonPilot(originalBlueprint)):beacon?deriveFrostwake(original,originalBlueprint):bankRepair?deriveBank(canonicalId,originalBlueprint):stock?deriveStockWorkshop(canonicalId,originalBlueprint):w?deriveWorkshop(canonicalId,originalBlueprint):fascia?deriveGuildFascia(original,originalBlueprint):envelopeRepair?derivePoolEnvelope(original,originalBlueprint):palecreekRepair?derivePalecreek(original,originalBlueprint):shopRepair?deriveDesertShop(original,originalBlueprint):rimRepair?deriveArcaneRim(original,originalBlueprint):hailweftRepair?deriveHailweftStockSuccessor(originalBlueprint):arcaneRepair?(canonicalId===approvedHighrockRoofSuccessor.canonicalId?deriveApprovedHighrockRoofSuccessor(originalBlueprint):deriveApprovedArcaneRoofSuccessor(originalBlueprint)):armorerRepair?deriveApprovedArmorerRoofSuccessor(canonicalId,originalBlueprint):repaired?deriveApprovedSaffronRiverbendSuccessor(originalBlueprint):mossglen?mossglen.deriveMossglenSuccessor(originalBlueprint):bakeryRepair?deriveApprovedMediumBakerySuccessor(originalBlueprint):originalBlueprint;
    const blueprint=gp?deriveGreenhousePotion(canonicalId,blueprintBeforeGP):blueprintBeforeGP;
    const transferOriginal=graniteRepair?{...original,version:sourceVersion,placements:graniteRepair.rows}:fittedRepair?{...original,version:sourceVersion,placements:fittedRepair.sourceRows}:carpenterRepair?{...original,version:sourceVersion,placements:carpenterRepair.sourceRows}:barracksRepair?{...original,version:sourceVersion,placements:barracksRepair.rows}:miningRepair?{...original,version:sourceVersion,placements:miningRepair.rows}:hailweftRepair?{...original,version:sourceVersion,placements:blueprint.voxels.length}:insetRepair?{...original,version:sourceVersion,placements:inset.rows}:gp?{...original,version:sourceVersion,placements:gp.placements}:beacon?{...original,version:sourceVersion,placements:blueprint.placements.length}:bankRepair?{...original,version:sourceVersion,placements:blueprint.voxels.length}:stock?{...original,version:sourceVersion,placements:original.placements+stock.additions.length+stock.braces.length}:w?{...original,version:sourceVersion,placements:original.placements+w.add.length+(w.additionalRails?.length??0)+(w.overheadAdded??0)}:fascia?{...original,version:sourceVersion,placements:blueprint.cells.length}:envelopeRepair||palecreekRepair||shopRepair||rimRepair||arcaneRepair||armorerRepair||repaired||mossglen||bakeryRepair?{...original,version:sourceVersion}:original;
    const payloadSha256=authenticatePinnedBlueprint(blueprint,transferOriginal);check(original.versionBasis==='compiled-cells-and-source'||payloadSha256===sourceVersion,'requires-separate-payload-version');
    const readTransfer=()=>({original:structuredClone(transferOriginal),payload:Buffer.from(JSON.stringify(blueprint)),payloadSha256});
    if(fittedRepair)check(hash(blueprint)===fittedRepair.sourceVersion,'wrong-fitted-bearing-successor');
    const {category,biome,size}=entry;
    assert.deepEqual([registered.category,registered.biome,registered.size,entry.sourceVersion],[category,biome,size,original.version]);
    const eligibleClasses=classes.filter(c=>isSettlementSizeEligible(c,size));
    const ordinaryClasses=eligibleClasses.filter(classification=>production.acceptsSite({biome,classification}));
    // Opening a reviewed original for a detached Town probe gives it no generation weight.
    if (category === 'stable' && caravanShelters.some(p => p.canonicalId === canonicalId)) {
      const {openCaravanStable} = await import('./caravan-stable-source.mjs');
      const exact = await openCaravanStable(builder, canonicalId);
      const {placement, policy} = exact;
      const mounted = exact.mount(blueprint);
      const contractSha256 = hash(placement);
      check(eligibleClasses.includes(policy.settlement) && policy.sourceVersion === sourceVersion &&
        contractSha256 === policy.placementContractSha256, 'changed-original-animal-shelter');
      return {placement,readTransfer,mounted,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
        sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256,dimensions:placement.dimensions,
        contacts:placement.foundations.length,turns:0,state:'source-bound-only',basis:'registered-hearth-intrinsic',
        requires:['prefab-receipt','two-installed-stable-witnesses','owner-review']},retainedRefusal:'requires-stock-stable-receiver'};
    }
    // The approved original stall-divider receipt pairs these authored cells. Reopen
    // that receipt instead of asking the generic single-cell resolver to guess.
    if(canonicalId==='r1:stable:enchanted-forest:medium:002'||canonicalId==='r1:stable:desert:medium:002'||canonicalId==='r1:stable:enchanted-forest:small:001'||canonicalId==='r1:stable:snow:medium:002'){
      const {openPendingStable}=await import('./prepare-initial-stable.mjs');
      const contractSha256=canonicalId==='r1:stable:snow:medium:002'?'52b3687df970ca0b5e3d8b6eb90302e4015499f6ca484ff014bf83751ecbe9c4':canonicalId==='r1:stable:enchanted-forest:small:001'?'c07b81785841c6fc8b1d784fd832ec39ebc2c4029b95dcb7420997ec48e375b9':canonicalId==='r1:stable:desert:medium:002'?'95eb1a98bbe1faca5a820a98574c33f09f42850e496a9d8c6645af1ca1e2ad34':'a29c12bad982df23cb1c76450095b6f6cf477a742d4b09df6279ed1f5a8fa5ed';
      const reviewed=canonicalId==='r1:stable:enchanted-forest:small:001'?await (await import('./pending-mossbridge-source.mjs')).openMossbridgeSource(builder,{...subject,placementContractSha256:contractSha256},geometryDirectory):await openPendingStable(builder,{...subject,placementContractSha256:contractSha256});
      const placement=reviewed.catalog.get(canonicalId).placement;
      const mounted=reviewed.mount(blueprint);
      check(hash(placement)===contractSha256&&ordinaryClasses.includes('village'),'incompatible-reviewed-stable-contract');
      return {placement,readTransfer,mounted,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
        sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256,dimensions:placement.dimensions,
        contacts:placement.foundations.length,turns:0,state:'source-bound-only',basis:'reviewed-original-stall-dividers',
        requires:['prefab-receipt','two-installed-stable-witnesses','owner-review']},retainedRefusal:'requires-stock-stable-receiver'};
    }
    // Theaters and temples of the r2 family share one entrance receiver. A Large one has no Village weight, so it uses a Town.
    const publicTrade=publicTradeCategories.includes(category),publicNext=category==='temple'?
      {requires:['prefab-receipt','two-installed-self-service-altars','owner-review'],retained:'requires-self-service-altar-proof'}:
      {requires:['prefab-receipt','site-evidence','owner-review'],retained:'requires-initial-theater-receiver'};
    const largeTheater=publicTrade&&!eligibleClasses.includes('village')&&eligibleClasses.includes('town');
    const theaterSite={classification:largeTheater?'town':'village',biome},theaterClass=largeTheater?{settlement:'town'}:{};
    if(publicTrade && fixture && (ordinaryClasses.includes('village')||largeTheater)){
      const {hasArchivedAdjacentTheaterLeaves,openPendingTheater,theaterInputs}=await import('./paired-theater-frontage.mjs');
      if(hasArchivedAdjacentTheaterLeaves(blueprint,fixture.placement)){
        const placementContractSha256=hash(fixture.placement);
        const source={...subject,placementContractSha256};
        const reviewed=await openPendingTheater(builder,source);
        const {placement,expectedNavigation}=theaterInputs(reviewed,source,theaterSite);
        // Opt-in rotating request. The fixed initial request stays byte-identical, so a
        // running turn-0 proof keeps its ticket. The archived receipt transfers no site.
        let rotatingProof;
        try {
          const {archivedTheaterTurnContracts}=await import('./paired-theater-frontage.mjs');
          const {createTradeFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs');
          const {turnContracts,refusedTurns}=archivedTheaterTurnContracts(blueprint,fixture,createTradeFixtureContract);
          const rotatingSource={...source,turnContracts};
          theaterInputs(await openPendingTheater(builder,rotatingSource),rotatingSource,theaterSite);
          rotatingProof={turnContracts,refusedTurns,rotatingRequest:{producer:'frozen-builder',source:rotatingSource}};
        } catch(error) { rotatingProof={rotatingRefusal:error.message}; }
        return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
          sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:placementContractSha256,
          turns:reviewed.turns,dimensions:placement.dimensions,contacts:placement.foundations.length,
          entrances:placement.entrances,targets:blueprint.routeTargets,voxels:blueprint.voxels.length,
          basis:'archived-adjacent-trade-frontage',intrinsic:{builderEvidenceSha256:reviewed.evidenceSha256,
            preservedDoorPairs:2,reachedPositions:expectedNavigation,siteProofTransferred:false},
          state:'pending-source-derived',initialRequest:{producer:'frozen-builder',source},
          ...rotatingProof,...theaterClass,
          receiver:'--pending-theater',requires:publicNext.requires},
          retainedRefusal:publicNext.retained};
      }
    }
    if(publicTrade && !fixture && (ordinaryClasses.includes('village')||largeTheater)) {
      const {nativeTheaterContract}=await import('./paired-theater-frontage.mjs');
      const {createTradeFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs');
      const {traceTradeNavigation}=await load('tools/building-pool/trace-trade-navigation.mjs');
      if(blueprint.voxels.some(v=>v.material==='pack5:086'&&!v.physicalVariant)) {
        const {prepareReviewedInactiveTheaterFixtures}=await import('../../src/civilization/original-trade-shop-fixtures.mjs');
        await prepareReviewedInactiveTheaterFixtures(blueprint,sourceVersion);
      }
      const {prepareAuthoredStageStairs,readPreparedAuthoredStageStairs,requiresAuthoredStageStairs}=await import('../../src/civilization/authored-stage-stair-receiving.mjs');
      if(requiresAuthoredStageStairs(blueprint))
        check(await prepareAuthoredStageStairs(blueprint,sourceVersion),'unverified-authored-stage-stairs');
      let bound;
      try{bound=nativeTheaterContract(blueprint,original,createTradeFixtureContract,traceTradeNavigation);}
      catch(error){
        // A temple whose source leaves a target or an altar look open stays closed and names that exact gap.
        if(category!=='temple')throw error;
        return {report:{...subject,sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,category,biome,size,eligibleClasses,ordinaryClasses,
          state:'refused',reason:'requires-different-entrance-receiver',detail:error.message.slice(0,200),outside:[]}};
      }
      const {placement,targets,turnContracts,refusedTurns}=bound;
      // Symbolic stage stairs do not declare a traversable upper route. Keep
      // the actual authored targets intact and expose the ambiguity to authors.
      const symbolic=blueprint.voxels.filter(v=>v.shapeRotationStatus==='unresolved-symbolic'&&
        v.lowerLanding&&v.upperLanding).map(({x,y,z,lowerLanding,upperLanding})=>({at:[x,y,z],lowerLanding,upperLanding}));
      const contractSha256=hash(placement);
      const authorFeedback=symbolic.length?{reason:'unresolved-symbolic-stairs',cells:symbolic}:null;
      let exactResolvedStairTransfer=false;
      if(authorFeedback&&canonicalId==='r2:theater:enchanted-forest:medium:01'){
        const {resolveAuthoredStageStairs}=await import('./authored-stage-stairs.mjs');
        const resolved=resolveAuthoredStageStairs(blueprint,sourceVersion);
        if(resolved.ok){
          authorFeedback.sourceResolution=resolved;
          authorFeedback.receiverReadiness='requires-native-authored-stair-and-site-proof';
          const prepared=readPreparedAuthoredStageStairs(blueprint,sourceVersion);
          const exactRows=rows=>rows.map(({at,asset,orientation,variant})=>({at,asset,orientation,variant}));
          const unresolved=blueprint.voxels.filter(v=>v.shapeRotationStatus==='unresolved-symbolic');
          exactResolvedStairTransfer=requiresAuthoredStageStairs(blueprint)&&resolved.sourceVersion===sourceVersion&&
            prepared?.length===2&&symbolic.length===2&&unresolved.length===2&&resolved.choices.length===2&&
            hash(exactRows(prepared))===hash(exactRows(resolved.choices))&&
            hash(symbolic.map(s=>s.at))===hash(prepared.map(s=>s.at))&&
            resolved.choices.every(c=>c.sourceClearance.forward&&c.sourceClearance.reverse);
          if(exactResolvedStairTransfer)authorFeedback.receiverReadiness='exact-source-transfer-ready-site-proof-still-required';
        }
      }
      // Expose only the exact stock canonical contract/payload to the guarded owner writer.
      // Site, role, and approval receipts are still independently required.
      return {...((!symbolic.length||exactResolvedStairTransfer)&&{placement,readTransfer}),report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,sourcePath:original.sourcePath,
        sourceBlob:original.sourceBlob,contractSha256,turns:placement.orientations[0],turnContracts,refusedTurns,
        dimensions:placement.dimensions,contacts:placement.foundations.length,
        entrance:placement.entrances[0],...(placement.entrances.length>1&&{entrances:placement.entrances}),targets,voxels:blueprint.voxels.length,state:'pending-source-derived',
        ...(authorFeedback&&{authorFeedback}),
        basis:placement.entrances.length===2?'derived-recessed-paired-trade-frontage':'single-trade-constructor',initialRequest:{producer:'frozen-builder',source:{...subject,placementContractSha256:contractSha256,turnContracts}},...theaterClass,
        receiver:'--pending-theater',requires:publicNext.requires},
        retainedRefusal:publicNext.retained};
    }
    // Exact creator-reviewed small general stores: source-owned fixture choices
    // and declared role only. Native placement, paid workday and owner review
    // remain independent; no candidate approval can be inferred here.
    // A medium butcher also has an archived Builder fixture for another turn or budget; its exact row pins its own contract.
    const townPet = category === 'pet-shop' && isRegisteredTownPetShop({canonicalId,sourceVersion});
    const townTailor=category==='tailor'&&registeredTownTailorSource({canonicalId,sourceVersion});
    const merchantClass = size === 'large' && (['potion-shop','magic-shop','butcher'].includes(category) || townPet || townTailor || canonicalId==='r2:bookshop:desert:large:04') ? 'town' : 'village';
    if(['general-store','bookshop','tailor','jeweler','butcher','potion-shop','magic-shop','pet-shop'].includes(category)&&(!fixture||category==='butcher'||townTailor||(category==='tailor'&&[["r2:tailor:mountain:small:02","d6f33d36f91781b6944ffae574fabb36ddd8f33779bf7542e237ab3abc30cc95"],["r2:tailor:mountain:medium:01","7fab3091f79d3946e1f8f7dfd081ffdbd471f2bba7184e91c9f17f424dea788b"],["r2:tailor:temperate:medium:04","7e245589db6538f2687554b9d431eb32e42ae7ef1c0e8fbcd9e5079ecd64e02b"]].some(([id,version])=>id===canonicalId&&version===sourceVersion)))&&(merchantClass==='town'?eligibleClasses:ordinaryClasses).includes(merchantClass)){
      const {generalStoreSources,prepareReviewedGeneralStore,reviewedGeneralStorePlacement,reviewedShopSize}=await import('../../src/civilization/original-general-store.mjs');
      const source=generalStoreSources.find(s=>s.canonicalId===canonicalId&&(!fittedRepair||s.sourceVersion===sourceVersion));
      if(source){
        check(source.sourceVersion===sourceVersion&&source.biome===biome&&size===reviewedShopSize(source)&&(source.settlement??'village')===merchantClass,'unsupported-reviewed-general-store-source');
        if(envelopeRepair)check(source.placementSha256===envelopeRepair.placementSha256,'changed-pool-envelope-contract');
        if(shopRepair&&!envelopeRepair)check(source.placementSha256===shopRepair.placementSha256,'changed-desert-shop-contract');
        if(rimRepair)check(source.placementSha256===rimRepair.placementSha256,'changed-arcane-rim-contract');
        if(hailweftRepair)check(source.placementSha256===hailweftRepair.placementSha256,'changed-hailweft-contact-contract');
        const prepared=await prepareReviewedGeneralStore(blueprint,sourceVersion);
        check(prepared&&prepared.authority===false,'unverified-reviewed-general-store-fixtures');
        const {createTradeFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs');
        const {createPlacementContract}=await load('src/building-pool/unified/placement.mjs');
        const stock=createTradeFixtureContract(blueprint,{sourceVersion,turns:0,maxFoundationCells:inspected.foundations.length*4});
        const placement=await reviewedGeneralStorePlacement(blueprint,sourceVersion,stock,createPlacementContract);if(graniteRepair)requireGraniteglow450Successor(blueprint,placement);
        check(placement&&hash(placement)===source.placementSha256&&placement.entrances.length===(source.paired?2:1),'changed-reviewed-general-store-contract');
        return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,
          contractSha256:hash(placement),dimensions:placement.dimensions,contacts:placement.foundations.length,entrances:placement.entrances,turns:0,
          sourceRole:prepared.role,sourceFixtureChoices:prepared.choices,sourceOwnedUpper:prepared.skip,sourceLanternMoves:prepared.moves,sourceLanternSupports:prepared.supports,state:'source-bound-only',basis:'reviewed-original-general-store',
          requires:['prefab-receipt','two-installed-'+merchantClass+'-merchant-jobs','owner-review']},retainedRefusal:'requires-general-store-native-receiver'};
      }
    }
    // Both recessed lanes and the oven-to-counter route must match the exact registered original.
    if (category === 'bakery' && ordinaryClasses.includes('village')) {
      const { villageBakeryForPlot } = await import('../../src/civilization/original-village-bakeries.mjs');
      const source = villageBakeryForPlot({ canonicalId, sourceVersion, turns: 0 });
      if (source) {
        const { villageBakeryPlacement } = await import('./village-bakery-source.mjs');
        const { createTradeFixtureContract } = await load('tools/building-pool/fixture-placement-contracts.mjs');
        const placement = villageBakeryPlacement(blueprint, source, createTradeFixtureContract, createPlacementContract);
        return { placement, readTransfer, report: { ...subject, category, biome, size, eligibleClasses, ordinaryClasses,
          sourcePath: original.sourcePath, sourceBlob: original.sourceBlob, contractSha256: hash(placement),
          dimensions: placement.dimensions, contacts: placement.foundations.length, entrances: placement.entrances, turns: 0,
          state: 'source-bound-only', basis: 'registered-village-bakery',
          requires: ['prefab-receipt', 'two-installed-village-bakery-jobs', 'owner-review'] },
          retainedRefusal: 'requires-village-bakery-native-receiver' };
      }
    }
    // Exact registered small Village butchers. The stock trade constructor and stock butcher fixture choice own every
    // cell; this binds the source only. A real placement, workday and trade stay independent.
    if(category==='butcher'&&!fixture&&ordinaryClasses.includes('village')){
      const {villageButcherForPlot}=await import('../../src/civilization/original-village-butchers.mjs');
      const source=villageButcherForPlot({canonicalId,sourceVersion,turns:0});
      if(source){
        const {villageButcherPlacement}=await import('./village-butcher-source.mjs');
        const {createTradeFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs');
        const placement=villageButcherPlacement(blueprint,source,createTradeFixtureContract);
        return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,
          contractSha256:hash(placement),dimensions:placement.dimensions,contacts:placement.foundations.length,entrances:placement.entrances,turns:0,
          state:'source-bound-only',basis:'registered-village-butcher',
          requires:['prefab-receipt','two-installed-village-butcher-jobs','owner-review']},retainedRefusal:'requires-village-butcher-native-receiver'};
      }
    }
    // Module plans have openings, not Hearth portals. Derive the *same bytes* as native
    // placement, including Builder's contract ordering. No navigation or site grant here.
    if(!fixture && /^r3a?:/.test(canonicalId) && Array.isArray(blueprint.modules)){
      const {originalModulePlacement}=await import('./original-module-placement.mjs');
      const {isOriginalModuleBlueprint,originalModuleStaticPlacements}=await import('../../src/civilization/settlement-materializer.mjs');
      check(isOriginalModuleBlueprint(blueprint) && !original.pairedDoorOverlay,'unsupported-module-source');
      const {x,y,z}=blueprint.envelope;
      assert.deepEqual([blueprint.type,blueprint.biome,blueprint.size,x,y,z],[category,biome,size,0,0,0]);
      const placement=createPlacementContract(originalModulePlacement(blueprint,sourceVersion,biome));
      assert.deepEqual(placement.dimensions,original.dimensions);
      assert.deepEqual(placement.foundations,inspected.foundations);
      // Generic inspector omits the exact original forge module's authored opening.
      // Its source version and exact south-facing opening are independently pinned; do not infer an entrance from other geometry.
      const forge=category==='blacksmith'&&(await import('../../src/civilization/original-blacksmith-workplace.mjs')).smallForgeCandidates.find(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion);
      if(forge){
        assert.equal(blueprint.openings.length,1);
        assert.deepEqual(placement.entrances,blueprint.openings.map(({x,y,z,facing})=>({at:[x,y,z],facing,road:true})));
        assert.deepEqual(placement.entrances,[{at:forge.entrance??[6,2,biome==='snow'?17:15],facing:'south',road:true}]);
      }else assert.deepEqual(placement.entrances,inspected.entrances.map(({at,facing})=>({at,facing,road:true})));
      const armorerRole=armorerRepair?(await import('../../src/civilization/original-armorers.mjs')).armorerForPlot({canonicalId,sourceVersion,turns:0}):null;
      if(armorerRepair)check(armorerRole?.classification==='town'&&eligibleClasses.includes('town')&&armorerRole.placementContractSha256===hash(placement),'unverified-successor-town-armorer-role');
      const cells=originalModuleStaticPlacements(blueprint,sourceVersion);
      check(cells.length>0,'missing-module-cells');
      if(fittedRepair){const role=category==='blacksmith'?forge:category==='armorer'?(await import('../../src/civilization/original-armorers.mjs')).armorerForPlot({...subject,turns:0}):(await import('../../src/civilization/original-village-lumberyards.mjs')).villageLumberyardForPlot({...subject,turns:0});check(role?.placementContractSha256===fittedRepair.placementContractSha256&&role.priorRoleCredit===false&&role.priorPlacementCredit===false&&cells.length===fittedRepair.sourceRows&&hash(placement)===fittedRepair.placementContractSha256,'wrong-fitted-bearing-contract');}
      if(carpenterRepair){requireCarpenterSeatSuccessor(canonicalId,blueprint,placement);const role=(await import('../../src/civilization/original-material-workshops.mjs')).materialWorkshopForPlot({...subject,turns:0});check(role?.placementContractSha256===carpenterRepair.contractSha256&&role.priorRoleCredit===false&&role.priorPlacementCredit===false&&cells.length===carpenterRepair.sourceRows,'wrong-carpenter-seat-contract');}
      if(miningRepair){const role=(await import('../../src/civilization/original-material-workshops.mjs')).materialWorkshopForPlot({...subject,turns:0});check(hash(placement)===miningRepair.placementContractSha256&&role?.placementContractSha256===miningRepair.placementContractSha256&&role.priorRoleCredit===false&&role.priorPlacementCredit===false&&cells.length===miningRepair.rows,'wrong-mining-inset-contract');}
        if(stock){
          requireStockWorkshopSuccessor(canonicalId,blueprint,placement);
        const role=(await import('../../src/civilization/original-material-workshops.mjs')).materialWorkshopForPlot({...subject,turns:0});
        check(role?.placementContractSha256===stock.contract&&role.priorRoleCredit===false&&role.priorPlacementCredit===false&&cells.length===transferOriginal.placements,'wrong-stock-workshop-contract');
      }
      if(insetRepair){const role=(await import('../../src/civilization/original-stonemasons.mjs')).stonemasonForPlot({...subject,turns:0});check(hash(placement)===inset.placementContractSha256&&role?.placementContractSha256===inset.placementContractSha256&&role.priorRoleCredit===false&&role.priorPlacementCredit===false&&cells.length===inset.rows,'Wrong inset masonry source contract');}
      if(w){
        const lookup=category==='carpenter'?(await import('../../src/civilization/original-material-workshops.mjs')).materialWorkshopForPlot:(await import('../../src/civilization/original-stonemasons.mjs')).stonemasonForPlot;
        check(hash(placement)===w.contract && lookup({...subject,turns:0})?.placementContractSha256===w.contract && cells.length===original.placements+w.add.length+(w.additionalRails?.length??0)+(w.overheadAdded??0),'wrong-workshop-contract');
      }
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
        sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:hash(placement),
        dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,
        openings:inspected.entrances,cells:cells.length,state:'source-bound-only',basis:'frozen-original-module',...(armorerRole&&{registeredRoleClass:'town',qualificationClasses:['town'],priorRoleCredit:false}),...(stock&&{sourceLineage:'stock-preserving-source-only',priorRoleCredit:false,priorPlacementCredit:false}),
        requires:['prefab-receipt','site-evidence','owner-review']},retainedRefusal:'requires-module-placement-receiver'};
    }
    // Frozen palace public-access originals carry no authored staffed service. This binding is not admission authority.
    if(!fixture && /^r4:castle-palace:(?:temperate|desert|snow|enchanted-forest|mountain):(?:small|medium|large):01$/.test(canonicalId)) {
      check(category==='castle-palace'&&blueprint.type===category&&blueprint.variant===1&&blueprint.biome===biome&&blueprint.size===size&&blueprint.architecturalNotes?.entrance==='unobstructed-gate'&&blueprint.cells.every(c=>!c.operational&&!c.workingMechanics&&!c.job),'unsupported-palace-public-access-source');
      const {prepareOriginalInstitution}=await import('./original-institution-placement.mjs');
      const {contract,overlay}=prepareOriginalInstitution(blueprint,sourceVersion,createPlacementContract);
      const placement=createPlacementContract({...contract,orientations:[0]});
      check(contract.orientations.includes(0)&&placement.entrances.length===1&&overlay.doors.length===0&&overlay.staticPlacements.length===original.placements,'incompatible-palace-public-access-contract');
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:hash(placement),dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,cells:overlay.staticPlacements.length,state:'source-bound-only',basis:'frozen-original-palace-public-access',requires:['prefab-receipt','two-installed-ordinary-public-access-sites','owner-review']},retainedRefusal:'requires-institution-placement-receiver'};
    }
    // Exact reviewed worker-free academy. Future family rows require source-version and contract pins.
    if(!fixture && isReviewedPassiveInstitutionId(canonicalId)) {
      const policy=requireReviewedPassiveSource(blueprint,sourceVersion);
      check(policy.id===canonicalId&&policy.category===category&&policy.biome===biome&&policy.size===size,'reviewed-passive-institution-subject-mismatch');
      const {prepareOriginalInstitution}=await import('./original-institution-placement.mjs');
      const {contract,overlay}=prepareOriginalInstitution(blueprint,sourceVersion,createPlacementContract);
      const placement=createPlacementContract({...contract,orientations:[0]});
      check(hash(placement)===policy.contract&&placement.entrances.length===1&&overlay.doors.length===policy.doors&&overlay.staticPlacements.length===original.placements,'incompatible-reviewed-passive-institution-contract');
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:hash(placement),dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,cells:overlay.staticPlacements.length,state:'source-bound-only',basis:'reviewed-frozen-passive-institution',requires:['prefab-receipt','two-installed-ordinary-public-access-sites','owner-review']},retainedRefusal:'requires-institution-placement-receiver'};
    }
    // Exact Snow City clerk source; proof covers turn 2. This binds source only,
    // never authorizes placement, an incomplete City, or the clerk job.
    if(!fixture && canonicalId==='r4:civic-hall:snow:medium:01') {
      check(sourceVersion==='e104fbaae7a122bb862c2a42a37701403c107106982b13a8616c7455cc1f6efc' &&
        category==='civic-hall' && biome==='snow' && size==='medium','unsupported-city-institution-source');
      const {prepareOriginalInstitution}=await import('./original-institution-placement.mjs');
      const {contract,overlay}=prepareOriginalInstitution(blueprint,sourceVersion,createPlacementContract);
      check(contract.orientations.includes(2)&&contract.entrances.length===1&&overlay.staticPlacements.length===original.placements,
        'incompatible-city-institution-contract');
      const placement=createPlacementContract({...contract,orientations:[2]});
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
        sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:hash(placement),
        dimensions:placement.dimensions,contacts:placement.foundations.length,turns:2,
        cells:overlay.staticPlacements.length,state:'source-bound-only',basis:'frozen-original-institution',
        requires:['prefab-receipt','site-evidence','owner-review']},retainedRefusal:'requires-institution-placement-receiver'};
    }
    // Source-only binding of the original Snow librarian's certified turn.
    if(!fixture && canonicalId==='r4:library:snow:medium:01') {
      check(sourceVersion==='2c80c30e7d6e27954e9006f9e27cdf6309f7443339302a063f5cdc23758ea611' &&
        category==='library' && biome==='snow' && size==='medium','unsupported-city-library-source');
      const {prepareOriginalInstitution}=await import('./original-institution-placement.mjs');
      const {contract,overlay}=prepareOriginalInstitution(blueprint,sourceVersion,createPlacementContract);
      check(contract.orientations.includes(0)&&contract.entrances.length===1&&overlay.staticPlacements.length===original.placements,
        'incompatible-city-library-contract');
      const placement=createPlacementContract({...contract,orientations:[0]});
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
        sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:hash(placement),
        dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,
        cells:overlay.staticPlacements.length,state:'source-bound-only',basis:'frozen-original-institution',
        requires:['prefab-receipt','site-evidence','owner-review']},retainedRefusal:'requires-institution-placement-receiver'};
    }
    // Exact authored Twin-Wing library, turn zero. This only binds Builder
    // geometry; two live ordinary Town receipts are still required by writer.
    if(!fixture && canonicalId==='r4:library:temperate:medium:01') {
      check(sourceVersion==='f6265cbc23984cb8f5503cbee7d18076e06ef390ca2b9bf4631b31fe4d97c25c' &&
        category==='library'&&biome==='temperate'&&size==='medium','unsupported-temperate-town-library-source');
      const {prepareOriginalInstitution}=await import('./original-institution-placement.mjs');
      const {contract,overlay}=prepareOriginalInstitution(blueprint,sourceVersion,createPlacementContract);
      const placement=createPlacementContract({...contract,orientations:[0]});
      check(hash(placement)==='4259e2dfbe6c2e558272afe42915b80f5339c3a854584684ce4b51b9c417d7bc'&&
        contract.entrances.length===1&&overlay.staticPlacements.length===original.placements,'incompatible-temperate-town-library-contract');
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
        sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:hash(placement),
        dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,
        cells:overlay.staticPlacements.length,state:'source-bound-only',basis:'frozen-original-institution',
        requires:['prefab-receipt','site-evidence','owner-review']},retainedRefusal:'requires-institution-placement-receiver'};
    }
    // Source-bound village healer. Registry is pinned, but real installed treatment, Save
    // and independent site proof remain required before any approval.
    const {ordinaryVillageHealerFor}=await import('../../src/civilization/ordinary-village-healer.mjs');
    const villageHealer=ordinaryVillageHealerFor({canonicalId,sourceVersion});
    if(!fixture && villageHealer) {
      check(sourceVersion===villageHealer.sourceVersion &&
        category==='healers-house'&&biome===villageHealer.biome&&size===villageHealer.size&&eligibleClasses.includes(villageHealer.settlement??'village'),'unsupported-registered-healer-source');
      const {prepareOriginalInstitution}=await import('./original-institution-placement.mjs');
      const {contract,overlay}=prepareOriginalInstitution(blueprint,sourceVersion,createPlacementContract);
      const placement=createPlacementContract({...contract,orientations:[0]});
      check(hash(placement)===villageHealer.placementContractSha256&&
        contract.entrances.length===1&&overlay.staticPlacements.length===original.placements,'incompatible-village-healer-contract');
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
        sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:hash(placement),
        dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,
        cells:overlay.staticPlacements.length,state:'source-bound-only',basis:'frozen-original-institution',
        requires:['prefab-receipt','two-installed-'+(villageHealer.settlement??'village')+'-healer-jobs','owner-review']},retainedRefusal:'requires-institution-placement-receiver'};
    }
    if (!fixture && category === 'bank') {
      const { bankPlacement, bankSource } = await import('../../src/civilization/bank-source.mjs');
      const source = bankSource(subject);
      check(source?.biome === biome && size === source.size &&
        (size === 'large' ? eligibleClasses.includes('town') : ordinaryClasses.includes('village')), 'unsupported-bank-source');
      const { createTradeFixtureContract } = await load('tools/building-pool/fixture-placement-contracts.mjs');
      const stock = createPlacementContract(createTradeFixtureContract(blueprint, { sourceVersion, turns: 0, maxFoundationCells: 3000 }));
      const placement = await bankPlacement(blueprint, stock, createPlacementContract);
      check(hash(placement) === source.placementSha256 && blueprint.voxels.length === transferOriginal.placements-(fittedRepair?.canonicalId==='r2:bank:enchanted-forest:small:02'?1:0),
        'incompatible-bank-contract');
      return { placement, readTransfer, report: { ...subject, category, biome, size, eligibleClasses, ordinaryClasses,
        sourcePath: original.sourcePath, sourceBlob: original.sourceBlob, contractSha256: hash(placement),
        dimensions: placement.dimensions, contacts: placement.foundations.length, turns: 0,
        cells: blueprint.voxels.length, state: 'source-bound-only', basis: size === 'large' ? 'registered-town-bank' : 'registered-village-bank',
        requires: ['prefab-receipt', size === 'large' ? 'two-installed-town-clerk-jobs' : 'two-installed-village-clerk-jobs', 'owner-review'] },
        retainedRefusal: 'requires-bank-placement-receiver' };
    }
    if (!fixture && fascia && category==='grand-archive') {
      const {prepareOriginalInstitution}=await import('./original-institution-placement.mjs');
      const {contract,overlay}=prepareOriginalInstitution(blueprint,sourceVersion,createPlacementContract);
      const placement=createPlacementContract({...contract,orientations:[0]});
      check(hash(placement)===fascia.contract && placement.entrances.length===1 &&
        overlay.staticPlacements.length===original.placements+fascia.at.length &&
        blueprint.spaces.some(s=>s.kind==='consultation-room'),'incompatible-archive-fascia');
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
        sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:hash(placement),
        dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,
        cells:overlay.staticPlacements.length,state:'source-bound-only',basis:'frozen-original-institution',
        requires:['prefab-receipt','two-installed-ordinary-public-access-sites','owner-review']},retainedRefusal:'requires-institution-placement-receiver'};
    }
    if (!fixture && (category === 'guildhall' || category === 'embassy')) {
      const { ledgerSource } = await import('../../src/civilization/ordinary-ledger-clerk.mjs');
      const source = ledgerSource({ ...subject, turns: 0 });
      // As for the town civic clerk, bind only the specific placed institution.
      // The full settlement generator's ordinaryClasses remain unchanged.
      check(source?.biome === biome && source.size === size &&
        (source.settlement === 'town' ? size === 'large' && eligibleClasses.includes('town') :
          source.settlement === 'village' && ordinaryClasses.includes('village')),
        'unsupported-ledger-source');
      const { prepareOriginalInstitution } = await import('./original-institution-placement.mjs');
      const { contract, overlay } = prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract);
      const placement = createPlacementContract({ ...contract, orientations: [0] });
      check(hash(placement) === source.placementSha256 && placement.entrances.length === 1 &&
        overlay.staticPlacements.length === original.placements+(fascia?.at.length??0) && (!fascia||hash(placement)===fascia.contract), 'incompatible-ledger-contract');
      return { placement, readTransfer, report: { ...subject, category, biome, size, eligibleClasses, ordinaryClasses,
        sourcePath: original.sourcePath, sourceBlob: original.sourceBlob, contractSha256: hash(placement),
        dimensions: placement.dimensions, contacts: placement.foundations.length, turns: 0,
        cells: overlay.staticPlacements.length, state: 'source-bound-only', basis: 'frozen-original-institution',
        requires: ['prefab-receipt', 'two-installed-' + source.settlement + '-clerk-jobs', 'owner-review'] },
        retainedRefusal: 'requires-institution-placement-receiver' };
    }
    const {villageCivicHallSources,townCivicHallSources}=await import('../../src/civilization/original-civic-hall.mjs');
    const villageClerk=villageCivicHallSources.find(row=>row.canonicalId===canonicalId)??townCivicHallSources.find(row=>row.canonicalId===canonicalId);const clerkClass=townCivicHallSources.includes(villageClerk)?'town':'village';
    if(!fixture && villageClerk){
      check(sourceVersion===villageClerk.sourceVersion&&category==='civic-hall'&&biome===villageClerk.biome&&size===villageClerk.canonicalId.split(':')[3]&&(clerkClass==='village'?['small','medium'].includes(size):size==='large')&&eligibleClasses.includes(clerkClass),'unsupported-ordinary-civic-source');
      const {prepareOriginalInstitution}=await import('./original-institution-placement.mjs');
      const {contract,overlay}=prepareOriginalInstitution(blueprint,sourceVersion,createPlacementContract);
      const placement=createPlacementContract({...contract,orientations:[0]});
      check(hash(placement)===villageClerk.placementSha256&&contract.entrances.length===1&&overlay.staticPlacements.length===original.placements,'incompatible-village-civic-contract');
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:hash(placement),
        dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,cells:overlay.staticPlacements.length,state:'source-bound-only',basis:'frozen-original-institution',
        requires:['prefab-receipt','two-installed-'+clerkClass+'-clerk-jobs','owner-review']},retainedRefusal:'requires-institution-placement-receiver'};
    }
    const {registeredLibraryFor}=await import('../../src/civilization/ordinary-registered-library.mjs');
    const registeredLibrary=registeredLibraryFor({canonicalId,sourceVersion});
    if(!fixture && registeredLibrary) {
      check(sourceVersion===registeredLibrary.sourceVersion &&
        category==='library'&&biome===registeredLibrary.biome&&size===registeredLibrary.size&&eligibleClasses.includes(registeredLibrary.settlement??'village'),'unsupported-registered-library-source');
      const {prepareOriginalInstitution}=await import('./original-institution-placement.mjs');
      const {contract,overlay}=prepareOriginalInstitution(blueprint,sourceVersion,createPlacementContract);
      const placement=createPlacementContract({...contract,orientations:[0]});
      check(hash(placement)===registeredLibrary.placementContractSha256&&
        contract.entrances.length===1&&overlay.staticPlacements.length===original.placements,'incompatible-registered-library-contract');
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
        sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:hash(placement),
        dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,
        cells:overlay.staticPlacements.length,state:'source-bound-only',basis:'frozen-original-institution',
        requires:['prefab-receipt','two-installed-'+(registeredLibrary.settlement??'village')+'-librarian-jobs','owner-review']},retainedRefusal:'requires-institution-placement-receiver'};
    }
    const {registeredSchoolSource}=await import('../../src/civilization/ordinary-registered-school.mjs');
    const registeredSchool=registeredSchoolSource({canonicalId,sourceVersion,turns:0});
    if(!fixture && registeredSchool) {
      check(registeredSchool &&
        category==='schoolhouse'&&biome===registeredSchool.biome&&size===registeredSchool.size&&eligibleClasses.includes(registeredSchool.settlement),'unsupported-registered-school-source');
      const {prepareOriginalInstitution}=await import('./original-institution-placement.mjs');
      const {contract,overlay}=prepareOriginalInstitution(blueprint,sourceVersion,createPlacementContract);
      const placement=createPlacementContract({...contract,orientations:[0]});
      check(hash(placement)===registeredSchool.placementContractSha256&&
        contract.entrances.length===1&&overlay.staticPlacements.length===original.placements,'incompatible-registered-school-contract');
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
        sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:hash(placement),
        dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,
        cells:overlay.staticPlacements.length,state:'source-bound-only',basis:'frozen-original-institution',
        requires:['prefab-receipt','two-installed-'+registeredSchool.settlement+'-teacher-jobs','owner-review']},retainedRefusal:'requires-institution-placement-receiver'};
    }
    // The exact frozen Garden-Court Town infirmary source; no authority or job admission is implied.
    if(!fixture && canonicalId==='r4:healers-house:temperate:medium:01') {
      check(sourceVersion==='95a5f967619ca2426bafbf546e3797b785eb384672bc62efd0841353a2457e9e' &&
        category==='healers-house'&&biome==='temperate'&&size==='medium','unsupported-temperate-town-healer-source');
      const {prepareOriginalInstitution}=await import('./original-institution-placement.mjs');
      const {contract,overlay}=prepareOriginalInstitution(blueprint,sourceVersion,createPlacementContract);
      const placement=createPlacementContract({...contract,orientations:[0]});
      check(hash(placement)==='89127a6285348c0d70551745c31ac2d6c6b0628059b5ac0b4e4af949a8b9c6ed'&&
        contract.entrances.length===1&&overlay.staticPlacements.length===original.placements,'incompatible-temperate-town-healer-contract');
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
        sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:hash(placement),
        dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,
        cells:overlay.staticPlacements.length,state:'source-bound-only',basis:'frozen-original-institution',
        requires:['prefab-receipt','site-evidence','owner-review']},retainedRefusal:'requires-institution-placement-receiver'};
    }
    // Source-only binding of the exact frozen Snow healer's original contract.
    if(!fixture && canonicalId==='r4:healers-house:snow:medium:01') {
      check(sourceVersion==='f5654e160395cad937d5ff7e5d638368097dbe771819088442c9ad5a8ec43495' &&
        category==='healers-house' && biome==='snow' && size==='medium','unsupported-city-healer-source');
      const {prepareOriginalInstitution}=await import('./original-institution-placement.mjs');
      const {contract,overlay}=prepareOriginalInstitution(blueprint,sourceVersion,createPlacementContract);
      check(contract.orientations.includes(0)&&contract.entrances.length===1&&overlay.staticPlacements.length===original.placements,
        'incompatible-city-healer-contract');
      const placement=contract;
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
        sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:hash(placement),
        dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,
        cells:overlay.staticPlacements.length,state:'source-bound-only',basis:'frozen-original-institution',
        requires:['prefab-receipt','site-evidence','owner-review']},retainedRefusal:'requires-institution-placement-receiver'};
    }
    // The exact authored four-vendor market is a Trade source, not a Hearth portal.
    // This only transports frozen source and contract; the writer requires both real jobs.
    if(canonicalId==='r2:market-square:snow:medium:01'){
      check(sourceVersion==='25d9fea5d2a6aebfe58ed136b7aa324b28fcb8df4d55bc05d6dafdc137be5aaa'&&
        original.sourceBlob==='1c6c44ae340dd57d04ffd27df6ab71aac1a0eec2'&&category==='market-square'&&biome==='snow'&&
        size==='medium'&&eligibleClasses.includes('city'),'incompatible-four-winds-source');
      const {createTradeFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs');
      const placement=createTradeFixtureContract(blueprint,{sourceVersion,turns:0,maxFoundationCells:3000});
      const contractSha256=hash(placement);
      check(contractSha256==='ee8f55702e1b9932fd0c8918f7c0584b3cab06ef8025525d41c6900610f6af34','incompatible-four-winds-contract');
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,
        sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256,dimensions:placement.dimensions,
        contacts:placement.foundations.length,turns:0,state:'source-bound-only',basis:'frozen-original-four-vendor-market',
        requires:['prefab-receipt','two-installed-snow-city-jobs','owner-review']},retainedRefusal:'requires-stock-snow-city-market-receiver'};
    }
    // Exact Switchback four-vendor Mountain Town trade source; native six-figure identity only, no approval.
    if(canonicalId==='r2:market-square:mountain:small:01'){
      check(sourceVersion==='596530927b06ea240b08b7d1cbf46d68c09fc8fae72caa7fbb641d3554bbe76a'&&original.sourceBlob==='e5f75fd786be8ee386c6e17b473a5cdf52575af4'&&category==='market-square'&&biome==='mountain'&&size==='small'&&eligibleClasses.includes('town'),'incompatible-switchback-stone-market-source');
      const {createTradeFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs');
      const placement=createTradeFixtureContract(blueprint,{sourceVersion,turns:0,maxFoundationCells:3000}),contractSha256=hash(placement);
      check(contractSha256==='f3b7d75e5be3bd900f37e0c9857b6f36e4d1c964e2b2495d0fdb533761221a63','incompatible-switchback-stone-market-contract');
      return {placement,readTransfer,report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256,dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,state:'source-bound-only',basis:'frozen-original-four-vendor-market',requires:['prefab-receipt','two-installed-mountain-town-jobs','owner-review']},retainedRefusal:'requires-stock-mountain-town-market-receiver'};
    }
    // Registered stable shelter policies authenticate the same source-local contract as the intrinsic receiver.
    // They do not admit a site: the owner still requires two installed animal receipts.
    let registeredStablePlacement;
    if(!fixture&&['stable','farm-barn','greenhouse'].includes(category)){
      const {originalRegionalStableShelters}=await import('../../src/civilization/original-stable-shelters.mjs');
      const {originalSnowTownGrainBarns}=await import('../../src/civilization/original-snow-hearth-workplaces.mjs');
      const {originalTownGrainBarns}=await import('../../src/civilization/original-grain-barns.mjs');
      const {originalInventoryInspections}=await import('../../src/civilization/original-inventory-inspection.mjs');
      const {originalSeedSorting}=await import('../../src/civilization/original-seed-sorting.mjs');
      const policy=[...originalRegionalStableShelters,...originalSnowTownGrainBarns,...originalTownGrainBarns,...originalSeedSorting,...originalInventoryInspections].find(p=>p.canonicalId===canonicalId&&p.sourceVersion===sourceVersion&&p.turns===0&&p.placementContractSha256);
      if(policy){
        const {intrinsicHearthContract}=await import('./qualify-residential-building-family.mjs');
        registeredStablePlacement=intrinsicHearthContract(blueprint,sourceVersion,0,createHearthFixtureContract,createPlacementContract);
        check(hash(registeredStablePlacement)===policy.placementContractSha256&&(category==='farm-barn'||category==='greenhouse'?eligibleClasses.includes(policy.settlement):ordinaryClasses.includes(policy.settlement??'village')),'changed-registered-hearth-entrance-contract');
      }
    }
    const portals=blueprint.portals?.filter(p=>p.from==='outside');
    const deep=!fixture && isOpenRecess(blueprint);
    // Two authored outside doors keep both. The native constructor reads each side, or this source stays refused.
    const paired=!fixture && isTwoDoorOriginal(blueprint) ? await twoDoorContract(blueprint,sourceVersion,load).catch(e=>e) : null;
    if(paired instanceof Error || !registeredStablePlacement && !paired && (!Array.isArray(blueprint.placements) || !Array.isArray(blueprint.walkable) || portals?.length!==1 ||
      portals[0].passable!==true || (portals[0].at[2]!==1&&!deep)))
      return {report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,state:'refused',
        reason:'requires-different-entrance-receiver',...(paired&&{detail:paired.message.slice(0,200)}),outside:portals?.map(p=>p.at)??[]}};
    const contacts=blueprint.placements.filter(p=>p.role==='foundation').length;
    check(contacts>0,'no-authored-footing');
    // Same non-fixture standard entrance constructor and limits as qualify-residential-building-family.
    // This derivation is only a geometry candidate. It never substitutes for an intrinsic receipt.
    const turns=fixture ? fixture.testedSite.turns : 0;
    const placement=registeredStablePlacement ?? paired ?? (deep ? openRecessPlacement(blueprint,sourceVersion,createPlacementContract) :
      createHearthFixtureContract(blueprint,{sourceVersion,turns,
      maxFoundationCells:fixture ? fixture.placement.maxFoundationCells : contacts*4}));
    if(beacon)check(deep&&!fixture&&hash(placement)===frost.contract,'wrong-frostwake-contract');
    assert.deepEqual(placement.dimensions,original.dimensions);
    let witness=null;
    if(fixture){
      const prior=fixture.testedSite;
      assert.deepEqual(placement,fixture.placement);
      const raw=await readFile(resolve(builder,'docs/building-pool/unified',prior.evidence));
      check(sha(raw)===prior.evidenceSha256,'stale-native-evidence');
      const matches=JSON.parse(raw).rows.filter(row=>row.canonicalId===canonicalId && row.version===sourceVersion);
      check(matches.length===1,'missing-unique-native-source');
      const [r]=matches;
      assert.deepEqual([r.origin,r.turns,r.contactColumns,r.entrances??[r.entrance],r.replay.snapshotSha256??r.replay.snapshotDigest],
        [prior.origin,turns,contacts,prior.entrances,prior.snapshotSha256]);
      witness={file:prior.evidence,sha256:prior.evidenceSha256,snapshot:prior.snapshotSha256};
    }
    const contractSha256=hash(placement);
    const report={...subject,sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,category,biome,size,
      eligibleClasses,ordinaryClasses,contractSha256,turns,contacts,dimensions:placement.dimensions,
      entrance:placement.entrances[0],...(paired&&{entrances:placement.entrances,receiver:'--pending-intrinsic'}),
      basis:registeredStablePlacement?'registered-hearth-intrinsic':fixture?'frozen-fixture':paired?'two-door-intrinsic':deep?'open-recess-intrinsic':'standard-intrinsic-constructor',witness};
    let mounted;
    try {
      const doors=original.pairedDoorOverlay&&!standardDoorsMatchPinned(original,blueprint,buildHearthsDoorSuccessor)?await readPinnedHearthDoors(original,blueprint,load,overlays):undefined;
      const review=doors?{doorOverlays:{[canonicalId]:doors}}:{};
      // These legacy taprooms combine Pack 4 window IDs with Pack 5 variants.
      // Require exact native assignments without permitting cell or facing changes.
      const publican = villagePublicanForPlot({ canonicalId, sourceVersion, turns });
      if (publican) {
        assert.equal(contractSha256, publican.placementSha256);
        const { fixtureOverlays } = await import('../../assets/civilization/ordinary-desert-production/service-receiving.mjs');
        const { auditM1PhysicalSources } = await load('src/building-pool/roadmap-1a/m1-physical-sources.mjs');
        const { nativeHearthOverlay } = await import('./native-hearth-overlay.mjs');
        const { overrides } = nativeHearthOverlay(blueprint, { buildHearthsDoorSuccessor, auditM1PhysicalSources, pairedDoors: doors });
        if (hasPublicanTable(publican)) {
          // Check exact native assignments independently before comparing the sealed receiver.
          const expected = {
            'r1:tavern:temperate:small:002': [[508, { at: [5,3,10], orientation: 'south' }]],
            'r1:tavern:enchanted-forest:small:002': [[1479, { at: [17,3,2], orientation: 'south' }], [1481, { variant: 'scholar-oak-stack' }]],
            'r1:tavern:snow:small:002': [[1619, { at: [15,3,2], orientation: 'south' }], [1621, { variant: 'scholar-oak-stack' }]],
          };
          const largeAssignmentPins = {
            'r1:tavern:enchanted-forest:large:001': '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945',
            'r1:tavern:desert:small:002': '913f6bec8f08c386232e0abb9b3ad7ef8421e4175fed6565ac8f7ecf0a6dbbf9',
            'r1:tavern:mountain:small:005': 'dd93ba5edde0acaf71a90495feadeca00fb7a9f36bc71191832baecb7d7de607',
          };
          if (Object.hasOwn(largeAssignmentPins, canonicalId)) assert.equal(hash(overrides), largeAssignmentPins[canonicalId]);
          else assert.deepEqual(overrides, expected[canonicalId]);
          assert.ok(publican.fixtures.every(f => blueprint.placements.some(c => c.role === 'furnishing' &&
            c.room === publican.serviceRoom && c.asset === f.asset && String(c.at) === String(f.at) && c.orientation === 'north')));
        } else assert.ok(overrides.every(([, patch]) => Object.keys(patch).length === 1 &&
          (Number.isSafeInteger(patch.numericId) || typeof patch.variant === 'string')));
        if (overrides.length) {
          assert.deepEqual(fixtureOverlays[canonicalId], { sourceVersion, overrides });
          review.fixtureOverlays = { [canonicalId]: fixtureOverlays[canonicalId] };
        } else {
          // The original already carries its exact serving fixture. Do not shadow the stock receiver.
          assert.ok(!Object.hasOwn(fixtureOverlays, canonicalId));
          assert.ok(publican.fixtures.every(f => blueprint.placements.some(c => c.asset === f.asset &&
            c.variant === f.variant && c.orientation === 'north' && String(c.at) === String(f.at))));
        }
      }
      if(canonicalId==="r1:stable:enchanted-forest:large:003"&&sourceVersion==="f688ba019f8ea9b54645457c85095142cb22deba5c5813e90e0dfb7c0e844d6c"){const {fixtureOverlays}=await import('../../assets/civilization/ordinary-desert-production/service-receiving.mjs');const reviewed=fixtureOverlays[canonicalId];check(reviewed?.sourceVersion===sourceVersion,'changed-exact-stable-fixture-receiver');review.fixtureOverlays={[canonicalId]:reviewed};}
      if(canonicalId==="r1:stable:mountain:medium:002"&&sourceVersion==="9518c7a35382f4559b4179365f59852a6dbeadf578fcc32c0cc52cd5525e2344"){const {fixtureOverlays}=await import('../../assets/civilization/ordinary-desert-production/service-receiving.mjs');const reviewed=fixtureOverlays[canonicalId];check(reviewed?.sourceVersion===sourceVersion,'changed-exact-stable-fixture-receiver');review.fixtureOverlays={[canonicalId]:reviewed};}
      if(canonicalId==="r1:stable:desert:small:001"&&sourceVersion==="a15699127943c77df57ce082540183d7dd000df38649a370c6c4a762c55972ad"){const {fixtureOverlays}=await import('../../assets/civilization/ordinary-desert-production/service-receiving.mjs');const reviewed=fixtureOverlays[canonicalId];check(reviewed?.sourceVersion===sourceVersion,'changed-exact-stable-fixture-receiver');review.fixtureOverlays={[canonicalId]:reviewed};}
      mounted=buildReviewedHearthOverlay(blueprint,sourceVersion,review,buildHearthsDoorSuccessor);
      report.pack5=inspectPack5SourceAdmissibility({...subject,blueprint,expectedPayloadSha256:payloadSha256,mountedOverlay:mounted,expectedOverlaySha256:hash(mounted)});
      if(report.pack5.state==='refused' && report.pack5.issues.some(i=>i.kind==='missing-variant')){
        const {deriveHearthVariants}=await import('./prestige-hearth-variants.mjs');
        const {auditM1PhysicalSources}=await load('src/building-pool/roadmap-1a/m1-physical-sources.mjs');
        const derived=deriveHearthVariants(blueprint,sourceVersion,auditM1PhysicalSources,doors,payloadSha256);
        mounted=derived.mounted;
        report.pack5=derived.pack5;
        report.fixtureSha256=hash(derived.binding);
      }
      report.doorCount=mounted.doors.length;
      report.doorSha256=hash(mounted.doors);
      report.overlaySha256=hash(mounted);
      check(report.pack5.state==='verified','unresolved-pack5-source');
      const upper=checkAuthoredUpperRoute(blueprint,mounted,turns);
      if(upper)report.upperRoute=upper;
      const tables=inventoryWorktableOverrides(blueprint,sourceVersion);
      if(tables.length||['lighthouse','greenhouse'].includes(category)||original.pairedDoorOverlay&&mounted.doors.length){
        const {describePendingReceivingParity}=await import('./passive-production-receiving-parity.mjs');
        let receive=production.buildHearthsDoorSuccessor;
        if(tables.length){
          // The unadmitted production slot has no version. Use the authenticated
          // frozen entry for this receiver check only, keeping all stock fixtures.
          const {createOrdinaryHearthReceiving}=await import('../../src/civilization/ordinary-desert-production.mjs');
          const {readProductionResidenceCatalog}=await import('../../src/civilization/desert-village-residents.mjs');
          const lookup={get:id=>id===canonicalId?entry:production.catalog.get(id)};
          receive=createOrdinaryHearthReceiving(lookup,await readProductionResidenceCatalog()).build;
          report.fixtureSha256=hash({sourceVersion,overrides:tables});
        }
        report.receivingParity=describePendingReceivingParity({source:{canonicalId,sourceVersion,placementContractSha256:contractSha256},mounted,installed:receive(mounted.original)});
        if(tables.length){
          check(report.receivingParity.state==='receiving-parity-current','inventory-worktable-receiving-mismatch');
          report.receivingParity.basis='frozen-entry-stock-receiver';
        }
      }
      for(const cell of mounted.staticPlacements) {
        if(isHearthLiveMaterial(cell.asset))continue;
        const shape=resolveHearthCell(cell);
        if(turns && (shape.sourcePack===1 || shape.sourcePack===4))
          resolveHearthCell({...cell,orientation:(shape.orientation+turns)%4});
      }
    } catch(error) {
      return {report:{...report,state:'refused',reason:error.message.slice(0,200)}};
    }
    report.state='pending-source-derived';
    report.freshOrdinary=ordinaryClasses.length?'requires-exact-site':'unsupported-ordinary-biome-and-size';
    report.requires=['prefab-receipt','site-evidence','owner-review'];
    report.candidate={...subject,contractSha256,source:'frozen-builder-pending'};
    // No production classes are assigned. The scoped view is local to a read-only road job.
    function forScreen(candidate,site){
      check(candidate.source==='frozen-builder-pending' && candidate.canonicalId===canonicalId && candidate.sourceVersion===sourceVersion &&
        candidate.contractSha256===contractSha256 && hash(placement)===contractSha256 &&
        hash(blueprint)===payloadSha256,'stale-pending-source');
      const {classification}=site;
      check(eligibleClasses.includes(classification) && site.biome===biome,'incompatible-pending-class-or-biome');
      const row=Object.freeze({...subject,category,biome,size,settlements:Object.freeze([classification]),placement,...(payloadSha256!==sourceVersion&&{authenticatedPayloadSha256:payloadSha256})});
      const matches=(id,o)=>id===canonicalId && o?.version===sourceVersion && o.settlement===classification;
      return Object.freeze({get:id=>id===canonicalId?row:null,
        loadBlueprint:async(id,o)=>matches(id,o)?structuredClone(blueprint):null,
        planPlacement:(id,o,terrain)=>matches(id,o)&&o.turns===turns?
          planBuildingPlacement(placement,{origin:o.origin,turns},terrain):null});
    }
    return {report,forScreen,mounted,placement:structuredClone(placement),readTransfer};
  }
  // Only the source-preparation report may show these local X lanes. No world or site proof.
  async function entranceClearance({canonicalId:id,sourceVersion,reason,site=null,turns=0}) {
    if(!id.startsWith('r2:temple:') || site!==null || turns!==0)return;
    const original=frozen.sources.get(id);
    if(!original)return;
    // A compiled original has a catalog version distinct from its JSON payload digest.
    const compiled=reason==='requires-separate-payload-version' && original.versionBasis==='compiled-cells-and-source';
    if(sourceVersion!==original.version && !(compiled && sourceVersion===undefined))return;
    const version=original.version;
    try {
      const {templeBypass}=await import('./door-checker/temple-bypass.mjs');
      const r=await templeBypass(frozen,{id,version});
      if(r.id!==id || r.version!==version || r.site!==null || r.scope!=='source' ||
        r.result!=='reuse' || r.recorded!=='pass')return;
      return {building:id,version,scope:r.scope,site:null,turns,threshold:r.at,lanes:r.bypassX,next:r.next};
    } catch {
      // An absent or stale optional receipt must never replace the original verdict.
      return undefined;
    }
  }
  return {builderHead:frozen.builderHead,builderTree:frozen.builderTree,entranceClearance,async inspect(id){
    const start=performance.now();
    let item;
    try { item=await inspect(id); }
    catch(e){ item={report:{canonicalId:id,state:'refused',reason:e.message.slice(0,200)}}; }
    Object.assign(item.report,{milliseconds:Math.round(performance.now()-start),grantsPlacementAuthority:false,admitted:false});
    return item;
  }};
}


