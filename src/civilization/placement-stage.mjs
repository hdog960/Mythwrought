import { isWorldAscensionGenerator } from '../environment-ground.mjs';
import {
  decodeManual14ExpandedDocument, encodeManual14ExpandedDocument, prepareManual14LegacyPages, readManual14ConstructionFence,
} from '../builder-assets/manual14-expanded-documents.mjs';
import { BIOME_PROFILE_SUFFIX, readFourRegionProfile } from '../manual-biomes/profile-storage.mjs';
import { saveFingerprint } from '../persistence.mjs';
import { worldSlotKey } from '../seeds.mjs';
import { BLOCK } from '../voxel.mjs';
import { classifyVillagePlacementRecovery } from './placement-recovery.mjs';
import { bindVillagePack3Save, isVillagePavingStage, readVillagePlacementSave, repairVillagePlacementSave } from './placement-save-repair.mjs';
import { settlementClassAtRegion } from './site-discovery.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';
import { expandTerrainDelta, expandTerrainRuns, MAX_TERRAIN_RUN_ROWS, packTerrainDelta, packTerrainRuns } from '../terrain-save-runs.mjs';

const stageVersion = 1;
const roadStageVersion = 2;
const serviceStageVersion = 3;
const extensionStageVersion = 4;
const compactStageVersion = 5;
const cohortStageVersion = 6;
const derivedRoadStageVersion = 7;
const pack3StageVersion = 8;
const terrainRunStageVersion = 9;
const terrainRunRoadStageVersion = 10;
const terrainDeltaStageVersion = 11;
const constructionFenceStageVersion = 12;
const sharedRoadBankStageVersion = 13;
const fencedRoadJournalStageVersion = 14;
const sharedRoadBankKeys = ['profile','pack2','manual14','pack5','pack3','constructionFence'];
const stageFormats = [stageVersion, roadStageVersion, serviceStageVersion, extensionStageVersion];
export const MAX_VILLAGE_PLACEMENT_STAGE_LENGTH = 2 * 1024 * 1024;
const maxStageLength = MAX_VILLAGE_PLACEMENT_STAGE_LENGTH;
const legacyPlotLimit = 8;
const cohortPlotLimits = { village: legacyPlotLimit, town: 16, city: 30 };
const fields = ['site', 'seed', 'generator', 'plots', 'before', 'staged'];
const catalogBuildingId = /^r[1-4][ab]?:([a-z0-9-]+):[a-z-]+:(small|medium|large):\d+$/;

function repeatedBuildingType(plots) {
  const types = new Set();
  for (const { canonicalId } of plots) {
    const type = catalogBuildingId.exec(canonicalId)?.[1];
    if (type === undefined || type === 'house') continue;
    if (types.has(type)) return type;
    types.add(type);
  }
  return null;
}
const placementIdentity = ({ canonicalId, sourceVersion, origin, turns }) => ({ canonicalId, sourceVersion, origin, turns });

function validPlacementIdentity({ canonicalId, sourceVersion, origin, turns }) {
  return typeof canonicalId === 'string' && /^[a-z0-9:-]{1,128}$/.test(canonicalId) &&
    typeof sourceVersion === 'string' && /^[a-f0-9]{64}$/.test(sourceVersion) &&
    Array.isArray(origin) && origin.length === 3 && origin.every(Number.isSafeInteger) &&
    [0, 1, 2, 3].includes(turns);
}

export const villagePlacementSiteWorldId = ({ seed, site }) => 'world:' + seed + ':' + site;

export const villagePlacementReceiptReference = ({ site, seed, generator }, digest, kind, detail) =>
  JSON.stringify({ site, seed, generator, digest, ...(kind === 'road' ? { kind } : {}),
    ...(kind === 'service' ? { kind, service: detail } : {}),
    ...(kind === 'extension' ? { kind, extension: detail } : {}) });

export function villagePlacementReceiptRoute(reference) {
  const { site, kind, service, extension } = JSON.parse(reference);
  if (kind === 'road') return { source: 'civ:road', claim: site + ':road' };
  if (kind === 'service') return { source: 'civ:service', claim: site + ':service:' + service };
  if (kind === 'extension') return { source: 'civ:extension', claim: site + ':extension:' + extension };
  return { source: 'civ:placement', claim: site };
}

export function villageServicePlacementOutcome(reference, record) {
  try {
    const scope = JSON.parse(reference);
    if (scope.kind !== 'service' || !/^[a-f0-9]{64}$/.test(scope.digest)) return null;
    const { stage } = openVillagePlacementStage(record, scope);
    if (!stage || stage.service !== scope.service) return null;
    const placement = placementIdentity(stage.plots.find(plot => plot.canonicalId === stage.service));
    return JSON.stringify({ reference, placement });
  } catch { return null; }
}

