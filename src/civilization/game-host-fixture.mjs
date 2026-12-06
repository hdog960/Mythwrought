import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { privateCivilizationActor as actorId, privateHandcraftRecipe } from '../age-of-integration/private-inventory-ports.mjs';
import { readPrivateCreatureRoster, validPrivateCivilizationState } from '../age-of-integration/private-roster-adoption.mjs';
import { MANUAL14_STORAGE_PREFIX } from '../builder-assets/manual14-layer.mjs';
import { PACK3_OVERLAY_STORAGE_PREFIX } from '../builder-assets/pack3-live.mjs';
import { isWorldAscensionGenerator, WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR, WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { openM2World, planM2WorldChoice } from '../manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage, prefixedDatabaseFactory, prefixedStorage, V8_ACTIVE_KEY } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { readFourRegionProfile } from '../manual-biomes/profile-storage.mjs';
import { pack5SidecarKey } from '../pack5-integration/sidecar-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey, worldSeedFromText } from '../seeds.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { withReconciledVillageWorld } from './placement-owner.mjs';
import { readVillageCohortPlacements, validVillagePlacementReceiptOutcome, villagePlacementReceiptReference, villagePlacementReceiptRoute,
  villagePlacementSiteWorldId, villagePlacementStageScope } from './placement-stage.mjs';
import { openPrivateRedwashCounter, privateRedwashPlacementsFor, readRedwashPlacement } from './redwash-counter.mjs';
import { mountPrivateInventory } from './private-inventory-view.mjs';
import { openPrivateOasisFishing } from './private-oasis-fishing.mjs';
import { openPrivateWillowchoirAltar, openPrivateWillowchoirCourt, privateTemperateCityPlacementFor } from './willowchoir-altar.mjs';

const namespace = 'mythwrought-civ-host-fixture-v1:';
const willowcue = Object.freeze({
  extension: 'city-theater',
  id: 'willowcue-theater',
  label: 'Willowcue Lantern Playhouse',
  point: Object.freeze([-1919, 13, -1145]),
});

const temperateCitySite = 'civ:surface-v1:-88:3:1';
const temperateCityPlacement = {
  scope: { site: temperateCitySite, seed: -88, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR },
  digest: '9e719c2178e40fab144196538b9f7808349f72e2be13c66b465b3fd77a0d1359',
};
const temperateCityReference = villagePlacementReceiptReference(temperateCityPlacement.scope, temperateCityPlacement.digest);
// These points are the original supported interior landing cells after the entrances.
const temperateCityInstitutions = [
  { canonicalId: 'r4:healers-house:temperate:medium:01', sourceVersion: '95a5f967619ca2426bafbf546e3797b785eb384672bc62efd0841353a2457e9e',
    origin: [2397, 7, 929], id: 'garden-court-infirmary', label: 'Garden-Court Infirmary', point: [2408, 9, 931] },
  { canonicalId: 'r4:library:temperate:medium:01', sourceVersion: 'f6265cbc23984cb8f5503cbee7d18076e06ef390ca2b9bf4631b31fe4d97c25c',
    origin: [2788, 10, 1506], id: 'twin-wing-athenaeum', label: 'Twin-Wing Athenaeum', point: [2801, 12, 1508] },
  { canonicalId: 'r4:schoolhouse:temperate:medium:01', sourceVersion: '0d6a41f713622607cf6c177324349370d3f6919de838143745b98503b2dc6feb',
    origin: [2913, 8, 1301], id: 'cloverbridge-school', label: 'Cloverbridge Two-Wing Commons School', point: [2933, 10, 1303] },
];

export function readTemperateCityInstitutions(receipt) {
  if (receipt?.request?.source !== 'civ:placement' || receipt.claim !== temperateCitySite ||
      receipt.request.evidence !== temperateCityReference) return [];
  const plots = readVillageCohortPlacements(temperateCityReference, receipt.outcome);
  if (plots?.length !== 20 || !temperateCityInstitutions.every(({ canonicalId, sourceVersion, origin }) =>
    plots.some(plot => plot.canonicalId === canonicalId && plot.sourceVersion === sourceVersion && plot.turns === 0 &&
      plot.origin.every((coordinate, axis) => coordinate === origin[axis])))) return [];
  return temperateCityInstitutions.map(({ canonicalId, id, label, point }) => ({ canonicalId, id, label, point: [...point] }));
}

const seed180Landmarks = [
  { site: 'civ:surface-v1:180:3:3', id: 'duneflute-tavern', label: 'Duneflute Caravan Tavern', point: [2542, 13, 2705],
    digests: ['2370587aaf384633ce16bc10a844e0917e6a2b510a3f64b236aae26b36389a2c'] },
  { site: 'civ:surface-v1:180:-1:3', id: 'larkhollow-house', label: 'Larkhollow Lantern House', point: [-311, 10, 2688],
    digests: ['4a0dc660953f8e41eed32ef1023e0f902701994674a0443b65c42ce9387dc45b',
      '3559bb22a23aeb3799a78f6a558050fb4da8a4268be407ec4e61d768ecd948b5'] },
  { site: 'civ:surface-v1:180:4:-2', id: 'brookmere-house', label: 'Brookmere Forked Eave House', point: [3439, 8, -1055],
    digests: ['e7d43b99dbd8687dbd30200c980e888d2a14525024b0f91d4ec499624f269b3f',
      '9a9f753acaaa3bf75f5e771a86f106d961d468cd9e196ca9f4d38ba6c2204a36'] },
];

export function civFixtureStorage(raw, indexedDB) {
  const rawStorage = prefixedStorage(raw, namespace);
  return { rawStorage, worldStorage: mountainV8Storage(rawStorage), databaseFactory: prefixedDatabaseFactory(indexedDB, namespace) };
}

export function civFixtureReceiptScope(seed, profileId) {
  return { worldId: 'world:' + seed, profileId, generation: 'civ-host-fixture' };
}

export function civFixtureReceiptRequest(site, evidence) {
  return { actorId, source: 'civ:placement', sourceRevision: '0', attemptId: site, expectedRevision: 0, evidence };
}

export const commitCivFixtureCohort = (host, placement) => commitCivFixtureBuilding('placement', host, placement);
export const resumeCivFixtureCohort = (host, placement) => commitCivFixtureBuilding('generated', host, placement);
export const commitCivFixtureRoad = (host, placement) => commitCivFixtureBuilding('road', host, placement);
export const commitCivFixtureService = (host, placement) => commitCivFixtureBuilding('service', host, placement);
export const commitCivFixtureExtension = (host, placement) => commitCivFixtureBuilding('extension', host, placement);

async function commitCivFixtureBuilding(kind, { storage, indexedDB, locks, hostname }, { record, predecessors, includePlacementIdentities }) {
  if (!['localhost', '127.0.0.1'].includes(hostname)) return { ok: false, state: 'development-only' };
  const scope = villagePlacementStageScope(record);
  if (!scope) return { ok: false, state: 'unmatched-stage' };
  const { rawStorage, worldStorage, databaseFactory } = civFixtureStorage(storage, indexedDB);
  const { seed, generator } = scope;
  const { commitStagedVillageCohort, commitStagedVillageRoad, commitStagedVillageService, commitStagedVillageExtension,
    resumeGeneratedVillageCohort } = await import('./service-placement.mjs');
  const commit = { placement: commitStagedVillageCohort, road: commitStagedVillageRoad, service: commitStagedVillageService,
    extension: commitStagedVillageExtension, generated: resumeGeneratedVillageCohort }[kind];
  return commit({ indexedDB: databaseFactory, storage: rawStorage, locks, isolated: true, scope,
    resolveTransactionScope: identity => resolvePlacementScope(databaseFactory, identity), record, predecessors, includePlacementIdentities,
    verifyWriteAuthority: () => rawStorage.getItem(V8_ACTIVE_KEY) === '1' &&
      readFourRegionProfile(worldStorage, seed)?.profile.generator === generator });
}

function openPlacementReader(indexedDB, scope, site) {
  return openGameplayTransactions({ indexedDB, scope, existingOnly: true,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: true, writable: true }),
    canInitialize: () => false, initialState: '{}',
    validateState: raw => raw === '{}' || (validPrivateCivilizationState(raw) &&
      (site === undefined || JSON.parse(raw).settlement === site)),
    plan: () => null,
  });
}

