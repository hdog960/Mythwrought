import { createPlacementContract, planBuildingPlacement } from './placement.mjs';
import { describePlacementSource } from './placement-source.mjs';
import { loadInheritedBuilding } from './source-loader.mjs';

const OWNERSHIP_SCHEMA = 'mythwrought.unified-building-ownership.v1';
const SETTLEMENTS = new Set(['village', 'town', 'city']);
const GIT_BLOB = /^[a-f0-9]{40}$/;
const GEOMETRY_VERSION = /^[a-f0-9]{64}$/;
const CATALOG_DATA = new URL('../../../docs/building-pool/unified/', import.meta.url);
const SOURCE_RECORDS = [
  'authored-sunrack.json', 'authored-mossarch.json', 'authored-frostline.json',
  'authored-duskroot.json',
  'authored-shalechoir.json',
  'authored-snowcairn.json',
  'authored-pearvesper.json',
  'authored-duskglass.json',
  'authored-crownfern.json',
  'authored-rimevigil.json',
  'authored-yewlit.json',
  'authored-emberdune.json',
  'authored-hollowstar.json',
  'authored-millcandle.json',
  'authored-rushlight.json', 'authored-sandhalter.json', 'authored-lockmere.json',
  'bound-roadmap-1a.json',
  'bound-roadmap-1b.json',
  'bound-roadmap-1b-successors.json',
  'bound-roadmap-2a.json',
  'bound-roadmap-2a-successors.json',
  'bound-roadmap-2b.json',
  'bound-roadmap-3a.json',
  'bound-roadmap-3b.json',
  'bound-roadmap-4a.json',
  'bound-roadmap-4b.json',
  'recovered-published-sources.json',
  'recovered-regional-services.json',
  'recovered-sunquill-lineage.json',
  'recovered-ironpass-market.json',
  'authored-amberbough.json',
  'authored-basaltmere.json',
  'authored-birchrime.json',
  'authored-clayarch.json',
  'authored-gladesill.json',
  'authored-millreed.json',
  'authored-slateverge.json',
  'authored-stormwillow.json',
  'authored-sundrift.json',
  'authored-carmineford.json',
  'authored-cragbrine.json',
  'authored-duneleaf.json',
  'authored-fernmarrow.json',
  'authored-mosscleaver.json',
  'authored-ochreprint.json',
  'authored-rimebarrow.json',
  'authored-azurarch.json',
  'authored-barleycross.json',
  'authored-cairnstar.json',
  'authored-elderglade.json',
  'authored-ledgelight.json',
  'authored-saffronvault.json',
  'authored-whitebriar.json',
  'authored-willowchoir.json',
  'authored-shalegate.json',
  'authored-reedcross.json',
  'authored-sandhem.json',
  'authored-thornweave.json',
  'authored-reedstitch.json',
  'authored-cliffseam.json',
  'authored-snowbobbin.json',
  'authored-woolwind.json',
  'authored-sunfold.json',
  'authored-redclay.json',
  'authored-ochrelamp.json',
  'authored-gladecue.json',
  'authored-aldermask.json',
  'authored-frostverse.json',
  'authored-snowreel.json',
  'authored-sunlintel.json',
  'authored-birchvotive.json',
  'authored-rootcrown.json',
  'authored-granitelamp.json',
  'authored-snowbell.json',
  'authored-meadowveil.json',
  'authored-fernspire.json',
  'authored-cliffbastion.json',
  'authored-flintveil.json',
  'authored-icewreath.json',
  'authored-northstar.json',
  'authored-lakechorus.json',
  'authored-datecourt.json',
  'authored-clayrill.json',
  'authored-sandglass.json',
  'authored-coppershade.json',
  'authored-rootporch.json',
  'authored-gleamleaf.json',
  'authored-fernbridge.json',
  'authored-shadebough.json',
  'authored-screecrest.json',
  'authored-flagstone.json',
  'authored-cragbeam.json',
  'authored-talusgarden.json',
  'authored-snowfallow.json',
  'authored-windheath.json',
  'authored-icebirch.json',
  'authored-frostwoven.json',
  'authored-softsnow.json',
  'authored-hazelbarrow.json',
  'authored-meadowford.json',
  'authored-bramblebend.json',
  'authored-orchardgate.json',
  'authored-ashdell.json',
  'authored-cloverridge.json',
  'authored-dunewillow.json',
  'authored-sandvault.json',
  'authored-ochreland.json',
  'authored-saltlinden.json',
  'authored-saffronwell.json',
  'authored-redcistern.json',
  'authored-mossdrift.json',
  'authored-elderweft.json',
  'authored-wildplum.json',
  'authored-briarwake.json',
  'authored-flintledge.json',
  'authored-taluskeep.json',
  'authored-graniteweir.json',
  'authored-craghewn.json',
  'authored-hoarfir.json',
  'authored-coldmoss.json',
  'authored-glacierrill.json',
  'authored-snowhavenfold.json',
  'authored-rimecross.json',
  'authored-applewick.json',
  'authored-aldermere.json',
  'authored-thornfield.json',
  'authored-pearbarrow.json',
  'authored-hazelquay.json',
  'authored-reedbourne.json',
  'authored-alderfair.json',
  'authored-alderfen.json',
  'authored-alderlamps.json',
  'authored-alderroot.json',
  'authored-amberstep.json',
  'authored-basaltcut.json',
  'authored-boughcross.json',
  'authored-brassfan.json',
  'authored-brassscarab.json',
  'authored-briarwatch.json',
  'authored-brumewick.json',
  'authored-brookmere.json',
  'authored-cairnspring.json',
  'authored-celandine.json',
  'authored-cinnabar.json',
  'authored-cliffnet.json',
  'authored-clovercask.json',
  'authored-cloudhollow.json',
  'authored-cragveil.json',
  'authored-cairnfacet.json',
  'authored-cragwick.json',
  'authored-driftgrove.json',
  'authored-duneclasp.json',
  'authored-duneflute.json',
  'authored-dunesignet.json',
  'authored-elmguard.json',
  'authored-emberwell.json',
  'authored-fenwillow.json',
  'authored-fernweft.json',
  'authored-ferncorona.json',
  'authored-ferncourt.json',
  'authored-flintwater.json',
  'authored-frostfolio.json',
  'authored-frostbloom.json',
  'authored-goldleaf.json',
  'authored-granitefold.json',
  'authored-greenbriar.json',
  'authored-greenhalter.json',
  'authored-gritsill.json',
  'authored-hawthorn.json',
  'authored-hearthspruce.json',
  'authored-highfetter.json',
  'authored-hoarfold.json',
  'authored-ivorybirch.json',
  'authored-larkhollow.json',
  'authored-marrowdune.json',
  'authored-meadowhymn.json',
  'authored-meltglass.json',
  'authored-micasill.json',
  'authored-mossamber.json',
  'authored-moonbark.json',
  'authored-moonreed.json',
  'authored-mossknife.json',
  'authored-mossbasin.json',
  'authored-netwillow.json',
  'authored-ochreshade.json',
  'authored-ochrebowl.json',
  'authored-ochrefacet.json',
  'authored-palecreel.json',
  'authored-palegale.json',
  'authored-quarrystone.json',
  'authored-redwash.json',
  'authored-reedfold.json',
  'authored-reedglass.json',
  'authored-reedwarm.json',
  'authored-ridgekettle.json',
  'authored-rimebank.json',
  'authored-rimeclasp.json',
  'authored-rimesill.json',
  'authored-rimstitch.json',
  'authored-rosequartz.json',
  'authored-saffroncup.json',
  'authored-saltbough.json',
  'authored-shalefinch.json',
  'authored-shalewind.json',
  'authored-siltarch.json',
  'authored-slatecrown.json',
  'authored-slatehook.json',
  'authored-snowspoke.json',
  'authored-snowhaven.json',
  'authored-snowprism.json',
  'authored-spinnerbrook.json',
  'authored-stonebridle.json',
  'authored-stoneflute.json',
  'authored-sunbarter.json',
  'authored-sunreed.json',
  'authored-sunshale.json',
  'authored-tidalroot.json',
  'authored-whitespur.json',
  'authored-whitehorn.json',
  'authored-willowcue.json',
  'authored-willowspan.json',
  'authored-willowsetting.json',
  'authored-wrenfold.json',
];
const REQUIRED_RECEIPTS = ['structural', 'functional', 'visual', 'placement', 'approval'];

