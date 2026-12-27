import { workshopForProducer } from './original-material-workshops.mjs';

/** Construct the original default-facing footprint from a Builder module plan. */
export function originalModulePlacement(blueprint, sourceVersion, surfaceKind) {
  const { width, height, depth } = blueprint.envelope;
  const foundations = blueprint.modules.find(module => module.role === 'foundation').cells.map(([x, , z]) => [x, z]);
  const entrances = blueprint.openings.map(({ x, y, z, facing }) => ({ at: [x, y, z], facing, road: true }));
  const canonicalId = workshopForProducer(blueprint.id, sourceVersion)?.canonicalId ?? blueprint.id;
  return { canonicalId, sourceVersion, dimensions: [width, height, depth], foundations, entrances,
    orientations: [0], surfaceKinds: [surfaceKind], setbacks: 1, maxFoundationDepth: 4, maxSurfaceRise: 4,
    maxFoundationCells: foundations.length * 4 };
}

