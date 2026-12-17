// These are source/owner profiles. Site journals, resident assignments, and
// disconnected recovery are separate receiving inputs for each placement.
const OWNER_SHA256 = Object.freeze({
  'src/civilization/trade-materializer.mjs': '2c0802f990e1a291abd2f8e1646656eaf0ccc3fc60ab7827eee2d295a0dbfdaa',
  'src/civilization/town-citizens.mjs': '3aeabf828aa9fdd0a0c3aa53c39f0eba79f274fb94b61ae63fd06e6065cab35b',
  'src/civilization/grounded-service-visit.mjs': 'b6f6ecc8ab3de9c65b1d3ca56a513106e20fd458a72273a9f8fe142b4a194075',
  'src/civilization/reviewed-eastern-town-publican.mjs': '8d8e259ff44400422e86d7e177a68f01f7cfb1f6ffdb4e1af24850bdf277b456',
  'src/civilization/saffroncup-stock-terms.mjs': '7acaf35aa9e1a75c4d52ca2c79ba68885c10aa1cd6ab8e9d50f660a81c923cc3',
  'src/age-of-discovery/commerce-settlement.mjs': 'a580800fb86411e6b33f180e455199b445974bc516405b379ca31c9a57a23b6b',
  'assets/civilization/negative1247-v55-eastern-desert-town/saffroncup-workday.mjs': '55f50248c0159105629fe71434313d20610440b6ecc720be27669e208798fd97',
  'src/civilization/sunshale-citizen.mjs': 'fbe3bebf38abbf36055c2cf52d158432fce4cf33fdfdef1d5eba16ac960d9d36',
  'src/civilization/original-forest-lumberyard.mjs': '3e57ee052d6fd3fe67c102cb2653b1a9790f4a4e0e5c58a745dde7aa9e3864c0',
  'src/civilization/desert-village-workplaces.mjs': '8f274ba98c9846137f72371cac179d176e3836076813df3c9459892c1bb2a17f',
  'src/civilization/ordinary-desert-village.mjs': 'b667f657098070cd1ee6649df53ebde7184983ab6a8b641384b2ad80dd4f6304',
});

const dependencyPins = (...paths) => Object.freeze(Object.fromEntries(
  ['src/civilization/trade-materializer.mjs', ...paths].map(path => [path, OWNER_SHA256[path]]),
));
const coordinates = (point, origin) => point.map((value, axis) => value - origin[axis]);

/** Receive the existing authored module exports and the authenticated Builder source map. */
export function builderRoleContracts({ sources, tavernWorkday, saffroncupStockTerms, forestLumberyardWorkday }) {
  const tavern = tavernWorkday.tavern;
  const forest = forestLumberyardWorkday;
  const profiles = [{
    canonicalId: 'r2:theater:temperate:small:02',
    version: '201dcda08cd99de5fe3d21953f574ddb9ffadcdc63abed2a5d05346de515aa4b',
    sourceBlob: '9a66e00960e18fd29b97b574e20e31735e53a7e4',
    role: 'map-discovery', turns: [2], anchors: { public: [9, 2, 2] },
    dependencies: dependencyPins('src/civilization/town-citizens.mjs', 'src/civilization/grounded-service-visit.mjs'),
  }, {
    canonicalId: 'r1:tavern:desert:medium:001',
    version: '7759cee2c1d425e665f34aec72e27c5d4c3bc83a7d6bdab732d96e848b81d2d9',
    sourceBlob: 'd9e3323f866a0dcccdcbca880800e534e063f2e9',
    role: 'staffed-ledger', turns: [0],
    anchors: { ledger: coordinates(tavernWorkday.ledger.anchor, tavern.origin),
      public: coordinates(tavernWorkday.standing, tavern.origin) },
    fixtures: [{ anchor: 'ledger', asset: tavernWorkday.ledger.symbolicId, variant: tavernWorkday.ledger.variant }],
    stock: {
      itemId: saffroncupStockTerms.itemId, currency: saffroncupStockTerms.currencyRef,
      policy: saffroncupStockTerms.stockPolicyRevision, catalog: saffroncupStockTerms.catalogRevision,
      valuation: saffroncupStockTerms.valuationRevision,
    },
    dependencies: dependencyPins('src/civilization/reviewed-eastern-town-publican.mjs',
      'src/civilization/saffroncup-stock-terms.mjs', 'src/civilization/grounded-service-visit.mjs',
      'src/age-of-discovery/commerce-settlement.mjs',
      'assets/civilization/negative1247-v55-eastern-desert-town/saffroncup-workday.mjs'),
  }, {
    canonicalId: 'r2:temple:desert:small:03',
    version: 'd5e3680e2e4f388ac9e639deddfb076de5eea070258547847331330bea515ff0',
    sourceBlob: 'd373181032f9e5203dfe85a4d7056a81e24a7886',
    role: 'staffed-court', turns: [1], anchors: { staff: [16, 2, 17], public: [16, 2, 17] },
    dependencies: dependencyPins('src/civilization/sunshale-citizen.mjs',
      'src/civilization/ordinary-desert-village.mjs', 'src/civilization/grounded-service-visit.mjs'),
  }, {
    canonicalId: 'r3:lumberyard:enchanted-forest:small:1',
    version: '0a329532fb4cb5a6b20934e7b9d390074a5a8cfbd2aa1a0374a7dda6bed95633',
    sourceBlob: '2043f2602298c5c5c88a36fbc7fbe7331457bb49',
    role: 'staffed-workday', turns: [0], anchors: { staff: forest.route.at(-1), return: forest.route[0] },
    dependencies: dependencyPins('src/civilization/original-forest-lumberyard.mjs',
      'src/civilization/desert-village-workplaces.mjs', 'src/civilization/ordinary-desert-village.mjs'),
  }];
  for (const [owner, profile] of [[tavern, profiles[1]], [forest, profiles[3]]]) {
    if (owner.canonicalId !== profile.canonicalId || owner.sourceVersion !== profile.version || owner.turns !== profile.turns[0])
      throw Error('Authored role owner changed for ' + profile.canonicalId);
  }
  return Object.freeze(Object.fromEntries(profiles.map(profile => {
    const source = sources.get(profile.canonicalId);
    if (source?.version !== profile.version || source.sourceBlob !== profile.sourceBlob ||
        typeof source.sourcePath !== 'string' || source.dimensions?.length !== 3)
      throw Error('Frozen role source changed for ' + profile.canonicalId);
    const anchors = Object.freeze(Object.fromEntries(Object.entries(profile.anchors).map(([name, point]) => [
      name, Object.freeze([...point]),
    ])));
    const contract = Object.freeze({
      ...profile, sourcePath: source.sourcePath, dimensions: Object.freeze([...source.dimensions]),
      turns: Object.freeze(profile.turns), anchors,
      ...(profile.fixtures && { fixtures: Object.freeze(profile.fixtures.map(fixture => Object.freeze(fixture))) }),
      ...(profile.stock && { stock: Object.freeze(profile.stock) }),
    });
    return [profile.canonicalId, contract];
  })));
}