export function readVillageServicePlacement(reference, outcome) {
  try {
    const { kind, service, digest } = JSON.parse(reference);
    const record = JSON.parse(outcome);
    const { placement } = record;
    if (kind !== 'service' || !/^[a-f0-9]{64}$/.test(digest) || Object.keys(record).length !== 2 ||
        record.reference !== reference || !placement || Object.keys(placement).length !== 4 ||
        placement.canonicalId !== service || !validPlacementIdentity(placement)) return null;
    return placementIdentity(placement);
  } catch { return null; }
}

export function villageExtensionPlacementOutcome(reference, record) {
  try {
    const scope = JSON.parse(reference);
    if (scope.kind !== 'extension' || !/^[a-f0-9]{64}$/.test(scope.digest)) return null;
    const { stage } = openVillagePlacementStage(record, scope);
    if (!stage || stage.extension !== scope.extension) return null;
    return JSON.stringify({ reference, placements: stage.plots.map(placementIdentity) });
  } catch { return null; }
}

export function villageCohortPlacementOutcome(reference, record) {
  try {
    const scope = JSON.parse(reference);
    if (scope.kind !== undefined || !/^[a-f0-9]{64}$/.test(scope.digest)) return null;
    const { stage } = openVillagePlacementStage(record, scope);
    if (!stage || stage.road !== undefined || stage.service !== undefined || stage.extension !== undefined) return null;
    return JSON.stringify({ reference, placements: stage.plots.map(placementIdentity) });
  } catch { return null; }
}

function readRecordedPlacements({ digest, site, seed }, reference, outcome) {
  const record = JSON.parse(outcome);
  const { placements } = record;
  if (!/^[a-f0-9]{64}$/.test(digest) || Object.keys(record).length !== 2 || record.reference !== reference ||
      !Array.isArray(placements) || !placements.length || placements.length > Math.max(legacyPlotLimit, cohortPlotLimit(site, seed)) ||
      !placements.every(placement => validPlacementIdentity(placement) && Object.keys(placement).length === 4) ||
      new Set(placements.map(placement => placement.canonicalId)).size !== placements.length) return null;
  return placements.map(placementIdentity);
}

export function readVillageCohortPlacements(reference, outcome) {
  try {
    const scope = JSON.parse(reference);
    return scope.kind === undefined ? readRecordedPlacements(scope, reference, outcome) : null;
  } catch { return null; }
}

export function readVillageExtensionPlacements(reference, outcome) {
  try {
    const scope = JSON.parse(reference);
    if (scope.kind !== 'extension' || !/^[a-z0-9-]{1,32}$/.test(scope.extension)) return null;
    return readRecordedPlacements(scope, reference, outcome);
  } catch { return null; }
}

export const validVillagePlacementReceiptOutcome = (reference, outcome) =>
  typeof reference === 'string' && (outcome === reference || readVillageServicePlacement(reference, outcome) !== null ||
    readVillageExtensionPlacements(reference, outcome) !== null || readVillageCohortPlacements(reference, outcome) !== null);

function hasScope(stage, scope) {
  return stage.site === scope.site && stage.seed === scope.seed && stage.generator === scope.generator;
}

function cohortPlotLimit(site, seed) {
  const [rx, rz] = site.split(':').slice(3).map(Number);
  if (![rx, rz].every(value => Number.isSafeInteger(value) && Math.abs(value) <= 1000000)) return 0;
  return cohortPlotLimits[settlementClassAtRegion(seed, rx, rz)];
}

