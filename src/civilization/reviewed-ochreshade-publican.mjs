import { tavernWorkday as authored } from '../../assets/civilization/negative1247-v55-eastern-desert-town/saffroncup-workday.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { BLOCK } from '../voxel.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { openOrdinaryVillageResidents } from './desert-village-residents.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { saffroncupStockTerms } from './saffroncup-stock-terms.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';
import { openStockSettlementCommerce } from './stock-settlement-commerce.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';

export const ochreshadePublicanSite = 'civ:surface-v1:19:3:4';
const placementSha256 = '6f534cacecd2f1d21715beaed5e114b326db60304c064892adaaf485a8d50634';
const pavedStageSha256 = '929d7a1550643474133a60a8ccb382081e1e873e87535571ddc16c5603e32caf';
const origin = [2744, 11, 3591];
const { canonicalId: merchantId, sourceVersion } = authored.tavern;
const residentId = ochreshadePublicanSite + ':r1:house:desert:medium:019:east-bedroom';
const workplace = residentId + ':saffroncup-ledger';
const serving = 'staff-tavern-ledger';
const translate = point => point.map((value, axis) => value - authored.tavern.origin[axis] + origin[axis]);
const counter = translate(authored.counter);
const ledger = translate(authored.ledger.anchor);
const standing = translate(authored.standing);
const samePoint = (a, b) => a?.length === b.length && a.every((value, axis) => value === b[axis]);
const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');

