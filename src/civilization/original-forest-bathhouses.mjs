import {originalMoonbloomBath} from './original-moonbloom-bath.mjs';
import {originalFernmistBath} from './original-fernmist-bath.mjs';
import { originalMoonmossBath } from './original-moonmoss-bath.mjs';
import { originalThornmereBath } from './original-thornmere-bath.mjs';
const attendant = {
  occupation: 'bath-attendant', publicShift: 0, publicService: 'bathhouse', turns: 0,
  intents: { travel: ['walk-to-bathing-court', 'return-to-bath-shelter'],
    rest: ['attend-bathing-court', 'attend-bath-shelter'] },
};

// The native workday audit derives these positions from the original courts and service rooms.
export const originalForestBathhouses = [
  originalThornmereBath,
  originalMoonmossBath,
  originalFernmistBath,
  originalMoonbloomBath,
  {
    ...attendant, key: 'moonfern-pocket-bath-grove', canonicalId: 'r1:bathhouse:enchanted-forest:small:001',
    sourceVersion: '4f7609a69f4f9f20519b03345c9430c5b286373c6e96b71e63c67fd49405ff2f',
    extents: { x: 17, z: 21 }, building: 'Moonfern Pocket Bath Grove', displayName: 'Moonfern Bath Attendant',
    publicCell: [8, 1, 10], routeOffset: [[8.5, 1, 17.5], [8.5, 1, 16.5], [8.5, 1, 15.5], [8.5, 1, 14.5],
      [9.5, 1, 14.5], [9.5, 1, 13.5], [9.5, 1, 12.5], [9.5, 1, 11.5], [9.5, 1, 10.5]],
  },
  {
    ...attendant, key: 'moonpond-cloister-baths', canonicalId: 'r1:bathhouse:enchanted-forest:medium:001',
    sourceVersion: '3db690a28990c3504e35be788cdb4decf688c8a3cf72c899eb2a5654e8aed54b',
    extents: { x: 25, z: 25 }, building: 'Moonpond Cloister Baths', displayName: 'Moonpond Bath Attendant',
    publicCell: [12, 1, 13], routeOffset: [[12.5, 1, 20.5], [12.5, 1, 19.5], [12.5, 1, 18.5], [12.5, 1, 17.5],
      [13.5, 1, 17.5], [13.5, 1, 16.5], [13.5, 1, 15.5], [13.5, 1, 14.5], [13.5, 1, 13.5]],
  },
  {
    ...attendant, key: 'elderwillow-bath-sanctuary', canonicalId: 'r1:bathhouse:enchanted-forest:large:001',
    sourceVersion: 'c06a877f56990a126387edb4966e4cea759c10e2b5f04d76b2351726f364fedc',
    extents: { x: 31, z: 35 }, building: 'Elderwillow Three-Crown Bath Sanctuary', displayName: 'Elderwillow Bath Attendant',
    publicCell: [6, 1, 16], routeOffset: [
      [22.5, 1, 29.5], [23.5, 1, 29.5], [23.5, 1, 28.5], [23.5, 1, 27.5], [23.5, 1, 26.5],
      [23.5, 1, 25.5], [23.5, 1, 24.5], [22.5, 1, 24.5], [21.5, 1, 24.5], [21.5, 1, 23.5],
      [21.5, 1, 22.5], [21.5, 1, 21.5], [21.5, 1, 20.5], [20.5, 1, 20.5], [19.5, 1, 20.5],
      [18.5, 1, 20.5], [17.5, 1, 20.5], [16.5, 1, 20.5], [15.5, 1, 20.5], [14.5, 1, 20.5],
      [13.5, 1, 20.5], [12.5, 1, 20.5], [11.5, 1, 20.5], [10.5, 1, 20.5], [10.5, 1, 19.5],
      [10.5, 1, 18.5], [10.5, 1, 17.5], [10.5, 1, 16.5], [10.5, 1, 15.5], [10.5, 1, 14.5],
      [10.5, 1, 13.5], [10.5, 1, 12.5], [9.5, 1, 12.5], [8.5, 1, 12.5], [7.5, 1, 12.5],
      [6.5, 1, 12.5], [6.5, 1, 13.5], [6.5, 1, 14.5], [7.5, 1, 14.5], [7.5, 1, 15.5],
      [7.5, 1, 16.5],
    ],
  },
];

// Existing ordinary Forest Towns can receive only the exact Elderwillow original through the same stock attendant contract.
// Its version and turns are checked again by the shared workplace owner before any registration.
export const elderwillowBathSanctuary = originalForestBathhouses.find(contract => contract.key === 'elderwillow-bath-sanctuary');
export const ordinaryForestSettlementBaths = Object.freeze([elderwillowBathSanctuary]);
export const isExactElderwillowPlot = plot => plot?.canonicalId === elderwillowBathSanctuary.canonicalId &&
  plot.sourceVersion === elderwillowBathSanctuary.sourceVersion && plot.turns === elderwillowBathSanctuary.turns;



// Exact Mossbasin Cross-Gallery Baths: stock attendant binding at its quarter turn; the changing linen chest and the therapy bench are its two authored fixtures. Towns only: the Village list above never reads it.
export const originalMossbasinBath = Object.freeze({"key":"r1-bathhouse-enchanted-forest-large-002","canonicalId":"r1:bathhouse:enchanted-forest:large:002","sourceVersion":"13af44c0d8a97a105c6b8939cc7474cfc4b77b83def3491a020285f11c758c9b","turns":1,"extents":{"x":45,"z":36},"building":"Mossbasin Cross-Gallery Baths","displayName":"Mossbasin Cross-Gallery Baths Bath Attendant","occupation":"bath-attendant","appearance":"aw:seed-trader","routeOffset":[[37.5,1,7.5],[36.5,1,7.5],[35.5,1,7.5],[35.5,1,6.5],[34.5,1,6.5],[33.5,1,6.5],[32.5,1,6.5],[31.5,1,6.5],[30.5,1,6.5],[30.5,1,7.5],[30.5,1,8.5],[30.5,1,9.5],[30.5,1,10.5],[30.5,1,11.5],[30.5,1,12.5],[31.5,1,12.5],[32.5,1,12.5],[32.5,1,13.5],[32.5,1,14.5],[32.5,1,15.5],[32.5,1,16.5],[32.5,1,17.5],[32.5,1,18.5],[32.5,1,19.5],[32.5,1,20.5],[33.5,1,20.5],[34.5,1,20.5],[35.5,1,20.5],[36.5,1,20.5],[37.5,1,20.5],[38.5,1,20.5],[38.5,1,21.5],[38.5,1,22.5],[38.5,1,23.5]],"publicCell":[37,1,23],"floor":4,"publicShift":0,"intents":{"travel":["walk-to-bathing-court","return-to-changing-room"],"rest":["attend-bathing-court","attend-changing-room"]},"biome":"enchanted-forest","publicService":"bathhouse","settlement":"town","placementContractSha256":"b5234493352b47c0f8990d1abe19bd0dedae9540e358246d5044dca52c9572b7","fixtures":[{"at":[38,1,4],"asset":"pack4:057","numericId":170,"orientation":0},{"at":[36,1,24],"asset":"pack4:058","numericId":171,"orientation":0}]});