function validateConstructionPair(before, staged, scope) {
  const [initialFence] = before.constructionFence, [targetFence] = staged.constructionFence;
  const expanded = readManual14ConstructionFence(initialFence, scope);
  const target = readManual14ConstructionFence(targetFence, scope);
  if (!target || (expanded ? initialFence !== targetFence : initialFence !== target.legacyAuthoredTerrain))
    throw Error('Invalid staged construction fence');
  const [primary, previousGood] = staged.manual14;
  const next = decodeManual14ExpandedDocument(primary, scope);
  const backup = decodeManual14ExpandedDocument(previousGood, scope);
  if (previousGood !== primary && backup.revision !== next.revision - 1)
    throw Error('Invalid staged Manual 1/4 previous-good revision');
  if (expanded) {
    const [priorPrimary, priorBackup] = before.manual14;
    const prior = decodeManual14ExpandedDocument(priorPrimary, scope);
    const priorGood = decodeManual14ExpandedDocument(priorBackup, scope);
    if ((priorBackup !== priorPrimary && priorGood.revision !== prior.revision - 1) ||
        (next.revision === prior.revision ? primary !== priorPrimary || previousGood !== priorBackup :
          next.revision !== prior.revision + 1 || previousGood !== priorPrimary))
      throw Error('Invalid staged Manual 1/4 generation transition');
    return;
  }
  const [legacyPrimary, legacyPreviousGood] = before.manual14;
  if (legacyPrimary === null && legacyPreviousGood !== null)
    throw Error('Missing original Manual 1/4 primary');
  const pages = prepareManual14LegacyPages(legacyPrimary, scope);
  prepareManual14LegacyPages(legacyPreviousGood, scope);
  const converted = encodeManual14ExpandedDocument(scope, 0, { sources: [], pages });
  if (previousGood !== converted || (next.revision === 0 ? primary !== converted : next.revision !== 1))
    throw Error('Expanded construction does not retain the exact legacy Manual 1/4 image');
}

function validateStage(stage, version, cohort = false, includePack3 = false, includeConstructionFence = false) {
  const { site, seed, generator, plots, before, staged } = stage;
  const expectedFields = version === roadStageVersion ? [...fields, 'road'] :
    version === serviceStageVersion ? [...fields, 'service'] : version === extensionStageVersion ? [...fields, 'extension'] : fields;
  if (Object.keys(stage).length !== expectedFields.length || expectedFields.some(field => !Object.hasOwn(stage, field)) ||
      !Number.isInteger(seed) || seed !== (seed | 0) || !isWorldAscensionGenerator(generator) ||
      typeof site !== 'string' || !/^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(site) ||
      !site.startsWith('civ:surface-v1:' + seed + ':') ||
      !Array.isArray(plots) || plots.length < 1 || plots.length > (cohort ? cohortPlotLimit(site, seed) : legacyPlotLimit))
    throw Error('Invalid village stage scope');
  const ids = new Set();
  for (const plot of plots) {
    if (!validPlacementIdentity(plot) || ids.has(plot.canonicalId)) throw Error('Invalid staged building identity');
    ids.add(plot.canonicalId);
  }
  if (version === roadStageVersion) {
    const { road } = stage;
    if (!Array.isArray(road) || road.length < 1 || new Set(road.map(cell => cell.at.join(','))).size !== road.length ||
        !road.every(({ at, prior, state }) => Array.isArray(at) && at.length === 3 && at.every(Number.isSafeInteger) &&
          Number.isSafeInteger(prior) && prior > 0 && state?.id === VILLAGE_ROAD_PAVING_ID && [0, 1].includes(state.rotation)))
      throw Error('Invalid staged village road');
  }
  if (version === serviceStageVersion && (typeof stage.service !== 'string' || !ids.has(stage.service)))
    throw Error('Invalid staged village service');
  if (version === extensionStageVersion && (typeof stage.extension !== 'string' || !/^[a-z0-9-]{1,32}$/.test(stage.extension)))
    throw Error('Invalid staged village extension');
  if (Boolean(before && Object.hasOwn(before, 'pack3')) !== includePack3 ||
      Boolean(before && Object.hasOwn(before, 'constructionFence')) !== includeConstructionFence ||
      classifyVillagePlacementRecovery(before, staged, staged).state !== 'staged')
    throw Error('Invalid staged village owner bytes');
  if (includeConstructionFence) validateConstructionPair(before, staged, { seed, generator });
  if (includePack3) {
    const [previousRoof, previousBackup] = before.pack3;
    const [roof, backup] = staged.pack3;
    if (roof === previousRoof ? backup !== previousBackup : roof === null || backup !== (previousRoof ?? previousBackup))
      throw Error('Invalid staged Pack 3 previous-good bytes');
  }
  const key = worldSlotKey(seed) + BIOME_PROFILE_SUFFIX;
  const profileRecords = new Map([[key, staged.profile[0]], [key + '-journal', staged.profile[1]]]);
  const identity = readFourRegionProfile({ getItem: key => profileRecords.get(key) ?? null }, seed);
  if (identity?.recovered !== false || identity.profile.generator !== generator ||
      JSON.parse(before.base[0])?.seed !== seed || JSON.parse(staged.base[0])?.seed !== seed)
    throw Error('Staged village save belongs to a different world');
}

function validJournalHeader(header) {
  return header && typeof header === 'object' && Object.keys(header).length === 3 &&
    Number.isSafeInteger(header.version) && Number.isSafeInteger(header.seed) &&
    typeof header.checksum === 'string';
}

