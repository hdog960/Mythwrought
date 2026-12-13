import { review as villageReview } from '../../assets/civilization/seed27206-v55-desert-village/review.mjs';
import { desertVillageHomes } from '../../assets/civilization/seed27206-v55-desert-village/residents.mjs';
import { westernDesertTownHomes } from '../../assets/civilization/negative1247-v55-western-desert-town/residents.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { findRoute } from '../mobs/navigation.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { waterImmersion } from '../physics.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { runtimeSectionForY } from '../world-height.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { openReviewedSettlementResidents } from './reviewed-settlement-residents.mjs';
import { locateSettlementHomes } from './settlement-home-template.mjs';
import { inspectCombinedVillagePlacement } from './service-placement.mjs';
import { settlementBiomeAt } from './site-discovery.mjs';

export const desertVillageRoadReference = villagePlacementReceiptReference(villageReview.scope, villageReview.pavedStageSha256, 'road');

export const expandedDesertVillageHouseIds = Object.freeze(['r1:house:desert:medium:011', 'r1:house:desert:medium:018']);
export const ordinaryDesertVillageHomeTemplates = Object.freeze([...desertVillageHomes,
  ...westernDesertTownHomes.filter(home => expandedDesertVillageHouseIds.includes(home.house))]);

let receivingCatalog;
export function readProductionResidenceCatalog() {
  return receivingCatalog ??= import('../../assets/civilization/ordinary-desert-production/residential-receiving.mjs')
    .then(({ templates, fixtureOverlays }) => Object.freeze({
      templates: Object.freeze([...ordinaryDesertVillageHomeTemplates, ...templates]), fixtureOverlays,
    }));
}

export function openReviewedDesertVillageResidents(ports, receipts) {
  return openReviewedSettlementResidents(ports, receipts, { review: villageReview, homes: desertVillageHomes,
    displayName: 'Desert Village Resident' });
}

export function inspectOrdinaryDesertVillageHomes(world, site, plots, templates = ordinaryDesertVillageHomeTemplates) {
  return inspectSettlementHomes(world, site, plots, templates, 'desert');
}

export function inspectSettlementHomes(world, site, plots, templates, biome) {
  if (!world?.pack5Layer) return [];
  const original = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader').species;
  const species = { ...original, movement: { ...original.movement, stepHeight: 0 } };
  const query = createWorldQuery(createM7MobCollisionReader(world), {
    resident: () => true, sectionAt: runtimeSectionForY,
    observe: ([x, feet, z]) => ({ hazard: settlementBiomeAt(x, z, world.seed) !== biome ||
      waterImmersion(world, { x, feet, z }) > 0 }),
  });
  const certifiedLeg = (from, target) => {
    const leg = findRoute(query, species, from, target, { quota: 24, radius: 2 });
    return leg.status === 'complete' && leg.nodes.length === 1;
  };
  return locateSettlementHomes(site, plots, templates).filter(home => {
    const bed = world.pack5Layer.cell(home.bed);
    return bed?.symbolicId === 'pack5:082' && bed.variant === home.bedVariant && bed.rotation === home.bedRotation &&
      home.route.slice(1).every((point, index) =>
        certifiedLeg(home.route[index], point) && certifiedLeg(point, home.route[index]));
  });
}

export async function openOrdinaryDesertVillageResidents(ports, scope) {
  const { receipt: placement, paving, placementSha256, pavedStageSha256 } = await inspectCombinedVillagePlacement({
    indexedDB: ports.indexedDB, identity: scope, isCurrent: ports.isCurrent, includePaving: true,
  });
  if (!paving || !ports.isCurrent()) return [];
  const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  if (!plots) return [];
  const { templates } = await readProductionResidenceCatalog();
  if (!ports.isCurrent()) return [];
  const homes = inspectOrdinaryDesertVillageHomes(ports.getWorld(), scope.site, plots, templates);
  const residentPorts = { ...ports, indexedDB: mountainV8DatabaseFactory(ports.indexedDB) };
  return openReviewedSettlementResidents(residentPorts, { placement, paving }, {
    review: { scope, placementSha256, pavedStageSha256 }, homes, scopeToSite: true,
    displayName: 'Desert Village Resident',
  });
}
