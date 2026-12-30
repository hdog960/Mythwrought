import {practicalForgeProfiles} from './practical-forge-bearing-pins.mjs';
import {inactiveSecondForgeSource} from './original-blacksmith-second-layout.mjs';
import { armorerReceivers } from './original-armorers.mjs';
import { workshopForProducer } from './original-material-workshops.mjs';
import { isAlternateMasonId, masonCanonicalId } from './stonemason-identities.mjs';

/** Construct the original default-facing footprint from a Builder module plan. */
export function originalModulePlacement(blueprint, sourceVersion, surfaceKind) {
  const historicalPractical=practicalForgeProfiles.find(p=>p.newRole?.layout?.startsWith('cold-')&&p.producerId!==p.canonicalId&&p.producerId===blueprint.id&&p.previous===sourceVersion);
  const historical=historicalPractical?inactiveSecondForgeSource(blueprint,sourceVersion):null;
  if(historicalPractical&&historical?.canonicalId!==historicalPractical.canonicalId)throw Error('Wrong historical practical forge source');
  let canonicalId = workshopForProducer(blueprint.id, sourceVersion)?.canonicalId ?? historical?.canonicalId ?? blueprint.id;
  const armorerFamily=armorerReceivers.filter(r=>r.canonicalId===blueprint.id||r.producerId===blueprint.id);
  const armorer=armorerFamily.find(r=>r.sourceVersion===sourceVersion);
  if (armorerFamily.length) {
    if(!armorer)throw Error('Original armorer requires its pinned producer and source version');
    if (blueprint.id !== (armorer.producerId ?? armorer.canonicalId) || sourceVersion !== armorer.sourceVersion ||
        canonicalId !== armorer.canonicalId || blueprint.type !== 'armorer' || blueprint.size !== armorer.size ||
        blueprint.biome !== armorer.biome || blueprint.variant !== Number(canonicalId.split(':').at(-1)))
      throw Error('Original armorer requires its pinned producer and source version');
  }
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

