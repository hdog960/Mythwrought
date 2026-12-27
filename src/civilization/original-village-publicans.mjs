import { BLOCK } from '../voxel.mjs';
import { saffroncupStockTerms } from './saffroncup-stock-terms.mjs';

// Keep the customer two cells east of the publican and off the work route.
// The entry and arcade ledgers have room to work to the west, unlike the corner ledgers.
function counter({ oven, ledger, ...source }) {
  const cell = (x, z) => Object.freeze([x, 1, z]);
  const fixture = (at, asset, variant) => Object.freeze({ at, asset, variant, orientation: 0 });
  const [cx, , cz] = ledger ?? [2, 1, 2];
  const route = ledger
    ? [cell(cx - 1, cz + 2), cell(cx - 2, cz + 2), cell(cx - 2, cz + 1), cell(cx - 1, cz + 1), cell(cx, cz + 1)]
    : [cell(5, 4), cell(4, 4), cell(3, 4), cell(2, 4), cell(2, 3)];
  const fixtures = [fixture(cell(cx, cz), 'pack5:086', 'ledger-service')];
  if (oven) fixtures.push(fixture(Object.freeze(oven), 'pack5:090', 'ashstone-bake-oven'));
  return taproom(source, route, cell(cx + 2, cz + 1), fixtures);
}

function taproom({ settlement = 'village', placementSha256, dimensions: [x, y, z], ...source }, route, publicCell, fixtures) {
  return Object.freeze({
    ...source, placementSha256, placementContractSha256: placementSha256,
    biome: source.canonicalId.split(':')[2], settlement, turns: 0,
    extents: Object.freeze({ x, y, z }), door: Object.freeze(source.door),
    displayName: source.building + ' Publican', occupation: 'publican', appearance: 'aw:seed-trader',
    publicShift: 0, publicCell: Object.freeze(publicCell), stockPolicyRevision: saffroncupStockTerms.stockPolicyRevision,
    route: Object.freeze(route.map(Object.freeze)),
    fixtures: Object.freeze(fixtures.map(f => Object.freeze({ ...f, at: Object.freeze(f.at) }))),
    intents: Object.freeze({
      travel: Object.freeze(['walk-to-tavern-counter', 'return-to-taproom']),
      rest: Object.freeze(['staff-tavern-counter', 'attend-taproom']),
    }),
  });
}

// These service rooms each contain a north-facing Wayfarer table.
function sideTable(source, x, z = 5) {
  const at = (dx, dz) => [x + dx, 1, z + dz];
  return taproom(source, [at(2,-2),at(2,-1),at(2,0),at(1,0),at(1,1)], at(-1,1),
    [{ at: at(0,0), asset: 'pack4:059', numericId: 172, orientation: 0 }]);
}

