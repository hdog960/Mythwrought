import { sunbarterWesternProduceStall, switchbackCliffOreStall, switchbackCliffWoolStall,
  switchbackMountainProvisionsStall } from './market-stall-identity.mjs';

const desertTravelVolume = Object.freeze({
  id: 'artifice:material:desert-travel-volume', name: 'Desert Travel Volume', stackMax: 16,
});

// The frozen western tray names dried produce and leaves individual crops unspecified.
export const sunbarterWesternProduceWare = Object.freeze({ canonicalId: sunbarterWesternProduceStall.canonicalId,
  stall: sunbarterWesternProduceStall, policy: 'adventure:ad6:sunbarter-western-produce-workday-v1',
  item: Object.freeze({ id: 'artifice:material:dried-produce', name: 'Dried Produce', stackMax: 16 }), capacity: 8 });

// These three commodities are named on the original Switchback counter, display and supply fixtures.
function switchbackWare(stall, name) {
  return Object.freeze({ canonicalId: stall.canonicalId, stall,
    policy: 'adventure:ad6:switchback-' + stall.name + '-workday-v1',
    item: Object.freeze({ id: 'artifice:material:' + stall.name, name, stackMax: 16 }), capacity: 8 });
}
export const switchbackCliffOreWare = switchbackWare(switchbackCliffOreStall, 'Cliff Ore');
export const switchbackCliffWoolWare = switchbackWare(switchbackCliffWoolStall, 'Cliff Wool');
export const switchbackMountainProvisionsWare = switchbackWare(switchbackMountainProvisionsStall, 'Mountain Provisions');

// Each original shop or stall owns its workday stock. Both bookshops have travel shelves.
export const originalShopWares = Object.freeze([
  Object.freeze({ canonicalId: 'r2:bookshop:desert:medium:04', policy: 'adventure:ad6:ochreprint-workday-v1',
    item: desertTravelVolume, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:jeweler:desert:medium:04', policy: 'adventure:ad6:ochrefacet-workday-v1',
    item: Object.freeze({ id: 'artifice:material:desert-bead-strand', name: 'Desert Bead Strand', stackMax: 16 }), capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:bookshop:desert:large:03', policy: 'adventure:ad6:duneleaf-workday-v1',
    item: desertTravelVolume, capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:jeweler:desert:large:03', policy: 'adventure:ad6:brassscarab-workday-v1',
    item: Object.freeze({ id: 'artifice:material:desert-scarab-ornament', name: 'Desert Scarab Ornament', stackMax: 16 }), capacity: 8 }),
  Object.freeze({ canonicalId: 'r2:butcher:desert:large:03', policy: 'adventure:ad6:carmineford-workday-v1',
    item: Object.freeze({ id: 'artifice:material:salted-provisions', name: 'Salted Provisions', stackMax: 16 }), capacity: 8 }),
  sunbarterWesternProduceWare,
  switchbackCliffOreWare,
  switchbackCliffWoolWare,
  switchbackMountainProvisionsWare,
]);
