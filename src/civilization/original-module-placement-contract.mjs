import { workshopForProducer } from './original-material-workshops.mjs';
import { isAlternateMasonId, masonCanonicalId } from './stonemason-identities.mjs';

/** Construct the original default-facing footprint from a Builder module plan. */
export function originalModulePlacement(blueprint, sourceVersion, surfaceKind) {
  let canonicalId = workshopForProducer(blueprint.id, sourceVersion)?.canonicalId ?? blueprint.id;
  if (isAlternateMasonId(blueprint.id)) {
    canonicalId = masonCanonicalId(blueprint, sourceVersion);
    if (!canonicalId) throw Error('Original module requires its pinned producer and source version');
  }
  const { width, height, depth } = blueprint.envelope;
  const foundations = blueprint.modules.find(module => module.role === 'foundation').cells.map(([x, , z]) => [x, z]);
  const entrances = blueprint.openings.map(({ x, y, z, facing }) => ({ at: [x, y, z], facing, road: true }));
  return { canonicalId, sourceVersion, dimensions: [width, height, depth], foundations, entrances,
    orientations: [0], surfaceKinds: [surfaceKind], setbacks: 1, maxFoundationDepth: 4, maxSurfaceRise: 4,
    maxFoundationCells: foundations.length * 4 };
}