// Signed home approach, authenticated frontage and authored interior, in walking order.
// The middle 66 pavers are the existing road in the exact reviewed paving stage.
const course = [
  [2826.5,16,3616.5], [2826.5,16,3615.5], [2826.5,16,3614.5],
  [2826.5,16,3613.5], [2826.5,16,3612.5], [2826.6,16,3612.5],
  [2826.6,16,3611.5], [2826.6,16,3610.5], [2826.5,16,3610.5],
  [2826.5,16,3609.5], [2826.5,16,3608.5], [2825.5,16,3608.5],
  [2825.5,16,3607.5], [2825.5,16,3606.5], [2825.5,16,3605.5],
  [2825.5,16,3604.5], [2825.6,16,3604.5], [2825.6,16,3603.5],
  [2825.6,16,3602.5], [2825.5,16,3602.5], [2825.5,16,3601.5],
  [2825.5,16,3600.5], [2825.5,16,3599.5], [2824.5,16,3599.5],
  [2823.5,16,3599.5], [2823.5,16,3598.5], [2822.5,16,3598.5],
  [2821.5,16,3598.5], [2820.5,16,3598.5], [2819.5,16,3598.5],
  [2818.5,16,3598.5], [2817.5,16,3598.5], [2816.5,16,3598.5],
  [2816.5,16,3598.6], [2815.5,16,3598.6], [2814.5,16,3598.6],
  [2814.5,16,3598.5], [2814.5,16,3597.5], [2814.5,16,3596.5],
  [2814.5,16,3595.5], [2813.5,16,3595.5], [2812.5,16,3595.5],
  [2811.5,16,3595.5], [2811.6,16,3595.5], [2811.6,16,3594.5],
  [2811.6,16,3593.5], [2811.5,16,3593.5], [2811.5,16,3592.5],
  [2811.5,16,3591.5], [2811.5,16,3590.5], [2812.5,16,3590.5],
  [2812.5,16,3589.5], [2812.5,16,3588.5], [2812.5,16,3587.5],
  [2812.5,16,3586.5], [2812.5,16,3585.5], [2812.6,16,3585.5],
  [2812.6,16,3584.5], [2812.6,16,3583.5], [2812.6,15,3582.5],
  [2812.6,14,3581.5], [2812.6,13,3580.5], [2812.6,13,3579.5],
  [2812.6,12,3578.5], [2813.5,11.93017578125,3578.5], [2813.5,11.93017578125,3577.5],
  [2812.5,10.93017578125,3577.5], [2811.5,10.93017578125,3577.5], [2810.5,10.93017578125,3577.5],
  [2809.5,10.93017578125,3577.5], [2808.5,10.93017578125,3577.5], [2807.5,10.93017578125,3577.5],
  [2806.5,10.93017578125,3577.5], [2805.5,10.93017578125,3577.5], [2804.5,10.93017578125,3577.5],
  [2803.5,9.93017578125,3577.5], [2802.5,8.93017578125,3577.5], [2801.5,8.93017578125,3577.5],
  [2800.5,7.93017578125,3577.5], [2799.5,7.93017578125,3577.5], [2798.5,6.93017578125,3577.5],
  [2797.5,6.93017578125,3577.5], [2796.5,6.93017578125,3577.5], [2795.5,5.93017578125,3577.5],
  [2794.5,5.93017578125,3577.5], [2793.5,5.93017578125,3577.5], [2792.5,5.93017578125,3577.5],
  [2791.5,4.93017578125,3577.5], [2790.5,4.93017578125,3577.5], [2789.5,4.93017578125,3577.5],
  [2788.5,4.93017578125,3577.5], [2787.5,4.93017578125,3577.5], [2786.5,4.93017578125,3577.5],
  [2785.5,4.93017578125,3577.5], [2784.5,5.93017578125,3577.5], [2783.5,5.93017578125,3577.5],
  [2782.5,5.93017578125,3577.5], [2781.5,5.93017578125,3577.5], [2780.5,5.93017578125,3577.5],
  [2779.5,5.93017578125,3577.5], [2778.5,6.93017578125,3577.5], [2777.5,5.93017578125,3577.5],
  [2776.5,5.93017578125,3577.5], [2776.5,5.93017578125,3578.5], [2776.5,5.93017578125,3579.5],
  [2775.5,5.93017578125,3579.5], [2774.5,5.93017578125,3579.5], [2773.5,5.93017578125,3579.5],
  [2772.5,5.93017578125,3579.5], [2772.5,5.93017578125,3580.5], [2772.5,5.93017578125,3581.5],
  [2772.5,5.93017578125,3582.5], [2772.5,5.93017578125,3583.5], [2772.5,5.93017578125,3584.5],
  [2772.5,5.93017578125,3585.5], [2771.5,6.93017578125,3585.5], [2770.5,6.93017578125,3585.5],
  [2769.5,6.93017578125,3585.5], [2768.5,6.93017578125,3585.5], [2767.5,6.93017578125,3585.5],
  [2766.5,6.93017578125,3585.5], [2765.5,6.93017578125,3585.5], [2764.5,6.93017578125,3585.5],
  [2763.5,6.93017578125,3585.5], [2762.5,7.93017578125,3585.5], [2761.5,7.93017578125,3585.5],
  [2760.5,8.93017578125,3585.5], [2759.5,8.93017578125,3585.5], [2758.5,8.93017578125,3585.5],
  [2757.5,8.93017578125,3585.5], [2757.6,9,3586.5], [2757.6,9,3587.5],
  [2757.6,9,3588.5], [2757.6,10,3589.5], [2757.6,11,3590.5],
  [2757.6,12,3591.5], [2757.6,12,3592.5], [2757.6,12,3593.5],
  [2757.5,12,3593.5], [2758.5,12,3593.5], [2759.5,12,3593.5],
  [2760.5,12,3593.5], [2760.5,12,3594.5], [2760.5,12,3595.5],
  [2760.5,12,3596.5], [2760.5,12,3597.5], [2760.5,12,3598.5],
  [2760.5,12,3599.5], [2760.5,12,3600.5], [2760.6,12,3600.5],
  [2760.6,12,3601.5], [2760.6,12,3602.5], [2760.5,12,3602.5],
  [2759.5,12,3602.5], [2758.5,12,3602.5], [2758.5,12,3603.5],
  [2758.5,12,3604.5], [2757.5,12,3604.5], [2757.5,12,3605.5],
  [2757.5,12,3606.5],
];
const pavers = [
  [2813,11,3578], [2813,11,3577], [2812,10,3577],
  [2811,10,3577], [2810,10,3577], [2809,10,3577],
  [2808,10,3577], [2807,10,3577], [2806,10,3577],
  [2805,10,3577], [2804,10,3577], [2803,9,3577],
  [2802,8,3577], [2801,8,3577], [2800,7,3577],
  [2799,7,3577], [2798,6,3577], [2797,6,3577],
  [2796,6,3577], [2795,5,3577], [2794,5,3577],
  [2793,5,3577], [2792,5,3577], [2791,4,3577],
  [2790,4,3577], [2789,4,3577], [2788,4,3577],
  [2787,4,3577], [2786,4,3577], [2785,4,3577],
  [2784,5,3577], [2783,5,3577], [2782,5,3577],
  [2781,5,3577], [2780,5,3577], [2779,5,3577],
  [2778,6,3577], [2777,5,3577], [2776,5,3577],
  [2776,5,3578], [2776,5,3579], [2775,5,3579],
  [2774,5,3579], [2773,5,3579], [2772,5,3579],
  [2772,5,3580], [2772,5,3581], [2772,5,3582],
  [2772,5,3583], [2772,5,3584], [2772,5,3585],
  [2771,6,3585], [2770,6,3585], [2769,6,3585],
  [2768,6,3585], [2767,6,3585], [2766,6,3585],
  [2765,6,3585], [2764,6,3585], [2763,6,3585],
  [2762,7,3585], [2761,7,3585], [2760,8,3585],
  [2759,8,3585], [2758,8,3585], [2757,8,3585],
];

