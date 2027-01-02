import {scout3WindowPins} from '../../src/civilization/scout3-window-pins.mjs';
import {fittedBearingRuntime as fitted} from '../../src/civilization/fitted-bearing-runtime.mjs';
import {exactCarpenterSeat} from '../../src/civilization/carpenter-seat-pins.mjs';
import {exactSourceLocalLineage} from '../../src/civilization/exact-source-local-three-lineage.mjs';
import {exactGreenhousePotion} from '../../src/civilization/exact-greenhouse-potion-lineage.mjs';
import {exactBank} from '../../src/civilization/exact-bank-lineage.mjs';
import {masonStockThreeSource} from '../../src/civilization/mason-stock-three-lineage.mjs';
import{insetMasonPilot as inset,insetDesertPilot as desertInset,insetMountainPilot as mountainInset}from '../../src/civilization/inset-mason-pilot.mjs';
import {exactWorkshop} from '../../src/civilization/exact-workshop-lineage.mjs';
import {exactStockWorkshop} from '../../src/civilization/exact-stock-workshop-lineage.mjs';
import{miningInsetLineage}from '../../src/civilization/mining-inset-source-lineage.mjs';
import {guildFascia} from '../../src/civilization/guild-fascia-lineage.mjs';
import {desertShopLineage} from '../../src/civilization/desert-shop-lineage.mjs';
import {arcaneRimLineage} from '../../src/civilization/arcane-rim-lineage.mjs';
import{approvedArmorerRoofSuccessor}from '../../src/civilization/armorer-roof-successors.mjs';
import {allowsNewAlphaBuilding} from '../../src/civilization/alpha-building-scope.mjs';

// Use the same registered families for discovery. Only the actual runtime
// scope selector can confirm a candidate. Never default to a retired version.
const windows=new Map(scout3WindowPins.map(row=>[row.id,row.version]));
const bearings=new Map(fitted.sourceProfiles.map(row=>[row.canonicalId,row.sourceVersion]));
const insets=new Map([inset,desertInset,mountainInset].map(row=>[row.canonicalId,row.sourceVersion]));
export function currentAlphaVersion(id,frozenVersion,individuals){
  const allowed=sourceVersion=>allowsNewAlphaBuilding({canonicalId:id,sourceVersion});
  if(allowed(frozenVersion))return frozenVersion;
  const candidates=[windows.get(id),bearings.get(id),exactCarpenterSeat(id)?.sourceVersion,
    masonStockThreeSource(id)?.sourceVersion,exactSourceLocalLineage(id)?.next,exactGreenhousePotion(id)?.next,
    exactBank(id)?.next,miningInsetLineage(id)?.sourceVersion,exactStockWorkshop(id)?.next,
    insets.get(id),exactWorkshop(id)?.next,guildFascia(id)?.version,desertShopLineage(id)?.sourceVersion,
    arcaneRimLineage(id)?.sourceVersion,approvedArmorerRoofSuccessor(id)?.sourceVersion];
  // Some isolated successors are constants inside the sealed scope module.
  // A string is a search hint only. Revalidate every match by exact ID.
  return candidates.find(x=>x&&allowed(x))??individuals.find(allowed)??null;
}
