import { createHash } from 'node:crypto';

const digest = /^[0-9a-f]{64}$/;
const classes = ['village', 'town', 'city'];
const biomeNames = ['temperate', 'desert', 'snow', 'enchanted-forest', 'mountain'];
const prefabChecks = ['structure', 'collision', 'entrance', 'foundationContract', 'renderBudget', 'visual', 'authoredRole'];
const physicalChecks = ['bearing', 'road'];
const installedChecks = ['gameplay', 'settingsSave', 'offlineRecovery'];
const settlementChecks = ['composition', 'residents', 'connectedRoads', 'discovery', 'settingsSave', 'offlineRecovery'];
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const hasDigests = (object, keys) => keys.every(key => digest.test(object?.[key] ?? ''));
const opened = new WeakSet();
const reviewedCrossBuild = new WeakMap();
const sourceBoundBarracksSites = new WeakSet();
const barracksSubject = s => s?.canonicalId==='r3:barracks:temperate:small:1' &&
  s.sourceVersion==='678c25a5478f09d3cc9aca928446dd7abfc16c994febaf94dcf2f0b17c031813' && s.role==='barracks-guard';

function buildingSubject(subject) {
  return typeof subject?.canonicalId === 'string' && subject.canonicalId.length > 0 &&
    typeof subject.role === 'string' && subject.role.length > 0 &&
    hasDigests(subject, ['sourceVersion', 'placementContractSha256', 'prefabDependenciesSha256']);
}

function generatedSite(scope) {
  const match = /^civ:surface-v1:(-?\d+):(-?\d+):(-?\d+)$/.exec(scope?.site ?? '');
  return match && Number(match[1]) === scope.seed && (scope.seed | 0) === scope.seed &&
    scope.site === 'civ:surface-v1:' + match.slice(1).map(Number).join(':') &&
    /^mythwrought-world-ascension-v[1-9]\d*$/.test(scope.generator ?? '') &&
    classes.includes(scope.classification) && biomeNames.includes(scope.biome) &&
    hasDigests(scope, ['baselineSha256', 'runtimeDependenciesSha256']);
}

// A Prestige site is a direct placement by the detached Prestige receiver of the exact original. It carries the
// receiver's typed plan and before-image digests and must always include its own installed play, Save and recovery.
const prestigeSite = scope => scope.placementAuthority === 'prestige' && scope.servicePath === 'ordinary' &&
  hasDigests(scope, ['prestigePlanSha256', 'prestigeBeforeSha256']);

function sitePlacement(scope) {
  const cohortKeys=['cohortOwnerPairSha256','cohortNativeSha256','cohortReportSha256'];
  if(cohortKeys.some(key=>Object.hasOwn(scope,key))&&(!hasDigests(scope,cohortKeys)||scope.placementAuthority!=='ordinary'||scope.servicePath!=='ordinary'||scope.classification!=='village'))return false;
  if (scope.placementAuthority === 'prestige' && !prestigeSite(scope)) return false;
  if (scope.placementAuthority !== 'prestige' && (scope.prestigePlanSha256 !== undefined || scope.prestigeBeforeSha256 !== undefined))
    return false;
  return ['ordinary', 'reviewed-site', 'prestige', 'source-bound-native'].includes(scope.placementAuthority) &&
    ['ordinary', 'reviewed-site', 'unverified'].includes(scope.servicePath) &&
    Array.isArray(scope.origin) && scope.origin.length === 3 && scope.origin.every(Number.isSafeInteger) &&
    [0, 1, 2, 3].includes(scope.turns) && hasDigests(scope, ['placementSha256', 'pavingSha256']);
}