function slotParts(slot) {
  const [allocation, category, biome, size, version] = slot.split('/');
  return { allocation, category, biome, size, variant: Number(version) };
}

function indexById(records, label) {
  const index = new Map();
  for (const row of records) {
    if (!row.canonicalId || index.has(row.canonicalId)) {
      throw new TypeError(`Invalid or duplicate ${label} identity ${row.canonicalId}`);
    }
    index.set(row.canonicalId, row);
  }
  return index;
}

function qualify(entry, admission) {
  if (!admission) return { settlements: Object.freeze([]), placement: null };
  const settlements = new Set(admission.settlements);
  if (!entry.sourceVersion || admission.sourceVersion !== entry.sourceVersion ||
      admission.placement?.sourceVersion !== entry.sourceVersion ||
      admission.placement?.canonicalId !== entry.canonicalId ||
      !entry.dimensions?.every((size, axis) => size === admission.placement.dimensions?.[axis]) ||
      !settlements.size || [...settlements].some(kind => !SETTLEMENTS.has(kind)) ||
      REQUIRED_RECEIPTS.some(gate => typeof admission.receipts?.[gate] !== 'string' ||
        !admission.receipts[gate].trim())) {
    throw new TypeError(`Admission evidence is incomplete or stale for ${entry.canonicalId}`);
  }
  return {
    settlements: Object.freeze([...settlements].sort()),
    placement: createPlacementContract(admission.placement),
  };
}