// The native base journal can embed the same full save as its primary.
// Referencing that copy and the previous primary keeps owner bytes exact.
function compactBase([primary, journal, backup], previousPrimary) {
  if (typeof journal === 'string' && typeof primary === 'string') {
    try {
      const { version, seed, checksum } = JSON.parse(journal);
      const header = { version, seed, checksum };
      if (validJournalHeader(header) && JSON.stringify({ ...header, raw: primary }) === journal) journal = header;
    } catch {
      // Historical noncanonical bytes keep their original representation.
    }
  }
  return [primary, journal, typeof previousPrimary === 'string' && backup === previousPrimary ? false : backup];
}

function expandBase(base, previousPrimary) {
  if (!Array.isArray(base) || base.length !== 3) throw Error('Invalid compact base image');
  const [primary, journal, backup] = base;
  const previous = backup === false ? previousPrimary : backup;
  if (journal === null || typeof journal === 'string') return [primary, journal, previous];
  if (typeof primary !== 'string' || !validJournalHeader(journal)) throw Error('Invalid compact journal');
  const { version, seed, checksum } = journal;
  return [primary, JSON.stringify({ version, seed, checksum, raw: primary }), previous];
}

function packStage(stage, format) {
  const { before, staged } = stage;
  return { format, ...stage, before: { ...before, base: compactBase(before.base) },
    staged: { ...staged, base: compactBase(staged.base, before.base[0]) } };
}

// New construction often keeps most of the previous native save byte-for-byte.
// Retain the shared prefix and suffix, with the changed span kept verbatim.
function packBaseSpan(reference, value) {
  if (typeof value !== 'string' || typeof reference !== 'string') return value;
  const sharedLength = Math.min(reference.length, value.length);
  let prefix = 0, suffix = 0;
  while (prefix < sharedLength && reference[prefix] === value[prefix]) prefix++;
  while (suffix < sharedLength - prefix && reference.at(-suffix - 1) === value.at(-suffix - 1)) suffix++;
  const replacement = value.slice(prefix, value.length - suffix);
  return replacement.length + 32 < value.length ? [prefix, suffix, replacement] : value;
}

function unpackBaseSpan(reference, value) {
  if (!Array.isArray(value)) return value;
  const [prefix, suffix, replacement] = value;
  if (value.length !== 3 || typeof reference !== 'string' ||
      ![prefix, suffix].every(length => Number.isSafeInteger(length) && length >= 0) ||
      prefix + suffix > reference.length || typeof replacement !== 'string' ||
      prefix + suffix + replacement.length > maxStageLength) throw Error('Invalid settlement base span');
  return reference.slice(0, prefix) + replacement + reference.slice(reference.length - suffix);
}

function packCohortStage(stage, format) {
  const packed = packStage(stage, format);
  const reference = packed.before.base[0];
  packed.before.base[2] = packBaseSpan(reference, packed.before.base[2]);
  packed.staged.base[0] = packBaseSpan(reference, packed.staged.base[0]);
  return packed;
}

// A road over untouched terrain can add native edits without rewriting any of
// the settlement's existing rows. Reuse the recorded paving coordinates and
// only write this format when deriving the native primary is byte-exact.
function roadPrimaryBytes(reference, road, nativeRows = false) {
  const base = JSON.parse(reference);
  if (base?.schema !== 1 || !Array.isArray(base.edits) || !Array.isArray(road))
    throw Error('Invalid road terrain snapshot');
  if (nativeRows && base.edits.length + road.length > MAX_TERRAIN_RUN_ROWS)
    throw Error('Derived road terrain exceeds the native edit limit');
  // The base owns the air edit beneath the cobble. Pack 2 owns the cobble.
  const additions = road.map(({ at }) => [...at, BLOCK.AIR]);
  const edits = base.edits.concat(additions);
  edits.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  if (nativeRows && edits.some(([x, y, z], i) => i && x === edits[i - 1][0] &&
      y === edits[i - 1][1] && z === edits[i - 1][2])) throw Error('Derived road overlaps an existing native edit');
  const raw = JSON.stringify({ ...base, edits });
  if (!nativeRows && raw.length > maxStageLength) throw Error('Derived road terrain exceeds its save budget');
  return raw;
}

