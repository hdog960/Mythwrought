import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR,
  isGeneratedDungeonGenerator } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK } from '../voxel.mjs';
import { reviewedBrassfanCatalog } from './brassfan-sites.mjs';
import { openCinnabarWorker, readCinnabarMarket, readCinnabarTown, readCinnabarWorkday } from './cinnabar-citizen.mjs';
import { openCombinedFrostmugInnkeeper } from './frostmug-citizen.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { openIcetrailAnimalShelter } from './icetrail-animal-shelter.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { openRedwashCitizen, readRedwashWorkday, readStaffedRedwashCounter } from './redwash-citizen.mjs';
import { openPrivateRedwashCounter } from './redwash-counter.mjs';
import { reviewedAuthoredReceiptPins } from './reviewed-authored-source.mjs';
import { readReviewedSettlementReceipts } from './reviewed-settlement-startup.mjs';
import { readCombinedVillagePlacementReceipt } from './service-placement.mjs';
import { openPlacedSettlementTemple, saffronvaultTemple } from './settlement-temple.mjs';
import { isReviewedOrdinarySunshaleScope, openSunshaleAttendant, readCatalogSunshale, readSunshaleCourt } from './sunshale-citizen.mjs';
import { routeStockSettlementVenues } from './stock-settlement-commerce.mjs';
import { openVillageLodging } from './village-lodging.mjs';

const westernDesertTownSite = 'civ:surface-v1:-1247:-4:4';
const easternDesertTownSite = 'civ:surface-v1:-1247:2:3';


async function readReviewedServiceAuthority({ indexedDB, getWorld, isCurrent }, { seed, generator, site }) {
  const world = getWorld();
  if (world?.seed !== seed || world.base?.generationProfile?.generator !== generator || !isCurrent()) return null;
  const current = () => getWorld() === world && isCurrent();
  const receipts = await readReviewedSettlementReceipts({ indexedDB, seed, generator, site, verifyCurrent: current });
  return receipts ? { receipts, current } : null;
}

const readReviewedSeed19Town = ports => readReviewedServiceAuthority(ports,
  { seed: 19, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR });

export async function openCombinedSeed19TownCitizens(ports) {
  const authority = await readReviewedSeed19Town(ports);
  return authority ? openReviewedTownServices({ ...ports, isCurrent: authority.current }, authority.receipts) : null;
}

export async function openCombinedGeneratedVillageCitizens(ports) {
  const world = ports.getWorld(), generator = world?.base?.generationProfile?.generator;
  if (!isGeneratedDungeonGenerator(generator)) return null;
  const existingServices = openGeneratedTownServices(ports, world, generator);
  const brassfan = generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR && reviewedBrassfanCatalog(world.seed);
  if (!brassfan) return existingServices;
  const [existing, reception] = await Promise.all([
    existingServices, openReviewedBrassfanReception(ports, brassfan).catch(() => null),
  ]);
  if (!existing || !reception) return existing ?? reception;
  const venues = [existing, reception].filter(venue => typeof venue.isTradeAvailable === 'function');
  const trade = routeStockSettlementVenues(venues);
  return { ...existing, citizens: [...existing.citizens, ...reception.citizens],
    observe: () => existing.observe?.() ?? reception.observe(),
    readLodgingOffer: () => existing.readLodgingOffer?.() ?? reception.readLodgingOffer?.(),
    readGuestRest: () => existing.readGuestRest?.() ?? reception.readGuestRest?.(),
    get commerce() { return trade.commerce ?? existing.commerce; }, get commerceLabel() { return trade.commerceLabel; },
    isTradeAvailable: trade.isTradeAvailable, openCommerce: trade.openCommerce,
  };
}