/**
 * Build a metadata-only catalog from verified, versioned repository data.
 * Callers load geometry through a source adapter. This module does not write to
 * a world or reserve placements. Admissions are supplied by the catalog owner.
 */
export function createBuildingCatalog(ledger, {
  sources = [],
  admissions = [],
  loadSource,
  readFixtureCandidates,
  maxConcurrentLoads = 2,
} = {}) {
  if (ledger.schema !== OWNERSHIP_SCHEMA || !Array.isArray(ledger.rows) ||
      !Number.isSafeInteger(maxConcurrentLoads) || maxConcurrentLoads < 1 ||
      (sources.length && typeof loadSource !== 'function')) {
    throw new TypeError('Invalid building catalog input');
  }

  const sourceById = indexById(sources.map(source => {
    if (!GIT_BLOB.test(source.sourceBlob ?? '') || !GEOMETRY_VERSION.test(source.version ?? '') ||
        !Array.isArray(source.dimensions) ||
        source.dimensions.length !== 3 ||
        !source.dimensions.every(value => Number.isSafeInteger(value) && value > 0)) {
      throw new TypeError(`Invalid geometry metadata for ${source.canonicalId}`);
    }
    return Object.freeze({
      ...source,
      dimensions: Object.freeze([...source.dimensions]),
      ...(source.sourceArguments ? { sourceArguments: Object.freeze([...source.sourceArguments]) } : {}),
    });
  }), 'source');
  const admissionById = indexById(admissions, 'admission');
  const entries = new Map();
  const aliases = new Map();
  const byBiome = new Map();
  const active = new Map();
  let fixtureCandidates;

  for (const [slot, canonicalId, predecessorBuilder, disposition, evidence, pointer, historicalIds] of ledger.rows) {
    const source = sourceById.get(canonicalId);
    const evidencePath = source?.evidencePath ?? source?.sourcePath;
    const evidenceBlob = source?.evidenceBlob ?? source?.sourceBlob;
    if (entries.has(canonicalId) ||
        (source && (source.slot !== slot || evidencePath !== pointer?.[0] ||
          (pointer[1] && evidenceBlob !== pointer[1]) ||
          !['source-reported', 'provisional'].includes(disposition)))) {
      throw new TypeError(`Catalog identity or source conflict at ${slot}`);
    }

    const classification = slotParts(slot);
    const entry = {
      canonicalId,
      ...classification,
      owner: ledger.owner,
      predecessorBuilder,
      disposition,
      evidence: Object.freeze([...evidence]),
      name: source?.title ?? null,
      dimensions: source?.dimensions ? Object.freeze([...source.dimensions]) : null,
      sourceVersion: source?.version ?? null,
    };
    const admission = admissionById.get(canonicalId);
    if (admission && ['array', 'object'].includes(source?.sourceSelection)) {
      throw new TypeError(`Eager geometry export requires a bounded adapter for ${canonicalId}`);
    }
    Object.assign(entry, qualify(entry, admission));
    entries.set(canonicalId, Object.freeze(entry));
    const sourceIds = new Set(historicalIds);
    if (source?.producerId && source.producerId !== canonicalId) sourceIds.add(source.producerId);
    for (const historicalId of sourceIds) {
      if (aliases.has(historicalId)) throw new TypeError(`Duplicate historical ID ${historicalId}`);
      aliases.set(historicalId, canonicalId);
    }
    if (!byBiome.has(entry.biome)) byBiome.set(entry.biome, []);
    byBiome.get(entry.biome).push(entry);
  }

  for (const id of [...sourceById.keys(), ...admissionById.keys()]) {
    if (!entries.has(id)) throw new TypeError(`Unknown catalog identity ${id}`);
  }
  for (const id of aliases.keys()) {
    if (entries.has(id)) throw new TypeError(`Historical ID overlaps a canonical identity ${id}`);
  }

  function get(id) {
    return entries.get(aliases.get(id) ?? id) ?? null;
  }

  function query({ biome, category, size, settlement } = {}) {
    if (settlement !== undefined && !SETTLEMENTS.has(settlement)) {
      throw new RangeError(`Unknown settlement classification ${settlement}`);
    }
    const base = biome === undefined ? entries.values() : byBiome.get(biome) ?? [];
    return [...base].filter(entry => (category === undefined || entry.category === category) &&
      (size === undefined || entry.size === size) &&
      (settlement === undefined || entry.settlements.includes(settlement)));
  }

  async function inspectBlueprint(id, version) {
    const entry = get(id);
    if (!entry?.sourceVersion || (version !== undefined && version !== entry.sourceVersion)) return null;
    if (active.has(entry.canonicalId)) return active.get(entry.canonicalId);
    if (active.size >= maxConcurrentLoads) throw new RangeError('Building source load limit reached');

    const source = sourceById.get(entry.canonicalId);
    const pending = Promise.resolve()
      .then(() => loadSource(source))
      .then(blueprint => {
        if (blueprint?.id !== (source.producerId ?? entry.canonicalId)) {
          throw new TypeError(`Producer returned the wrong blueprint for ${entry.canonicalId}`);
        }
        return blueprint;
      })
      .finally(() => active.delete(entry.canonicalId));
    active.set(entry.canonicalId, pending);
    return pending;
  }

  async function inspectPlacementSource(id, version) {
    const entry = get(id);
    if (!entry?.sourceVersion || (version !== undefined && version !== entry.sourceVersion)) return null;
    if (readFixtureCandidates && !fixtureCandidates) {
      fixtureCandidates = Promise.resolve().then(readFixtureCandidates).then(index => {
        if (index.schema !== 'mythwrought.unified-fixture-placement-candidates.v1') {
          throw new TypeError('Invalid building placement fixture index');
        }
        return indexById(index.rows, 'placement fixture');
      }).catch(error => {
        fixtureCandidates = undefined;
        throw error;
      });
    }
    const [blueprint, fixtures] = await Promise.all([
      inspectBlueprint(entry.canonicalId, entry.sourceVersion), fixtureCandidates,
    ]);
    const fixture = fixtures?.get(entry.canonicalId);
    const matchingFixture = fixture?.sourceVersion === entry.sourceVersion ? fixture : null;
    return {
      entry,
      blueprint,
      ...describePlacementSource(blueprint, entry.allocation),
      fixture: matchingFixture ? structuredClone(matchingFixture) : null,
    };
  }

  function loadBlueprint(id, { settlement, version } = {}) {
    if (!SETTLEMENTS.has(settlement)) throw new RangeError('A village, town or city classification is required');
    const entry = get(id);
    if (!entry?.settlements.includes(settlement)) return Promise.resolve(null);
    return inspectBlueprint(id, version);
  }

  function planPlacement(id, { settlement, version, origin, turns }, world) {
    if (!SETTLEMENTS.has(settlement)) throw new RangeError('A village, town or city classification is required');
    const entry = get(id);
    if (!entry?.settlements.includes(settlement) ||
        (version !== undefined && version !== entry.sourceVersion)) return null;
    return planBuildingPlacement(entry.placement, { origin, turns }, world);
  }

  return Object.freeze({ get, query, inspectBlueprint, inspectPlacementSource, loadBlueprint, planPlacement });
}


