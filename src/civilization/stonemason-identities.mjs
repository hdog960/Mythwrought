// Alias pairs from bound-roadmap-3a.json at Builder adcdef7351e4c18a0129c50624cad4f7889e828b.
// The ordinary catalog verifies the SHA-256 of the original producer bytes before placement.
// Eight slots have a distinct producer ID. Never rename the source to match its placement.
import {masonStockThree} from './mason-stock-three-lineage.mjs';
import{insetMasonPilot as inset,insetDesertPilot as desertInset,insetMountainPilot as mountainInset}from'./inset-mason-pilot.mjs';
const byProducer = new Map();
const canonicalIds = new Set();
for (const [canonicalId, version, producerId = canonicalId] of [
  ['r3:stonemason:temperate:small:2', '7e8d082adc7da1107d64bea31d404300300e8303b68a3978db52cff5de7b3896', 'r3a:stonemason:temperate:small:2'],
  ['r3a:stonemason:desert:small:2', '54ce63a6b0aeeccaacfe9acb491e1fede49bad5137adefdd79d7aeb94943f719'],
  ['r3a:stonemason:enchanted-forest:small:2', 'db62536cea56b6b6a2b760572c094e72fb5983e0c6927ccad54b8421b3679b5e'],
  ['r3:stonemason:mountain:small:2', '489afb9c863e55ccb789d7658c5a498b6369b3f9e190585c3c92717fe99e5e68', 'r3a:stonemason:mountain:small:2'],
  ['r3a:stonemason:temperate:medium:2', 'c8ac85957fb1c1c29e5f2d0e13403a92aa7b646f8105ae0e3f0f93575455240a'],
  ['r3:stonemason:snow:small:4', '91125dd4e62eb319f11cc92616f77c1205eb131b0db216098c8bf8a8617292e8', 'r3a:stonemason:snow:small:4'],
  ['r3a:stonemason:snow:medium:2', 'e4555bea6afbe8c1a6767179ea37ac2c36b5c01727750701cfe5bba5799ff655'],
  ['r3:stonemason:enchanted-forest:medium:2', 'c346c37f2492890e6c2b744cc47e2169de47f33c7cb141c41253701a8ed94a18', 'r3a:stonemason:enchanted-forest:medium:2'],
  ['r3a:stonemason:mountain:medium:2', '48677be5b00f8dde098e490eb96c731103b33db16e1d6b35b511b3bfad3ae1ac'],
  ['r3:stonemason:desert:medium:4', 'b350ab5a8b578691875d1b2056299388c0f7285d04253ab55291550db618f82f', 'r3a:stonemason:desert:medium:4'],
  ['r3a:stonemason:desert:large:2', '1d3f756090987573edcc034d94eadf4212b2d7f4f1b5f257ad508a72e6187635'],
  ['r3:stonemason:snow:large:2', '14026f119345b63e094a39c6c30c65574b395c534c8db42ff6469c2562275490', 'r3a:stonemason:snow:large:2'],
  ['r3a:stonemason:enchanted-forest:large:2', '06f9ee44fe9ba2e52ae712df0f6d361d050868cdbf9e9fabee3a3c31bdab7d8d'],
  ['r3:stonemason:temperate:large:4', '0f390980aa762f814ad51765aac3075ada110fc371c7c7ae86f6c3f9a5e09c61', 'r3a:stonemason:temperate:large:4'],
  ['r3:stonemason:mountain:large:4', 'a2d226399d1ff67960e5e93b806eea38410ac457ee0c1af8514ab2eafcb5e093', 'r3a:stonemason:mountain:large:4'],
]) {
  canonicalIds.add(canonicalId);
  byProducer.set(producerId, { canonicalId, version });
}

// Share the exact eight distinct producers with the module, save and transfer readers.
export const masonAliases = Object.freeze([...byProducer]
  .filter(([producerId, pin]) => producerId !== pin.canonicalId)
  .map(([producerId, { canonicalId, version }]) =>
    Object.freeze({ canonicalId, sourceVersion: version, producerId })).concat(Object.freeze({canonicalId:inset.canonicalId,sourceVersion:inset.sourceVersion,producerId:inset.producerId}),Object.freeze({canonicalId:mountainInset.canonicalId,sourceVersion:mountainInset.sourceVersion,producerId:mountainInset.producerId}),...masonStockThree.filter(p=>p.canonicalId!==p.producerId).map(p=>Object.freeze({canonicalId:p.canonicalId,sourceVersion:p.sourceVersion,producerId:p.producerId}))));

export const isAlternateMasonId = id => canonicalIds.has(id) || byProducer.has(id);

export function masonCanonicalId(blueprint, version) {
  const fresh=masonStockThree.find(p=>p.producerId===blueprint?.id&&p.sourceVersion===version);
  const pin = fresh?{canonicalId:fresh.canonicalId,version}:blueprint?.id===mountainInset.producerId&&version===mountainInset.sourceVersion?{canonicalId:mountainInset.canonicalId,version}:blueprint?.id===desertInset.producerId&&version===desertInset.sourceVersion?{canonicalId:desertInset.canonicalId,version}:blueprint?.id===inset.producerId&&version===inset.sourceVersion?{canonicalId:inset.canonicalId,version}:byProducer.get(blueprint?.id);
  if (!pin || pin.version !== version || blueprint.type !== 'stonemason') return null;
  const [, , biome, size, variant] = pin.canonicalId.split(':');
  return blueprint.biome === biome && blueprint.size === size && blueprint.variant === Number(variant)
    ? pin.canonicalId : null;
}

export function matchesMasonSource(canonicalId, blueprint, version) {
  return canonicalIds.has(canonicalId) && masonCanonicalId(blueprint, version) === canonicalId;
}