function requirements(receipt) {
  switch (receipt.kind) {
    case 'prefab':
      if (!buildingSubject(receipt.subject) || receipt.scope !== undefined) break;
      return { required: prefabChecks, optional: [] };
    case 'site':
      if (!buildingSubject(receipt.subject) || !generatedSite(receipt.scope) || !sitePlacement(receipt.scope)) break;
      if(receipt.scope.cohortOwnerPairSha256!==undefined){
        const {canonicalId,sourceVersion,role,placementContractSha256}=receipt.subject;
        const exactShop = receipt.scope.biome==='mountain' && receipt.scope.turns===0 && (
          (role==='baker' && canonicalId==='r2:bakery:mountain:medium:03' &&
           sourceVersion==='42b79ffbb7fe34fc044166b6c85ddbc85f3e940eac0ff65f19b791aa8542a83d' &&
           placementContractSha256==='afe4daca0fd772bcd9f8936e44eb9e30ed11e0807b4449171f19fbdf55b217ee') ||
          (role==='butcher' && canonicalId==='r2:butcher:mountain:small:04' &&
           sourceVersion==='1553568269ce3bb6e3f5233a023021a86232d235593eb0de07a5cd1391c841f0' &&
           placementContractSha256==='5f19cf64dc3b96400194bc254cdef720d09b4fa7af5c7735596785a26d163308'));
        const s=receipt.scope;
        const forest=s.biome==='enchanted-forest' && s.site==='civ:surface-v1:1165802:-2:-3' &&
          s.seed===1165802 && s.generator==='mythwrought-world-ascension-v120' && s.turns===0 && (
          (role==='blacksmith' && canonicalId==='r3:blacksmith:enchanted-forest:small:3' &&
           sourceVersion==='394d5b9bf7bea43173c4e07e88ef9bd8663573c6b6bd03a1ea6a417ae6eb570d' &&
           placementContractSha256==='d018f1d104319b9875c0098609ab6610847312309bb29398bfe75a584f561136' &&
           s.origin.join()==='-1240,10,-1899') ||
          (role==='butcher' && canonicalId==='r2:butcher:enchanted-forest:medium:02' &&
           sourceVersion==='6d1301d12ef2dcc6c43ae32664ba650f5447155ad08f18ce6fdcb352fedb4077' &&
           placementContractSha256==='b8ebf46ba2b2cba52eff10f168cc9785189f562c243ea557c6d018f95be8cef1' &&
           s.origin.join()==='-1094,7,-1855'));
        if(forest && receipt.evidence?.gameplay?.artifactSha256===s.cohortReportSha256)break;
        if(!exactShop && !forest && !['carpenter','mining-workshop'].includes(role))break;
        return { required: [...physicalChecks,...installedChecks], optional: [] };
      }
      if(receipt.scope.placementAuthority==='source-bound-native' &&
        (!barracksSubject(receipt.subject)||receipt.scope.classification!=='village'||receipt.scope.biome!=='temperate'||
          receipt.scope.turns!==0||receipt.scope.servicePath!=='ordinary'))break;
      return (prestigeSite(receipt.scope)||receipt.scope.placementAuthority==='source-bound-native') ? { required: [...physicalChecks, ...installedChecks], optional: [] } :
        { required: physicalChecks, optional: installedChecks };
    case 'settlement':
      if (!generatedSite(receipt.scope) || receipt.subject !== undefined ||
          !Array.isArray(receipt.includedSiteReceiptSha256) || receipt.includedSiteReceiptSha256.length === 0 ||
          !receipt.includedSiteReceiptSha256.every(value => digest.test(value)) ||
          new Set(receipt.includedSiteReceiptSha256).size !== receipt.includedSiteReceiptSha256.length) break;
      return { required: settlementChecks, optional: [] };
  }
  throw Error('Invalid qualification receipt scope');
}

function freeze(value) {
  for (const child of Object.values(value)) if (child && typeof child === 'object') freeze(child);
  return Object.freeze(value);
}

/** Open an exact receipt pinned by the reviewing owner, never by the candidate being evaluated. */
export async function openProductionQualificationReceipt({ bytes, expectedSha256, readArtifact, verifyAssertion, barracksNativeEntry }) {
  if (!digest.test(expectedSha256 ?? '') || sha256(bytes) !== expectedSha256)
    throw Error('Qualification receipt differs from its owner pin');
  const receipt = JSON.parse(bytes);
  if (receipt?.schema !== 'mythwrought.production-qualification-receipt.v1') throw Error('Unknown qualification receipt');
  const { required, optional } = requirements(receipt);
  const evidence = receipt.evidence;
  if (!evidence || required.some(check => !Object.hasOwn(evidence, check)) ||
      Object.keys(evidence).some(check => !required.includes(check) && !optional.includes(check)))
    throw Error('Claim evidence is missing or outside its receipt scope');
  if (receipt.kind === 'site' && installedChecks.some(check => Object.hasOwn(evidence, check)) &&
      (receipt.scope.servicePath === 'unverified' || !installedChecks.every(check => Object.hasOwn(evidence, check))))
    throw Error('Installed site evidence requires gameplay, normal Save and independent offline recovery');
  if (typeof verifyAssertion !== 'function') throw Error('Qualification receipt requires a scoped assertion verifier');
  const artifacts = new Map();
  for (const [check, reference] of Object.entries(evidence)) {
    if (!hasDigests(reference, ['artifactSha256']) || reference.assertion !== check)
      throw Error('Claim requires its own explicit evidence assertion: ' + check);
    if (!artifacts.has(reference.artifactSha256)) {
      const artifact = await readArtifact(reference.artifactSha256);
      const artifactBytes = artifact == null ? null : Buffer.from(artifact);
      if (!artifactBytes || sha256(artifactBytes) !== reference.artifactSha256)
        throw Error('Qualification artifact differs from the reviewed pin');
      artifacts.set(reference.artifactSha256, artifactBytes);
    }
  }
  const verified = freeze({ ...receipt, sha256: expectedSha256 });
  for (const [check, reference] of Object.entries(evidence)) {
    if (await verifyAssertion({ check, reference, receipt: verified,
      bytes: artifacts.get(reference.artifactSha256) }) !== true)
      throw Error('Reviewed artifact did not establish the scoped assertion: ' + check);
  }
  if(verified.kind==='site'&&verified.scope.placementAuthority==='source-bound-native'){
    const {assertReviewedBarracksNativeSite}=await import('./reviewed-barracks-candidate-qa.mjs');
    assertReviewedBarracksNativeSite({entry:barracksNativeEntry,receipt:verified,readArtifact});
    sourceBoundBarracksSites.add(verified);
  }
  opened.add(verified);
  return verified;
}