async function openReviewedBrassfanReception(ports, catalog) {
  const [{ review }, { openBrassfanReception }] = await Promise.all([
    catalog.read(), import('./brassfan-reception.mjs'),
  ]);
  const authority = await readReviewedServiceAuthority(ports, review.scope);
  if (!authority) return null;
  const currentPorts = { ...ports, isCurrent: authority.current };
  const reception = await openBrassfanReception(currentPorts, review, authority.receipts);
  if (!reception || review.scope.seed !== 30231) return reception;
  // The original installed compound extends the verified Brassfan placement and paving.
  const extension = 'lumberyard-01';
  const placementSha256 = '748bc8f8b7ba6e1be5ca3e5a9f4a2bdda88d0c59959b7245b8dc54499b00e441';
  const scope = review.scope;
  const result = await readCombinedVillagePlacementReceipt({ indexedDB: ports.indexedDB,
    reference: villagePlacementReceiptReference(scope, placementSha256, 'extension', extension), isCurrent: authority.current });
  if (!result?.ok || !result.replayed || !authority.current()) return reception;
  const { openDesertLumberyard } = await import('./original-desert-lumberyard.mjs');
  const yard = await openDesertLumberyard(currentPorts, { scope, placement: result.receipt, placementSha256, extension });
  if (!yard) return reception;
  const plot = reception.plot;
  const lodging = await openVillageLodging(currentPorts, authority.receipts, [plot], {
    canonicalId: plot.canonicalId, sourceVersion: plot.sourceVersion, observe: reception.observe,
  }).catch(() => null);
  if (!authority.current()) return null;
  const trade = routeStockSettlementVenues([yard.commerce]);
  return { citizens: [...reception.citizens, yard.citizen], observe: () => reception.observe() ?? yard.observe(),
    readLodgingOffer: lodging?.readOffer, readGuestRest: lodging?.readRest,
    get commerce() { return trade.commerce; }, get commerceLabel() { return trade.commerceLabel; },
    isTradeAvailable: trade.isTradeAvailable, openCommerce: trade.openCommerce };
}

async function openGeneratedTownServices(ports, world, generator) {
  if (generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR && stonebridleSites.has(world.seed)) {
    const authority = await readReviewedServiceAuthority(ports, { seed: world.seed, generator, site: stonebridleSites.get(world.seed) });
    if (!authority) return null;
    const { openStonebridleServices } = await import('./stonebridle-services.mjs');
    return openStonebridleServices({ ...ports, isCurrent: authority.current }, authority.receipts);
  }
  const snowSite = generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR ? proceduralSnowSites.get(world.seed) : undefined;
  const authority = await readReviewedServiceAuthority(ports, { seed: world.seed, generator, site: snowSite }) ??
    (world.seed === -1247 && generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR
      ? await readReviewedServiceAuthority(ports, { seed: world.seed, generator, site: 'civ:surface-v1:-1247:2:3' }) : null);
  if (!authority) return openAlternateReviewedTownResidents(ports, world.seed, generator);
  const currentPorts = { ...ports, isCurrent: authority.current };
  const residentPorts = { ...currentPorts, indexedDB: mountainV8DatabaseFactory(ports.indexedDB) };
  const easternTown = authority.receipts.scope.site === 'civ:surface-v1:-1247:2:3';
  const westernTown = authority.receipts.scope.site === westernDesertTownSite;
  const reviewedCity = world.seed === 32231 && generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR;
  const [desert, snow, readAnimalShelter, housing, school, snowWorkplaces, produceMarket] = await Promise.all([
    openReviewedTownServices(currentPorts, authority.receipts).catch(() => null),
    openCombinedFrostmugInnkeeper(currentPorts).catch(() => null),
    openIcetrailAnimalShelter(currentPorts).catch(() => null),
    world.seed === 27206 && generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR
      ? import('./desert-village-residents.mjs').then(({ openReviewedDesertVillageResidents }) =>
        openReviewedDesertVillageResidents(residentPorts, authority.receipts)).then(citizens => ({ citizens })).catch(() => null)
      : snowSite
        ? openReviewedProceduralSnowResidents(residentPorts, authority.receipts).catch(() => null)
      : easternTown
        ? import('./reviewed-eastern-town-publican.mjs').then(({ openReviewedEasternTownPublican }) =>
          openReviewedEasternTownPublican(residentPorts, authority.receipts)).catch(() => null)
        : westernTown
        ? openReviewedWesternDesertTownResidents(residentPorts, authority.receipts).catch(() => null)
        : reviewedCity
        ? import('./duneflute-city-workday.mjs').then(({ openReviewedDesertCity }) =>
          openReviewedDesertCity(currentPorts, authority.receipts)).catch(() => null)
        : null,
    reviewedCity ? import('./saffrongate-teacher.mjs').then(({ openSaffrongateTeacher }) =>
      openSaffrongateTeacher(currentPorts)).catch(() => null) : null,
    snowSite ? import('./snow-village-workplaces.mjs').then(({ openSnowVillageWorkplaces }) =>
      openSnowVillageWorkplaces(currentPorts, authority.receipts)).catch(() => null) : null,
    easternTown ? import('./original-cinnabar-produce.mjs').then(({ openCinnabarProduceMarket }) =>
      openCinnabarProduceMarket(currentPorts, authority.receipts)).catch(() => null) : null,
  ]);
  const residents = [...(housing?.citizens ?? []), ...(school?.citizens ?? []), ...(snowWorkplaces?.citizens ?? []),
    ...(produceMarket ? [produceMarket.citizen] : [])];
  if (!currentPorts.isCurrent() || (!desert && !snow && !readAnimalShelter && !residents.length)) return null;
  const redwash = (world.seed === 27206 && generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR || easternTown) &&
    desert?.readStaffedCounter
    ? await import('./redwash-stock-commerce.mjs').then(({ openRedwashStockCommerce }) =>
      openRedwashStockCommerce({ ...currentPorts, readCounter: () => ports.canTrade?.() === true
        ? desert.readStaffedCounter(ports.readCitizen) : null,
        readSupplyCycle: desert.readSupplyCycle }, authority.receipts)).catch(() => null) : null;
  if (!currentPorts.isCurrent()) return null;
  const venues = [housing?.commerce, redwash, snowWorkplaces?.commerce, produceMarket?.commerce].filter(Boolean);
  const trade = routeStockSettlementVenues(venues);
  return { citizens: [...(desert?.citizens ?? []), ...(snow?.citizens ?? []), ...residents],
    observe: () => desert?.observe() ?? snow?.observe() ?? housing?.observe?.() ?? school?.lesson.observe() ?? null,
    schoolLesson: school?.lesson, readCounter: desert?.readCounter,
    readDunefluteCityPublican:reviewedCity ? housing?.readPublican : undefined,
    readEasternTownPublican:easternTown ? housing?.readPublican : undefined,
    easternTownGuard: easternTown ? housing?.citizens.find(citizen => citizen.watchHostiles) : undefined,
    readStaffedCounter: desert?.readStaffedCounter, readAnimalShelter, readWarmRoom: snowWorkplaces?.readWarmRoom,
    get commerce() { return trade.commerce; }, get commerceLabel() { return trade.commerceLabel; },
    isTradeAvailable: trade.isTradeAvailable, openCommerce: trade.openCommerce };
}