function unpackStage({ format, ...stage }, cohort = false, derivedRoad = false, includePack3 = false, includeConstructionFence = false) {
  if (!stageFormats.includes(format)) throw Error('Invalid compact stage format');
  if (cohort) {
    const reference = stage.before.base[0];
    stage.before.base[2] = unpackBaseSpan(reference, stage.before.base[2]);
    if (derivedRoad) {
      if (format !== roadStageVersion || stage.staged.base[0] !== false) throw Error('Invalid derived road stage');
      stage.staged.base[0] = roadPrimaryBytes(reference, stage.road);
    } else {
      stage.staged.base[0] = unpackBaseSpan(reference, stage.staged.base[0]);
    }
  }
  const base = expandBase(stage.before.base);
  stage.before.base = base;
  stage.staged.base = expandBase(stage.staged.base, base[0]);
  validateStage(stage, format, cohort, includePack3, includeConstructionFence);
  return stage;
}

// A Pack 2 journal puts raw before checksum, unlike the base journal.
// The short representation is valid only for that precise native envelope.
function roadJournal(primary, seed, raw = primary) {
  if (typeof primary !== 'string') throw Error('Missing road primary');
  const data = JSON.parse(primary);
  if (data.kind !== 'mythwrought-pack2-overlay' || data.version !== 1 || data.seed !== seed)
    throw Error('Invalid road primary');
  return { version: 1, seed, raw, checksum: saveFingerprint(primary) };
}

function terrainRunRecord(stage, format, serialize = stageRecord) {
  const packed = packStage(stage, format);
  for (const image of [packed.before, packed.staged]) {
    for (const slot of [0, 2]) image.base[slot] = packTerrainRuns(image.base[slot]) ?? image.base[slot];
  }
  const record = serialize(terrainRunStageVersion, packed);
  if (record.length <= maxStageLength) return record;
  // A street adds exact AIR rows and leaves all existing terrain edits intact.
  // Avoid storing a second large primary when the native bytes match exactly.
  if (format === roadStageVersion && typeof packed.before.base[0] === 'object' && packed.before.base[0] &&
      roadPrimaryBytes(stage.before.base[0], stage.road, true) === stage.staged.base[0]) {
    packed.staged.base[0] = false;
    const derived = serialize(terrainRunRoadStageVersion, packed);
    if (derived.length <= maxStageLength) return derived;
    packed.staged.base[0] = packTerrainRuns(stage.staged.base[0]);
  }
  const reference = stage.before.base[0];
  if (packed.before.base[0]?.runs) {
    let changed = false;
    for (const [owner, slot] of [['before', 2], ['staged', 0], ['staged', 2]]) {
      const value = packed[owner].base[slot];
      if (!value?.runs) continue;
      const delta = packTerrainDelta(reference, stage[owner].base[slot], value);
      if (delta && JSON.stringify(delta).length < JSON.stringify(value).length) {
        packed[owner].base[slot] = delta;
        changed = true;
      }
    }
    if (changed) {
      const record = serialize(terrainDeltaStageVersion, packed);
      if (record.length <= maxStageLength) return record;
    }
  }
  // A road transaction retains many exact unchanged construction banks.
  // Store each unchanged bank once, preserve every byte on reconstruction.
  if(format===roadStageVersion){
    const sharedBanks=sharedRoadBankKeys.filter(key=>Object.hasOwn(stage.before,key)&&Object.hasOwn(stage.staged,key)&&JSON.stringify(stage.before[key])===JSON.stringify(stage.staged[key]));
    if(sharedBanks.length){
      const compact=packStage(stage,format);
      for(const image of [compact.before,compact.staged])for(const slot of [0,2])image.base[slot]=packTerrainRuns(image.base[slot])??image.base[slot];
      let encoding=terrainRunStageVersion;
      if(compact.before.base[0]?.runs&&roadPrimaryBytes(stage.before.base[0],stage.road,true)===stage.staged.base[0]){compact.staged.base[0]=false;encoding=terrainRunRoadStageVersion;}
      // Pack 2 uses the same byte-exact primary/journal/backup envelope.
      // A road changes a few entries; reuse the unchanged primary spans.
      const pack2Compacted=!sharedBanks.includes('pack2');
      if(pack2Compacted){
        compact.before.pack2=compactBase(stage.before.pack2);
        compact.staged.pack2=compactBase(stage.staged.pack2,stage.before.pack2[0]);
        const prior=compact.before.pack2[0];
        compact.before.pack2[2]=packBaseSpan(prior,compact.before.pack2[2]);
        compact.staged.pack2[0]=packBaseSpan(prior,compact.staged.pack2[0]);
        compact.staged.pack2[2]=packBaseSpan(prior,compact.staged.pack2[2]);
      }
      for(const key of sharedBanks)delete compact.staged[key];
      const encoded=stageRecord(sharedRoadBankStageVersion,{encoding,sharedBanks,pack2Compacted,packed:compact,constructionFence:Object.hasOwn(stage.before,'constructionFence')});
      if(encoded.length<=maxStageLength)return encoded;
      // Keep every in-budget historical record byte-identical. Only a fenced
      // road with two exact Pack 2 journals can use the additional encoding.
      if (pack2Compacted && sharedBanks.includes('constructionFence')) {
        const sides = ['before', 'staged'];
        if (sides.every(key => {
          const [primary, journal] = stage[key].pack2;
          return JSON.stringify(roadJournal(primary, stage.seed)) === journal;
        })) {
          for (const key of sides)
            compact[key].pack2[1] = roadJournal(stage[key].pack2[0], stage.seed, false);
          const sealed = stageRecord(fencedRoadJournalStageVersion, {
            encoding, sharedBanks, pack2Compacted, packed: compact, constructionFence: true,
          });
          if (sealed.length <= maxStageLength) return sealed;
        }
      }
    }
  }
  throw Error('Village stage exceeds its save budget');
}

