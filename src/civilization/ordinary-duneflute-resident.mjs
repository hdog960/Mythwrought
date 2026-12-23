import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { saveFingerprint } from '../persistence.mjs';
import { BLOCK } from '../voxel.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { inspectSettlementHomes, openOrdinaryVillageResidents, readProductionResidenceCatalog } from './desert-village-residents.mjs';
import { inspectResidentStreet } from './ordinary-saffroncup-publican.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { settlementClassForSite, settlementLandmarkId } from './settlement-identity.mjs';

export const dunefluteOrdinaryId = 'r1:tavern:desert:large:002';
const id = dunefluteOrdinaryId;
const version = 'bc09cf4463eb94efe17346a5394f074f1a596462af9dcf7a8cdbe5944ca40b04';
// Only the door-to-counter interior from seed32231-v55-desert-city/tavern-workday.
// No exterior point, resident identity or authority is inherited from that site.
const interior = [
  [10.6,1.02,.5], [10.6,1,1.5], [10.6,1,2.5], [10.5,1,2.5],
  [9.5,1,2.5], [9.5,1,3.5], [9.5,1,4.5],
];

export function dunefluteInterior(plot) {
  if (plot?.canonicalId !== id || plot.sourceVersion !== version || plot.turns !== 0) return null;
  return interior.map(point => point.map((n, i) => plot.origin[i] + n));
}

const workplace = scope => scope.site + ':duneflute-ledger';

// One stock schedule per site. A saved worker can restrict selection but cannot
// authorize a placement or add a home. Never silently transfer a blocked job.
export function dunefluteCandidates(storage, scope, digest, homes) {
  if (new Set(homes.map(home => home.id)).size !== homes.length) return [];
  try {
    const raw = storage.getItem('mythwrought-civ-' + workplace(scope) + '-workday-v1:' + scope.seed);
    if (raw === null) return homes;
    if (raw.length > 768) return [];
    const { payload, checksum } = JSON.parse(raw);
    if (typeof payload !== 'string' || saveFingerprint(payload) !== checksum) return [];
    const record = JSON.parse(payload);
    if (record.version !== 1 || record.placement !== digest || !record.movement) return [];
    return homes.filter(home => home.id === record.id);
  } catch { return []; }
}

// Call only on the verified ordinary population branch.
export async function planDunefluteResident(ports, receipts, catalog, roads) {
  const { scope, placement, paving, placementSha256, pavedStageSha256 } = receipts;
  const world = ports.getWorld();
  const current = () => ports.isCurrent() && world === ports.getWorld();
  if (!current() || settlementClassForSite(scope.site) !== 'city' || scope.generator!==WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR ||
      scope.site==='civ:surface-v1:32231:3:4' ||
      world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator) return null;
  const entry = catalog?.get(id);
  if (entry?.sourceVersion !== version || entry.biome !== 'desert' || !entry.settlements?.includes('city') ||
      entry.placement?.canonicalId !== id || entry.placement.sourceVersion !== version ||
      !entry.placement.orientations?.includes(0)) return null;
  const ref = villagePlacementReceiptReference(scope, placementSha256);
  const road = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  const route = villagePlacementReceiptRoute(road);
  if (placement?.revision !== 1 || placement.claim !== scope.site || placement.request?.source !== 'civ:placement' ||
      placement.request.evidence !== ref || paving?.revision !== 2 || paving.claim !== route.claim ||
      paving.request?.source !== route.source || paving.request.evidence !== road || paving.outcome !== road) return null;
  const plots = readVillageCohortPlacements(ref, placement.outcome);
  const taverns = plots?.filter(plot => plot.canonicalId === id);
  if (taverns?.length !== 1) return null;
  const room = dunefluteInterior(taverns[0]);
  if (!room) return null;
  const at = point => point.map((n, i) => n + taverns[0].origin[i]);
  const ledgerAt = at([9,1,5]), publicAt = at([10,1,2]);
  const mounted = () => {
    const cell = world.pack5Layer?.cell(ledgerAt);
    return cell?.symbolicId === 'pack5:086' && cell.variant === 'ledger-service' && cell.rotation === 0 &&
      ledgerAt.every((v, i) => cell.anchor?.[i] === v) && world.get(...at([10,0,2])) === BLOCK.STONE;
  };
  const { templates } = await readProductionResidenceCatalog();
  if (!current() || !mounted()) return null;
  const homes = inspectSettlementHomes(world, scope.site, plots, templates, 'desert');
  const candidates = dunefluteCandidates(ports.storage, scope, placementSha256, homes);
  if (!candidates.length) return null;
  const plan = inspectResidentStreet(world, scope, candidates, roads,
    { ledgerAt, publicAt, room, north: true, refuse: () => null });
  if (!plan) return null;
  const { home, course } = plan;
  const revision = createMobSourceRevision(world);
  let last = revision(), clear = true;
  const participates = () => {
    if (!current() || !mounted()) return false;
    const now = revision();
    if (now !== last) {
      clear = plan.isGrounded();
      last = now;
    }
    return clear;
  };
  return {
    residentId: home.id, counter: course.at(-1), publicAt, participates,
    // Replace the one ordinary population open. Never append a second worker.
    // Keep the stock resident registration and assignment bytes. Only its schedule changes.
    async openResidents(policy) {
      if (!participates() || !dunefluteCandidates(ports.storage, scope, placementSha256, homes).includes(home)) return null;
      const schedule = {
        servesAtStation: policy.servesAtStation, canStartAtWorkplace: policy.canStartAtWorkplace,
        displayName: policy.displayName, intents: policy.intents, workplaceSeconds: policy.workplaceSeconds,
        trackCycles: policy.trackCycles, continueUnloaded: policy.continueUnloaded, startUnloaded: policy.startUnloaded,
        stepHeight: 1.01, workplace: workplace(scope),
        shifts: [course.slice(1), course.slice(0, -1).reverse()],
        participates: () => participates() && (!policy.participates || policy.participates()),
      };
      const residents = await openOrdinaryVillageResidents(ports, receipts, 'desert', {
        homes, workday: residentId => residentId === home.id ? schedule : null,
      });
      if (!current() || residents.length !== homes.length ||
          residents.filter(row => row.id === home.id).length !== 1) return null;
      return residents;
    },
  };
}