const proceduralSnowSites = new Map([[27193, 'civ:surface-v1:27193:-8:-5'], [38612, 'civ:surface-v1:38612:-4:2']]);
const stonebridleSites = new Map([[28473, 'civ:surface-v1:28473:-1:0'], [-757, 'civ:surface-v1:-757:1:-1']]);

async function openReviewedWesternDesertTownResidents(ports, receipts) {
  const [{ review }, { westernDesertTownHomes }, { openReviewedSettlementResidents }] = await Promise.all([
    import('../../assets/civilization/negative1247-v55-western-desert-town/review.mjs'),
    import('../../assets/civilization/negative1247-v55-western-desert-town/residents.mjs'),
    import('./reviewed-settlement-residents.mjs'),
  ]);
  const citizens = await openReviewedSettlementResidents(ports, receipts,
    { review, homes: westernDesertTownHomes, displayName: 'Western Desert Town Resident' });
  return { citizens };
}

async function openReviewedProceduralSnowResidents(ports, receipts) {
  const alternate = receipts.scope.seed === 38612;
  const [{ review }, { proceduralSnowHomes }, { openReviewedSettlementResidents }] = await Promise.all([
    alternate ? import('../../assets/civilization/seed38612-v55-snow/review.mjs')
      : import('../../assets/civilization/seed27193-v55-snow/procedural-review.mjs'),
    alternate ? import('../../assets/civilization/seed38612-v55-snow/residents.mjs')
      : import('../../assets/civilization/seed27193-v55-snow/procedural-residents.mjs'),
    import('./reviewed-settlement-residents.mjs'),
  ]);
  const sheltered = homes => openReviewedSettlementResidents(ports, receipts, {
    review, homes, displayName: 'Rimepine Shelter Resident', biome: 'snow',
  });
  if (!alternate) return { citizens: await sheltered(proceduralSnowHomes) };
  const [pine, brumewick] = await Promise.all([
    sheltered(proceduralSnowHomes.filter(home => home.house === 'r1:house:snow:small:001')),
    openReviewedSettlementResidents(ports, receipts, {
      review, homes: proceduralSnowHomes.filter(home => home.house === 'r1:house:snow:small:011'),
      displayName: 'Brumewick Resident', biome: 'snow',
    }),
  ]);
  return { citizens: [...pine, ...brumewick] };
}

