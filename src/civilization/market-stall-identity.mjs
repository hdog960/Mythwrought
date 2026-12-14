export const cinnabarProduceStall = Object.freeze({ canonicalId: 'r2:market-square:desert:medium:04',
  sourceVersion: '24773dc5d7bb6dffa2fcc0d5332cf88555d07a05dd18af671bf8fbd7874abe38', name: 'produce' });

// Original stall names and exact versions from the verified native market family ledger and authored counter checks.
const originalMarkets = [
  ["r2:market-square:enchanted-forest:medium:01", "4c1b6ca2c53eab11df91c23953c38342ab3d503193277f5dfd65a08aa11212e9", [
    "mushrooms", "berries", "fae-inks", "living-fiber", "root-dyes", "forest-craft"
  ]],
  ["r2:market-square:mountain:medium:01", "e0cab7bbb2e597132777d6a1ff1d398503c0331f5156247aeab0d6c8a996b8e5", [
    "cliff-ore", "cliff-wool", "mountain-provisions", "mineral-trader", "ridge-scribe"
  ]],
  ["r2:market-square:mountain:small:02", "3fb5657f941f4237728f96d316316fcecd8dbc6b7e4e58d43c114cc2cbbed0b9", [
    "ore", "wool", "herbs", "traveler"
  ]],
  ["r2:market-square:snow:medium:01", "25d9fea5d2a6aebfe58ed136b7aa324b28fcb8df4d55bc05d6dafdc137be5aaa", [
    "west-fish", "east-wool", "west-coal", "east-winterwear"
  ]],
  ["r2:market-square:desert:large:01", "079aae7a3b3154a090e411e8a2a84f9796178375a5a632de79fa90b41fa91fa5", [
    "west-salt", "east-textiles", "west-grain", "east-pottery", "north-scrolls", "north-metals"
  ]],
  [cinnabarProduceStall.canonicalId, cinnabarProduceStall.sourceVersion, [cinnabarProduceStall.name]],
];

const marketStalls = new Map(originalMarkets.map(([canonicalId, version, stalls]) =>
  [canonicalId, { version, stalls: new Set(stalls) }]));

export function originalStallMerchantId(canonicalId, sourceVersion, stall) {
  const market = marketStalls.get(canonicalId);
  if (!market || market.version !== sourceVersion || !market.stalls.has(stall)) return null;
  return canonicalId + '/stall/' + stall;
}
