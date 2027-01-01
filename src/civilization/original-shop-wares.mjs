import { proposedBookshops } from './bookshop-source-proposals.mjs';
import { petShopWares } from './original-pet-shops.mjs';
import { arcaneWares } from './original-arcane-retail.mjs';
import { findHarvestItem } from '../age-of-harvest/item-catalog.mjs';
import { villageBakeries } from './original-village-bakeries.mjs';
import { fourWindsEastWinterwearStall, fourWindsEastWoolStall, fourWindsWestCoalStall, fourWindsWestFishStall,
  sunbarterWesternProduceStall, switchbackCliffOreStall, switchbackCliffWoolStall,
  switchbackMountainProvisionsStall } from './market-stall-identity.mjs';

const desertTravelVolume = Object.freeze({
  id: 'artifice:material:desert-travel-volume', name: 'Desert Travel Volume', stackMax: 16,
});
const saltedProvisions = Object.freeze({ id: 'artifice:material:salted-provisions', name: 'Salted Provisions', stackMax: 16 });

// The frozen western tray names dried produce and leaves individual crops unspecified.
export const sunbarterWesternProduceWare = Object.freeze({ canonicalId: sunbarterWesternProduceStall.canonicalId,
  stall: sunbarterWesternProduceStall, policy: 'adventure:ad6:sunbarter-western-produce-workday-v1',
  item: Object.freeze({ id: 'artifice:material:dried-produce', name: 'Dried Produce', stackMax: 16 }), capacity: 8 });

// The frozen counter names Cliff Ore without specifying a mineral species.
export const switchbackCliffOreWare = Object.freeze({ canonicalId: switchbackCliffOreStall.canonicalId,
  stall: switchbackCliffOreStall, policy: 'adventure:ad6:switchback-cliff-ore-workday-v1',
  item: Object.freeze({ id: 'artifice:material:cliff-ore', name: 'Cliff Ore', stackMax: 16 }), capacity: 8 });

export const switchbackCliffWoolWare = Object.freeze({ canonicalId: switchbackCliffWoolStall.canonicalId,
  stall: switchbackCliffWoolStall, policy: 'adventure:ad6:switchback-cliff-wool-workday-v1',
  item: Object.freeze({ id: 'artifice:material:cliff-wool', name: 'Cliff Wool', stackMax: 16 }), capacity: 8 });

export const switchbackMountainProvisionsWare = Object.freeze({ canonicalId: switchbackMountainProvisionsStall.canonicalId,
  stall: switchbackMountainProvisionsStall, policy: 'adventure:ad6:switchback-mountain-provisions-workday-v1',
  item: Object.freeze({ id: 'artifice:material:mountain-provisions', name: 'Mountain Provisions', stackMax: 16 }), capacity: 8 });

// Four-Winds Winter Trade Lodge stalls, as Hunter approved on 2026-12-22: each sells one ware at the shared coin terms
// (120 buy, 80 sell), holds 8, and is topped back up to 8 once after each completed attendant workday. The Oasis Perch
// and Cliff Wool items are the existing ones; Switchback's own Cliff Wool policy and finite stock stay as they are.
// Coal is a plain inventory commodity and the coat is a tradable item only, with no equip or heat mechanics.
const oasisPerch = findHarvestItem('artifice:material:oasis-perch');
const fourWindsWare = (stall, item) => Object.freeze({ canonicalId: stall.canonicalId, stall,
  policy: 'adventure:ad6:four-winds-' + stall.name + '-daily-v1', item, capacity: 8, dailyTopUp: true });
export const fourWindsWares = Object.freeze([
  fourWindsWare(fourWindsWestFishStall, Object.freeze({ id: oasisPerch.id, name: oasisPerch.name, stackMax: oasisPerch.stackMax })),
  fourWindsWare(fourWindsEastWoolStall, switchbackCliffWoolWare.item),
  fourWindsWare(fourWindsWestCoalStall, Object.freeze({ id: 'artifice:material:coal', name: 'Coal', stackMax: 16 })),
  fourWindsWare(fourWindsEastWinterwearStall,
    Object.freeze({ id: 'artifice:material:wool-winter-coat', name: 'Wool Winter Coat', stackMax: 16 })),
]);

