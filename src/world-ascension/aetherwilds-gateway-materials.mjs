const candidateIds = Object.freeze({
  'aw:ancient-rune-masonry': 600,
  'aw:aetherstone': 601,
  'aw:veil-metal': 602,
  'aw:luminal-stone': 603,
});
const hex = /^#[0-9a-f]{6}$/;
const cube = JSON.stringify([[0, 0, 0, 1, 1, 1]]);
const color = value => Object.freeze([1, 3, 5].map(index => parseInt(value.slice(index, index + 2), 16) / 255));

// The physical gateway can use a scoped terrain reader before global admission.
export function createAetherwildsGatewayMaterials(source, occupied) {
  const used = new Set(occupied), byId = new Map();
  for (const [symbol, id] of Object.entries(candidateIds)) {
    const materials = source.filter(entry => entry.id === symbol);
    const [material] = materials;
    if (materials.length !== 1 || material.solid !== true || JSON.stringify(material.boxes) !== cube ||
        !Array.isArray(material.palette) || material.palette.length !== 2 ||
        !material.palette.every(value => hex.test(value)) || used.has(id))
      throw Error('Invalid scoped Aetherwilds gateway material ' + symbol);
    used.add(id);
    byId.set(id, Object.freeze({ symbol, id, color: color(material.palette[0]),
      palette: Object.freeze(material.palette.map(color)) }));
  }
  return Object.freeze({
    id: symbol => Object.hasOwn(candidateIds, symbol) ? candidateIds[symbol] : undefined,
    read: id => byId.get(id),
    entries: Object.freeze([...byId.values()]),
  });
}
