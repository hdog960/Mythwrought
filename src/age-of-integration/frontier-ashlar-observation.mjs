import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { mountedArchipelagoStructure, observeMountedHalflightBrushFace } from '../veilreach-expansion/frontier-archipelago-structures.mjs';
import { FRONTIER_FAUNA_SEED } from '../veilreach-expansion/frontier-archipelago-catalog.mjs';
import { worldGeneratorForStructure } from '../veilreach-expansion/frontier-structure-catalog.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { frontierAshlarBrush, privateCivilizationActor } from './private-inventory-ports.mjs';

export const frontierBrushObservationGeneration = 'adventure:frontier-ashlar-brush';
const kind = 'frontier-inscription-brushed';
const claim = 'halflight-cairns:ashlar-brush';
const actorId = 'player:veilreach';
const gatherGeneration = 'frontier-survival-v1';
const sourceVersion = 'celestial-frontier-structure-halflight-cairns-v1';
const supportsProfile = worldGeneratorForStructure('halflight-cairns');
const text = JSON.stringify;

export async function openFrontierBrushObservation({
  indexedDB, world, isCurrent, readPlayer, resident, readSight, readInscription, readAshlarBrush, landmarkGeneration,
}) {
  const base = world.base ?? world, profileId = base.generationProfile?.generator;
  if (base.seed !== FRONTIER_FAUNA_SEED || profileId !== supportsProfile ||
      base.upperSourceProfile?.sourceVersion !== sourceVersion) return null;
  const structure = mountedArchipelagoStructure(world)?.structure;
  if (structure?.id !== 'halflight-cairns') return null;

  const scope = { worldId: 'world:' + base.seed, profileId, generation: frontierBrushObservationGeneration };
  const context = { ...scope, actorId, sourceVersion };
  const readWorldRevision = createMobSourceRevision(world);
  let proof = null, pending = null;

  function exactProof(value) {
    const inscription = readInscription();
    const { gatheringRevision, craftRevision, craftClaim, worldRevision, face } = value ?? {};
    if (inscription?.kind !== 'frontier-structure-observed' || inscription.source !== structure.id ||
        !Number.isSafeInteger(inscription.revision) || inscription.revision < 1 ||
        ![gatheringRevision, craftRevision, worldRevision].every(Number.isSafeInteger) ||
        worldRevision < 0 || craftRevision < 1 || gatheringRevision < craftRevision ||
        typeof craftClaim !== 'string' || !/^craft:[A-Za-z0-9:._/-]{1,122}$/.test(craftClaim) ||
        !Array.isArray(face) || face.length !== 3 || !face.every(Number.isSafeInteger) ||
        face.reduce((distance, coordinate, axis) => distance + Math.abs(coordinate - structure.signature[axis]), 0) !== 1) return null;
    return { kind, context, tool: frontierAshlarBrush.id, point: structure.point, signature: structure.signature,
      inscription: { generation: landmarkGeneration, ...inscription }, gatheringRevision, craftRevision, craftClaim,
      worldRevision, face: [...face] };
  }
  function observe() {
    if (!isCurrent() || !readInscription()) return null;
    const equipped = readAshlarBrush?.(), gatheringScope = equipped?.scope;
    if (gatheringScope?.worldId !== scope.worldId || gatheringScope.profileId !== scope.profileId ||
        gatheringScope.generation !== gatherGeneration || gatheringScope.actorId !== privateCivilizationActor) return null;
    const face = observeMountedHalflightBrushFace(world, readPlayer(), resident, readSight?.());
    return face ? exactProof({ gatheringRevision: equipped.revision, craftRevision: equipped.craft?.revision,
      craftClaim: equipped.craft?.claim, worldRevision: readWorldRevision(), face }) : null;
  }
  function requestFor(value) {
    return { actorId, source: kind, sourceRevision: sourceVersion, attemptId: claim, expectedRevision: 0, evidence: text(value) };
  }
  const matches = (request, expected) => Object.keys(expected).every(key => expected[key] === request?.[key]);
  const atEffect = request => {
    const observed = pending && observe();
    return Boolean(observed && matches(request, pending) && matches(request, requestFor(observed)));
  };

  const store = await openGameplayTransactions({
    indexedDB, scope, initialState: 'null', canInitialize: () => Boolean(pending && atEffect(pending)),
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent(), writable: isCurrent() }),
    validateState: raw => raw === 'null' || text(exactProof(JSON.parse(raw))) === raw,
    commitGuard: (_prior, _next, request) => atEffect(request),
    plan: (request, raw) => raw === 'null' && atEffect(request) ?
      { claim, state: request.evidence, outcome: request.evidence } : null,
  });

  async function refresh() {
    const snapshot = await store.snapshot();
    if (!snapshot.ok) return snapshot.reason === 'missing-profile';
    const { state, receipts } = JSON.parse(snapshot.raw);
    if (state === 'null') return receipts.length === 0;
    const next = JSON.parse(state), [receipt] = receipts;
    if (receipts.length !== 1 || receipt.claim !== claim || receipt.outcome !== state ||
        !matches(receipt.request, requestFor(next))) return false;
    proof = Object.freeze({ revision: receipt.revision, claim, outcome: state });
    return true;
  }
  try {
    if (!await refresh()) throw Error('The Halflight inscription Brush record could not be recovered');
  } catch (error) {
    store.close();
    throw error;
  }

  return Object.freeze({
    available: () => !pending && !proof && Boolean(observe()),
    record: () => {
      if (pending || proof) return null;
      const observed = observe();
      if (!observed) return null;
      const request = requestFor(observed);
      pending = request;
      return (async () => {
        const before = await store.read();
        if (!before.ok) {
          if (before.reason !== 'missing-profile') return false;
          const initialization = await store.initialize();
          if (!initialization.ok && initialization.reason !== 'already-initialized') return false;
        }
        const committed = await store.commit(request).catch(() => store.recover(request));
        return await refresh() && committed.ok && proof?.outcome === request.evidence;
      })().finally(() => { pending = null; });
    },
    read: () => isCurrent() ? proof : null,
    dispose: store.close,
  });
}
