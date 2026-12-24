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



