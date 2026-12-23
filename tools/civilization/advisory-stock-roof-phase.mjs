import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { supportsStockPack3RoofInstancing } from '../../src/builder-assets/pack3-live.mjs';
import { meshPack3PhysicalAsset, Pack3ChunkBudgetExceeded } from '../../src/builder-assets/pack3-runtime.mjs';
import { Pack3UncertifiedRotation } from '../../src/builder-assets/pack3.mjs';
import { housePositions, validateHearthRoofBudget } from '../../src/civilization/hearth-materializer.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { nativeHearthOverlay } from './native-hearth-overlay.mjs';
import { measureNorthRoofCost } from './north-roof-budget.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { qualifyHearthBatch } from './qualify-residential-building-family.mjs';

export const stockRoofPhaseAdvisorySchema = 'mythwrought.detached-stock-roof-phase-advisory.v1';
const maxScreens = 24, maxReceiving = 4;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const validPhase = value => Array.isArray(value) && value.length === 3 &&
  value.every(Number.isSafeInteger) && value[0] >= 0 && value[0] < CHUNK_SIZE && value[1] >= 4 && value[1] <= 22 &&
  value[2] >= 0 && value[2] < CHUNK_SIZE;

/** Reusable isolated qualification diagnostic, not a source admission or a procedural placement verifier. */
export async function assessDetachedStockRoofPhase({ builder, canonicalId, generator, preferredPhase, onlyPreferred = false,
  allowCompactPack1 = false }) {
  assert.ok(typeof canonicalId === 'string' && canonicalId.startsWith('r1:house:'));
  assert.ok(!preferredPhase || validPhase(preferredPhase), 'Expected a bounded original roof phase');
  assert.ok(!onlyPreferred || preferredPhase, 'One-phase control requires an exact phase');
  const base = { schema: stockRoofPhaseAdvisorySchema, generator, canonicalId, scope: 'detached-native-receiving-only',
    ordinarySiteVerified: false, transferableSiteApproval: false, maxScreens, maxReceiving };
  if (!supportsStockPack3RoofInstancing({ base: { generationProfile: { generator } } }))
    return { ...base, state: 'stock-instancing-ineligible', attempts: [] };
  const pinned = await openPinnedBuilderSources(builder);
  const original = pinned.sources.get(canonicalId);
  assert.ok(original && pinned.inherited.get(canonicalId)?.sourceVersion === original.version);
  const { blueprint } = await readPinnedBlueprint(pinned.inherited, original);
  const { auditM1PhysicalSources } = await import(pathToFileURL(resolve(builder, 'src/building-pool/roadmap-1a/m1-physical-sources.mjs')));
  const { overlay } = nativeHearthOverlay(blueprint, { buildHearthsDoorSuccessor, auditM1PhysicalSources });
  const roof = overlay.staticPlacements.filter(({ asset }) => asset.startsWith('pack3:')).map(({ at, asset, orientation }) => ({
    at, vertices: meshPack3PhysicalAsset(asset, orientation === 'none' ? 'north' : orientation, !!overlay.authoredRoofOrientations).vertexCount,
  }));
  if (!roof.length) return { ...base, state: 'not-a-roof-candidate', attempts: [] };
  const ranked = onlyPreferred ? [] : measureNorthRoofCost(roof, Infinity).viable
    .sort((a,b) => a.peak - b.peak || a.y - b.y || a.x - b.x || a.z - b.z);
  const unique = new Map();
  for (const xyz of [...(preferredPhase ? [preferredPhase] : []), ...ranked.map(({x,y,z}) => [x,y,z])]) {
    unique.set(xyz.join(','),xyz);
    if (unique.size === maxScreens) break;
  }
  const report = { ...base, builderHead: pinned.builderHead, builderTree: pinned.builderTree, sourceVersion: original.version,
    attempts: [], receivingAttempts: 0, state: 'no-proven-detached-phase-in-bound' };
  const accepts = phase => {
    const plan={ origin: phase, turns: 0, entrances: [{ facing: 'north' }] };
    try { validateHearthRoofBudget(overlay, plan, housePositions(overlay, plan).at, { allowRoofInstancing: true }); }
    catch(error) {
      if (!(error instanceof Pack3ChunkBudgetExceeded || error instanceof Pack3UncertifiedRotation)) throw error;
      return { reason: error.message, owner: error.sectionKey ?? null };
    }
  };
  for (const phase of unique.values()) {
    const bad = accepts(phase);
    if (bad) { report.attempts.push({ phase, state:'stock-owner-refusal', ...bad }); continue; }
    report.receivingAttempts++;
    const witness = { stockAdvisory: true, alignment: phase, version: original.version };
    const { results: [result] } = await qualifyHearthBatch({ ...pinned, builder, allowCompactPack1,
      batch: [{canonicalId, sourceVersion: original.version}], roofInstanceWitnesses: new Map([[canonicalId,witness]]) });
    if (result.state === 'native-compatible') {
      report.attempts.push({ phase, state: 'native-advisory-pass' });
      return { ...report, state: 'detached-phase-candidate', phase, placementContractSha256: sha(JSON.stringify(result.placement)),
        rooms: result.rooms?.length, composedRoof: result.composedRoof, ownerBudget: result.detachedStockOwnerBudget,
        nativeSnapshot: result.nativeSnapshot, nextGate: 'exact-ordinary-site-fit-and-installed-service-proof' };
    }
    report.attempts.push({ phase, state:'detached-receiving-refusal', check:result.failedCheck, reason:result.reason });
    if (report.receivingAttempts >= maxReceiving) break;
  }
  return report;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [builder, output, canonicalId, generator, ...flags] = process.argv.slice(2);
  assert.ok(builder && output && canonicalId && generator && flags.every(x => x.startsWith('--phase=') || ['--compact-pack1', '--only-phase'].includes(x)));
  const phase = flags.find(x => x.startsWith('--phase='))?.slice(8).split(',').map(Number);
  const result = await assessDetachedStockRoofPhase({ builder, canonicalId, generator, preferredPhase: phase,
    onlyPreferred: flags.includes('--only-phase'), allowCompactPack1: flags.includes('--compact-pack1') });
  await writeFile(output, JSON.stringify(result,null,2)+'\n', { flag:'wx' });
  console.log(JSON.stringify({ state: result.state, canonicalId, attempts: result.attempts.length, phase: result.phase }));
}
