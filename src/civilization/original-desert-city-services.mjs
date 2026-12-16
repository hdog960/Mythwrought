import { inspectSettlementHomes } from './desert-village-residents.mjs';
import { inspectDesertVillageWorkplaces, inspectVillageWorkplaces } from './desert-village-workplaces.mjs';
import { inspectOriginalBlacksmithWorkplace } from './original-blacksmith-workplace.mjs';
import { cinnabarProduceWorkday } from './original-cinnabar-produce.mjs';
import { inspectOriginalCivicHall } from './original-civic-hall.mjs';
import { originalDesertShopWorkplaces } from './original-desert-shop-workplaces.mjs';
import { inspectPlacedDesertLibrary } from './original-library-service.mjs';
import { hasOriginalSunbarterMarket, sunbarterMarketWorkdays } from './original-sunbarter-market.mjs';
import { inspectOrdinarySaffrongateSchool } from './saffrongate-teacher.mjs';
import { representedSettlementFunctions } from './settlement-catalog-offer.mjs';
import { desertTempleServices, inspectPlacedSettlementTemple } from './settlement-temple.mjs';
import { inspectOriginalSunspireSchool, sunspireSchoolId } from './sunspire-school.mjs';
import { hasWalkableSettlementEntrance } from './village-connection.mjs';

const inspectAuthoredService = {
  blacksmith: inspectOriginalBlacksmithWorkplace,
  'civic-hall': inspectOriginalCivicHall,
  library: inspectPlacedDesertLibrary,
  schoolhouse: (world, blueprint, plot) => plot.canonicalId === sunspireSchoolId ?
    inspectOriginalSunspireSchool(world, blueprint, plot) : inspectOrdinarySaffrongateSchool(world, blueprint, plot),
};

/** Verify the selected services against the cold, paved City draft before committing the delivery. */
export async function inspectOriginalDesertCityServices(world, site, plots, homeTemplates, minimumResidents, catalog, surveyedPlots,
  beds = inspectSettlementHomes(world, site.id, plots, homeTemplates, site.biome).length) {
  const workplaces = inspectDesertVillageWorkplaces(world, plots);
  const market = inspectVillageWorkplaces(world, plots, [cinnabarProduceWorkday, ...originalDesertShopWorkplaces]);
  const services = new Set([...market, ...workplaces].map(({ contract }) => contract.canonicalId));
  const sunbarter = plots.find(hasOriginalSunbarterMarket);
  if (sunbarter && inspectVillageWorkplaces(world, [sunbarter], sunbarterMarketWorkdays).length === sunbarterMarketWorkdays.length)
    services.add(sunbarter.canonicalId);
  for (const contract of desertTempleServices) {
    if (inspectPlacedSettlementTemple(world, plots, contract)) services.add(contract.canonicalId);
  }

  const checked = [];
  for (const plot of plots) {
    const { canonicalId, sourceVersion } = plot;
    const category = catalog.get(canonicalId)?.category;
    if (category === 'house' || services.has(canonicalId)) {
      checked.push({ category, canonicalId, ok: true });
      continue;
    }
    // Leave capacity for the live settlement owner while checking this draft.
    const inspect = inspectAuthoredService[category];
    const blueprint = inspect && await catalog.loadBlueprint(canonicalId, { settlement: 'city', version: sourceVersion });
    checked.push({ category, canonicalId, ok: Boolean(blueprint && inspect(world, blueprint, plot)) });
  }
  const missing = checked.filter(({ ok }) => !ok).map(({ canonicalId }) => canonicalId);
  const present = representedSettlementFunctions('city', checked.filter(({ ok }) => ok).map(({ category }) => category));
  for (const role of ['housing', 'market', 'industry', 'civic', 'education', 'religion']) {
    if (!present.includes(role)) missing.push(role);
  }
  for (const { entry, candidate } of surveyedPlots ?? []) {
    if (entry.category !== 'house' && !hasWalkableSettlementEntrance(world, candidate)) missing.push(entry.canonicalId + ':entrance');
  }
  return { ok: beds >= minimumResidents && missing.length === 0, beds, minimumResidents, missing };
}
