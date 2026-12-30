import {historicalSecondLayoutForgeCandidates} from './original-blacksmith-second-layout-candidates.mjs';
import {practicalForgePin} from './practical-forge-bearing-pins.mjs';
import {saveFingerprint} from '../persistence.mjs';
import {historicalLaterLayoutForgeCandidates} from './original-blacksmith-later-layout-candidates.mjs';
import {bindInactiveSecondForge} from './original-blacksmith-second-layout.mjs';
import { OPEN_FLUE_MASONRY } from '../block-packs/pack-4/hearth-civic.mjs';
import { PAIRED_STONE_SLAB } from '../block-packs/pack-1/stone-shapes.mjs';

export const snowBlacksmithSource = Object.freeze({ canonicalId: 'r3:blacksmith:snow:medium:1',
  sourceVersion: '220e3a9cf9aec90da9840f0988a83270b1823575fe96de3966ee9aa872d2c596' });
// The authored successor already contains the physical assembly. Do not route
// it through the original-source geometry adapter a second time.
export const snowBlacksmithSupportedSource = Object.freeze({ canonicalId: snowBlacksmithSource.canonicalId,
  sourceVersion: '9daad8acf4a225bfece6e3c2156ca67f750f0b1cf8e6974fa649fa48f5c7329b' });
export const isSupportedSnowBlacksmithSource = (id, version) =>
  id === snowBlacksmithSource.canonicalId &&
  (version === snowBlacksmithSource.sourceVersion || version === snowBlacksmithSupportedSource.sourceVersion);
const originalHearths = new Map([
  ...familyForgeCandidates.map(row=>[row.canonicalId,row.sourceVersion]),
  ["r3:blacksmith:snow:small:1", "ad509fff5a7509c92ea4d39707a5cb59ce89f9adfe5fba9833427fc1da8a9bcc"],
  ['r3:blacksmith:temperate:small:1', '5286d94566be0da942364102b5b42b937f212f347eda4baa52a080c06e3f8dd9'],
  ['r3:blacksmith:mountain:small:1', '0d8bafbe2b478072e40ab02afec10face0278b9b2088ed9eb139f693a9f98798'],
  ['r3:blacksmith:mountain:medium:1', '67b8c49fc7a09aa84a7451b7a207dd49d54c537763af78e30006e58b6205bec5'],
  ['r3:blacksmith:desert:small:1', '0b2d65cc23c3045dc02b445046d416c82ea754823b2e784d01511c4e4ffa18ea'],
  ['r3:blacksmith:desert:medium:1', 'b613ecfcafdd6a8a65f4843c416fd7d3b5d63e782ae767ef66c89e02aef7ef2d'],
  ['r3:blacksmith:desert:large:1', '8ed5be2c79cc6979830ac7bc2791a8a536d6eb2c032fbe91394895e154e8715c'],
  // Builder adcdef73, roadmap-3/m1.mjs blob 189ac4de, createM1Blueprint('blacksmith','snow','medium').
  [snowBlacksmithSource.canonicalId, snowBlacksmithSource.sourceVersion],
]);
const bearingRoles = new Set(['structure', 'wall', 'flue-support', 'support']);
const chimney = 'pack4:063';
const fireplace = 'pack4:064';

export const hasOriginalBlacksmithHearth = (id, version) => originalHearths.get(id) === version && originalHearths.has(id);

/** Reuse the original Builder hearth and bind the declared anvil to its stone deck. */
export function originalBlacksmithHearthPlacements(blueprint, sourceVersion, placements) {
  const practical=practicalForgePin(blueprint.id),historicalGeneric=practical?.historicalRole&&!practical.historicalRole.layout&&sourceVersion===practical.previous?practical:null;if(historicalGeneric&&saveFingerprint(JSON.stringify(blueprint))!==historicalGeneric.historicalFingerprint)throw Error('Wrong exact historical generic forge source');
  const registeredFamily=familyForgeForProducer(blueprint.id,sourceVersion)??[...historicalLaterLayoutForgeCandidates,...historicalSecondLayoutForgeCandidates].find(r=>r.producerId===blueprint.id&&r.sourceVersion===sourceVersion)??historicalGeneric?.historicalRole; if(registeredFamily?.layout?.startsWith('cold-'))return bindInactiveSecondForge(blueprint,sourceVersion,placements);
  if (!historicalGeneric&&!hasOriginalBlacksmithHearth(registeredFamily?.canonicalId??blueprint.id, sourceVersion)) return placements;
  const hearths = placements.filter(row => row.asset === fireplace);
  const courses = placements.filter(row => row.asset === chimney);
  if (hearths.length !== 1 || courses.length !== 3) throw Error('Original forge hearth or courses changed');
  const hearth = hearths[0];
  const [x, y, z] = hearth.at;
  const first = Math.min(...courses.map(({ at }) => at[1]));
  const top = first + courses.length - 1;
  if (y !== 2 || first <= y + 1 || new Set(courses.map(({ at }) => at[1])).size !== courses.length ||
      courses.some(({ at }) => at[0] !== x || at[2] !== z || at[1] > top))
    throw Error('The original flue no longer aligns above its fireplace');

  const { width, height, depth } = blueprint.envelope;
  const dimensions = [width, height, depth];
  const key = point => point.join(',');
  const occupied = new Set(placements.map(row => key(row.at)));
  const anvil = blueprint.features.find(({ name, assetRef }) => name === 'anvil' && assetRef === 'pack5:088');
  const [anvilX, anvilY, anvilZ] = anvil?.position ?? [];
  const bearing = placements.find(({ at }) => key(at) === key([anvilX, anvilY - 1, anvilZ]));
  const woodDeck=registeredFamily?.deck==='full-wood';
  if (bearing?.asset !== (woodDeck?'pack2:013':'pack1:007') || bearing.variant ||
      !placements.some(row => row.asset === 'pack5:088' && key(row.at) === key(anvil.position)) ||
      !blueprint.modules.some(({ role, cells }) => role === 'foundation' && cells.some(([x, y, z, asset]) =>
        x === anvilX && y === anvilY - 2 && z === anvilZ && asset === 'builtin:stone')))
    throw Error('Original anvil no longer aligns over the stone deck and foundation');
  const additions = [];
  function add(at, asset, variant) {
    if (occupied.has(key(at)) || at.some((value, axis) => value < 0 || value >= dimensions[axis]))
      throw Error('Original hearth assembly intersects an authored cell or envelope');
    occupied.add(key(at));
    additions.push({ at, asset, ...(variant && { variant }) });
  }

  // The original physical plan uses its west wall when present, otherwise
  // mounts the open hearth against a real north-facing stone backwall.
  const west = [x - 1, y, z];
  const backed = blueprint.modules.some(({ role, cells }) => bearingRoles.has(role) &&
    cells.some(cell => west.every((value, axis) => value === cell[axis])));
  if (!backed) add([x, y, z + 1], 'builtin:stone');
  for (let course = y + 1; course < first; course++) add([x, course, z], chimney, OPEN_FLUE_MASONRY);

  return [...placements.map(row => {
    if (row === hearth) return { ...row, orientation: backed ? 'east' : 'north', variant: OPEN_FLUE_MASONRY };
    if (row === bearing&&!woodDeck) return { ...row, variant: PAIRED_STONE_SLAB };
    if (row.asset === chimney && row.at[1] < top) return { ...row, variant: OPEN_FLUE_MASONRY };
    return row;
  }), ...additions];
}

import {familyForgeCandidates,familyForgeForProducer} from './original-blacksmith-family-candidates.mjs';


