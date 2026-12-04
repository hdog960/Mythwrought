import { isWorldAscensionGenerator } from '../environment-ground.mjs';
import { BIOME_PROFILE_SUFFIX, readFourRegionProfile } from '../manual-biomes/profile-storage.mjs';
import { saveFingerprint } from '../persistence.mjs';
import { worldSlotKey } from '../seeds.mjs';
import { classifyVillagePlacementRecovery } from './placement-recovery.mjs';
import { readVillagePlacementSave, repairVillagePlacementSave } from './placement-save-repair.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';

const stageVersion = 1;
const roadStageVersion = 2;
const serviceStageVersion = 3;
const extensionStageVersion = 4;
const compactStageVersion = 5;
const stageFormats = [stageVersion, roadStageVersion, serviceStageVersion, extensionStageVersion];
const maxStageLength = 2 * 1024 * 1024;
const fields = ['site', 'seed', 'generator', 'plots', 'before', 'staged'];
const placementIdentity = ({ canonicalId, sourceVersion, origin, turns }) => ({ canonicalId, sourceVersion, origin, turns });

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

function hasScope(stage, scope) {
  return stage.site === scope.site && stage.seed === scope.seed && stage.generator === scope.generator;
}

function validateStage(stage, version) {
  const { site, seed, generator, plots, before, staged } = stage;
  const expectedFields = version === roadStageVersion ? [...fields, 'road'] :
    version === serviceStageVersion ? [...fields, 'service'] : version === extensionStageVersion ? [...fields, 'extension'] : fields;
  if (Object.keys(stage).length !== expectedFields.length || expectedFields.some(field => !Object.hasOwn(stage, field)) ||
      !Number.isInteger(seed) || seed !== (seed | 0) || !isWorldAscensionGenerator(generator) ||
      typeof site !== 'string' || !/^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(site) ||
      !site.startsWith('civ:surface-v1:' + seed + ':') ||
      !Array.isArray(plots) || plots.length < 1 || plots.length > 8)
    throw Error('Invalid village stage scope');
  const ids = new Set();
  for (const { canonicalId, sourceVersion, origin, turns } of plots) {
    if (typeof canonicalId !== 'string' || !/^[a-z0-9:-]{1,128}$/.test(canonicalId) || ids.has(canonicalId) ||
        typeof sourceVersion !== 'string' || !/^[a-f0-9]{64}$/.test(sourceVersion) ||
        !Array.isArray(origin) || origin.length !== 3 || !origin.every(Number.isSafeInteger) ||
        ![0, 1, 2, 3].includes(turns)) throw Error('Invalid staged building identity');
    ids.add(canonicalId);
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
  if (classifyVillagePlacementRecovery(before, staged, staged).state !== 'staged')
    throw Error('Invalid staged village owner bytes');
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

function unpackStage({ format, ...stage }) {
  if (!stageFormats.includes(format)) throw Error('Invalid compact stage format');
  const base = expandBase(stage.before.base);
  stage.before.base = base;
  stage.staged.base = expandBase(stage.staged.base, base[0]);
  validateStage(stage, format);
  return stage;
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
  validateStage(stage, version);
  const record = stageRecord(version, stage);
  if (record.length <= maxStageLength) return record;
  const compact = stageRecord(compactStageVersion, packStage(stage, version));
  if (compact.length > maxStageLength) throw Error('Village stage exceeds its save budget');
  return compact;
}

export function matchesVillagePlacementPlans(record, scope, plans) {
  const { stage } = openVillagePlacementStage(record, scope);
  return Boolean(stage) && stage.road === undefined && stage.service === undefined && stage.extension === undefined &&
    JSON.stringify(stage.plots.map(placementIdentity)) === JSON.stringify(plans.map(placementIdentity));
}

function decodeStage(record) {
  try {
    if (typeof record !== 'string' || record.length > maxStageLength) return { state: 'invalid-stage' };
    const { version, checksum, raw } = JSON.parse(record);
    if ((!stageFormats.includes(version) && version !== compactStageVersion) ||
        typeof raw !== 'string' || saveFingerprint(raw) !== checksum) return { state: 'invalid-stage' };
    const stage = JSON.parse(raw);
    if (version === compactStageVersion) return { state: 'verified', stage: unpackStage(stage) };
    validateStage(stage, version);
    return { state: 'verified', stage };
  } catch {
    return { state: 'invalid-stage' };
  }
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

export function inspectVillagePlacementStage(storage, record, expectedScope) {
  const result = openVillagePlacementStage(record, expectedScope);
  if (!result.stage) return result;
  const { seed, before, staged } = result.stage;
  try {
    return classifyVillagePlacementRecovery(before, staged, readVillagePlacementSave(storage, seed));
  } catch {
    return { state: 'owner-unavailable' };
  }
}

export function repairVillagePlacementStage(storage, record, expectedScope, hasWriteAuthority, { resumePartial = false } = {}) {
  const result = openVillagePlacementStage(record, expectedScope);
  if (!result.stage) return { ok: false, state: result.state };
  const { seed, before, staged } = result.stage;
  return repairVillagePlacementSave(storage, { seed, before, staged, hasWriteAuthority, resumePartial });
}