function sameSubject(a, b) {
  return ['canonicalId', 'sourceVersion', 'role', 'placementContractSha256', 'prefabDependenciesSha256']
    .every(field => a?.[field] === b?.[field]);
}

function sameSitePlacement(a, b) {
  return ['site', 'seed', 'generator', 'classification', 'biome', 'turns', 'baselineSha256', 'runtimeDependenciesSha256',
    'placementSha256', 'pavingSha256', 'placementAuthority', 'servicePath', 'prestigePlanSha256', 'prestigeBeforeSha256']
    .every(field => a[field] === b?.[field]) &&
    a.origin.every((value, axis) => value === b?.origin?.[axis]);
}

const singleSitePolicies = new WeakSet();
const singleSiteSchema = 'mythwrought.alpha-single-site-policy.v1';
const flags = ['ordinaryTerrain', 'standardFooting', 'standardAccess', 'noSpecialSupport', 'noNovelRole', 'productionFaithful',
  'singleStandardEntrance', 'groundedRoadDoorInteriorBothWays', 'noNovelOrCustomDoorBehavior'];
const capabilities = ['work', 'commerce', 'crops', 'tickets', 'verticalAbi'];
const exactKeys = (obj, keys) => obj && Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj, k));
const fullInstalledSite = site => site?.kind === 'site' && site.scope.servicePath === 'ordinary' &&
  (site.scope.placementAuthority === 'ordinary' || prestigeSite(site.scope)) &&
  [...physicalChecks, ...installedChecks].every(check => Object.hasOwn(site.evidence, check));

function singleSiteCategory(category, subject) {
  switch (category) {
    case 'standard-small-home': return /^r1:house:[a-z-]+:small:\d+$/.test(subject.canonicalId) ? 'house' : null;
    case 'passive-public-access': {
      const match = /^(?:r1:(greenhouse)|r2:(theater)):[a-z-]+:(?:small|medium):\d+$/.exec(subject.canonicalId);
      return match?.[1] ?? match?.[2] ?? null;
    }
    default: return null;
  }
}

/** An independent owner pin and their scoped source/placement reviewer, not
 * candidate metadata or a caller's simple-role flag, enable the Alpha opt-in.
 * No eligibility, runtime placement checks or required proof may be skipped. */
