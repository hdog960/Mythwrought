import { review } from '../../assets/civilization/seed32231-v55-desert-city/review.mjs';
import { desertCityHomes } from '../../assets/civilization/seed32231-v55-desert-city/residents.mjs';
import { tavernWorkday as tavern } from '../../assets/civilization/seed32231-v55-desert-city/tavern-workday.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { BLOCK } from '../voxel.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { openReviewedSettlementResidents } from './reviewed-settlement-residents.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';

const label = 'Duneflute Caravan Tavern';
const samePoint = (left, right) => left.every((value, axis) => value === right[axis]);
const serving = 'staff-tavern-ledger';
const shifts = [tavern.route.slice(1), tavern.route.slice(0,-1).reverse()];
const workplace = tavern.residentId + ':duneflute-ledger';
const worker = ELDERWOOD_WORKERS.find(({id}) => id === 'aw:seed-trader');
const atStanding = (position, [x,feet,z]) => position?.length === 3 && Math.floor(position[0]) === x &&
  Math.abs(position[1]-feet) <= .025 && Math.floor(position[2]) === z;

function observeDuneflute(ports) {
  return observeGroundedService({ ...ports, point:tavern.standing, floor:BLOCK.STONE,
    source:{ id:'duneflute-tavern', label } })?.read() ?? null;
}

export async function openReviewedDesertCity({ getWorld, indexedDB, storage, readPlayer, readCitizen, isCurrent }, receipts) {
  const world = getWorld();
  const { scope, placementSha256, pavedStageSha256 } = review;
  if (world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator || !isCurrent()) return null;
  const placementReference = villagePlacementReceiptReference(scope, placementSha256);
  const pavingReference = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  const placement = receipts.placement, paving = receipts.paving;
  const plot = readVillageCohortPlacements(placementReference, placement?.outcome)?.find(row => row.canonicalId === tavern.tavern.canonicalId);
  const nativeTavern = placement?.revision === 1 && placement.request?.evidence === placementReference &&
    paving?.revision === 2 && paving.request?.evidence === pavingReference &&
    plot?.sourceVersion === tavern.tavern.sourceVersion && plot.turns === tavern.tavern.turns &&
    samePoint(plot.origin,tavern.tavern.origin);
  const current = () => getWorld() === world && isCurrent();
  const currentLedger = () => {
    if (!current()) return false;
    const cell = world.pack5Layer?.cell(tavern.ledger.anchor);
    return cell?.symbolicId === tavern.ledger.symbolicId && cell.variant === tavern.ledger.variant &&
      cell.rotation === tavern.ledger.rotation && samePoint(cell.anchor,tavern.ledger.anchor);
  };
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident:() => true });
  const readRevision = createMobSourceRevision(world);
  let knownRevision, clear = false;
  function routeClear(){
    if (!currentLedger()) return false;
    const revision = readRevision();
    if (revision !== knownRevision) {
      clear = tavern.route.every(point => query.volume(point,worker.species.body) === 'clear' &&
        query.grounded(point,worker.species.body));
      knownRevision = revision;
    }
    return clear;
  }
  const observe = () => observeDuneflute({ getWorld, readPlayer, isCurrent:currentLedger });
  const workday = {
    workplace, registryGeneration:workplace, displayName:'Duneflute Innkeeper', shifts,
    intents:{ travel:['walk-to-tavern-ledger','return-to-bedside'], rest:[serving,'rest-at-bedside'] },
    assignment:{ occupation:'innkeeper', counter:tavern.counter },
    stepHeight:tavern.stepHeight, trackCycles:true, continueUnloaded:true, startUnloaded:false, workplaceSeconds:60,
    participates:routeClear,
    canStartAtWorkplace:position=>routeClear()&&atStanding(position,tavern.standing)&&Boolean(observe()),
  };
  const citizens = await openReviewedSettlementResidents({ getWorld, indexedDB:mountainV8DatabaseFactory(indexedDB),
    storage, isCurrent:current }, receipts, { review, homes:desertCityHomes, displayName:'Desert City Resident',
    workday: id=>nativeTavern&&id===tavern.residentId ? workday : null });
  if (!current() || !citizens.length) return null;
  function readPublican(){
    if (!nativeTavern || !routeClear()) return null;
    return readCitizen(tavern.residentId);
  }
  return { citizens, readPublican, observe(){
    const citizen=readPublican(), actor=citizen?.actor;
    if (citizen?.registrationRevision !== 1 || citizen.placementRevision !== placement.revision ||
        citizen.intent !== serving || actor?.grounded !== true || !['active','idle'].includes(actor.state)) return null;
    const [x,y,z]=actor.position;
    const [X,Y,Z]=tavern.counter;
    return Math.abs(y-Y)<=.025 && Math.hypot(x-X,z-Z)<=.2 ? observe() : null;
  } };
}
