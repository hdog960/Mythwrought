const relic = (id, name, description, boss) => Object.freeze({
  boss,
  item: Object.freeze({
    schemaVersion: 1,
    id: 'artifice:material:' + id,
    name,
    description,
    category: 'relic',
    rarity: 'legendary',
    tier: 4,
    stackMax: 1,
    icon: 'assets/age-of-artifice/rm/' + id + '.png',
    tags: Object.freeze(['forgotten-depths', boss]),
  }),
});

const relics = [
  relic('undertow-crown', 'Undertow Crown',
    'Tide-worn bronze prongs surround the last blue stone of the Drowned Monarch’s crown.', 'drowned-monarch'),
  relic('oracle-lens', 'Oracle Lens',
    'The Shattered Oracle’s split crystal lens catches two reflections from a single light.', 'shattered-oracle'),
];

export const forgottenDepthsRelics = Object.freeze(relics.map(({ item }) => item));
export const forgottenDepthsRelicTables = Object.freeze(relics.map(({ boss, item }) => Object.freeze({
  schemaVersion: 1,
  authority: 'isolated-candidate',
  id: 'artifice:loot:' + boss,
  sourceRef: 'fd:boss:' + boss,
  rolls: 1,
  entries: Object.freeze([Object.freeze({ itemId: item.id, weight: 1, min: 1, max: 1 })]),
})));