async function fetchCatalogJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Catalog metadata ${url.pathname} returned HTTP ${response.status}`);
  return response.json();
}

/** Open the repository's unified catalog without loading any geometry. */
export async function openUnifiedBuildingCatalog({ readJson = fetchCatalogJson, admissions = [] } = {}) {
  const [ledger, repairs, ...records] = await Promise.all(
    ['ownership-ledger.json', 'physical-source-repairs.json', ...SOURCE_RECORDS]
      .map(file => readJson(new URL(file, CATALOG_DATA))),
  );
  if (repairs.schema !== 'mythwrought.unified-physical-source-repairs.v1') {
    throw new TypeError('Invalid physical source repair index');
  }
  const sources = indexById(records.flatMap(record => record.rows), 'source');
  for (const repair of indexById(repairs.rows, 'physical repair').values()) {
    const prior = sources.get(repair.canonicalId);
    if (!prior || repair.slot !== prior.slot || repair.predecessor?.version !== prior.version ||
        repair.predecessor.sourcePath !== prior.sourcePath || repair.predecessor.sourceBlob !== prior.sourceBlob) {
      throw new TypeError(`Physical repair has a conflicting predecessor for ${repair.canonicalId}`);
    }
    sources.set(repair.canonicalId, {
      ...repair, evidencePath: prior.evidencePath ?? prior.sourcePath, evidenceBlob: prior.evidenceBlob ?? prior.sourceBlob,
    });
  }
  return createBuildingCatalog(ledger, {
    sources: [...sources.values()],
    admissions,
    loadSource: loadInheritedBuilding,
    readFixtureCandidates: () => readJson(new URL('qualification/fixture-placement-candidates.json', CATALOG_DATA)),
  });
}
