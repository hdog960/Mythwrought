export const expandedCompositionPins = Object.freeze({
  'release-main': 'aff36c2a71f1b84ca3a77bede78ba0998c1cd6e7',
  'forgotten-sands': '5eda238870cd52d9f94d25cc436da2f1c701e4b6',
  frostbound: '9226ed78b5799b8f0bebcf431a48db471bb7cfb2',
  'enchanted-wilds': '7f288633515129eb502f9a18155f5f6740e93253',
  'shattered-peaks': 'ca3aa109dfa9845c094ea579599f89f8962d735d',
  underworld: '8ff36315254d1329fc922013b1a3c55d7a282939'
});

export const currentCompositionPins = Object.freeze({
  'release-main': expandedCompositionPins['release-main'],
  'forgotten-sands': '97b9b64bbb4cc21f75b66b54f1231c2656634788',
  frostbound: 'b31742954f4cd0a905444e9c7d1871d506151414',
  'enchanted-wilds': 'ed1299bb41765da552c82266a1b88fa2e4ec59dd',
  'shattered-peaks': '202a73205aa825a789b31956e6ea6f0c3641fde6',
  underworld: '130921867fa3d0e690d109a53c344c4c03476f2a'
});

export const physicsCompositionPins = Object.freeze({
  'release-main': 'e237994d21538461584ce29cffd3ba770f8c71a4',
  'forgotten-sands': 'fc78b984c0fa06abb881c699c3f5ed05de26fa95',
  frostbound: '8d87f27dd92d2465b3a38273c5e84faab715011c',
  'enchanted-wilds': 'f0cd01f60999a489f12d5b7c256cf4678200779b',
  'shattered-peaks': '2b4628c7bb822e22cd19f67f9a87f4f088693259',
  underworld: '038578667f8f929112eb742ea87b3e73329774ac'
});

export const regionalCompositionPins = Object.freeze({
  'release-main': physicsCompositionPins['release-main'],
  'forgotten-sands': '02fca4491caa0e090296273acee3996b62dc2a98',
  frostbound: 'f987929fb4e9b96f477efb96ffac6832fef9c5b4',
  'enchanted-wilds': '70b65aad29a0add1dbc505cd6b128bb48d6ce2eb',
  'shattered-peaks': '5cf0a1f7c3a61a59e7d4bc3e5fd55e8e0bec9a2d',
  underworld: '06c0e14524f84469ea7376cb890b91e79d3af74a'
});

export const atlasCompositionPins = Object.freeze({
  'release-main': physicsCompositionPins['release-main'],
  'forgotten-sands': 'e77ce609fbae0864f6fa73bfc34c0274f6b443ce',
  frostbound: '225779a39e29274458ae7fd93770d5284d915455',
  'enchanted-wilds': 'a6de3f1ed30ae3d55461508c318945a5006e9e03',
  'shattered-peaks': '6ba4837b622201d6dfdab91e21d3a37f1af514ac',
  underworld: '69ea2ee305e73916c6083ed9cc8e67f66a8da51e'
});

export const rosterAtlasCompositionPins = Object.freeze({
  'release-main': physicsCompositionPins['release-main'],
  'forgotten-sands': '54fe32a4f11ba0b9d1cce9f5af91a1fb8c1aa3cb',
  frostbound: 'e42bccc372b1d80cf562cb22f037dc26380aff0c',
  'enchanted-wilds': 'b4f8fccada3ca17936320d31748bbf3850712cab',
  'shattered-peaks': 'bfdd2f3ad5873136c6749cf2c1f3a6e173a48034',
  underworld: 'b20000ed0a8e1712d91dcfe7e8da59def53cdcf6'
});

export const expandedAtlasCompositionPins = Object.freeze({
  'release-main': physicsCompositionPins['release-main'],
  'forgotten-sands': '8e7b0b2fe700d86cdb45e2a76c57f633ec3b5f55',
  frostbound: '9546093f7681f1dafc960318e369d0b9af0b43e2',
  'enchanted-wilds': '8f21be228ce21c210cc7151956ed72284363fc17',
  'shattered-peaks': '9a0c08df644c1f91bbd3b1df8ead051ebf009aed',
  underworld: '42856f74008f1004566b5cfedff42bbefa7f6a06'
});

export const newLandmarkCompositionPins = Object.freeze({
  ...expandedAtlasCompositionPins,
  'forgotten-sands': '0742384ef5877f9187f4e1f6fa1786a4f9fd3d69',
  'shattered-peaks': '5881239e1567d5589f9150f7fa4c35960eb05f23'
});

export const atlasV6CompositionPins = Object.freeze({
  ...newLandmarkCompositionPins,
  'forgotten-sands': '3cf82cd153f1aaf330f89ee6aea34026560ed9ab',
  'shattered-peaks': '3992056b6b493c51f28b6b328cc31c18d58d714b'
});

export const atlasV8CompositionPins = Object.freeze({
  ...atlasV6CompositionPins,
  'shattered-peaks': '43e7c82ecd63802b844f1c4d31bf73469f95f900'
});

export const veilreachV2AtlasCompositionPins = Object.freeze({
  ...atlasV8CompositionPins,
  'release-main': '9f4d86074f65a98d7bbbbf447a20805d2ddf5a6f'
});

export const atlasV10CompositionPins = Object.freeze({
  ...veilreachV2AtlasCompositionPins,
  'shattered-peaks': 'e6ef54b62b1b41aae1a6f443e22633a295ca3019',
  underworld: '64af010997bd71fa48702890944b24b088483fa7'
});