function unpackTerrainRunStage(stage, version, includeConstructionFence = false) {
  const derivedRoad = version === terrainRunRoadStageVersion;
  const value = stage.before.base[0];
  const compact = value !== null && typeof value === 'object';
  if (!compact && version !== terrainRunStageVersion) throw Error('Missing compact terrain source');
  if (compact) stage.before.base[0] = expandTerrainRuns(value);
  for (const [owner, slot] of [['before', 2], ['staged', 0], ['staged', 2]]) {
    const image = stage[owner];
    const value = image.base[slot];
    if (value !== null && typeof value === 'object')
      image.base[slot] = version === terrainDeltaStageVersion && Object.hasOwn(value, 'delta') ?
        expandTerrainDelta(stage.before.base[0], value) : expandTerrainRuns(value);
  }
  const { format, ...fields } = stage;
  if (!stageFormats.includes(format)) throw Error('Invalid compact terrain stage format');
  if (derivedRoad) {
    if (format !== roadStageVersion || fields.staged.base[0] !== false || typeof stage.before.base[0] !== 'string')
      throw Error('Invalid compact terrain road stage');
    fields.staged.base[0] = roadPrimaryBytes(fields.before.base[0], fields.road, true);
  }
  fields.before.base = expandBase(fields.before.base);
  fields.staged.base = expandBase(fields.staged.base, fields.before.base[0]);
  validateStage(fields, format, true, Object.hasOwn(fields.before, 'pack3'), includeConstructionFence);
  return fields;
}

function stageRecord(version, stage) {
  const raw = JSON.stringify(stage);
  return JSON.stringify({ version, checksum: saveFingerprint(raw), raw });
}

// Serialize observed owner bytes for the caller's existing durable transaction
// owner. The checksum verifies integrity; authority comes from that owner.
export function encodeVillagePlacementStage({ site, seed, generator, plans, before, staged, road, service, extension }) {
  const plots = plans.map(placementIdentity);
  const version = extension !== undefined ? extensionStageVersion : service !== undefined ? serviceStageVersion :
    road !== undefined ? roadStageVersion : stageVersion;
  const stage = { site, seed, generator, plots, before, staged, ...(road === undefined ? {} : { road }),
    ...(service === undefined ? {} : { service }), ...(extension === undefined ? {} : { extension }) };
  const includePack3 = Boolean(before && Object.hasOwn(before, 'pack3'));
  const includeConstructionFence = Boolean(before && Object.hasOwn(before, 'constructionFence'));
  const cohort = plots.length > legacyPlotLimit || includePack3 || includeConstructionFence;
  validateStage(stage, version, cohort, includePack3, includeConstructionFence);
  const repeated = repeatedBuildingType(plots);
  if (repeated) throw Error('Settlement repeats building type: ' + repeated);
  if (includeConstructionFence) {
    const seal = (encoding, packed) => stageRecord(constructionFenceStageVersion, { encoding, packed });
    const compact = seal(cohortStageVersion, packCohortStage(stage, version));
    return compact.length <= maxStageLength ? compact : terrainRunRecord(stage, version, seal);
  }
  if (includePack3) {
    const record = stageRecord(pack3StageVersion, packCohortStage(stage, version));
    if (record.length <= maxStageLength) return record;
    return terrainRunRecord(stage, version);
  }
  if (!cohort) {
    const record = stageRecord(version, stage);
    if (record.length <= maxStageLength) return record;
    const compact = stageRecord(compactStageVersion, packStage(stage, version));
    if (compact.length <= maxStageLength) return compact;
    validateStage(stage, version, true);
  }
  const compact = packCohortStage(stage, version);
  const packed = stageRecord(cohortStageVersion, compact);
  if (packed.length <= maxStageLength) return packed;
  if (version === roadStageVersion && staged.base[0].length <= maxStageLength &&
      roadPrimaryBytes(before.base[0], road) === staged.base[0]) {
    compact.staged.base[0] = false;
    const record = stageRecord(derivedRoadStageVersion, compact);
    if (record.length <= maxStageLength) return record;
  }
  return terrainRunRecord(stage, version);
}

