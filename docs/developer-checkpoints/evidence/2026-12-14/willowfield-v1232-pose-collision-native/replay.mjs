import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { mountainV8Storage } from './src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMountainV8CandidateWorld } from './src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from './src/manual-biomes/m2-runtime-bridge.mjs';
import { openOrdinaryDesertProduction } from './src/civilization/ordinary-desert-production.mjs';
import { describeOrdinarySettlementLocation } from './src/civilization/ordinary-settlement-index.mjs';
import { observeOrdinarySettlementRegion, prepareExploredSettlement } from './src/civilization/ordinary-settlement-generation.mjs';
import { draftVillagePlacementStorage } from './src/civilization/placement-save-repair.mjs';
import { mountSettlementConstruction } from './src/civilization/settlement-materializer.mjs';
import { openVillagePlacementStage } from './src/civilization/placement-stage.mjs';
import { discoverProceduralSettlementSite } from './src/civilization/site-discovery.mjs';
import { BODY_HEIGHT, BODY_RADIUS, collides } from './src/voxel.mjs';
import { newPlayer } from './src/physics.mjs';
const [stagePath, output, originalReport] = process.argv.slice(2);
const start = performance.now();
const source = new URL('assets/civilization/', pathToFileURL(stagePath + '/'));
const seed = 27206, generator = 'mythwrought-world-ascension-v85-cloudwell-ring';
const observed = [280.50428598221635, 5.999990530215074, 282.50428598221635];
const next = [281.5, 6, 283.5];
const baseline = JSON.parse(await readFile(originalReport, 'utf8'));
const map = new Map();
const storage = { get length() { return map.size; }, key: index => [...map.keys()][index] ?? null, getItem: key => map.get(key) ?? null, setItem: (key, val) => map.set(key, String(val)), removeItem: key => map.delete(key) };
// Reproduce an absent cold database through the canonical existing-only read port.
const indexedDB = { open() { const request = { transaction: { abort: () => queueMicrotask(() => request.onerror()) } };
  queueMicrotask(() => request.onupgradeneeded()); return request; } };
const scoped = mountainV8Storage(storage);
const { world } = await createMountainV8CandidateWorld(String(seed), { confirmed: true, generator, storage: scoped,
  factory: { databases: async () => [], open: indexedDB.open },
  locks: { request: (name, { mode }, run) => run({ name, mode }) },
  allowSurveyedFrontierFallback: true, allowRotatedStairFallback: true });
mountSettlementConstruction(world, scoped, { allowCompactPack1: true });
if (!saveM2World(scoped, world).ok) throw Error('Stock save could not be written');
const region = observeOrdinarySettlementRegion(world,{x:observed[0],feet:observed[1],z:observed[2],onGround:true,creative:false},()=>true);
if (!region) throw Error('Original pose is not admitted for this natural region');
const site = discoverProceduralSettlementSite(world, region.regionX, region.regionZ);
const exactScope = { seed, generator, site: site.id };
const rules = await openOrdinaryDesertProduction({ assets: new URL('https://assets.local/assets/civilization/'),
  async fetcher(url) { const rel = new URL(url).pathname.slice('/assets/civilization/'.length);
    return new Response(await readFile(new URL(rel, source))); } });
console.log(JSON.stringify({ stage: 'draft', exactScope, region, site: site.center, accepted: rules.acceptsSite(site), milliseconds: Math.round(performance.now() - start) }));
const ready = await prepareExploredSettlement({ ...rules, ...region, getWorld: () => world, storage, indexedDB,
  verifyWriteAuthority: scope => scope.seed === seed && scope.generator === generator && scope.site === site.id },
  { yieldControl: () => Promise.resolve() });
if (ready.state !== 'ready') throw Error(JSON.stringify(ready));
const location = await describeOrdinarySettlementLocation(ready, exactScope);
const { stage } = openVillagePlacementStage(ready.roadRecord, exactScope);
const replay = draftVillagePlacementStorage(seed, stage.staged);
const reopened = openM2World(replay, planM2WorldChoice(String(seed)));
mountSettlementConstruction(reopened.world, replay, { allowCompactPack1: true });
const body = (target, [x, feet, z]) => ({ body: collides(target,x,feet,z), support:collides(target,x,feet-.04,z),
  ground: collides(target,x,feet-.002,z), cells: [target.get(Math.floor(x),Math.floor(feet-.02),Math.floor(z)),
    target.get(Math.floor(x),Math.ceil(feet),Math.floor(z))] });
const bounds = ready.survey.plots.map(({candidate}) => candidate.plan.bounds);
const check = point => { const [x, , z] = point;
  const distance = Math.min(...ready.survey.links.flat().map(([px,,pz])=>Math.hypot(x-px-.5,z-pz-.5)));
  const nearPlot = bounds.some(({min,max})=>x>=min[0]-1&&x<=max[0]+1&&z>=min[2]-1&&z<=max[2]+1);
  return { point, before: body(world,point), after: body(reopened.world,point), nearPlot, roadDistance: distance };
};
const result = { scope: exactScope, settledName: location.name, originalCenter: site.center, placementSha256: location.placementSha256,
  pavedStageSha256: location.pavedStageSha256, roads: location.roads.length, bounds,
  observed: check(observed), intendedNext: check(next), spawn: [newPlayer(world),newPlayer(reopened.world)], reopened: reopened.source,
  localRoute: baseline.localRoute.map(({ point }) => check(point)), milliseconds: Math.round(performance.now()-start) };
const baselineScope = ({ scope, settledName, originalCenter, placementSha256, pavedStageSha256, roads, bounds }) =>
  ({ scope, settledName, originalCenter, placementSha256, pavedStageSha256, roads, bounds });
assert.deepEqual(baselineScope(result), baselineScope(baseline));
assert.deepEqual(result.observed.before, baseline.observed.before);
assert.equal(baseline.observed.after.body, true);
assert.deepEqual(result.observed.after, result.observed.before);
assert.ok(result.observed.after.ground && result.observed.after.support && !result.observed.after.body);
assert.deepEqual(result.intendedNext, baseline.intendedNext);
assert.deepEqual(result.localRoute, baseline.localRoute);
assert.deepEqual(result.spawn, baseline.spawn);
const [x, feet, z] = observed;
const playerBody = [x-BODY_RADIUS,feet,z-BODY_RADIUS,x+BODY_RADIUS,feet+BODY_HEIGHT,z+BODY_RADIUS];
const pack3 = reopened.world.pack3Runtime;
assert.ok(pack3?.size() > 0);
result.priorCollides = baseline.observed.after.body;
result.pack3 = { cells: pack3.size(), combined: pack3.playerFits(playerBody), overlay: pack3.playerFits(playerBody,{overlayOnly:true}) };
assert.equal(result.pack3.combined.fits, false);
assert.deepEqual(result.pack3.combined.cell, [280,5,282]);
assert.equal(result.pack3.overlay.fits, true);
result.restore = { before: baseline.observed.after.body ? 'spawn-fallback' : 'reused', after: 'exact-source-pose', position: observed };
await writeFile(output, JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result));