export function openReviewedHazelspanWillowcue({ getWorld, readPlayer, isCurrent }, receipts) {
  const world = getWorld();
  const { scope, placement, placementSha256, pavedStageSha256 } = receipts;
  if (scope.seed !== 27193 || scope.site !== 'civ:surface-v1:27193:-2:-4' ||
      scope.generator !== 'mythwrought-world-ascension-v120' || world?.seed !== scope.seed ||
      world.base?.generationProfile?.generator !== scope.generator || !isCurrent() ||
      placementSha256 !== 'b6b7c16eefa8971e6a97068a6b06b61865775d0922fae48be470ca2053232946' ||
      pavedStageSha256 !== '83f096a07342b5b7d737628944ea52b43e7f330b74c5f669f7eaa6318043c338') return null;
  const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  const plot = plots?.find(({ canonicalId }) => canonicalId === 'r2:theater:temperate:small:02');
  if (!plot || plot.sourceVersion !== '201dcda08cd99de5fe3d21953f574ddb9ffadcdc63abed2a5d05346de515aa4b' ||
      plot.turns !== 2 || !plot.origin.every((coordinate, axis) => coordinate === [-1218, 8, -2457][axis])) return null;
  const landmark = { id: 'hazelspan-willowcue-theater', label: 'Willowcue Lantern Playhouse',
    point: [27, 2, 32].map((offset, axis) => plot.origin[axis] + offset), floor: BLOCK.WOOD };
  const current = () => getWorld() === world && isCurrent();
  return () => observeTownLandmark(getWorld, readPlayer, current, [landmark]);
}

async function openAlternateReviewedTownResidents(ports, seed, generator) {
  const currentGardenCourt = generator === 'mythwrought-world-ascension-v120';
  if (seed !== 27193 || !currentGardenCourt && generator !== WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR) return null;
  const authority = await readReviewedServiceAuthority(ports, { seed, generator, site: 'civ:surface-v1:27193:-2:-4' });
  if (!authority) return null;
  const [{ review }, { temperateTownHomes }, { openReviewedSettlementResidents },
    { openReviewedTemperateTownLibrary }, { openReviewedTemperateClinic }] = await Promise.all([
    import('../../assets/civilization/seed27193-v55-temperate-town/review.mjs'),
    import('../../assets/civilization/seed27193-v55-temperate-town/residents.mjs'),
    import('./reviewed-settlement-residents.mjs'),
    import('./temperate-town-library.mjs'),
    import('./temperate-town-clinic.mjs'),
  ]);
  const residentPorts = {
    ...ports, indexedDB: mountainV8DatabaseFactory(ports.indexedDB), isCurrent: authority.current,
  };
  const [residents, library, clinic] = await Promise.all([
    openReviewedSettlementResidents(residentPorts, authority.receipts,
      { review: currentGardenCourt ? { ...review, scope: authority.receipts.scope,
          placementSha256: authority.receipts.placementSha256, pavedStageSha256: authority.receipts.pavedStageSha256 } : review,
        homes: temperateTownHomes, displayName: 'Temperate Town Resident', biome: 'plains' }),
    openReviewedTemperateTownLibrary(residentPorts, authority.receipts).catch(() => null),
    openReviewedTemperateClinic(residentPorts, authority.receipts).catch(() => null),
  ]);
  const willowcue = openReviewedHazelspanWillowcue(residentPorts, authority.receipts);
  const staff = [library, clinic].filter(Boolean).map(service => service.citizen);
  const citizens = [...residents, ...staff];
  if (!authority.current() || !citizens.length) return null;
  return {
    citizens, temperateTownResidents: residents,
    observe() {
      const readingRoom = library?.observe();
      if (readingRoom) return readingRoom;
      const treatment = clinic?.readTreatment();
      return treatment ? { ...treatment, id: 'temperate-town-garden-court', label: 'Garden-Court Clinic' } : willowcue?.() ?? null;
    },
    readTemperateLibrary: library?.observe,
    readTemperateTreatment: clinic?.readTreatment,
    createTemperateTreatment: clinic?.createTreatment,
    temperateHealthSite: clinic?.healthSite,
    temperateTownStaff: staff,
  };
}