export function openVillagePlacementStageForPlans(record, scope, plans) {
  const result = openVillagePlacementStage(record, scope);
  if (!result.stage) return result;
  const { stage } = result;
  if (stage.road !== undefined || stage.service !== undefined || stage.extension !== undefined ||
      JSON.stringify(stage.plots.map(placementIdentity)) !== JSON.stringify(plans.map(placementIdentity)))
    return { state: 'unmatched-stage' };
  return result;
}

export function matchesVillagePlacementPlans(record, scope, plans) {
  return Boolean(openVillagePlacementStageForPlans(record, scope, plans).stage);
}

function decodeStage(record) {
  try {
    if (typeof record !== 'string' || record.length > maxStageLength) return { state: 'invalid-stage' };
    const { version, checksum, raw } = JSON.parse(record);
    if ((!stageFormats.includes(version) && version !== compactStageVersion && version !== cohortStageVersion &&
        version !== derivedRoadStageVersion && version !== pack3StageVersion && version !== terrainRunStageVersion &&
        version !== terrainRunRoadStageVersion && version !== terrainDeltaStageVersion && version !== constructionFenceStageVersion && version !== sharedRoadBankStageVersion && version !== fencedRoadJournalStageVersion) ||
        typeof raw !== 'string' || saveFingerprint(raw) !== checksum) return { state: 'invalid-stage' };
    const stage = JSON.parse(raw);
    if (version === sharedRoadBankStageVersion || version === fencedRoadJournalStageVersion) {
      const {encoding,sharedBanks,pack2Compacted,packed,constructionFence}=stage;
      if(Object.keys(stage).length!==5||typeof pack2Compacted!=='boolean'||pack2Compacted===sharedBanks?.includes('pack2')||![terrainRunStageVersion,terrainRunRoadStageVersion].includes(encoding)||!Array.isArray(sharedBanks)||!sharedBanks.length||new Set(sharedBanks).size!==sharedBanks.length||sharedBanks.some(k=>!sharedRoadBankKeys.includes(k)||!Object.hasOwn(packed?.before??{},k)||Object.hasOwn(packed?.staged??{},k))||packed?.format!==roadStageVersion||typeof constructionFence!=='boolean'||constructionFence!==Object.hasOwn(packed.before,'constructionFence'))throw Error('Invalid shared road banks');
      const compactJournals = version === fencedRoadJournalStageVersion;
      if (compactJournals && (!pack2Compacted || !constructionFence || !sharedBanks.includes('constructionFence')))
        throw Error('Expected fenced Pack 2 road');
      if(pack2Compacted){
        const prior=packed.before.pack2[0];
        packed.before.pack2[2]=unpackBaseSpan(prior,packed.before.pack2[2]);
        packed.staged.pack2[0]=unpackBaseSpan(prior,packed.staged.pack2[0]);
        packed.staged.pack2[2]=unpackBaseSpan(prior,packed.staged.pack2[2]);
        if (compactJournals) {
          for (const image of [packed.before, packed.staged]) {
            const [primary, marker] = image.pack2;
            const expected = roadJournal(primary, packed.seed, false);
            if (JSON.stringify(marker) !== JSON.stringify(expected)) throw Error('Invalid road journal reference');
            image.pack2[1] = JSON.stringify({ ...expected, raw: primary });
          }
        }
        packed.before.pack2=expandBase(packed.before.pack2);
        packed.staged.pack2=expandBase(packed.staged.pack2,prior);
      }
      for(const k of sharedBanks)packed.staged[k]=structuredClone(packed.before[k]);
      return {state:'verified',stage:unpackTerrainRunStage(packed,encoding,constructionFence)};
    }
    if (version === constructionFenceStageVersion) {
      const { encoding, packed } = stage;
      if (Object.keys(stage).length !== 2 || !packed?.before) throw Error('Invalid construction fence stage');
      if (encoding === cohortStageVersion) return {
        state: 'verified', stage: unpackStage(packed, true, false, Object.hasOwn(packed.before, 'pack3'), true),
      };
      if ([terrainRunStageVersion, terrainRunRoadStageVersion, terrainDeltaStageVersion].includes(encoding))
        return { state: 'verified', stage: unpackTerrainRunStage(packed, encoding, true) };
      throw Error('Invalid construction fence stage encoding');
    }
    if (version === compactStageVersion || version === cohortStageVersion)
      return { state: 'verified', stage: unpackStage(stage, version === cohortStageVersion) };
    if (version === derivedRoadStageVersion) return { state: 'verified', stage: unpackStage(stage, true, true) };
    if (version === pack3StageVersion) return { state: 'verified', stage: unpackStage(stage, true, false, true) };
    if ([terrainRunStageVersion, terrainRunRoadStageVersion, terrainDeltaStageVersion].includes(version))
      return { state: 'verified', stage: unpackTerrainRunStage(stage, version) };
    validateStage(stage, version);
    return { state: 'verified', stage };
  } catch {
    return { state: 'invalid-stage' };
  }
}

