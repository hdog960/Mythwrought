import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';

const directions = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const facings = Object.keys(directions);
const legacyInstitutionSchema = 'mythwrought.building-pool.roadmap-4.v1';
const originalInstitutionSchema = 'mythwrought.building-pool.roadmap-4b.v1';
const legacyInstitutionTypes = new Set(['civic-hall', 'embassy', 'castle-palace']);
const legacyBaseMaterials = { 'base:stone': 'live:stone', 'base:wood': 'live:wood', 'base:deepstone': 'live:deepstone' };

// Authored records bridge in the twin lodges. Other shared workrooms are not ledgers.
export function guildLedgerSpace(source) {
  if (source.type !== 'guildhall') return undefined;
  // Builder 4A M2's north ledger arm is one wing of the cross. Its
  // walk graph has the center tile beneath the ridge, separate from the
  // shared workshop. Read that existing waypoint without editing the source.
  if (source.id === 'r4:guildhall:mountain:small:01') {
    const signature = source.architecturalNotes?.structuralSignature;
    if (signature?.[0] !== 'cruciform' || signature[5] !== 'north-ledger-belfry') return undefined;
    const node = source.navigation?.find(n => n.mode === 'walk' && n.at.join() === '15,1,22');
    return node && { kind: signature[5], access: node.at };
  }
  if (source.id === 'r4:guildhall:enchanted-forest:medium:01')
    return source.spaces?.find(s => s.kind === 'records-bridge' && s.id === 'glass-link-ledger-bay');
  return source.spaces?.find(s => s.kind === 'guild-ledger');
}

export const isOriginalInstitutionBlueprint = blueprint => blueprint.schema === originalInstitutionSchema ||
  blueprint.schema === legacyInstitutionSchema && (legacyInstitutionTypes.has(blueprint.type) ||
    Boolean(guildLedgerSpace(blueprint)));

export function originalInstitutionPlacement(blueprint, sourceVersion) {
  if (!isOriginalInstitutionBlueprint(blueprint)) throw Error('Invalid original institution schema');
  const legacy = blueprint.schema === legacyInstitutionSchema;
  const timberFurniture = legacy && (blueprint.type === 'embassy' || blueprint.type === 'guildhall');
  const entries = blueprint.openings.filter(row => row.kind === 'entrance');
  // The legacy schema records the direction of travel into the institution.
  if (entries.length !== 1 || entries[0].facing !== (legacy ? 'south' : 'north')) throw Error('Invalid original institution entrance');
  const dependencies = legacy ? blueprint.dependencies.filter(({ ref }) => ref.startsWith('pack4:') ||
    timberFurniture && ref === 'pack2:015') : blueprint.dependencies;
  const materials = dependencies.map(({ ref }) => {
    const physical = resolveManualFivePackAsset(ref);
    if (physical.sourcePack !== 4 && !(timberFurniture && physical.sourcePack === 2 && ref === 'pack2:015'))
      throw Error('Invalid original institution fixture source');
    return { ref, numericId: physical.numericId, support: physical.supportPolicy,
      ...(physical.sourcePack === 2 && { pack: 2 }) };
  });
  const { id, bounds, biome } = blueprint;
  const navigation = new Set(blueprint.navigation.filter(node => node.mode === 'walk').map(({ at }) => at.join(',')));
  const publicApproach = [entries[0].at];
  if (legacy) {
    const [x, y, z] = entries[0].at;
    // Some original public halls put their doorway behind an authored forecourt.
    // The road joins the outer edge of the original continuous walking surface.
    for (let outside = z - 1; outside >= 0 && navigation.has([x, y, outside].join(',')); outside--) {
      publicApproach.unshift([x, y, outside]);
    }
  }
  const entrances = [{ at: publicApproach[0], facing: 'north', road: true }];
  const foundations = blueprint.cells.filter(cell => legacy ? cell.at[1] === 0 : cell.role === 'foundation').map(({ at: [x, , z] }) => [x, z]);
  const placement = { canonicalId: id, sourceVersion, dimensions: bounds,
    orientations: [0, 1, 2, 3], foundations, entrances, surfaceKinds: [biome], setbacks: 1,
    maxFoundationDepth: 4, maxFoundationCells: foundations.length * 4, maxSurfaceRise: 4 };
  const [width, height, depth] = bounds;
  const overlay = {
    authoredRoofOrientations: legacy,
    original: { id, footprint: { width, height, depth }, walkable: blueprint.navigation.map(({ at }) => at),
      portals: entries.map(({ at }) => ({ at, from: 'outside', passable: true })) },
    staticPlacements: blueprint.cells.map(cell => ({ ...cell, orientation: cell.facing,
      asset: legacy ? legacyBaseMaterials[cell.asset] ?? cell.asset : cell.asset })),
    doors: blueprint.openings.filter(row => row.plannedClosure).map(({ at, kind, facing, plannedClosure }) => {
      if (plannedClosure !== 'pack2:020' || !facings.includes(facing)) throw Error('Invalid original institution portal closure');
      const [x, y, z] = at, yaw = facings.indexOf(facing);
      return { portalAt: at, from: kind === 'entrance' ? 'outside' : 'inside',
        cells: [at, [x, y + 1, z]], axis: directions[facing], yaw, openOffset: yaw < 2 ? .1 : -.1, asset: plannedClosure };
    }),
  };
  return { entries, materials, placement, overlay, publicApproach };
}
