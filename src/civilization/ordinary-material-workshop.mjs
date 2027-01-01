import { deliveryStockForPolicy, lastDeliveryCycle } from '../age-of-discovery/commerce-settlement.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { readCommittedVillagePlots, thresholdStreet } from './ordinary-reviewed-general-store.mjs';
import { materialWorkshopForPlot } from './original-material-workshops.mjs';
import { verifyPavedVillageConnections, hasWalkableSettlementEntrance } from './village-connection.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';
import { openStockSettlementCommerce } from './stock-settlement-commerce.mjs';

export { materialWorkshopForPlot };

const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value)))), byte => byte.toString(16).padStart(2, '0')).join('');

// Exact one-edit natural companion road: independently mounted stock replay c5e2e123…71b94.
const naturalRoad = Object.freeze({"source":{"id":"r3a:mining-workshop:mountain:small:1","version":"9826edaee3a8a949059ddf1dc601b97e11e4aa5bc0ac69f652ad31cd8720e4c4","contract":"2f9837673fe43889d54bf386c8a6756a3f289fde2e3b93eff32478d652be907a"},"scope":{"seed":354319,"generator":"mythwrought-world-ascension-v120","site":"civ:surface-v1:354319:101:131"},"plot":{"canonicalId":"r3a:mining-workshop:mountain:small:1","sourceVersion":"9826edaee3a8a949059ddf1dc601b97e11e4aa5bc0ac69f652ad31cd8720e4c4","origin":[78055,10,101078],"turns":0},"roadEdit":{"at":[78067,9,101110],"prior":400,"state":{"id":71,"rotation":0}},"road":[[78067,10,101109],[78067,10,101110],[78067,10,101111],[78067,11,101112],[78067,12,101113]],"approach":[[78067,11,101105],[78067,10,101106],[78067,10,101107],[78067,10,101108],[78067,10,101109]],"entrance":{"index":0,"at":[78067,12,101104],"facing":"south"},"placementPin":"d0afcdaae3b33d8cc8e9bb4c1052b1118bc4caa0391fc08b62cc86b4cb20e496","pavingPin":"90740b72920f14c1f1f34c3b78c50f9606de8a8fa6971815904a119224fc6dae"});
export function materialWorkshopStreet(world, scope, plot, roads, receipts) {
  const row = materialWorkshopForPlot(plot);
  if (!row) return false;
  if (thresholdStreet(world, scope, plot, roads, row.gate, 'south')) return true;
  const p=naturalRoad, same=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
  if (scope.seed!==p.scope.seed || scope.site!==p.scope.site || scope.generator!==p.scope.generator ||
      world?.seed!==p.scope.seed || world.base?.generationProfile?.generator!==p.scope.generator ||
      plot.canonicalId!==p.source.id || plot.sourceVersion!==p.source.version || plot.turns!==0 || !same(plot.origin,p.plot.origin) ||
      row.placementContractSha256!==p.source.contract || row.occupation!=='mining-workshop' ||
      receipts?.placementSha256!==p.placementPin || receipts?.pavedStageSha256!==p.pavingPin ||
      !same(roads,[p.roadEdit.at.join(',')])) return false;
  const a=p.roadEdit.at,state=world.getPack2State?.(...a);
  if (world.get(...a)!==71 || state?.id!==71 || state.rotation!==0) return false;
  const gate=row.gate.map((v,i)=>v+plot.origin[i]);
  if (!same(gate,p.entrance.at)) return false;
  const entrance={at:gate,facing:'south'};
  return verifyPavedVillageConnections(world,[p.road]).ok===true &&
    hasWalkableSettlementEntrance(world,{plan:{entrances:[entrance]},approaches:[p.approach]},entrance)===true;
}

// Attach each category independently so both can serve the same settlement.
export async function openMaterialWorkshop(ports, receipts, { roads, catalog }, occupation) {
  const { scope, placement } = receipts, world = ports.getWorld();
  const present = () => ports.isCurrent() && ports.getWorld() === world;
  const classification = settlementClassForSite(scope.site);
  const plots = readCommittedVillagePlots(world, receipts, present, classification);
  const matches = plots?.filter(plot => materialWorkshopForPlot(plot)?.occupation === occupation);
  if (matches?.length !== 1) return null;
  const [plot] = matches, row = materialWorkshopForPlot(plot), entry = catalog?.get(row.canonicalId);
  if (row.classification !== classification || entry?.canonicalId !== row.canonicalId || entry.sourceVersion !== row.sourceVersion ||
      entry.category !== occupation || entry.biome !== row.biome || entry.size !== row.size ||
      !entry.settlements?.includes(row.classification) || !entry.placement ||
      !plots.every(p => p.canonicalId.split(':')[2] === row.biome) ||
      await digest(entry.placement) !== row.placementContractSha256 || !present()) return null;

  const revision = createMobSourceRevision(world), readStreet = () => materialWorkshopStreet(world, scope, plot, roads, receipts);
  let checked = revision(), street = readStreet();
  const isCurrent = () => {
    if (!present()) return false;
    const before = revision();
    if (checked !== before) { street = readStreet(); checked = before; }
    return street && revision() === checked;
  };
  const production = deliveryStockForPolicy(row.stockPolicyRevision);
  if (!isCurrent() || production?.canonicalId !== row.canonicalId || !production.crafting) return null;
  const [worker] = await openVillageWorkplaces({ ...ports, isCurrent }, receipts, { biome: row.biome, contracts: [row] });
  if (!worker || !isCurrent()) return null;

  // Count finite recipe lots, not individual output items. Flakes come in pairs.
  const readSupplyCycle = () => Math.min(worker.citizen.readCompletedCycles() ?? 0, lastDeliveryCycle(production));
  const venue = await openStockSettlementCommerce({
    indexedDB: mountainV8DatabaseFactory(ports.indexedDB), scope: combinedVillagePlacementScope(scope), seed: scope.seed,
    isCurrent, readSupplyCycle,
    readCounter: () => ports.canTrade?.() === true && readSupplyCycle() > 0 ? worker.observe() : null,
  }, {
    label: row.building, placementReference: placement.request.evidence, atomicFirstDelivery: true,
    terms: {
      ...redwashTerms, itemId: production.itemId, merchantId: row.canonicalId, placementVersion: row.sourceVersion,
      catalogRevision: 'civ:' + row.key + ':wares-v1', valuationRevision: 'adventure:ad5:' + row.key + '-v1',
      stockPolicyRevision: row.stockPolicyRevision, stockCapacity: production.capacity, stock: 0,
    },
  });
  // A restored workshop worker can stand across the separate floor residency boundary.
  // Retain the stock route/grounding checks, waiting only for its own support section.
  const citizen = Object.freeze({ ...worker.citizen, waitForResidentFloor: true });
  return venue && isCurrent() ? { ...worker, citizen, venue } : null;
}