async function resolvePlacementScope(indexedDB, { seed, generator, site }) {
  const legacy = civFixtureReceiptScope(seed, generator);
  const reader = await openPlacementReader(indexedDB, legacy);
  if (!reader) return legacy;
  try {
    const current = await reader.read();
    if (!current.ok) return current.reason === 'missing-profile' ? legacy : null;
    const settlement = JSON.parse(current.state).settlement;
    // Retain the first site's original scope for legacy receipts and the
    // world-wide actor and inventory owners. Other sites own placement only.
    return settlement === undefined || settlement === site ? legacy :
      { ...legacy, worldId: villagePlacementSiteWorldId({ seed, site }) };
  } finally { reader.close(); }
}

async function readCommittedReceipt(indexedDB, seed, generator, reference) {
  const { site } = JSON.parse(reference);
  const scope = await resolvePlacementScope(indexedDB, { seed, generator, site });
  const owner = scope && await openPlacementReader(indexedDB, scope, site);
  if (!owner) return { ok: false, state: 'receipt-unverified' };
  try {
    const { source, claim } = villagePlacementReceiptRoute(reference);
    if (source === 'civ:placement') return await owner.recover(civFixtureReceiptRequest(site, reference));
    const snapshot = await owner.snapshot();
    if (!snapshot.ok) return snapshot;
    const receipt = JSON.parse(snapshot.raw).receipts.find(entry => entry.claim === claim &&
      entry.request.source === source && entry.request.evidence === reference &&
      validVillagePlacementReceiptOutcome(reference, entry.outcome));
    return receipt ? await owner.recover(receipt.request) : { ok: false, state: 'receipt-unverified' };
  }
  finally { owner.close(); }
}

