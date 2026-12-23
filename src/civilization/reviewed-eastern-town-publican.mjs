import { review } from '../../assets/civilization/negative1247-v55-eastern-desert-town/review.mjs';
import { easternDesertTownHomes as townHomes } from '../../assets/civilization/negative1247-v55-eastern-desert-town/residents.mjs';
import { guardWorkday as guard } from '../../assets/civilization/negative1247-v55-eastern-desert-town/guard-workday.mjs';
import { tavernWorkday as tavern } from '../../assets/civilization/negative1247-v55-eastern-desert-town/saffroncup-workday.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { BLOCK } from '../voxel.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { openReviewedSettlementResidents } from './reviewed-settlement-residents.mjs';
import { saffroncupStockTerms } from './saffroncup-stock-terms.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';
import { openStockSettlementCommerce } from './stock-settlement-commerce.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';

const label = 'Saffroncup Shade Tavern';
const workplace = tavern.residentId + ':saffroncup-ledger';
const serving = 'staff-tavern-ledger';
const samePoint = (a, b) => a.every((value, axis) => value === b[axis]);
const shifts = [tavern.route.slice(1), tavern.route.slice(0, -1).reverse()];
const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');
const guardAppearance = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:leaf-weaver');
const guardWorkplace = guard.residentId + ':saffroncup-street-watch';
const guardShifts = [guard.route.slice(1), guard.route.slice(0, -1).reverse()];
const reviewedCurrentTown = Object.freeze({
  scope: Object.freeze({ ...review.scope, generator: WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR }),
  placementSha256: 'eaebe9fe6667f65e8890ad7d75f12d9be01b9d4c1e5f776575989e821327e39c',
  pavedStageSha256: 'd4f9d66164ad74ba7b0ca2371b488f583db40794b7159ae7a86d6710dcd280d8',
});