export async function openAlphaSingleSiteIntakePolicy({ bytes, expectedSha256, prefab, site, readArtifact, verifyCompatibility }) {
  if (!digest.test(expectedSha256 ?? '') || sha256(bytes) !== expectedSha256)
    throw Error('Alpha single-site policy differs from its owner pin');
  const policy = JSON.parse(bytes);
  if (!exactKeys(policy, ['schema', 'subject', 'category', 'siteScope', 'prefabReceiptSha256',
    'siteReceiptSha256', 'compatibilitySha256']) || policy.schema !== singleSiteSchema ||
    !buildingSubject(policy.subject) || !opened.has(prefab) || prefab.kind !== 'prefab' ||
    !opened.has(site) || !fullInstalledSite(site) || !sameSubject(policy.subject, prefab.subject) ||
    !sameSubject(policy.subject, site.subject) || !sameSitePlacement(site.scope, policy.siteScope) ||
    policy.prefabReceiptSha256 !== prefab.sha256 || policy.siteReceiptSha256 !== site.sha256 ||
    !hasDigests(policy, ['compatibilitySha256']) || typeof readArtifact !== 'function' ||
    typeof verifyCompatibility !== 'function')
    throw Error('Invalid exact Alpha single-site policy');
  const category = singleSiteCategory(policy.category, policy.subject);
  if (!category) throw Error('Original category is not eligible for an Alpha single-site policy');
  const load = async pin => {
    const data = await readArtifact(pin);
    if (data == null || sha256(data) !== pin) throw Error('Alpha single-site compatibility artifact differs from its pin');
    return Buffer.from(data);
  };
  const [compatibilityBytes, sourceBytes] = await Promise.all([load(policy.compatibilitySha256), load(policy.subject.sourceVersion)]);
  const source = JSON.parse(sourceBytes), compatibility = JSON.parse(compatibilityBytes);
  if (source.id !== policy.subject.canonicalId || source.category !== category || source.biome !== site.scope.biome ||
    !exactKeys(compatibility, ['schema', 'siteReceiptSha256', 'prefabReceiptSha256', 'flags', 'capabilities', 'evidencePins']) ||
    compatibility.schema !== 'mythwrought.alpha-single-site-compatibility.v1' ||
    compatibility.prefabReceiptSha256 !== prefab.sha256 || compatibility.siteReceiptSha256 !== site.sha256 ||
    !exactKeys(compatibility.flags, flags) || !flags.every(flag => compatibility.flags[flag] === true) ||
    !exactKeys(compatibility.capabilities, capabilities) ||
    !capabilities.every(name => compatibility.capabilities[name] === 'absent'))
    throw Error('Unproven Alpha single-site compatibility');
  const proofChecks = ['authoredRole', ...physicalChecks, ...installedChecks];
  if (!exactKeys(compatibility.evidencePins, proofChecks) || proofChecks.some(check =>
    compatibility.evidencePins[check] !== (check === 'authoredRole' ? prefab : site).evidence[check].artifactSha256))
    throw Error('Alpha single-site compatibility cites different evidence');
  const scoped = freeze({ ...policy, sha256: expectedSha256 });
  if (await verifyCompatibility({ policy: scoped, compatibility: freeze(compatibility), compatibilityBytes,
    source: freeze(source), sourceBytes, prefab, site }) !== true)
    throw Error('Owner did not verify exact Alpha single-site compatibility');
  singleSitePolicies.add(scoped);
  return scoped;
}

/** Exact owner-reviewed cross-build equivalence; no receipt is reissued or re-pinned. */
export async function openReviewedBoulderfallCrossBuild({entry,oldSite,newSite,prefab,builder,readArtifact}){
 if(!opened.has(oldSite)||!opened.has(newSite)||!opened.has(prefab)||!fullInstalledSite(oldSite)||!fullInstalledSite(newSite)||prefab.kind!=='prefab')throw Error('Expected opened independent installed receipts');
 const {verifyReviewedBoulderfallBridge}=await import('./reviewed-boulderfall-cross-build.mjs');
 const result=await verifyReviewedBoulderfallBridge({entry,oldSite,newSite,prefab,builder,readArtifact});
 reviewedCrossBuild.set(result,{oldSite,newSite,prefab,subject:freeze({...entry,placementContractSha256:sha256(JSON.stringify(entry.placement))})});
 return result;
}

/** A building intake cannot use a settlement receipt or a reviewed-site extension as ordinary proof. Typed Prestige
 * sites count as independent placements only with their own complete installed evidence. */
