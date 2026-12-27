export const cinnabarProduceStall = Object.freeze({ canonicalId: 'r2:market-square:desert:medium:04',
  sourceVersion: '24773dc5d7bb6dffa2fcc0d5332cf88555d07a05dd18af671bf8fbd7874abe38', name: 'produce' });

export const sunbarterWesternProduceStall = Object.freeze({ canonicalId: 'r2:market-square:desert:large:03',
  sourceVersion: '13aaea4fa2acf070720c84cdbad9f95ea3ecc95bbdf93cfc126329a8179875e2', name: 'Western shaded stalls' });

export const switchbackCliffOreStall = Object.freeze({ canonicalId: 'r2:market-square:mountain:medium:01',
  sourceVersion: 'e0cab7bbb2e597132777d6a1ff1d398503c0331f5156247aeab0d6c8a996b8e5', name: 'cliff-ore' });

export const switchbackCliffWoolStall = Object.freeze({ ...switchbackCliffOreStall, name: 'cliff-wool' });

// Four-Winds Winter Trade Lodge: Builder adcdef73 unified catalog inspectBlueprint('r2:market-square:snow:medium:01', version).
const fourWindsLodge = Object.freeze({ canonicalId: 'r2:market-square:snow:medium:01',
  sourceVersion: '25d9fea5d2a6aebfe58ed136b7aa324b28fcb8df4d55bc05d6dafdc137be5aaa' });
export const fourWindsWestFishStall = Object.freeze({ ...fourWindsLodge, name: 'west-fish' });
export const fourWindsEastWoolStall = Object.freeze({ ...fourWindsLodge, name: 'east-wool' });
export const fourWindsWestCoalStall = Object.freeze({ ...fourWindsLodge, name: 'west-coal' });
export const fourWindsEastWinterwearStall = Object.freeze({ ...fourWindsLodge, name: 'east-winterwear' });
export const switchbackMountainProvisionsStall = Object.freeze({ ...switchbackCliffOreStall, name: 'mountain-provisions' });

// Original stall names and exact versions from the verified native market family ledger and authored counter checks.
const originalMarkets = [
  ["r2:market-square:mountain:small:01","596530927b06ea240b08b7d1cbf46d68c09fc8fae72caa7fbb641d3554bbe76a",["stone-stall-west","stone-stall-east","ore-stall-west","ore-stall-east"]],
  ["r2:market-square:enchanted-forest:medium:01", "4c1b6ca2c53eab11df91c23953c38342ab3d503193277f5dfd65a08aa11212e9", [
    "mushrooms", "berries", "fae-inks", "living-fiber", "root-dyes", "forest-craft"
  ]],
  [switchbackCliffOreStall.canonicalId, switchbackCliffOreStall.sourceVersion, [
    switchbackCliffOreStall.name, switchbackCliffWoolStall.name, switchbackMountainProvisionsStall.name, "mineral-trader", "ridge-scribe"
  ]],
  ["r2:market-square:mountain:small:02", "3fb5657f941f4237728f96d316316fcecd8dbc6b7e4e58d43c114cc2cbbed0b9", [
    "ore", "wool", "herbs", "traveler"
  ]],
  [fourWindsLodge.canonicalId, fourWindsLodge.sourceVersion, [fourWindsWestFishStall.name, fourWindsEastWoolStall.name,
    fourWindsWestCoalStall.name, fourWindsEastWinterwearStall.name]],
  ["r2:market-square:desert:large:01", "079aae7a3b3154a090e411e8a2a84f9796178375a5a632de79fa90b41fa91fa5", [
    "west-salt", "east-textiles", "west-grain", "east-pottery", "north-scrolls", "north-metals"
  ]],
  [cinnabarProduceStall.canonicalId, cinnabarProduceStall.sourceVersion, [cinnabarProduceStall.name]],
  [sunbarterWesternProduceStall.canonicalId, sunbarterWesternProduceStall.sourceVersion,
    [[sunbarterWesternProduceStall.name, 'western-shaded-stalls']]],
];

const marketStalls = new Map(originalMarkets.map(([canonicalId, version, stalls]) =>
  [canonicalId, { version, stalls: new Map(stalls.map(stall => typeof stall === 'string' ? [stall, stall] : stall)) }]));

export function originalStallMerchantId(canonicalId, sourceVersion, stall) {
  const market = marketStalls.get(canonicalId);
  if (!market || market.version !== sourceVersion) return null;
  const identifier = market.stalls.get(stall);
  return identifier ? canonicalId + '/stall/' + identifier : null;
}
