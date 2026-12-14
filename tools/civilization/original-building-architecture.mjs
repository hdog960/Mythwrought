import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

function* authoredCells(blueprint) {
  if (Array.isArray(blueprint.placements) || Array.isArray(blueprint.cells)) {
    for (const row of blueprint.placements ?? blueprint.cells)
      yield [row.at, row.asset, row.orientation ?? row.facing, row.role, row.variant ?? row.physicalVariant];
  } else if (Array.isArray(blueprint.voxels)) {
    for (const row of blueprint.voxels) yield [[row.x, row.y, row.z], row.material, row.orientation, row.kind, row.variant];
  } else if (Array.isArray(blueprint.modules)) {
    for (const module of blueprint.modules)
      for (const [x, y, z, material, authored] of module.cells) yield [[x, y, z], material, authored?.orientation, module.role, authored?.variant];
  } else throw Error('Unsupported original cell declaration');
}

const order = (a, b) => a < b ? -1 : Number(a > b);
const descriptors = (blueprint, keys) => Object.fromEntries(keys.filter(key => Array.isArray(blueprint[key]))
  .map(key => [key, blueprint[key].length]));
function classify(blueprint) {
  const materials = new Map(), roof = new Map(), classes = new Map(), footing = new Set(), fixtures = new Set();
  let authored = 0;
  for (const [at, material, orientation, role, variant] of authoredCells(blueprint)) {
    assert.ok(Array.isArray(at) && at.length === 3 && at.every(Number.isSafeInteger) && typeof material === 'string' && material.length,
      'Invalid original cell material or coordinate');
    authored++;
    materials.set(material, (materials.get(material) ?? 0) + 1);
    const pack = /^(pack[1-5]):/.exec(material)?.[1] ?? material.split(':')[0];
    classes.set(pack, (classes.get(pack) ?? 0) + 1);
    if (role === 'foundation') footing.add(at[0] + ',' + at[2]);
    if (pack === 'pack5' || role === 'furnishing' || role === 'fixture')
      fixtures.add(JSON.stringify([material, orientation ?? 'default', variant ?? null]));
    if (pack === 'pack3') {
      const asset = JSON.stringify([material, orientation ?? 'default']);
      roof.set(asset, (roof.get(asset) ?? 0) + 1);
    }
  }
  assert.ok(authored > 0, 'Original source has no authored cells');
  const portals = ['portals', 'openings'].flatMap(key => Array.isArray(blueprint[key]) ? blueprint[key] : []);
  const entrances = portals.filter(row => row.kind === 'entrance' || row.kind === 'door' || row.from === 'outside')
    .map(row => [row.kind ?? row.from, row.facing ?? row.orientation ?? null, row.width ?? null]);
  return { schema: blueprint.schema ?? 'original-modules', authoredCellRecords: authored,
    authoredFoundationColumns: footing.size, materials: [...materials].sort(([a], [b]) => order(a, b)),
    owners: [...classes].sort(([a], [b]) => order(a, b)), roofMaterials: [...roof].sort(([a], [b]) => order(a, b)),
    fixtures: [...fixtures].sort(order), entrances, anchors: descriptors(blueprint,
      ['rooms', 'spaces', 'routeTargets', 'walkable', 'navigation', 'features', 'portals', 'openings', 'dependencies']) };
}

export function architectureFamily(category, architecture) {
  return sha(JSON.stringify([architecture.schema, category, architecture.materials.map(([material]) => material),
    architecture.roofMaterials.map(([material]) => material), architecture.fixtures, architecture.entrances]));
}

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export const classificationContractSha256 = sha([authoredCells, order, descriptors, classify, architectureFamily]
  .map(fn => fn.toString()).join('\n'));
export { classify as classifyOriginalBuilding };

// The original extractor classified the same authenticated blueprint objects.
// Keep its receipts only while the extraction and grouping functions still match.
const legacyExtractor = '85fdf40471154d62df9af9b852b22b91c6925bbe2ed9769c6a3ec3eeaba510e5';
const legacyClassification = 'd2b1f742806c2c1a162128657906c9cc79d2c6444aa7c18e27477bd44c1076ce';
export function architectureEvidenceContract(report) {
  return report.classificationContractSha256 ?? (report.extractorSha256 === legacyExtractor ? legacyClassification : undefined);
}