function observeTownLandmark(getWorld, readPlayer, isCurrent, landmarks) {
  const pose = readPlayer();
  if (pose?.onGround !== true) return null;
  const x = Math.floor(pose.x), z = Math.floor(pose.z);
  const landmark = landmarks.find(({ point }) => point[0] === x && point[2] === z);
  if (!landmark) return null;
  const { id, label, point, floor = BLOCK.WOOD } = landmark;
  return observeGroundedService({ getWorld, readPlayer, isCurrent, point, floor,
    source: { id, label } })?.read() ?? null;
}

export function openCombinedCinnabarTownVisits(ports) {
  return openCinnabarTownVisits(ports, { seed: 19, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR });
}

export async function openReviewedDesertCinnabarTownVisits(ports) {
  const expected = { seed: -1247, generator: WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR };
  const [western, eastern] = await Promise.all([
    readReviewedServiceAuthority(ports, { ...expected, site: westernDesertTownSite }),
    readReviewedServiceAuthority(ports, { ...expected, site: easternDesertTownSite }),
  ]);
  const market = openCinnabarTownVisit(ports, western) ?? openCinnabarTownVisit(ports, eastern);
  const temple = eastern && openPlacedSettlementTemple({ ...ports, isCurrent: eastern.current }, eastern.receipts, saffronvaultTemple);
  return temple ? { ...market, temple, observe: () => temple.read() ?? market?.observe() ?? null } : market;
}

async function openCinnabarTownVisits(ports, expected) {
  return openCinnabarTownVisit(ports, await readReviewedServiceAuthority(ports, expected));
}

function openCinnabarTownVisit(ports, authority) {
  if (!authority) return null;
  const { receipts: { scope, placement: placementReceipt }, current } = authority;
  const workday = readCinnabarWorkday(placementReceipt);
  const arrival = workday && readCinnabarTown(workday);
  if (!arrival || !current()) return null;
  const landmarks = [arrival, readCinnabarMarket(workday)];
  return {
    observe: () => observeTownLandmark(ports.getWorld, ports.readPlayer, current, landmarks),
    async connectCinnabarQuest(readVisit, available) {
      const { openCinnabarQuest } = await import('../age-of-integration/private-cinnabar-quest.mjs');
      return openCinnabarQuest({ indexedDB: mountainV8DatabaseFactory(ports.indexedDB),
        scope: { worldId: 'world:' + scope.seed, profileId: scope.generator }, placementReceipt, readVisit,
        isCurrent: () => current() && available() });
    },
  };
}

export async function openCombinedDuneclaspMarket({ indexedDB, storage, getWorld, readPlayer, isCurrent }) {
  const world = getWorld();
  const terrain = world?.base?.authoredTerrain;
  const site = 'civ:surface-v1:-88:-9:10';
  if (terrain?.version !== 2 || !isCurrent()) return null;
  const { seed, generator } = terrain;
  const pin = reviewedAuthoredReceiptPins(seed, generator, terrain.version)?.find(source => source.site === site);
  if (!pin || !terrain.sites.some(source => source.site === site && source.sha256 === pin.sha256)) return null;
  const { extension, sha256 } = pin.extensionPins.at(-1);
  const reference = villagePlacementReceiptReference({ seed, generator, site }, sha256, 'extension', extension);
  const current = () => getWorld() === world && isCurrent();
  const recovered = await readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: current });
  if (!recovered?.ok || !recovered.replayed || recovered.receipt.revision !== 2 + pin.extensionPins.length) return null;
  const placementReceipt = recovered.receipt;
  const workday = readCinnabarWorkday(placementReceipt);
  if (!workday || !current()) return null;
  const scope = { worldId: 'world:' + seed, profileId: generator };
  const worker = await openCinnabarWorker({ indexedDB: mountainV8DatabaseFactory(indexedDB), storage, scope,
    placementReceipt, isCurrent: current }, workday);
  if (!worker || !current()) return null;
  const landmarks = [readCinnabarMarket(workday)];
  return { citizens: [worker], observe: () => observeTownLandmark(getWorld, readPlayer, current, landmarks) };
}

