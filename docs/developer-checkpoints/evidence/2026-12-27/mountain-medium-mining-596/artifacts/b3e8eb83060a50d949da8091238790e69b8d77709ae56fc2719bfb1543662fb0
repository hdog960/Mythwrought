// Ordinary service receiver for exact, source-bound barracks.
// It binds the guard workday derived from the authored barracks (barracks-guard-post.mjs)
// to a placed plot, the existing citizen owner and its private workday save.
// It adds no combat, hostile watching, weapons, gate controls, garrison or admission policy:
// the receiving catalog decides where the barracks may stand, and an unplaced or drifted
// barracks opens nothing.
import {smallBarracksSource} from './small-barracks-sources.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { collides } from '../voxel.mjs';
import { traverseRetainedDescent } from '../living-underworld/retained-switchback-descent-route.mjs';
import { createGuardDutyCheck, createGuardRoutine, deriveGuardPost } from './barracks-guard-post.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

// Builder adcdef73, roadmap-3b/m3-barracks-small-first.mjs blob 6ab087e3,
// createM3BarracksSmallFirstBlueprint('barracks','temperate','small',1).
// The stock R3 module materializer places module originals only in their source pose.
export const temperateSmallBarracksSource = Object.freeze({
  canonicalId: 'r3:barracks:temperate:small:1',
  sourceVersion: '678c25a5478f09d3cc9aca928446dd7abfc16c994febaf94dcf2f0b17c031813',
  turns: Object.freeze([0]),
});
// Stock guard model used by the existing street guards; the source authors no name or look.
const appearance = 'aw:leaf-weaver';
const displayName = 'Barracks Guard';
const registryGeneration = 'civ-temperate-barracks-guard';

const isExactPlot = plot => ((plot?.canonicalId === temperateSmallBarracksSource.canonicalId &&
  plot.sourceVersion === temperateSmallBarracksSource.sourceVersion &&
  temperateSmallBarracksSource.turns.includes(plot.turns)) ||
  (plot?.turns===0 && typeof plot.canonicalId==='string' &&
    smallBarracksSource(plot.canonicalId,plot.sourceVersion,plot.canonicalId.split(':')[2]))) &&
  Array.isArray(plot.origin) && plot.origin.length === 3 && plot.origin.every(Number.isSafeInteger);

/** Where the placed guard walks and stands, checked on the actual world. Null refuses. */
export function inspectPlacedBarracksGuard(world, blueprint, plot) {
  if (!isExactPlot(plot) || blueprint?.id !== plot.canonicalId || blueprint.type !== 'barracks' ||
      blueprint.biome !== plot.canonicalId.split(':')[2]) return null;
  let post;
  try { post = deriveGuardPost(blueprint); } catch { return null; }
  const { width, depth } = blueprint.envelope;
  const at = tradePlacementTransform({ extents: { x: width, z: depth } }, plot);
  // Derive the actual height from the authored floor and the mounted owner.
  // All circulation on a stone floor stays on the original half slab.
  const floors=new Map(blueprint.modules.find(m=>m.role==='floor')?.cells.map(
    ([x,y,z,asset])=>[[x,y,z].join(),asset])??[]);
  const points=new Map();
  for(const local of post.course){
    const [x,y,z]=local;
    const [wx,wy,wz]=at([Math.floor(x),y,Math.floor(z)]);
    const asset=floors.get([Math.floor(x),y-1,Math.floor(z)].join()), support=[wx,wy-1,wz];
    let feet=wy;
    if(asset==='pack1:007'){
      const floor=world.manual14Layer?.get(support);
      if(floor?.asset!==asset||floor.sourcePack!==1||floor.shape?.collisionBoxes?.length!==1||
        floor.shape.collisionBoxes[0].join()!=='0,0,0,1,0.5,1')return null;
      feet=wy-1+floor.shape.collisionBoxes[0][4];
    }else if(asset==='pack2:013'){
      if(world.getPack2State?.(...support)?.id!==59)return null;
    }else return null;
    const cx=wx+.5,cz=wz+.5;
    if(collides(world,cx,feet,cz)||!collides(world,cx,feet-.002,cz))return null;
    points.set(local.join(),Object.freeze([cx,feet,cz]));
  }
  const playerAt=local=>points.get(local.join());
  const routine=createGuardRoutine(post,{playerAt},{guardId:'',placementDigest:''});
  const lane=routine.course.map(([x,feet,z])=>({x:x-.5,feet,z:z-.5}));
  if(!traverseRetainedDescent(world,lane).ok||!traverseRetainedDescent(world,lane.toReversed()).ok)return null;
  return Object.freeze({ post, course: routine.course, playerAt });
}

/** Bind the guard to one exact placed barracks. Each refusal costs only this service. */
export async function openPlacedBarracksGuard(ports, { scope, placement, placementSha256 }, plots, catalog) {
  const classification = settlementClassForSite(scope?.site);
  const [plot,duplicate] = (plots ?? []).filter(isExactPlot);
  if(duplicate || !classification)return null;
  const entry = plot && catalog?.get(plot.canonicalId);
  if (!plot || !classification || entry?.category !== 'barracks' || entry.sourceVersion !== plot.sourceVersion ||
      plot.canonicalId!==temperateSmallBarracksSource.canonicalId && (classification!=='village' ||
        !smallBarracksSource(plot.canonicalId,plot.sourceVersion,entry.biome)) ||
      !entry.settlements?.includes(classification) || !entry.placement?.orientations?.includes(plot.turns) ||
      !ports.isCurrent()) return null;
  const blueprint = await catalog.loadBlueprint(plot.canonicalId, { settlement: classification, version: plot.sourceVersion });
  if (!blueprint || !ports.isCurrent()) return null;
  const { getWorld, readCitizen } = ports;
  const world = getWorld();
  const current = () => getWorld() === world && ports.isCurrent();
  const placed = inspectPlacedBarracksGuard(world, blueprint, plot);
  if (!placed) return null;
  // A later edit on the route stands the guard down; restoring it resumes the same saved workday.
  const sourceRevision = createMobSourceRevision(world);
  const expected = JSON.stringify(placed.course);
  let lastRevision = sourceRevision(), clear = true;
  function participates() {
    if (!current()) return false;
    const revision = sourceRevision();
    if (revision !== lastRevision) {
      clear = JSON.stringify(inspectPlacedBarracksGuard(world, blueprint, plot)?.course) === expected;
      lastRevision = revision;
    }
    return clear;
  }
  const id = scope.site + ':barracks:guard';
  const routine = createGuardRoutine(placed.post, { playerAt: placed.playerAt },
    { guardId: id, placementDigest: placementSha256 });
  const citizen = await openWorkplaceCitizen({ ...ports, scope: { worldId: 'world:' + scope.seed, profileId: scope.generator },
    placement: { scope, digest: placementSha256 }, placementReceipt: placement, reference: placement?.request?.evidence,
    isCurrent: current, participates, scopeToSite: true, registryGeneration, workplace: id, displayName, appearance,
    biome: blueprint.biome==='temperate' ? 'meadow' : blueprint.biome, assignment: routine.assignment, shifts: routine.shifts, intents: routine.intents,
    workplaceSeconds: routine.workplaceSeconds });
  if (!citizen) return null;
  const onDuty = createGuardDutyCheck({ readCitizen, guardId: id, registrationRevision: citizen.registrationRevision, routine });
  return Object.freeze({ citizen, routine, isOnDuty: () => participates() && onDuty() });
}
