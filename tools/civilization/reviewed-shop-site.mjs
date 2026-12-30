import {isRegisteredTownPetShop} from '../../src/civilization/original-pet-shops.mjs';
// Developer dispatch only. A request cannot supply its own settlement class.
import assert from 'node:assert/strict';
import {generalStoreSources,isDesertManuscriptShop,registeredTownTailorSource} from '../../src/civilization/original-general-store.mjs';
import {settlementClassAtRegion} from '../../src/civilization/site-discovery.mjs';

export function registeredSettlement(id,version,placementPin){
  const row=generalStoreSources.find(s=>s.canonicalId===id);
  if(!row){
    assert(!['magic-shop','potion-shop'].includes(id.split(':')[1]),'Unknown arcane registration');
    return 'village'; // Existing non-shop and institution probes.
  }
  assert(row.sourceVersion===version && (placementPin===undefined||row.placementSha256===placementPin),
    'Shop registration differs from the source or contract');
  const kind=row.settlement??'village';
  assert(kind==='village'||kind==='town'&&row.size==='large'&&(['magic-shop','potion-shop','butcher'].includes(row.category)||isRegisteredTownPetShop(row)||isDesertManuscriptShop(row)||registeredTownTailorSource(row)),
    'Unsupported native shop registration');
  return kind;
}

export function matchesSite(site,seed,kind,biome){
  if(!site||site.classification!==kind||site.biome!==biome||!Number.isSafeInteger(seed))return false;
  const [x,z]=String(site.id).split(':').slice(-2).map(Number);
  return [x,z].every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=1000000)&&
    site.id==='civ:surface-v1:'+seed+':'+x+':'+z&&settlementClassAtRegion(seed,x,z)===kind;
}