export async function openReviewedTownServices({ indexedDB, storage, getWorld, readPlayer, readCitizen, isCurrent, scopeToSite = false }, receipts, sunshaleCatalog) {
  const { scope, placement: placementReceipt } = receipts;
  const ports = { indexedDB: mountainV8DatabaseFactory(indexedDB), storage,
    scope: { worldId: 'world:' + scope.seed, profileId: scope.generator }, placementReceipt, isCurrent, scopeToSite };
  const redwash = readRedwashWorkday(placementReceipt, ports.scope);
  const catalogEntry = scopeToSite ? readCatalogSunshale(scope, sunshaleCatalog) : null;
  const ordinarySunshale = scopeToSite && (catalogEntry || isReviewedOrdinarySunshaleScope(scope))
    ? { receipts, world: getWorld(), isCurrent, catalogEntry } : undefined;
  const court = readSunshaleCourt(placementReceipt, ordinarySunshale);
  const cinnabar = readCinnabarWorkday(placementReceipt);
  const market = cinnabar && readCinnabarMarket(cinnabar);
  const [merchant, attendant, worker] = await Promise.all([
    redwash ? openRedwashCitizen({ ...ports, registryGeneration: 'civ-stock-redwash-merchant',
      ...(scopeToSite ? { servesAtStation: () => Boolean(readPublicCounter()) } : {}),
    }).catch(() => null) : null,
    court ? openSunshaleAttendant({ ...ports, ordinarySunshale, registryGeneration: 'civ-stock-sunshale-attendant' }).catch(() => null) : null,
    cinnabar ? openCinnabarWorker(ports, { ...cinnabar, registryGeneration: 'civ-stock-cinnabar-worker' }).catch(() => null) : null,
  ]);
  const citizens = [merchant, attendant, worker].filter(Boolean);
  if (!citizens.length || !isCurrent()) return null;
  const landmarks = [ordinarySunshale ? null : court, market].filter(Boolean);

  function onTile([x, , z]) {
    const pose = readPlayer();
    return pose?.onGround === true && Math.floor(pose.x) === x && Math.floor(pose.z) === z;
  }
  function readPublicCounter() {
    if (!redwash || !onTile(redwash.placement.point)) return null;
    return openPrivateRedwashCounter({ getWorld, readPlayer, verifyLease: isCurrent, placementReceipt })?.read() ?? null;
  }
  const readCounter = () => merchant ? readPublicCounter() : null;
  function observe() {
    if (ordinarySunshale && getWorld() === ordinarySunshale.world && court && attendant?.isCurrent()) {
      const status = readCitizen?.(attendant.id), actor = status?.actor;
      if (status?.registrationRevision === attendant.registrationRevision &&
          status.placementRevision === attendant.placementRevision && status.intent === 'attend-lamp-court' &&
          actor?.grounded === true && Math.hypot(actor.position[0] - court.point[0] - .5,
            actor.position[2] - court.point[2] - .5) <= .18 && Math.abs(actor.position[1] - court.point[1]) <= .025) {
        const staffed = observeTownLandmark(getWorld, readPlayer, isCurrent, [court]);
        if (staffed) return staffed;
      }
    }
    return observeTownLandmark(getWorld, readPlayer, isCurrent, landmarks);
  }
  const readStaffedCounter = readCitizen => merchant && isCurrent() ?
    readStaffedRedwashCounter(redwash, placementReceipt.revision, readCounter, readCitizen) : null;
  return { citizens, observe, readCounter, readStaffedCounter, readSupplyCycle: merchant?.readCompletedCycles };
}