export function assessOriginalProductionIntake({ entry, existing, prefab, sites = [], expectedScopes = [], alphaSingleSitePolicy, reviewedBoulderfallCrossBuild }) {
  if (!Array.isArray(entry.classes) || entry.classes.length === 0 ||
      entry.classes.some(classification => !classes.includes(classification)) ||
      new Set(entry.classes).size !== entry.classes.length || !biomeNames.includes(entry.biome))
    throw Error('Expected exact reviewed settlement classes and biome');
  const placementContractSha256 = sha256(JSON.stringify(entry.placement ?? null));
  const subject = { ...entry, placementContractSha256 };
  if (existing) {
    if (existing.canonicalId !== entry.canonicalId || existing.sourceVersion !== entry.sourceVersion)
      throw Error('An existing admission cannot be replaced');
    if (!entry.classes.every(classification => existing.settlements.includes(classification)))
      throw Error('Scope expansion needs a separate owner decision');
    return { state: 'existing', newlyAdmitted: 0 };
  }
  if (!opened.has(prefab) || prefab.kind !== 'prefab' || !sameSubject(prefab.subject, subject))
    return { state: 'needs-prefab-receipt' };
  const bridge=reviewedCrossBuild.get(reviewedBoulderfallCrossBuild);
  if(reviewedBoulderfallCrossBuild!==undefined&&(!bridge||bridge.prefab!==prefab||!sameSubject(bridge.subject,subject)||sites.length!==2||!sites.includes(bridge.oldSite)||!sites.includes(bridge.newSite)||!sameSubject(bridge.newSite.subject,subject)))throw Error('Unverified old/current Boulderfall compatibility');
  if (sites.some(site => !opened.has(site) || site.kind !== 'site' || !(sameSubject(site.subject, subject)||bridge?.oldSite===site) ||
    site.scope.biome !== entry.biome || !entry.classes.includes(site.scope.classification) ||
    !expectedScopes.some(expected => sameSitePlacement(site.scope, expected))))
    throw Error('Site evidence differs from the reviewed original or requested class');

  const placement = sites.filter(site => site.scope.placementAuthority === 'ordinary' || prestigeSite(site.scope) ||
    barracksSubject(subject)&&sourceBoundBarracksSites.has(site));
  const installed = placement.filter(site => site.scope.servicePath === 'ordinary' &&
    installedChecks.every(check => Object.hasOwn(site.evidence, check)));
  let singleSiteClass, singleSiteWitness;
  if (alphaSingleSitePolicy !== undefined) {
    singleSiteWitness = installed.find(site => site.sha256 === alphaSingleSitePolicy?.siteReceiptSha256 &&
      sameSitePlacement(site.scope, alphaSingleSitePolicy?.siteScope));
    if (!Array.isArray(entry.placement?.entrances) || entry.placement.entrances.length !== 1 ||
      entry.placement.entrances[0]?.road !== true || !singleSitePolicies.has(alphaSingleSitePolicy) || !sameSubject(alphaSingleSitePolicy.subject, subject) ||
      alphaSingleSitePolicy.prefabReceiptSha256 !== prefab.sha256 ||
      !singleSiteWitness)
      throw Error('Alpha single-site policy does not match this exact reviewed intake');
    singleSiteClass = alphaSingleSitePolicy.siteScope.classification;
  }
  const missing = entry.classes.flatMap(classification => {
    const count = new Set(placement.filter(site => site.scope.classification === classification)
      .map(site => site.scope.site)).size;
    return [
      ...(count < (classification === singleSiteClass ? 1 : 2) ? [{ classification, check: 'independent-ordinary-placement', count }] : []),
      ...(!installed.some(site => site.scope.classification === classification) ?
        [{ classification, check: 'ordinary-installed-gameplay-save-cold' }] : []),
    ];
  });
  if (missing.length) return { state: 'needs-site-evidence', missing };
  const reference = (receipt, gate) => 'sha256:' + receipt.evidence[gate].artifactSha256 + '#' + entry.canonicalId;
  return {
    state: 'ready-for-owner-write',
    siteReceiptSha256: placement.map(site => site.sha256),
    prefabReceiptSha256: prefab.sha256,
    ...(bridge && { reviewedCrossBuildSha256: sha256(JSON.stringify(reviewedBoulderfallCrossBuild)) }),
    ...(singleSiteClass && { alphaSingleSitePolicySha256: alphaSingleSitePolicy.sha256 }),
    writerEvidence: {
      native: reference(prefab, 'structure'),
      originalVisual: reference(prefab, 'visual'),
      functional: reference(singleSiteWitness ?? installed[0], 'gameplay'),
      placementReceipt: 'sha256:' + (singleSiteWitness ?? placement[0]).sha256 + '#' + entry.canonicalId,
    },
  };
}

/** A settlement claim is counted only against the exact site receipts it names. */
export function verifyCompleteSettlementReceipt(settlement, sites, expectedScope) {
  if (!opened.has(settlement) || settlement.kind !== 'settlement') return false;
  const { scope } = settlement;
  const scopeFields = ['site', 'seed', 'generator', 'classification', 'biome', 'baselineSha256', 'runtimeDependenciesSha256'];
  const matches = subject => scopeFields.every(field => subject?.[field] === scope[field]);
  if (!matches(expectedScope)) return false;
  const exact = sites.filter(site => opened.has(site) && site.kind === 'site' &&
    matches(site.scope) && site.scope.placementAuthority === 'ordinary');
  return settlement.includedSiteReceiptSha256.every(sha => exact.some(site => site.sha256 === sha));
}