function routeStorage(seed, scoped, saves) {
  const suffix = String(seed).length;
  const prefixes = [worldSlotKey(seed).slice(0, -suffix), MANUAL14_STORAGE_PREFIX, PACK3_OVERLAY_STORAGE_PREFIX,
    pack5SidecarKey(seed).slice(0, -suffix)];
  const writer = key => {
    if (!saves.isCurrent()) throw Error('Civilization fixture lease expired');
    return key === SELECTED_SEED_KEY || prefixes.some(prefix => key.startsWith(prefix)) ? saves : scoped;
  };
  return Object.freeze({
    getItem: key => key === SELECTED_SEED_KEY ? String(seed) : scoped.getItem(key),
    key: scoped.key, get length() { return scoped.length; },
    setItem(key, value) {
      const storage = writer(key);
      // A live save acknowledges the explicitly opened tab's world. The
      // private namespace's persistent default belongs to its fixture setup.
      if (key === SELECTED_SEED_KEY && value === String(seed)) return;
      storage.setItem(key, value);
    },
    removeItem: key => writer(key).removeItem(key),
  });
}

// Open previously provisioned saves in the private test namespace. A tab may
// choose a saved seed without changing the namespace's persistent default.
export async function mountCivGameFixture({ storage, indexedDB, locks, hostname, requestedSeed }, start) {
  if (!['localhost', '127.0.0.1'].includes(hostname)) return { ok: false, state: 'development-only' };
  const { rawStorage, worldStorage, databaseFactory } = civFixtureStorage(storage, indexedDB);
  const selected = requestedSeed ?? worldStorage.getItem(SELECTED_SEED_KEY);
  if (rawStorage.getItem(V8_ACTIVE_KEY) !== '1' || selected === null) return { ok: false, state: 'fixture-unavailable' };
  const seed = worldSeedFromText(selected);
  function openSlot(slot, run) {
    const generator = readFourRegionProfile(worldStorage, slot)?.profile.generator;
    if (!isWorldAscensionGenerator(generator)) return { ok: false, state: 'fixture-profile' };
    return withReconciledVillageWorld({ storage: rawStorage, isolated: true, seed: slot, generator, locks,
      verifyWriteAuthority: identity => identity.seed === slot && identity.generator === generator &&
        rawStorage.getItem(V8_ACTIVE_KEY) === '1',
      readCommittedReceipt: reference => readCommittedReceipt(databaseFactory, slot, generator, reference),
    }, async (result, saves) => {
      const opened = openM2World(saves, planM2WorldChoice(String(slot)));
      if (opened.source === 'new' || opened.base.generationProfile?.generator !== generator)
        return { ok: false, state: 'fixture-profile' };
      const scope = civFixtureReceiptScope(slot, generator);
      const readRoster = () => readPrivateCreatureRoster({ indexedDB: databaseFactory, scope, seed: slot, isCurrent: saves.isCurrent });
      const canonical = await readRoster();
      if (!canonical.ok) return canonical;
      let connectRedwash = null, connectRedwashCommerce = null;
      let connectCinnabarQuest = null;
      let connectAvalancheHospital = null;
      const observedInstitutions = [];
      const citizens = [];
      const originalWillowsetting = slot === 180 && generator === WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR;
      const placements = canonical.placementReceipts ?? [];
      if (originalWillowsetting || placements.length) {
        const { openWillowsettingCitizen, originalWillowsettingReference, readWillowsettingPlacement } =
          await import('./willowsetting-citizen.mjs');
        let jewelerReceipt = placements.findLast(receipt => readWillowsettingPlacement(receipt, scope));
        if (!jewelerReceipt && originalWillowsetting) {
          const prior = await readCommittedReceipt(databaseFactory, slot, generator, originalWillowsettingReference);
          if (prior?.ok && prior.replayed) jewelerReceipt = prior.receipt;
        }
        const placement = jewelerReceipt && readWillowsettingPlacement(jewelerReceipt, scope);
        if (placement && saves.isCurrent()) {
          observedInstitutions.push(placement);
          const jeweler = await openWillowsettingCitizen({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt: jewelerReceipt, isCurrent: saves.isCurrent }, placement).catch(() => null);
          if (jeweler) citizens.push(jeweler);
        }
      }
      if (originalWillowsetting) {
        const { townStreetReceipt, openTownStreetGuard } = await import('./town-street-guard.mjs');
        const receipt = await readCommittedReceipt(databaseFactory, slot, generator, townStreetReceipt);
        if (receipt?.ok && receipt.replayed && saves.isCurrent()) {
          const guard = await openTownStreetGuard({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt: receipt.receipt, isCurrent: saves.isCurrent }, opened.world)?.catch(() => null);
          if (guard) citizens.push(guard);
        }
      }
      let placementReceipt = placements.find(receipt => readRedwashPlacement(receipt, scope));
      if (!placementReceipt) {
        for (const redwash of privateRedwashPlacementsFor(slot, generator)) {
          const evidence = villagePlacementReceiptReference(redwash.scope, redwash.digest, 'service', redwash.service);
          const receipt = await readCommittedReceipt(databaseFactory, slot, generator, evidence);
          if (receipt?.ok && receipt.replayed && saves.isCurrent()) {
            placementReceipt = receipt.receipt;
            break;
          }
        }
      }
      if (placementReceipt && saves.isCurrent()) {
        const { openRedwashCitizen } = await import('./redwash-citizen.mjs');
        // An interrupted registration can retry on reopen. Counter access
        // remains owned by the already committed placement and trade leases.
        const citizen = await openRedwashCitizen({ indexedDB: databaseFactory, storage: worldStorage, scope,
          placementReceipt, isCurrent: saves.isCurrent }).catch(() => null);
        if (citizen) citizens.push(citizen);
        connectRedwash = (getWorld, readPlayer) => openPrivateRedwashCounter({
          getWorld, readPlayer, verifyLease: saves.isCurrent, placementReceipt,
        });
        connectRedwashCommerce = async (terms, readCounter) => {
          const { openPrivateMerchantTransactions } = await import('../age-of-integration/private-merchant-transactions.mjs');
          return openPrivateMerchantTransactions({ indexedDB: databaseFactory, scope: {
            ...scope, generation: 'civ-host-fixture-redwash-commerce',
          }, terms, readCounter, verifyLease: saves.isCurrent, readSupplyCycle: citizen?.readCompletedCycles });
        };
      }
      const originalSunshale = slot === 19 && generator === WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR;
      const primaryPlacement = placements.find(receipt => receipt.request.source === 'civ:placement');
      let connectDesertCityResidents = null, connectDesertCityPublicanCounter = null;
      if (slot === -88 && generator === WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR && primaryPlacement && saves.isCurrent()) {
        const { openDesertCityResidents, openDesertCityPublicanCounter, readDesertCityHomes,
          saffroncupCommuteReference } = await import('./desert-city-resident.mjs');
        const homes = readDesertCityHomes(primaryPlacement);
        if (homes.length) {
          const road = await readCommittedReceipt(databaseFactory, slot, generator, saffroncupCommuteReference);
          const roadReceipt = road?.ok && road.replayed ? road.receipt : null;
          if (roadReceipt && saves.isCurrent()) {
            const { readSaffroncupWorkday } = await import('./saffroncup-publican.mjs');
            const tavern = readSaffroncupWorkday(primaryPlacement);
            if (tavern) observedInstitutions.push(tavern.landmark);
            connectDesertCityPublicanCounter = ports => openDesertCityPublicanCounter({ ...ports,
              placementReceipt: primaryPlacement, roadReceipt, isCurrent: saves.isCurrent });
          }
          connectDesertCityResidents = world => openDesertCityResidents({ indexedDB: databaseFactory,
            storage: worldStorage, scope, placementReceipt: primaryPlacement, roadReceipt,
            isCurrent: saves.isCurrent }, world).catch(() => []);
        }
      }
      if (saves.isCurrent()) {
        const cityInstitutions = readTemperateCityInstitutions(primaryPlacement);
        observedInstitutions.push(...cityInstitutions);
        if (cityInstitutions.some(({ id }) => id === 'twin-wing-athenaeum')) {
          const { origin } = temperateCityInstitutions.find(({ id }) => id === 'twin-wing-athenaeum');
          const { openAthenaeumLibrarian } = await import('./athenaeum-librarian.mjs');
          const librarian = await openAthenaeumLibrarian({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt: primaryPlacement, isCurrent: saves.isCurrent },
          { origin, placement: temperateCityPlacement, reference: temperateCityReference }).catch(() => null);
          if (librarian) citizens.push(librarian);
        }
      }
      if (slot === 42 && generator === WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR && primaryPlacement && saves.isCurrent()) {
        const { readSaffroncupWorkday, openSaffroncupPublican } = await import('./saffroncup-publican.mjs');
        const workday = readSaffroncupWorkday(primaryPlacement);
        if (workday && saves.isCurrent()) {
          observedInstitutions.push(workday.landmark);
          const publican = await openSaffroncupPublican({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt: primaryPlacement, isCurrent: saves.isCurrent }, workday).catch(() => null);
          if (publican) citizens.push(publican);
        }
        const { openSaffroncupStreetGuard, saffroncupStreetReceipt } = await import('./city-street-guard.mjs');
        const street = await readCommittedReceipt(databaseFactory, slot, generator, saffroncupStreetReceipt);
        if (street?.ok && street.replayed && saves.isCurrent()) {
          const guard = await openSaffroncupStreetGuard({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt: street.receipt, isCurrent: saves.isCurrent }, opened.world)?.catch(() => null);
          if (guard) citizens.push(guard);
        }
      }
      if ((slot === -743 || slot === 19777) && generator === WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR && saves.isCurrent()) {
        const { readAvalancheHospitalWorkday, openAvalancheHospitalHealer,
          readAvalancheTreatment } = await import('./avalanche-hospital.mjs');
        const matched = placements.map(placementReceipt => ({ placementReceipt, workday: readAvalancheHospitalWorkday(placementReceipt) }))
          .find(record => record.workday?.placement.scope.seed === slot);
        const { placementReceipt, workday } = matched ?? {};
        if (workday && saves.isCurrent()) {
          observedInstitutions.push(workday.landmark);
          const healer = await openAvalancheHospitalHealer({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt, isCurrent: saves.isCurrent }, workday).catch(() => null);
          if (healer) {
            citizens.push(healer);
            if (!canonical.roster) connectAvalancheHospital = async ({ getWorld, readPlayer, readHealer, isCurrent, ...ports }) => {
              const { openAvalancheHospitalHealth } = await import('./avalanche-hospital-health.mjs');
              const current = () => {
                const world = getWorld();
                return saves.isCurrent() && healer.isCurrent() && isCurrent() && world.seed === slot &&
                  world.base?.generationProfile?.generator === generator;
              };
              const observe = () => readAvalancheTreatment({ getWorld, readPlayer, readHealer, isCurrent: current }, workday);
              const owner = await openAvalancheHospitalHealth({ ...ports, indexedDB: databaseFactory, scope,
                site: workday.placement.scope.site, isCurrent: current, observe });
              return owner && Object.freeze({ ...owner, observe });
            };
          }
        }
      }
      if (slot === 19777 && generator === WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR && placements.length && saves.isCurrent()) {
        const [{ readSnowLibraryWorkday, openSnowLibraryLibrarian }, { readMeltglassWorkday, openMeltglassInnkeeper }] =
          await Promise.all([import('./snow-library-librarian.mjs'), import('./meltglass-innkeeper.mjs')]);
        for (const [readWorkday, openCitizen] of [
          [readSnowLibraryWorkday, openSnowLibraryLibrarian], [readMeltglassWorkday, openMeltglassInnkeeper],
        ]) {
          const workplaceReceipt = placements.find(receipt => readWorkday(receipt));
          const workday = readWorkday(workplaceReceipt);
          if (!workday || !saves.isCurrent()) continue;
          observedInstitutions.push(workday.landmark);
          const citizen = await openCitizen({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt: workplaceReceipt, isCurrent: saves.isCurrent }, workday).catch(() => null);
          if (citizen) citizens.push(citizen);
        }
      }
      const cinnabarReceipts = placements.filter(receipt => receipt === primaryPlacement || receipt.request.source === 'civ:extension');
      if (cinnabarReceipts.length && saves.isCurrent()) {
        const { openCinnabarWorker, readCinnabarMarket, readCinnabarTown, readCinnabarWorkday } =
          await import('./cinnabar-citizen.mjs');
        const stationed = new Set();
        for (const receipt of cinnabarReceipts) {
          if (!saves.isCurrent()) break;
          const workday = readCinnabarWorkday(receipt);
          if (!workday || stationed.has(workday.citizenId)) continue;
          stationed.add(workday.citizenId);
          observedInstitutions.push(readCinnabarMarket(workday));
          const town = receipt === primaryPlacement && readCinnabarTown(workday);
          if (town) {
            observedInstitutions.push(town);
            connectCinnabarQuest = async (readVisit, isCurrent) => {
              const { openCinnabarQuest } = await import('../age-of-integration/private-cinnabar-quest.mjs');
              return openCinnabarQuest({ indexedDB: databaseFactory, scope, placementReceipt: receipt,
                readVisit, isCurrent: () => saves.isCurrent() && isCurrent() });
            };
          }
          const worker = await openCinnabarWorker({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt: receipt, isCurrent: saves.isCurrent }, workday).catch(() => null);
          if (worker) citizens.push(worker);
        }
      }
      if (originalSunshale || primaryPlacement) {
        const { openSunshaleAttendant, readSunshaleCourt, sunshaleAttendantReference } = await import('./sunshale-citizen.mjs');
        let placementReceipt = primaryPlacement;
        let court = placementReceipt && readSunshaleCourt(placementReceipt);
        if (originalSunshale && !court) {
          const prior = await readCommittedReceipt(databaseFactory, slot, generator, sunshaleAttendantReference);
          placementReceipt = prior?.ok && prior.replayed ? prior.receipt : null;
          court = placementReceipt && readSunshaleCourt(placementReceipt);
        }
        if (court && saves.isCurrent()) {
          observedInstitutions.push(court);
          const attendant = await openSunshaleAttendant({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt, isCurrent: saves.isCurrent }).catch(() => null);
          if (attendant) citizens.push(attendant);
        }
      }
      if (slot === 180 && generator === WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR) {
        for (const { site, digests, id, label, point } of seed180Landmarks) {
          for (const digest of digests) {
            const evidence = villagePlacementReceiptReference({ site, seed: slot, generator }, digest);
            const placement = await readCommittedReceipt(databaseFactory, slot, generator, evidence);
            if (placement?.ok && placement.replayed && saves.isCurrent()) {
              observedInstitutions.push({ id, label, point, floor: BLOCK.STONE });
              break;
            }
          }
        }
        const { openDunefluteInnkeeper, dunefluteInnkeeperReference } = await import('./duneflute-citizen.mjs');
        const receipt = await readCommittedReceipt(databaseFactory, slot, generator, dunefluteInnkeeperReference);
        if (receipt?.ok && receipt.replayed && saves.isCurrent()) {
          const innkeeper = await openDunefluteInnkeeper({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt: receipt.receipt, isCurrent: saves.isCurrent }).catch(() => null);
          if (innkeeper) citizens.push(innkeeper);
        }
      }
      if (saves.isCurrent() && (primaryPlacement || slot === 180 && generator === WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR)) {
        const { openFrostmugInnkeeper, frostmugInnkeeperReference, readFrostmugWorkday } = await import('./frostmug-citizen.mjs');
        const historical = placements.find(({ request }) => request.evidence === frostmugInnkeeperReference);
        const placementReceipt = historical ?? primaryPlacement;
        const workday = readFrostmugWorkday(placementReceipt);
        if (workday && saves.isCurrent()) {
          observedInstitutions.push(workday.landmark);
          const innkeeper = await openFrostmugInnkeeper({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt, isCurrent: saves.isCurrent }).catch(() => null);
          if (innkeeper) citizens.push(innkeeper);
        }
      }
      let connectWillowchoir = null, connectWillowchoirCourt = null, connectTempleDiscovery = null, connectWillowchoirQuest = null;
      let readDoorMate = null;
      const city = privateTemperateCityPlacementFor(slot, generator);
      if (city) {
        const { hillwood, street, temple } = city;
        const { hillwoodReceipt, openHillwoodDoors, openHillwoodScholar } = await import('./hillwood-scholar.mjs');
        const homeReceipt = await readCommittedReceipt(databaseFactory, slot, generator, hillwoodReceipt(hillwood));
        let scholar = null;
        if (homeReceipt?.ok && homeReceipt.replayed && saves.isCurrent()) {
          readDoorMate = openHillwoodDoors(homeReceipt.receipt, hillwood, saves.isCurrent);
          scholar = await openHillwoodScholar({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt: homeReceipt.receipt, isCurrent: saves.isCurrent }, hillwood).catch(() => null);
          if (scholar) citizens.push(scholar);
        }
        const { cityStreetReceipt, openCityStreetGuard } = await import('./city-street-guard.mjs');
        const roadReceipt = await readCommittedReceipt(databaseFactory, slot, generator, cityStreetReceipt(street));
        if (roadReceipt?.ok && roadReceipt.replayed && saves.isCurrent()) {
          const guard = await openCityStreetGuard({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt: roadReceipt.receipt, isCurrent: saves.isCurrent }, street).catch(() => null);
          if (guard) citizens.push(guard);
        }
        const evidence = villagePlacementReceiptReference(temple.scope, temple.digest, 'extension', temple.extension);
        const receipt = await readCommittedReceipt(databaseFactory, slot, generator, evidence);
        if (receipt?.ok && receipt.replayed && saves.isCurrent()) {
          const { openWillowchoirCitizen } = await import('./willowchoir-citizen.mjs');
          const citizen = await openWillowchoirCitizen({ indexedDB: databaseFactory, storage: worldStorage, scope,
            placementReceipt: receipt.receipt, isCurrent: saves.isCurrent }, temple).catch(() => null);
          if (citizen) citizens.push(citizen);
          connectWillowchoir = (getWorld, readPlayer) => openPrivateWillowchoirAltar({ getWorld, readPlayer, verifyLease: saves.isCurrent }, temple);
          connectWillowchoirCourt = (getWorld, readPlayer) => openPrivateWillowchoirCourt({ getWorld, readPlayer, verifyLease: saves.isCurrent }, temple);
          connectTempleDiscovery = async (readVisit, readCourtVisit) => {
            const { openPrivateTempleDiscovery } = await import('../age-of-integration/private-temple-discovery.mjs');
            return openPrivateTempleDiscovery({ indexedDB: databaseFactory, scope: {
              ...scope, generation: 'civ-host-fixture-temple-divinity',
            }, placement: temple, readVisit, readCourtVisit, verifyLease: saves.isCurrent });
          };
          if (scholar && roadReceipt?.ok && roadReceipt.replayed) connectWillowchoirQuest = async (readScholar, readVisit) => {
            const { openWillowchoirQuest } = await import('../age-of-integration/private-willowchoir-quest.mjs');
            return openWillowchoirQuest({ indexedDB: databaseFactory, scope: {
              ...scope, generation: 'civ-host-fixture-willowchoir-quest',
            }, placement: temple, scholar, readScholar, readVisit, isCurrent: saves.isCurrent });
          };
        }
        if (city.playhouse) {
          const evidence = villagePlacementReceiptReference(city.scope, city.playhouse, 'extension', willowcue.extension);
          const receipt = await readCommittedReceipt(databaseFactory, slot, generator, evidence);
          if (receipt?.ok && receipt.replayed && saves.isCurrent()) observedInstitutions.push(willowcue);
        }
      }
      const connectStarter = canonical.starterBirths?.length ? async (world, canAttack, observeCraft) => {
        const { openPrivateStarterCombat } = await import('../age-of-integration/private-starter-combat.mjs');
        return openPrivateStarterCombat({ scope, locks, indexedDB: databaseFactory, world, verifyLease: saves.isCurrent,
          starterBirths: canonical.starterBirths, canAttack, observeCraft, attackPending: canonical.attackPending });
      } : null;
      const connectProductionFunding = connectStarter ? async terms => {
        const { openPrivateMerchantTransactions } = await import('../age-of-integration/private-merchant-transactions.mjs');
        return openPrivateMerchantTransactions({ indexedDB: databaseFactory, scope: {
          ...scope, generation: 'civ-host-fixture-production-funding',
        }, terms, readCounter: () => null, verifyLease: saves.isCurrent,
        async readProductionReceipt(request, recipeId) {
          const recipe = privateHandcraftRecipe(recipeId);
          if (!recipe || request?.actorId !== actorId || request.source !== recipe.id || !saves.isCurrent()) return null;
          if (!(await readRoster()).ok || !saves.isCurrent()) return null;
          const owner = await openGameplayTransactions({ indexedDB: databaseFactory, scope,
            readContext: () => ({ ...scope, actorId, mode: 'survival', active: saves.isCurrent(), writable: true }),
            canInitialize: () => false, initialState: '{}', validateState: validPrivateCivilizationState, plan: () => null,
          });
          try {
            const { ok, replayed, receipt } = await owner.recover(request);
            if (!ok || !replayed || receipt.claim !== 'craft:' + request.attemptId) return null;
            const outcome = JSON.parse(receipt.outcome);
            return outcome.kind === 'private-handcraft' && outcome.recipeId === recipe.id &&
              JSON.stringify(outcome.ingredients) === JSON.stringify(recipe.ingredients) &&
              JSON.stringify(outcome.outputs) === JSON.stringify(recipe.outputs) ? receipt : null;
          } finally { owner.close(); }
        } });
      } : null;
      const connectFishing = connectStarter ? ports => openPrivateOasisFishing({ ...ports, scope, verifyLease: saves.isCurrent }) : null;
      const readInstitutionVisit = observedInstitutions.length ? (getWorld, readPlayer) => {
        const pose = readPlayer();
        if (pose?.onGround !== true) return null;
        const x = Math.floor(pose.x), z = Math.floor(pose.z);
        const institution = observedInstitutions.find(({ point }) => point[0] === x && point[2] === z);
        if (!institution) return null;
        const world = getWorld();
        if (world.seed !== slot || world.base?.generationProfile?.generator !== generator) return null;
        const { id, label, point, floor = BLOCK.WOOD } = institution;
        return observeGroundedService({ getWorld, readPlayer, isCurrent: saves.isCurrent, point,
          floor, source: { id, label } })?.read() ?? null;
      } : null;
      return run(result, saves, { readRoster, roster: canonical.roster, inventory: canonical.inventory,
        connectStarter, connectRedwash, connectRedwashCommerce, citizens: Object.freeze(citizens), connectProductionFunding, connectFishing,
        connectWillowchoir, connectWillowchoirCourt, connectTempleDiscovery, connectWillowchoirQuest, connectCinnabarQuest,
        readInstitutionVisit, connectAvalancheHospital, connectDesertCityResidents, connectDesertCityPublicanCounter,
        readDoorMate });
    });
  }

  return openSlot(seed, (result, saves, canonical) => {
    let switching = false;
    async function switchSavedWorld(next, navigate) {
      if (switching || !saves.isCurrent()) return { ok: false, state: 'busy' };
      switching = true;
      try {
        return await openSlot(next, () => {
          if (!saves.isCurrent()) return { ok: false, state: 'source-released' };
          return navigate();
        });
      } finally {
        switching = false;
      }
    }
    return start({ result, rawStorage, storage: routeStorage(seed, worldStorage, saves), databaseFactory, switchSavedWorld,
      canonicalRoster: canonical.roster, connectStarter: canonical.connectStarter, readRoster: canonical.readRoster,
      connectRedwash: canonical.connectRedwash, connectRedwashCommerce: canonical.connectRedwashCommerce,
      citizens: canonical.citizens,
      connectWillowchoir: canonical.connectWillowchoir, connectTempleDiscovery: canonical.connectTempleDiscovery,
      connectWillowchoirQuest: canonical.connectWillowchoirQuest,
      connectCinnabarQuest: canonical.connectCinnabarQuest,
      connectAvalancheHospital: canonical.connectAvalancheHospital,
      connectDesertCityResidents: canonical.connectDesertCityResidents,
      connectDesertCityPublicanCounter: canonical.connectDesertCityPublicanCounter,
      connectWillowchoirCourt: canonical.connectWillowchoirCourt,
      readInstitutionVisit: canonical.readInstitutionVisit,
      readDoorMate: canonical.readDoorMate,
      connectProductionFunding: canonical.connectProductionFunding, connectFishing: canonical.connectFishing, inventory: canonical.inventory,
      mountInventory: canonical.connectStarter ? mountPrivateInventory : null });
  });
}