/** Ordinary City only. Use the one selected resident's real home and ledger.
 * No duplicate registration, no commerce or historic role grant is introduced.
 */
export async function openOrdinaryDuneflutePublican(ports,receipts,catalog,roads) {
  const plan=await planDunefluteResident(ports,receipts,catalog,roads);
  if(!plan) return null;
  const {scope}=receipts,{residentId,publicAt,counter,participates}=plan;
  const serving='staff-tavern-ledger';
  const visit=()=>observeGroundedService({getWorld:ports.getWorld,readPlayer:ports.readPlayer,
    isCurrent:participates,point:publicAt,floor:BLOCK.STONE,source:{id:settlementLandmarkId(scope.site,'duneflute-tavern'),
      label:'Duneflute Caravan Tavern',canonicalId:id,sourceVersion:version,citizenId:residentId}})?.read()??null;
  const nearCounter=position=>Array.isArray(position)&&position.length===3&&
    Math.abs(position[1]-counter[1])<=.025&&Math.hypot(position[0]-counter[0],position[2]-counter[2])<=.2;
  const residents=await plan.openResidents({
    displayName:'Duneflute Innkeeper',intents:{travel:['walk-to-tavern-ledger','return-to-bedside'],
      rest:[serving,'rest-at-bedside']},workplaceSeconds:60,trackCycles:true,
    continueUnloaded:true,startUnloaded:false,participates,
    canStartAtWorkplace:()=>Boolean(visit()),servesAtStation:()=>Boolean(visit()),
  });
  const worker=residents?.find(row=>row.id===residentId);
  // Registration may be unavailable on a corrupt or stale save. In that case
  // preserve the single-open result, do not add another competing population.
  if(!worker||!ports.isCurrent())return {citizens:residents??[],observe:()=>null,ready:false};
  const readPublican=()=>participates()?ports.readCitizen?.(residentId)??null:null;
  function observe(){
    const row=readPublican(),actor=row?.actor;
    if(row?.id!==residentId||row.intent!==serving||row.registrationRevision!==worker.registrationRevision||
      row.placementRevision!==worker.placementRevision||actor?.grounded!==true||
      !['active','idle'].includes(actor.state)||!nearCounter(actor.position))return null;
    return visit();
  }
  return {citizens:residents,readPublican,observe,ready:true};
}
