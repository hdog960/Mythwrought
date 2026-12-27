import { deliveryStockForPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { inspectVillageWorkplaces, openVillageWorkplaces } from './desert-village-workplaces.mjs';
import {readVillageCohortPlacements,readVillageExtensionPlacements} from './placement-stage.mjs';
import { originalStallMerchantId, switchbackCliffOreStall } from './market-stall-identity.mjs';
import { switchbackCliffOreWare, switchbackCliffWoolWare, switchbackMountainProvisionsWare, switchbackStoneMarketWares } from './original-shop-wares.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { openWorkdaySettlementCommerce } from './stock-settlement-commerce.mjs';

const { canonicalId, sourceVersion, name: stall } = switchbackCliffOreStall;

// The receiving proof uses the original grounded vendor course between the
// supply crate and the middle service counter of this exact north-facing stall.
export const switchbackCliffOreWorkday = Object.freeze({
  canonicalId, sourceVersion, stall, turns: 0, extents: { x: 35, z: 35 },
  key: 'switchback-cliff-ore-counter', building: 'Switchback Five-Trade Terrace',
  displayName: 'Cliff Ore Vendor', occupation: 'market-vendor', floor: 59,
  publicCell: [4, 2, 7], publicShift: 0,
  route: [[6, 2, 8], [5, 2, 7], [4, 2, 8]],
  // The two original diagonal shortcuts graze physical fixture corners.
  routeOffset: [[6.5, 2, 8.5], [6.375, 2, 8.25], [6.625, 2, 8], [5.5, 2, 7.5],
    [5.25, 2, 7.25], [5, 2, 7], [4.5, 2, 8.5]],
  fixtures: [
    { at: [4, 2, 9], asset: 'pack5:086', variant: 'ledger-service', orientation: 2 },
    { at: [5, 2, 8], numericId: 170, orientation: 0 },
  ],
  intents: {
    travel: ['walk-to-cliff-ore-counter', 'return-to-cliff-ore-supply'],
    rest: ['staff-cliff-ore-counter', 'attend-cliff-ore-supply'],
  },
});

const merchantId = originalStallMerchantId(canonicalId, sourceVersion, stall);
const { policy } = switchbackCliffOreWare;
const delivery = deliveryStockForPolicy(policy);
export const switchbackCliffOreTerms = Object.freeze({
  ...redwashTerms, itemId: delivery.itemId, merchantId,
  placementVersion: sourceVersion, catalogRevision: 'civ:switchback-cliff-ore:wares-v1',
  valuationRevision: 'adventure:ad5:switchback-cliff-ore-v1', stockPolicyRevision: policy,
  stockCapacity: delivery.capacity, stock: 0, originalStall: Object.freeze({ buildingId: canonicalId, name: stall }),
});

// Each eligible stall has its own original fixtures and its own grounded frontage.
function neighboringStall(ware, x, z) {
  const original = switchbackCliffOreWorkday;
  const stall = ware.stall.name;
  const translate = ([u, y, v]) => [u + x, y, v + z];
  return Object.freeze({
    ...original,
    stall,
    key: 'switchback-' + stall + '-counter',
    displayName: ware.item.name + ' Vendor',
    registryGeneration: 'civ-mountain-switchback-' + stall + '-vendor',
    publicCell: translate(original.publicCell),
    route: original.route.map(translate),
    routeOffset: original.routeOffset.map(translate),
    fixtures: [
      ...original.fixtures.map(fixture => ({ ...fixture, at: translate(fixture.at) })),
      { at: translate([3, 2, 8]), asset: 'pack5:087', variant: 'stepped-market-tray', orientation: 2 },
    ],
    intents: {
      travel: ['walk-to-' + stall + '-counter', 'return-to-' + stall + '-supply'],
      rest: ['staff-' + stall + '-counter', 'attend-' + stall + '-supply'],
    },
  });
}

export const switchbackCliffWoolWorkday = neighboringStall(switchbackCliffWoolWare, 26, 0);
export const switchbackMountainProvisionsWorkday = neighboringStall(switchbackMountainProvisionsWare, 0, 18);
function siblingTerms(ware) {
  const delivery = deliveryStockForPolicy(ware.policy);
  return Object.freeze({
    ...redwashTerms, itemId: delivery.itemId, merchantId: delivery.merchantId,
    placementVersion: sourceVersion, catalogRevision: 'civ:switchback-' + ware.stall.name + ':wares-v1',
    valuationRevision: 'adventure:ad5:switchback-' + ware.stall.name + '-v1', stockPolicyRevision: ware.policy,
    stockCapacity: delivery.capacity, stock: 0,
    originalStall: Object.freeze({ buildingId: canonicalId, name: ware.stall.name }),
  });
}
export const switchbackCliffWoolTerms = siblingTerms(switchbackCliffWoolWare);
const switchbackMountainProvisionsTerms = siblingTerms(switchbackMountainProvisionsWare);

export const switchbackStoneMarketWorkdays=Object.freeze([{"name":"stone-stall-west","publicCell":[4,2,6],"serviceCounter":[4,2,7],"display":[3,2,6],"crate":[5,2,6],"flanks":[[3,2,7],[5,2,7]]},{"name":"stone-stall-east","publicCell":[20,2,7],"serviceCounter":[20,2,8],"display":[19,2,7],"crate":[21,2,7],"flanks":[[19,2,8],[21,2,8]]},{"name":"ore-stall-west","publicCell":[5,2,15],"serviceCounter":[5,2,16],"display":[4,2,15],"crate":[6,2,15],"flanks":[[4,2,16],[6,2,16]]},{"name":"ore-stall-east","publicCell":[19,2,16],"serviceCounter":[19,2,17],"display":[18,2,16],"crate":[20,2,16],"flanks":[[18,2,17],[20,2,17]]}].map(g=>{
 const [x,y,z]=g.publicCell,at=([u,h,w])=>[x+u,h,z-1+w];
 return Object.freeze({canonicalId:"r2:market-square:mountain:small:01",sourceVersion:"596530927b06ea240b08b7d1cbf46d68c09fc8fae72caa7fbb641d3554bbe76a",turns:0,extents:{x:25,z:25},building:'Switchback Stone Market',stall:g.name,key:'switchback-stone-market-'+g.name+'-counter',registryGeneration:'civ-mountain-switchback-stone-market-'+g.name+'-vendor',displayName:(g.name.startsWith('stone-')?'Stone Grit':'Cliff Ore')+' Vendor',occupation:'market-vendor',floor:59,publicShift:0,publicCell:at([0,2,0]),route:[[2,2,1],[1,2,0],[0,2,1]].map(at),routeOffset:[[2.5,2,1.5],[2.375,2,1.25],[2.625,2,1],[1.5,2,.5],[1.25,2,.25],[1,2,0],[.5,2,1.5]].map(at),fixtures:[{at:g.serviceCounter,asset:'pack5:086',variant:'ledger-service',orientation:2},{at:g.display,asset:'pack5:087',variant:'stepped-market-tray',orientation:2},{at:g.crate,numericId:170,orientation:0},...g.flanks.map((at,i)=>({at,asset:'pack5:086',variant:'ledger-service',orientation:i===0?1:3}))],intents:{travel:['walk-to-'+g.name+'-counter','return-to-'+g.name+'-supply'],rest:['staff-'+g.name+'-counter','attend-'+g.name+'-supply']}});
}));
export function switchbackStoneMarketTerms(ware){const d=deliveryStockForPolicy(ware.policy),merchantId=originalStallMerchantId(ware.stall.canonicalId,ware.stall.sourceVersion,ware.stall.name);if(!d?.recurringLot||d.merchantId!==merchantId)throw Error('Exact stall stock mismatch');return Object.freeze({...redwashTerms,itemId:d.itemId,merchantId,placementVersion:ware.stall.sourceVersion,catalogRevision:'civ:switchback-stone-market-'+ware.stall.name+':wares-v1',valuationRevision:'adventure:ad5:switchback-stone-market-'+ware.stall.name+'-v1',stockPolicyRevision:ware.policy,stockCapacity:d.capacity,stock:0,originalStall:Object.freeze({buildingId:ware.stall.canonicalId,name:ware.stall.name})});}
const marketOffers = new Map([
 ...switchbackStoneMarketWorkdays.map((contract,i)=>[contract,{label:'Switchback Stone Market - '+switchbackStoneMarketWares[i].item.name,terms:switchbackStoneMarketTerms(switchbackStoneMarketWares[i]),atomicFirstDelivery:true}]),
  [switchbackCliffOreWorkday, { label: 'Cliff Ore Counter', terms: switchbackCliffOreTerms }],
  [switchbackCliffWoolWorkday, { label: 'Cliff Wool Counter', terms: switchbackCliffWoolTerms, atomicFirstDelivery: true }],
  [switchbackMountainProvisionsWorkday, { label: 'Mountain Provisions Counter',
    terms: switchbackMountainProvisionsTerms, atomicFirstDelivery: true }],
]);

export async function openOriginalMountainMarketStaff(ports, receipts) {
  const readPlots=receipts.extension?readVillageExtensionPlacements:readVillageCohortPlacements;
  const plots=readPlots(receipts.placement.request.evidence,receipts.placement.outcome);
  const stoneReady=plots&&inspectVillageWorkplaces(ports.getWorld(),plots,switchbackStoneMarketWorkdays).length===4;
  const contracts = [...marketOffers.keys()].filter(c=>stoneReady||!switchbackStoneMarketWorkdays.includes(c));
  const workplaces = await openVillageWorkplaces(ports, receipts, { biome: 'mountain', contracts });
  if (!ports.isCurrent()) return [];
  const offers = new Map(contracts.map(contract =>
    [receipts.scope.site + ':' + contract.key + ':' + contract.occupation, marketOffers.get(contract)]));
  return Promise.all(workplaces.map(async workplace => {
    const { citizen } = workplace;
    const offer = offers.get(citizen.id);
    const commerce = await openWorkdaySettlementCommerce(ports, receipts, workplace, offer);
    return Object.freeze({
      citizen, commerce,
      observe() {
        const counter = ports.canTrade?.() === true ? workplace.observe() : null;
        return counter && { ...counter, merchantId: offer.terms.merchantId };
      },
    });
  }));
}


