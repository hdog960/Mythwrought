import { Pack2LiveWorld } from '../pack2-world.mjs';
import { prepareSettlementEarthworksPreview } from './settlement-earthworks-preview.mjs';

export const stagedSnowEarthworksSeed = 1184566856;
const bounds = Object.freeze({ minX:414, maxX:560, minZ:-1251, maxZ:-1120 });

// Source versions, oriented bounds with setbacks, and road-facing entrances
// were read from the approved stock catalog for this six-building offer.
const parcels = [
  ['r1:house:snow:medium:013', '178359830f61e19cc31b092f4a8627ffdfafd57d3eecd42dcc343a2fe3bd6771', 3, 33, 43, 'west', 14],
  ['r1:house:snow:medium:014', '49cc19ddc92b31e4963c31e56002d7a7fbbd303cd64fed51c1d8cc75713808d7', 3, 32, 48, 'west', 34],
  ['r1:house:snow:small:011', '26186b81b1124c2c0e90ae9e8c4734a9a14c6d24a80f28ac98948ebbeebe05b4', 0, 33, 28, 'north', 14],
  ['r1:farm-barn:snow:small:001', '7b0cfe0ae6db3f2bdfe717ee2d57bc232e2f056636d3f4aa757815425c362703', 0, 19, 23, 'north', 9],
  ['r1:bathhouse:snow:small:001', '928dba3be2ebfef2b745b37d1b9118fbbf5c647567c8d0425d5ba7f110ab21aa', 0, 19, 23, 'north', 9],
  ['r1:stable:snow:small:004', '6911280dc0fbba4aa2e007b9cf1412467b99196a457899ef1ab1192a46c5fdec', 0, 21, 25, 'north', 10],
].map(([canonicalId,sourceVersion,turns,width,depth,facing,offset])=>({
  canonicalId, sourceVersion, turns, size:[width,depth], frontage:{facing,offset},
}));

export function prepareStagedSnowEarthworks(base) {
  if(base.seed!==stagedSnowEarthworksSeed)return {ok:false,reason:'staged-seed-required'};
  return prepareSettlementEarthworksPreview(new Pack2LiveWorld(base),{
    regionX:0, regionZ:-2, bounds, parcels, knownEmptyOwners:['manual14','pack3','pack5'],
    reservedAt:(x,y,z)=>x<bounds.minX||x>=bounds.maxX||z<bounds.minZ||z>=bounds.maxZ||base.surfaceLandmarkReserved(x,y,z),
  });
}
