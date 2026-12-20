import {performance} from 'node:perf_hooks';
import {createPrestigeLotBudget,PRESTIGE_SEARCH_MS} from './prestige-lot-budget.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { settlementCellProtected } from '../../src/civilization/site-discovery.mjs';
import { createRoadFrontageFactBank } from './road-frontage-fact-bank.mjs';
import { createScopedRoadArchiveRanker, rankRoadReadyParcels } from './rank-road-ready-parcels.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const sha = data => createHash('sha256').update(data).digest('hex');
const digest = value => /^[0-9a-f]{64}$/.test(value ?? '');
const ownerImage = world => sha(JSON.stringify([world.save(), world.pack2Snapshot(),
  world.manual14Layer.snapshot(), world.pack5Layer.snapshot(), world.pack3Runtime?.serialize()]));

// For a trusted runner with a stock exact catalog, or owner-supplied scratch candidate catalog.
// Scope, center, archive bytes and both stage hashes must be independently pinned by the caller.
export function createArchivedRoadScreen({ root, catalog, isCurrent = () => true, reuseArchiveAuthentication = false, now = () => performance.now(), searchEnd }) {
  async function runOnArchive(candidates, pose, shared) {
    const end=searchEnd??now()+PRESTIGE_SEARCH_MS;
    const refuse = reason => candidates.map(()=>({ verdict: 'refused', reason }));
    const { archive, archiveSha256, expectedPlacementSha256, expectedPavingSha256, site, near, bounds = {},
      includeApproachStepDiagnostics = false, allowLateralSpurs = false, includePoseEvidence = false, captureBearingRefusals = false } = pose ?? {};
    if (typeof allowLateralSpurs !== 'boolean') return refuse('invalid-lateral-spur-option');
    if (typeof captureBearingRefusals !== 'boolean') return refuse('invalid-bearing-refusal-option');
    if (typeof includeApproachStepDiagnostics !== 'boolean') return refuse('invalid-approach-step-diagnostics');
    if (!archive || !digest(archiveSha256) || !digest(expectedPlacementSha256) ||
      !digest(expectedPavingSha256) || !site?.id || !Number.isSafeInteger(site.seed) || !site.generator ||
      candidates.some(candidate => candidate?.biome !== site.biome || !candidate?.classes?.includes(site.classification)))
      return refuse('missing-exact-archive-scope-or-pins');
    if (!isCurrent()) return refuse('stale-world');
    const bytes = await readFile(resolve(root, archive)).catch(() => null);
    if (!bytes || sha(bytes) !== archiveSha256) return refuse('unpinned-road-archive');
    let placement, paving;
    try { ({ placement, paving } = JSON.parse(gunzipSync(bytes, { maxOutputLength: 32 * 1024 * 1024 }))); }
    catch { return refuse('unreadable-road-archive'); }
    if (typeof placement !== 'string' || typeof paving !== 'string' || sha(placement) !== expectedPlacementSha256 ||
      sha(paving) !== expectedPavingSha256) return refuse('unpinned-road-stage-pair');
    const scope = villagePlacementStageScope(paving);
    if (!scope || scope.seed !== site.seed || scope.site !== site.id || scope.generator !== site.generator)
      return refuse('mismatched-road-archive-scope');
    const { stage } = openVillagePlacementStage(paving, scope);
    if (!stage?.road?.length || !stage.plots?.length || stage.extension) return refuse('missing-full-ordinary-road-stage');
    const boxes = [];
    for (const { canonicalId, sourceVersion, origin: [x,,z], turns } of stage.plots) {
      const entry = catalog.get(canonicalId);
      if (!entry?.placement || entry.sourceVersion !== sourceVersion) return refuse('missing-exact-retained-lot-contract');
      const { dimensions: [w,,d], setbacks: s } = entry.placement;
      const [fw, fd] = turns % 2 ? [d,w] : [w,d];
      boxes.push([x-s,x+fw+s,z-s,z+fd+s]);
    }
    return inspectSavedVillageStage(paving, async world => {
      const before = ownerImage(world);
      const { maxSockets, maxPoses, maxResolved, maxColumns } = bounds;
      const frontageBank=shared ? createRoadFrontageFactBank() : null, results=[];
      const rank=shared && reuseArchiveAuthentication===true ? createScopedRoadArchiveRanker() : rankRoadReadyParcels;
      for(const candidate of candidates){
      const lotBudget=createPrestigeLotBudget(now,end);
      if(lotBudget.overallExpired()){results.push({verdict:'refused',reason:'search-timed-out'});continue;}
      const result = await rank({ world, site, catalog, frontageBank,lotBudget,
        canonicalId: candidate.canonicalId, sourceVersion: candidate.sourceVersion,
        placement, paving, expectedPlacementSha256, expectedPavingSha256, near, isCurrent,
        ...((includePoseEvidence || captureBearingRefusals) && { retainedBoxes: boxes }),
        maxSockets, maxPoses, maxResolved, maxColumns, includeApproachStepDiagnostics, allowLateralSpurs, includePoseEvidence, captureBearingRefusals,
        reservedAt: (x,y,z) => Boolean(settlementCellProtected(world,x,y,z) || world.getPack2State(x,y,z) ||
          boxes.some(([a,b,c,d]) => x>=a && x<b && z>=c && z<d)) });
      assert.equal(ownerImage(world), before, 'Advisory must not write live owners');
      const reason = !result.ok && result.state==='no-road-ready-pose-in-bound' && result.counts?.columnBudgetSpent ? 'road-column-budget-exhausted' : result.state;
      results.push({ verdict: result.ok ? 'screened' : 'refused', reason,
        evidence: { ...result, archiveSha256, ownerImageSha256: before } });
      }
      return results;
    }, { allowCompactPack1: true });
  }
  const preflight = async (candidate,pose) => (await runOnArchive([candidate],pose,false))[0];
  function preflightBatch(candidates,pose){
    if(!Array.isArray(candidates)||candidates.length<1||candidates.length>6)
      throw TypeError('frontage preflight batch must contain 1 to 6 candidates');
    return runOnArchive(candidates,pose,true);
  }
  return { version: '1', preflight, preflightBatch };
}

// CLI adapter: same pinned stock decoder and assets, no network or global fetch changes.
export const version = '1';
let stock;
export async function preflight(candidate, pose) {
  const root = process.cwd();
  const assets = new URL('http://127.0.0.1/assets/civilization/');
  stock ??= openOrdinaryDesertProduction({ assets, fetcher: async url => {
    const address = new URL(url);
    if (address.origin !== assets.origin || !address.pathname.startsWith(assets.pathname))
      return new Response(null, { status: 404 });
    const bytes = await readFile(resolve(root, address.pathname.slice(1))).catch(() => null);
    return new Response(bytes, { status: bytes ? 200 : 404 });
  } }).then(({ catalog }) => createArchivedRoadScreen({ root, catalog }));
  return (await stock).preflight(candidate, pose);
}