// Exact smallest two-source general-store ware declarations. Source geometry
// and a genuine live workday remain independently required.
export const reviewedGeneralStoreWares=Object.freeze([
 Object.freeze({canonicalId:"r2:general-store:snow:small:02",policy:"adventure:ad6:frostwick-dried-produce-daily-v1",item:sunbarterWesternProduceWare.item,capacity:8,dailyTopUp:true}),
 Object.freeze({canonicalId:'r2:general-store:temperate:small:01',policy:'adventure:ad6:hearthlane-dried-produce-daily-v1',item:sunbarterWesternProduceWare.item,capacity:8,dailyTopUp:true}),
 Object.freeze({canonicalId:'r2:general-store:mountain:small:01',policy:'adventure:ad6:highcrag-provisions-daily-v1',item:switchbackMountainProvisionsWare.item,capacity:8,dailyTopUp:true}),
 Object.freeze({canonicalId:'r2:general-store:mountain:small:02',policy:'adventure:ad6:cragberry-east-gate-daily-v1',item:switchbackMountainProvisionsWare.item,capacity:8,dailyTopUp:true}),
 Object.freeze({canonicalId:'r2:general-store:temperate:small:04',policy:'adventure:ad6:maplebrook-crossway-daily-v1',item:sunbarterWesternProduceWare.item,capacity:8,dailyTopUp:true}),
 Object.freeze({canonicalId:'r2:general-store:desert:small:01',policy:'adventure:ad6:sunveil-exchange-daily-v1',item:sunbarterWesternProduceWare.item,capacity:8,dailyTopUp:true}),
 Object.freeze({canonicalId:'r2:general-store:desert:small:02',policy:'adventure:ad6:dunequill-split-souk-daily-v1',item:sunbarterWesternProduceWare.item,capacity:8,dailyTopUp:true}),
 Object.freeze({canonicalId:'r2:general-store:desert:medium:01',policy:'adventure:ad6:sunveil-exchange-medium-daily-v1',item:sunbarterWesternProduceWare.item,capacity:8,dailyTopUp:true}),
 Object.freeze({canonicalId:'r2:general-store:mountain:medium:01',policy:'adventure:ad6:highcrag-exchange-medium-daily-v1',item:switchbackMountainProvisionsWare.item,capacity:8,dailyTopUp:true})
]);
// Sandhem's robe is the one approved tailor's ware. A smaller desert tailor sells that same item on Sandhem's
// finite rule (one robe per completed workday, eight in all) under its own merchant policy.
const sandhemFinishedRobe = Object.freeze({ id: 'artifice:material:sandhem-finished-robe', name: 'Sandhem Finished Robe', stackMax: 16 });
export const reviewedTailorWares = Object.freeze([
 Object.freeze({canonicalId:'r2:tailor:enchanted-forest:medium:01',policy:'adventure:ad6:moonthread-workday-v1',item:sandhemFinishedRobe,capacity:8}),
  Object.freeze({ canonicalId: 'r2:tailor:enchanted-forest:large:01', policy: 'adventure:ad6:thornweave-workday-v1', item: sandhemFinishedRobe, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:tailor:temperate:medium:04', policy: 'adventure:ad6:larkspindle-workday-v1', item: sandhemFinishedRobe, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:tailor:desert:small:03', policy: 'adventure:ad6:silkshade-workday-v1', item: sandhemFinishedRobe, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:tailor:enchanted-forest:small:01', policy: 'adventure:ad6:mossstitch-workday-v1', item: sandhemFinishedRobe, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:tailor:desert:medium:03', policy: 'adventure:ad6:mirageweave-workday-v1', item: sandhemFinishedRobe, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:tailor:temperate:small:01', policy: 'adventure:ad6:larkspur-workday-v1', item: sandhemFinishedRobe, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:tailor:temperate:medium:01', policy: 'adventure:ad6:greenmantle-workday-v1', item: sandhemFinishedRobe, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:tailor:enchanted-forest:small:02', policy: 'adventure:ad6:starfern-workday-v1', item: sandhemFinishedRobe, capacity: 8 }),
]);
// Ironridge's own tray holds cliff-wool bolts. It sells Switchback's approved Cliff Wool on that stall's finite rule
// (one lot per completed workday, eight in all) under its own merchant policy.
export const reviewedWoolTailorWares = Object.freeze([
  Object.freeze({ canonicalId: 'r2:tailor:mountain:medium:01', policy: 'adventure:ad6:cliffseam-workday-v1', item: switchbackCliffWoolWare.item, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:tailor:mountain:medium:02', policy: 'adventure:ad6:ironridge-workday-v1', item: switchbackCliffWoolWare.item, capacity: 8 }),
]);
// The Four-Winds winter coat is the approved Snow garment. A Snow clothier sells that same item on the same daily supply
// under its own merchant policy; it stays a tradable item only, with no equip or heat mechanics.
export const reviewedSnowTailorWares = Object.freeze([
  Object.freeze({ canonicalId: 'r2:tailor:snow:large:02', policy: 'adventure:ad6:snowbobbin-daily-v1', item: fourWindsWares.at(-1).item, capacity: 8, dailyTopUp: true }),
  Object.freeze({ canonicalId: 'r2:tailor:mountain:small:02', policy: 'adventure:ad6:rimstitch-daily-v1', item: fourWindsWares.at(-1).item, capacity: 8, dailyTopUp: true }),
  Object.freeze({ canonicalId: 'r2:tailor:snow:small:03', policy: 'adventure:ad6:winterthread-daily-v1',
    item: fourWindsWares.at(-1).item, capacity: 8, dailyTopUp: true }),
  Object.freeze({ canonicalId: 'r2:tailor:snow:small:02', policy: 'adventure:ad6:froststep-daily-v1', item: fourWindsWares.at(-1).item, capacity: 8, dailyTopUp: true }),
  Object.freeze({ canonicalId: 'r2:tailor:snow:medium:02', policy: 'adventure:ad6:hailweft-daily-v1', item: fourWindsWares.at(-1).item, capacity: 8, dailyTopUp: true }),
  // Needlepeak is a Mountain tailor, but its own three displays are authored as wool garments.
  Object.freeze({ canonicalId: 'r2:tailor:mountain:small:01', policy: 'adventure:ad6:needlepeak-daily-v1', item: fourWindsWares.at(-1).item, capacity: 8, dailyTopUp: true }),
]);
// Ochrefacet's bead strand is the approved small jewelry item. A smaller Desert jeweler sells it on Ochrefacet's exact
// supply (one strand per completed workday, eight in all) under its own merchant policy.
const desertBeadStrand = Object.freeze({ id: 'artifice:material:desert-bead-strand', name: 'Desert Bead Strand', stackMax: 16 });
export const reviewedJewelerWares = Object.freeze([
  Object.freeze({ canonicalId: 'r2:jeweler:desert:medium:01', policy: 'adventure:ad6:sandglass-workday-v1', item: desertBeadStrand, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:jeweler:desert:small:04', policy: 'adventure:ad6:saffronlattice-workday-v1', item: desertBeadStrand, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:jeweler:desert:small:01', policy: 'adventure:ad6:sunstone-workday-v1', item: desertBeadStrand, capacity: 8 }),
]);
// Hunter owner-approved exact four-stall recurring single-unit stock.
export const switchbackStoneMarketWares=Object.freeze([{"canonicalId":"r2:market-square:mountain:small:01","stall":{"canonicalId":"r2:market-square:mountain:small:01","sourceVersion":"596530927b06ea240b08b7d1cbf46d68c09fc8fae72caa7fbb641d3554bbe76a","name":"stone-stall-west"},"policy":"adventure:ad6:switchback-stone-market-stone-stall-west-workday-v1","item":{"id":"artifice:material:stone-grit","name":"Stone Grit","stackMax":64},"capacity":8,"recurringLot":true},{"canonicalId":"r2:market-square:mountain:small:01","stall":{"canonicalId":"r2:market-square:mountain:small:01","sourceVersion":"596530927b06ea240b08b7d1cbf46d68c09fc8fae72caa7fbb641d3554bbe76a","name":"stone-stall-east"},"policy":"adventure:ad6:switchback-stone-market-stone-stall-east-workday-v1","item":{"id":"artifice:material:stone-grit","name":"Stone Grit","stackMax":64},"capacity":8,"recurringLot":true},{"canonicalId":"r2:market-square:mountain:small:01","stall":{"canonicalId":"r2:market-square:mountain:small:01","sourceVersion":"596530927b06ea240b08b7d1cbf46d68c09fc8fae72caa7fbb641d3554bbe76a","name":"ore-stall-west"},"policy":"adventure:ad6:switchback-stone-market-ore-stall-west-workday-v1","item":{"id":"artifice:material:cliff-ore","name":"Cliff Ore","stackMax":16},"capacity":8,"recurringLot":true},{"canonicalId":"r2:market-square:mountain:small:01","stall":{"canonicalId":"r2:market-square:mountain:small:01","sourceVersion":"596530927b06ea240b08b7d1cbf46d68c09fc8fae72caa7fbb641d3554bbe76a","name":"ore-stall-east"},"policy":"adventure:ad6:switchback-stone-market-ore-stall-east-workday-v1","item":{"id":"artifice:material:cliff-ore","name":"Cliff Ore","stackMax":16},"capacity":8,"recurringLot":true}].map(Object.freeze));
// Each original shop or stall owns its workday stock. Every Desert bookshop sells the travel volume.
// Small Village butchers sell Carmineford's approved Salted Provisions on its exact supply: one lot per completed
// workday, eight in all. Each shop keeps its own merchant id and policy revision, so no two shops share stock.
export const villageButcherWares = Object.freeze([['r2:butcher:desert:small:02', 'khasim'],
  ['r2:butcher:enchanted-forest:small:01', 'greenbark'], ['r2:butcher:temperate:small:01', 'stonefield'],
  ['r2:butcher:mountain:small:01', 'stonechill'], ['r2:butcher:snow:small:01', 'whiteiron'],
].map(([canonicalId, key]) => Object.freeze({ canonicalId, policy: 'adventure:ad6:' + key + '-workday-v1', item: saltedProvisions,
  capacity: 8 })));

// Butchers with double doors open through the reviewed shop receiver. Same Salted Provisions, terms and finite supply as the
// small butchers above, each under its own merchant id and policy.
export const reviewedButcherWares = Object.freeze([['r2:butcher:temperate:small:04', 'willowknife'],
  ['r2:butcher:mountain:medium:01', 'basaltcut'], ['r2:butcher:snow:medium:03', 'rimebarrow'],
  ['r2:butcher:desert:medium:03', 'saffronhook'],
  ['r2:butcher:enchanted-forest:medium:01', 'briarshade'], ['r2:butcher:temperate:medium:04', 'oakharvest'],
  ['r2:butcher:enchanted-forest:small:02', 'greenthorn'], ['r2:butcher:temperate:medium:01', 'orchard-provisions'],
  ['r2:butcher:enchanted-forest:medium:02', 'mosscleaver'],
  ['r2:butcher:snow:medium:04', 'palecreek'], ['r2:butcher:mountain:small:04', 'thornhook'],
  ['r2:butcher:snow:large:01', 'icevault'], ['r2:butcher:enchanted-forest:large:02', 'bramblewake'], ['r2:butcher:enchanted-forest:large:04', 'mossglen'],
  ['r2:butcher:snow:small:04', 'ironrime'], ['r2:butcher:temperate:large:04', 'riverbend-provisions'],
].map(([canonicalId, key]) => Object.freeze({ canonicalId, policy: 'adventure:ad6:' + key + '-workday-v1', item: saltedProvisions,
  capacity: 8 })));

// Bread is shared inventory. Each exact baker has independent stock and workday receipts.
const bread = Object.freeze({ id: 'artifice:material:bread', name: 'Bread', stackMax: 16 });
export const villageBakeryWares = Object.freeze(villageBakeries.map(({ canonicalId, stockPolicyRevision }) =>
  Object.freeze({ canonicalId, policy: stockPolicyRevision, item: bread, capacity: 8, recurringLot: true })));

// Each original shop or stall owns its workday stock. Both bookshops have travel shelves.
// Private proposed source-reviewed exact booksellers; no default edition; Root approval and installed proof still required.
const travelVolumes = Object.freeze({
  'mountain': Object.freeze({ id: 'artifice:material:mountain-pass-travel-volume', name: 'Mountain Pass Travel Volume', stackMax: 16 }),
  "temperate": Object.freeze({"id":"artifice:material:temperate-valley-travel-volume","name":"Temperate Valley Travel Volume","stackMax":16}),
  "enchanted-forest": Object.freeze({"id":"artifice:material:enchanted-forest-travel-volume","name":"Enchanted Forest Travel Volume","stackMax":16}),
  "snow": Object.freeze({"id":"artifice:material:snowfield-travel-volume","name":"Snowfield Travel Volume","stackMax":16}),
  "desert": Object.freeze({"id":"artifice:material:desert-travel-volume","name":"Desert Travel Volume","stackMax":16}),
});
const regionalBookshopWares = proposedBookshops.map(source => {
  const { canonicalId, biome, key, stockPolicyRevision: policy } = source;
  const item = travelVolumes[biome];
  if (!item || source.itemId !== item.id || !canonicalId.startsWith('r2:bookshop:' + biome + ':') ||
      source.category !== 'bookshop' || source.occupation !== 'bookseller' || source.dailyTopUp !== false ||
      policy !== 'adventure:ad6:' + key + '-workday-v1') throw Error('Unbound regional bookshop ware');
  return Object.freeze({ canonicalId, policy, item, capacity: 8 });
});

export const originalShopWares = Object.freeze([
  Object.freeze({ canonicalId: 'r2:bookshop:desert:large:04', policy: 'adventure:ad6:sunchalk-workday-v1',
    item: desertTravelVolume, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:bookshop:desert:medium:04', policy: 'adventure:ad6:ochreprint-workday-v1',
    item: desertTravelVolume, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:jeweler:desert:medium:04', policy: 'adventure:ad6:ochrefacet-workday-v1',
    item: desertBeadStrand, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:bookshop:desert:large:03', policy: 'adventure:ad6:duneleaf-workday-v1',
    item: desertTravelVolume, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:bookshop:desert:small:01', policy: 'adventure:ad6:miragescript-workday-v1',
    item: desertTravelVolume, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:bookshop:desert:small:04', policy: 'adventure:ad6:sunquill-workday-v1',
    item: desertTravelVolume, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:jeweler:desert:large:03', policy: 'adventure:ad6:brassscarab-workday-v1',
    item: Object.freeze({ id: 'artifice:material:desert-scarab-ornament', name: 'Desert Scarab Ornament', stackMax: 16 }), capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:butcher:desert:large:03', policy: 'adventure:ad6:carmineford-workday-v1',
    item: saltedProvisions, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:tailor:desert:large:03', policy: 'adventure:ad6:sandhem-workday-v1',
    item: sandhemFinishedRobe, capacity: 8 }),
  sunbarterWesternProduceWare,
  switchbackCliffOreWare,
  switchbackCliffWoolWare,
  switchbackMountainProvisionsWare,
  ...fourWindsWares,
  ...switchbackStoneMarketWares,
  ...reviewedGeneralStoreWares,
  ...reviewedTailorWares,
  ...reviewedWoolTailorWares,
  ...reviewedSnowTailorWares,
  ...reviewedJewelerWares,
  ...villageButcherWares,
  ...reviewedButcherWares,
  ...arcaneWares,
  ...petShopWares,
  ...villageBakeryWares,
  ...regionalBookshopWares,
]);