export function isDerivedVillageRoadStage(record) {
  return [derivedRoadStageVersion, terrainRunRoadStageVersion].includes(JSON.parse(record).version);
}

export function villagePlacementIncludesPack3(record) {
  const { version } = JSON.parse(record);
  return version === pack3StageVersion || [terrainRunStageVersion, terrainRunRoadStageVersion, terrainDeltaStageVersion,
    constructionFenceStageVersion, sharedRoadBankStageVersion, fencedRoadJournalStageVersion].includes(version) &&
    Object.hasOwn(decodeStage(record).stage?.before ?? {}, 'pack3');
}

export function villagePlacementIncludesConstructionFence(record) {
  const { version } = JSON.parse(record);
  return version === constructionFenceStageVersion ||
    (version === sharedRoadBankStageVersion || version === fencedRoadJournalStageVersion) &&
    Object.hasOwn(decodeStage(record).stage?.before ?? {}, 'constructionFence');
}

export function villagePlacementStageScope(record) {
  const { stage } = decodeStage(record);
  if (!stage) return null;
  return { site: stage.site, seed: stage.seed, generator: stage.generator };
}

export function villagePlacementStageExtension(record) {
  const { stage } = decodeStage(record);
  if (stage?.service) return { kind: 'service', service: stage.service };
  if (stage?.extension) return { kind: 'extension', extension: stage.extension };
  return stage?.road ? { kind: 'road' } : {};
}

export function openVillagePlacementStage(record, expectedScope) {
  const result = decodeStage(record);
  if (!result.stage) return result;
  return expectedScope && hasScope(result.stage, expectedScope) ? result : { state: 'foreign-stage' };
}

export function consecutiveVillageRoadStages(record, pavingRecord, expectedScope) {
  const { stage: placement } = openVillagePlacementStage(record, expectedScope);
  const { stage: paving } = openVillagePlacementStage(pavingRecord, expectedScope);
  return Boolean(placement && placement.road === undefined && placement.service === undefined &&
    placement.extension === undefined && paving?.road && JSON.stringify(placement.staged) === JSON.stringify(paving.before) &&
    JSON.stringify(placement.plots.map(placementIdentity)) === JSON.stringify(paving.plots.map(placementIdentity)));
}

export function inspectVillagePlacementStage(storage, record, expectedScope, { preparing = false } = {}) {
  const result = openVillagePlacementStage(record, expectedScope);
  if (!result.stage) return result;
  const { seed, before, staged, plots } = result.stage;
  // Original historical witnesses can still be read and reconciled.
  const repeated = preparing ? repeatedBuildingType(plots) : null;
  if (repeated) return { state: 'duplicate-building-type', type: repeated };
  try {
    const includePack3 = Object.hasOwn(staged, 'pack3');
    const includeConstructionFence = Object.hasOwn(staged, 'constructionFence');
    const status = classifyVillagePlacementRecovery(before, staged,
      readVillagePlacementSave(storage, seed, { includePack3, includeConstructionFence }));
    if (!includePack3 && isVillagePavingStage(result.stage) && ['prior', 'partial', 'journal-recoverable'].includes(status.state) &&
        !bindVillagePack3Save(storage, seed, [null, null]).matches(storage))
      return { state: 'unknown-bytes', ownerStates: { ...status.ownerStates, pack3: 'unknown' } };
    return status;
  } catch {
    return { state: 'owner-unavailable' };
  }
}

export function repairVillagePlacementStage(storage, record, expectedScope, hasWriteAuthority,
  { resumePartial = false, authoredTerrain } = {}) {
  const result = openVillagePlacementStage(record, expectedScope);
  if (!result.stage) return { ok: false, state: result.state };
  const { seed, generator, before, staged } = result.stage;
  return repairVillagePlacementSave(storage, { seed, generator, before, staged, hasWriteAuthority, resumePartial,
    authoredTerrain,
    paving: isVillagePavingStage(result.stage) });
}