export async function openReviewedEasternTownPublican({ indexedDB, storage, getWorld, readPlayer, readCitizen, isCurrent,
  canTrade }, receipts) {
  const world = getWorld();
  const currentTown = world?.base?.generationProfile?.generator === reviewedCurrentTown.scope.generator;
  const activeReview = currentTown ? reviewedCurrentTown : review;
  const { scope, placementSha256, pavedStageSha256 } = activeReview;
  if (world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator || !isCurrent()) return null;
  if (currentTown && (receipts.scope?.site !== scope.site || receipts.scope?.seed !== scope.seed ||
      receipts.scope?.generator !== scope.generator || receipts.placementSha256 !== placementSha256 ||
      receipts.pavedStageSha256 !== pavedStageSha256)) return null;
  const placementReference = villagePlacementReceiptReference(scope, placementSha256);
  const pavingReference = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  const { placement, paving } = receipts;
  const plot = readVillageCohortPlacements(placementReference, placement?.outcome)?.find(row => row.canonicalId === tavern.tavern.canonicalId);
  const nativeTavern = placement?.revision === 1 && placement.request?.evidence === placementReference &&
    paving?.revision === 2 && paving.request?.evidence === pavingReference && paving.outcome === pavingReference &&
    plot?.sourceVersion === tavern.tavern.sourceVersion && plot.turns === tavern.tavern.turns && samePoint(plot.origin, tavern.tavern.origin);
  if (currentTown && !nativeTavern) return null;
  const current = () => getWorld() === world && isCurrent();
  const currentLedger = () => {
    if (!current()) return false;
    const cell = world.pack5Layer?.cell(tavern.ledger.anchor);
    return cell?.symbolicId === tavern.ledger.symbolicId && cell.variant === tavern.ledger.variant &&
      cell.rotation === tavern.ledger.rotation && samePoint(cell.anchor, tavern.ledger.anchor);
  };
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const revision = createMobSourceRevision(world);
  let checkedRevision, clear = false;
  function routeClear() {
    if (!currentLedger()) return false;
    const next = revision();
    if (next !== checkedRevision) {
      clear = tavern.route.every(point => query.volume(point, species.body) === 'clear' && query.grounded(point, species.body));
      checkedRevision = next;
    }
    return clear;
  }
  let checkedGuardRevision, guardClear = false;
  function watchRouteIsCurrent() {
    if (!current()) return false;
    const next = revision();
    if (next !== checkedGuardRevision) {
      guardClear = guard.pavement.every(at => world.get(...at) === VILLAGE_ROAD_PAVING_ID) &&
        guard.route.every(point => query.volume(point, guardAppearance.species.body) === 'clear' &&
          query.grounded(point, guardAppearance.species.body));
      checkedGuardRevision = next;
    }
    return guardClear;
  }
  const publicFloor = () => observeGroundedService({ getWorld, readPlayer, isCurrent: currentLedger,
    point: tavern.standing, floor: BLOCK.STONE,
    source: { id: 'saffroncup-shade-tavern--1247-2-3', label, sourceVersion: tavern.tavern.sourceVersion } })?.read() ?? null;
  const workday = {
    workplace, registryGeneration: workplace, displayName: 'Saffroncup Publican', shifts,
    intents: { travel: ['walk-to-tavern-ledger', 'return-to-bedside'], rest: [serving, 'rest-at-bedside'] },
    assignment: { occupation: 'innkeeper', counter: tavern.counter },
    stepHeight: tavern.stepHeight, trackCycles: true, continueUnloaded: true, startUnloaded: false, workplaceSeconds: 60,
    participates: routeClear,
    canStartAtWorkplace: point => point?.length === 3 && Math.floor(point[0]) === tavern.standing[0] &&
      Math.abs(point[1] - tavern.standing[1]) <= .025 && Math.floor(point[2]) === tavern.standing[2] &&
      routeClear() && Boolean(publicFloor()),
  };
  const citizens = await openReviewedSettlementResidents({ getWorld, indexedDB, storage, isCurrent: current }, receipts,
    { review: activeReview, homes: townHomes, displayName: 'Eastern Desert Town Resident', scopeToSite: currentTown,
      workday(id) {
        if (id === guard.residentId) return {
          workplace: guardWorkplace, registryGeneration: guardWorkplace,
          displayName: 'Saffroncup Street Guard', appearance: guardAppearance.id, shifts: guardShifts,
          intents: { travel: ['patrol-west', 'return-to-bedside'], rest: ['watch-west', 'rest-at-bedside'] },
          assignment: { occupation: 'street-guard', westStation: guard.station },
          stepHeight: guard.stepHeight, watchHostiles: true, participates: watchRouteIsCurrent,
        };
        return nativeTavern && id === tavern.residentId ? workday : null;
      } });
  if (!current() || !citizens.length) return null;

  function readPublican() {
    return nativeTavern && routeClear() ? readCitizen(tavern.residentId) : null;
  }
  function observe() {
    const citizen = readPublican(), actor = citizen?.actor;
    if (citizen?.placementRevision !== 1 || citizen.registrationRevision !== 1 || citizen.intent !== serving ||
        actor?.grounded !== true || !['active', 'idle'].includes(actor.state)) return null;
    const [x, y, z] = actor.position;
    const [cx, cy, cz] = tavern.counter;
    return Math.abs(y - cy) <= .025 && Math.hypot(x - cx, z - cz) <= .2 ? publicFloor() : null;
  }
  const merchantId = tavern.tavern.canonicalId, placementVersion = tavern.tavern.sourceVersion;
  const readCounter = () => {
    const visit = canTrade?.() === true ? observe() : null;
    return visit ? { ...visit, canonicalId: merchantId, citizenId: tavern.residentId } : null;
  };
  const commerce = nativeTavern ? await openStockSettlementCommerce({
    indexedDB, scope: combinedVillagePlacementScope(scope), seed: scope.seed,
    readCounter, readSupplyCycle: () => readPublican()?.completedCycles ?? null, isCurrent: current,
  }, { label: 'Saffroncup', terms: { ...saffroncupStockTerms, merchantId, placementVersion }, placementReference })
    .catch(() => null) : null;
  return { citizens, readPublican, observe, commerce };
}