/** Attach the reviewed Ochreshade counter without granting a new catalog offer or placement. */
export async function openReviewedOchreshadePublican(ports, receipts, plots) {
  const { scope, placement, paving } = receipts;
  const world = ports.getWorld();
  const current = () => ports.getWorld() === world && ports.isCurrent();
  if (!current() || scope.site !== ochreshadePublicanSite || scope.seed !== 19 ||
      scope.generator !== WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR ||
      world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator ||
      receipts.placementSha256 !== placementSha256 || receipts.pavedStageSha256 !== pavedStageSha256) return null;
  const plot = plots.find(row => row.canonicalId === merchantId);
  if (plot?.sourceVersion !== sourceVersion || plot.turns !== authored.tavern.turns ||
      !samePoint(plot.origin, origin)) return null;
  const placementReference = villagePlacementReceiptReference(scope, placementSha256);
  const pavingReference = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  if (placement?.revision !== 1 || placement.request?.evidence !== placementReference ||
      paving?.revision !== 2 || paving.request?.evidence !== pavingReference ||
      paving.outcome !== pavingReference) return null;

  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const revision = createMobSourceRevision(world);
  let checkedRevision, clear = false;
  function routeClear() {
    if (!current()) return false;
    const cell = world.pack5Layer?.cell(ledger);
    if (cell?.symbolicId !== authored.ledger.symbolicId || cell.variant !== authored.ledger.variant ||
        cell.rotation !== authored.ledger.rotation || !samePoint(cell.anchor, ledger)) return false;
    const next = revision();
    if (next !== checkedRevision) {
      clear = pavers.every(at => world.get(...at) === VILLAGE_ROAD_PAVING_ID) &&
        course.every(point => query.volume(point, species.body) === 'clear' && query.grounded(point, species.body));
      checkedRevision = next;
    }
    return clear;
  }
  const workday = {
    workplace, registryGeneration: workplace, displayName: 'Saffroncup Publican',
    shifts: [course.slice(1), course.slice(0, -1).reverse()],
    intents: { travel: ['walk-to-tavern-ledger', 'return-to-bedside'], rest: [serving, 'rest-at-bedside'] },
    assignment: { occupation: 'innkeeper', counter },
    stepHeight: authored.stepHeight, trackCycles: true, workplaceSeconds: 60, participates: routeClear,
  };
  const citizens = await openOrdinaryVillageResidents(ports, receipts, 'desert', {
    workday: id => id === residentId ? workday : null,
  });
  if (!current()) return null;
  const publican = citizens.find(citizen => citizen.id === residentId);
  if (!publican) return { citizens, observe: () => null, commerce: null };

  const readStaff = () => routeClear() ? ports.readCitizen?.(residentId) : null;
  function observe() {
    const staff = readStaff(), actor = staff?.actor;
    if (staff?.id !== residentId || staff.intent !== serving || staff.placementRevision !== publican.placementRevision ||
        staff.registrationRevision !== publican.registrationRevision || actor?.grounded !== true ||
        !['active', 'idle'].includes(actor.state)) return null;
    const [x, y, z] = actor.position;
    if (Math.abs(y - counter[1]) > .025 || Math.hypot(x - counter[0], z - counter[2]) > .2) return null;
    return observeGroundedService({ getWorld: ports.getWorld, readPlayer: ports.readPlayer,
      isCurrent: routeClear, point: standing, floor: BLOCK.STONE,
      source: { id: 'saffroncup-shade-tavern-19-3-4', label: 'Saffroncup Shade Tavern',
        canonicalId: merchantId, sourceVersion, citizenId: residentId } })?.read() ?? null;
  }
  const commerce = await openStockSettlementCommerce({
    indexedDB: mountainV8DatabaseFactory(ports.indexedDB), scope: combinedVillagePlacementScope(scope),
    seed: scope.seed, isCurrent: current, readSupplyCycle: () => readStaff()?.completedCycles ?? null,
    readCounter: () => ports.canTrade?.() === true ? observe() : null,
  }, { label: 'Saffroncup', terms: { ...saffroncupStockTerms, merchantId, placementVersion: sourceVersion },
    placementReference }).catch(() => null);
  return current() ? { citizens, observe, commerce } : null;
}