export const originalVillagePublicans = Object.freeze([
  counter({
    canonicalId: 'r1:tavern:desert:small:001', key: 'spice-lantern', building: 'Spice Lantern Tea House',
    sourceVersion: '512552a56bae3431d81439b7eadf32b296e231fed3a097596e214ae0e6946ac1',
    placementSha256: '3867a6b740dcb157f2021c27aec7531add60e16e6d2ec2f0892a3e21c0c68a4b',
    dimensions: [13, 11, 12], door: [8, 1, 1], oven: [2, 1, 7], floor: BLOCK.STONE,
  }),
  counter({
    canonicalId: 'r1:tavern:enchanted-forest:small:001', key: 'mooncap', building: 'Mooncap Taproom',
    sourceVersion: '52ab075bb90a420432d062037485d59f7533f06700a36ec18c00fc5ea5292f49',
    placementSha256: '39109428ba773586e0432307661264d2bbbfab408641ef917ac9415d5ff9c007',
    dimensions: [13, 11, 12], door: [7, 1, 1], oven: [8, 1, 2], floor: BLOCK.WOOD,
  }),
  counter({
    canonicalId: 'r1:tavern:mountain:small:001', key: 'quarry-cup', building: 'Quarry Cup Tavern',
    sourceVersion: 'ba8f0c25cedb4b4df7b91e6175fa053f1c70d702c1973a2013a2182c12ccfa3f',
    placementSha256: '219455179c6398991a1e6705f8ecf4991101075ca07815efb7314d215575a240',
    dimensions: [13, 11, 13], door: [8, 1, 1], oven: [2, 1, 7], floor: BLOCK.STONE,
  }),
  counter({
    canonicalId: 'r1:tavern:temperate:medium:002', key: 'three-roads', building: 'Three Roads Alehouse',
    sourceVersion: '97f235c814d428cb2e2dda6d45ba5a04c9fb178c66e269a46ebab069085def8e',
    placementSha256: 'c64f41b9d64b60a396b8f1006cf0da378d40e0810b355f104133c0df61db7b2d',
    dimensions: [17, 12, 16], door: [9, 1, 1], oven: [2, 1, 9], floor: BLOCK.WOOD,
  }),
  counter({
    canonicalId: 'r1:tavern:desert:medium:002', key: 'caravan-shade', building: 'Caravan Shade Tavern',
    sourceVersion: '7a5c13490b829610cb27cdb4c32cc49202be264627202eb8c83535e6d787f659',
    placementSha256: 'df4375d7cf7d2c440a6d0de502cf87de6765a6fe25e66279d51e034d8fa6420b',
    dimensions: [18, 12, 16], door: [8, 1, 1], oven: [2, 1, 9], floor: BLOCK.STONE,
  }),
  counter({
    canonicalId: 'r1:tavern:enchanted-forest:medium:002', key: 'lanterngrove-public', building: 'Lanterngrove Public Hall',
    sourceVersion: 'b0280d1437163d2bcf6453edfb5ec7c15e905668afbf20565e4b12ca89798cb5',
    placementSha256: '719ca25b8401de8094ecb43d06e2588c9462a332ee9ef89ba59af02cc1c0f137',
    dimensions: [17, 12, 18], door: [6, 1, 1], oven: [2, 1, 10], floor: BLOCK.WOOD,
  }),
  counter({
    canonicalId: 'r1:tavern:mountain:medium:002', key: 'stonebridge-ale', building: 'Stonebridge Ale Gallery',
    sourceVersion: 'd2df9ef4ff31d4a33a76513720e2cc50c7f658915fd6f7bba19d962e94eea54c',
    placementSha256: '454b8414dec628516ca4fe72ce9048d49dfb7558f3842f894eaed9881ea59a47',
    dimensions: [18, 12, 17], door: [8, 1, 1], oven: [2, 1, 9], floor: BLOCK.STONE,
  }),
  counter({
    canonicalId: 'r1:tavern:snow:medium:002', key: 'glacier-road', building: 'Glacier Road Lodge',
    sourceVersion: '3af882d8dbbd724e34cc2cd93cb9bcff2ca64ae0d07bfc27c5b3956ea27bc803',
    placementSha256: 'f8ea2ac4d611b2793c6c9e02680d030e777fb8511edbb0dce4a977edbea1e415',
    dimensions: [18, 12, 18], door: [7, 1, 1], oven: [10, 1, 2], floor: BLOCK.WOOD,
  }),
  counter({
    canonicalId: 'r1:tavern:snow:medium:001', key: 'hearthspruce-lantern', building: 'Hearthspruce Lantern Taproom',
    sourceVersion: 'e0b93a4830dd206d67207ffc0b45e7b2b8f3459bcc17ec09c0594a908278bae0',
    placementSha256: '8cd496dc88f5635cabe1734b7310d4b93cc86e173108cac203400749830105f1',
    dimensions: [34, 12, 34], door: [15, 1, 1], ledger: [14, 1, 5], serviceRoom: 'entry', floor: BLOCK.WOOD,
  }),
  counter({
    canonicalId: 'r1:tavern:desert:large:001', key: 'ochrebowl-sun-court', building: 'Ochrebowl Sun Court Tavern',
    sourceVersion: '4f19e927fe34b41c153705511cee9db2139582ab912ed3a2b0d8c5875bd734e0',
    placementSha256: '8964d36434581691f5ebca7ea1c626377cea1e4ebdc344bb0f96a5ec7302d054',
    dimensions: [46, 12, 34], door: [20, 1, 1], ledger: [20, 1, 5], serviceRoom: 'arcade', floor: BLOCK.STONE,
    settlement: 'town',
  }),
  taproom({
    canonicalId: 'r1:tavern:temperate:large:002', key: 'clovercask', building: 'Clovercask Fairground Tavern',
    sourceVersion: '1ce92aa74b25166298a5900aae3703dc86c8e6c7aee237a714e5e084d1128eec',
    placementSha256: 'b30187c0e2b43a4f971dbabe7ceb54d6ae1ffb16468cfd31d69b6d81f05876a1',
    dimensions: [43, 12, 36], door: [16, 1, 1], serviceRoom: 'taproom',
    settlement: 'town', floor: BLOCK.STONE,
  }, [[13,1,13],[13,1,14],[13,1,15],[13,1,16],[14,1,16]], [14,1,18], [
    { at: [14,1,17], asset: 'pack5:086', variant: 'ledger-service', orientation: 0 },
  ]),
  taproom({
    canonicalId: 'r1:tavern:temperate:small:002', key: 'copper-kettle', building: 'Copper Kettle Wayside',
    sourceVersion: 'f9f7e57813df1d5f8d4f6442a45a78fd9913efbbf3170aee105b200176793ae0',
    placementSha256: '847de3fd5e6268513bbfdf256418f065f32f99e862a829c628ddc02c387dd951',
    dimensions: [16, 12, 16], door: [5, 1, 1], serviceRoom: 'taproom', floor: BLOCK.STONE,
  }, [[6,1,5],[5,1,5],[5,1,4],[6,1,4],[7,1,4]], [9,1,4], [
    { at: [7,1,3], asset: 'pack4:059', numericId: 172, orientation: 0 },
    { at: [11,1,6], asset: 'pack4:058', numericId: 171, orientation: 0 },
  ]),
  sideTable({
    canonicalId: 'r1:tavern:enchanted-forest:small:002', key: 'firefly-fernwood', building: 'Firefly Fernwood Gathering Hut',
    sourceVersion: '14b9142764d6076814727dea78924a0590c0c1616c1fd8c9ce42d440dd492a82',
    placementSha256: 'faf2351a4ce9a8d3715da1108fa7da9fee07c44f056ac976e0068834be511b60',
    dimensions: [34, 12, 31], door: [16, 1, 1], serviceRoom: 'performance-aisle', floor: BLOCK.STONE,
  }, 27),
  sideTable({
    canonicalId: 'r1:tavern:snow:small:002', key: 'tinderpine', building: 'Tinderpine Meltwater Alehouse',
    sourceVersion: 'daa93b7c0985d314315b048f74f7a7712a9202405b3b19853b04fede74c1bea9',
    placementSha256: '8d9144cc8a4c7cbddb0ea6ad7c286047c90453bcf0611776a972741b6dc3d5d1',
    dimensions: [35, 12, 33], door: [14, 1, 1], serviceRoom: 'storytelling-nook', floor: BLOCK.WOOD,
  }, 28),
  sideTable({
    canonicalId: 'r1:tavern:desert:small:002', key: 'copper-dune', building: 'Copper Dune Shaded Tea House',
    sourceVersion: 'ed2cb34291f7a897a16f0deb29a16d0669d4fb7c6c55b8d0a84930608f108540',
    placementSha256: '10e92bb362dc12a5cda1388cb7c44ba12c7a1a367e9cc58abc46bb53c0e38895',
    dimensions: [33, 12, 31], door: [16, 1, 1], serviceRoom: 'performance-aisle', floor: BLOCK.STONE,
  }, 26),
  sideTable({
    canonicalId: 'r1:tavern:mountain:small:005', key: 'stonewake', building: 'Stonewake Switchback Alehouse',
    sourceVersion: '9ab6731d91d64839d3cc8b51b86432db9e7bcb66c8316a34ff701b457ca73b24',
    placementSha256: '7bc85425d4a4f3b71781b6cecf6757ccc485839aae68e83ff75757bd2e3e1fe2',
    dimensions: [46, 12, 31], door: [24, 1, 1], serviceRoom: 'dining', floor: BLOCK.STONE,
  }, 30, 15),
  sideTable({
    canonicalId: 'r1:tavern:enchanted-forest:large:001', key: 'starwillow', building: 'Starwillow Twin-Court Great Tavern',
    sourceVersion: '9079e48ee9c7b1bddda5f89f8a671fa9e523936f656c9385c9fb6de03395aa5a',
    placementSha256: '870827b086e1deafb6a3fd9650ba564c6448ea10f405f6813197640977955ed1',
    dimensions: [76, 12, 39], door: [30, 1, 1], serviceRoom: 'arrival',
    settlement: 'town', floor: BLOCK.STONE,
  }, 26, 7),
]);

// Require registry identity. An unregistered row with a similar fixture is insufficient.
export const hasPublicanTable = row => originalVillagePublicans.includes(row) &&
  row.fixtures[0].asset === 'pack4:059' && row.fixtures[0].numericId === 172;

export const villagePublicanForPlot = plot => originalVillagePublicans.find(row =>
  row.canonicalId === plot?.canonicalId && row.sourceVersion === plot.sourceVersion && row.turns === plot.turns) ?? null;
