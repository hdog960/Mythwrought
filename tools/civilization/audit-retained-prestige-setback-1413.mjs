import assert from 'node:assert/strict';
import {openOrdinaryDesertProduction} from '../../src/civilization/ordinary-desert-production.mjs';
import {prepareRetainedPrestigeVillageExtension} from './prepare-retained-prestige-village-extension.mjs';
import {inspectAuthoredSetbackTrim} from './authored-setback-trim.mjs';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { previewSettlementFootprintCuts, settlementFootprintBounds } from '../../src/civilization/settlement-footprint-cuts.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementBiomeAt, settlementRegionContains } from '../../src/civilization/site-discovery.mjs';
import { inspectTerrainPreparationCell } from '../../src/civilization/terrain-preparation-protection.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { nativeHearthOverlay } from './native-hearth-overlay.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, output] = process.argv.slice(2);
assert.ok(builder && output, 'Pass the pinned Builder checkout and a new evidence ZIP destination (.json.gz)');
const start = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const seed = -1828312652;
const canonicalId = 'r1:tavern:temperate:small:001';
const sourceVersion = '3dede30aa91d99bc3993e422243b5e17102507101a2a8d4dcaa5580e51341bba';
const producer = 'b0c07602dd5625aed10d42f566bb60e18fa661dc';
const origin = [1990, 9, 329], turns = 0;
const pose = { origin, turns };
const anchor = [1995, 9, 312];
const cuts = [[2000, 9, 328], [2001, 9, 328], [2002, 9, 328], [2002, 9, 329]];
const extension = 'thistle-and-tankard';
const source = await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-14/ordinary-temperate-v1162-recovered-stages.json.gz', import.meta.url));
assert.equal(sha(source), '6c1df5c73c7ec294b6952eeb27753d9de050f22e082da81aa416915cd6ec9d62');
const { placement, paving } = JSON.parse(gunzipSync(source));
const scope = { seed, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:-1828312652:2:0' };
assert.deepEqual(villagePlacementStageScope(placement), scope);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const placementDigest = '6f1fa3b8a9a87c508892caeb0ba228908391a01364bb09d181bff4f35e2c4f02';
const pavingDigest = '8a5c8dcc2815b6f0279da4632846d618b814896332928b191c9b59b8b3c7daa1';
assert.equal(sha(placement), placementDigest);
assert.equal(sha(paving), pavingDigest);
const beforeImage = 'de61ffe29666224285002c2204c162edf247dcd44b8d25e8acb8bfde784337f8';
const { stage: previous } = openVillagePlacementStage(paving, scope);
assert.equal(sha(JSON.stringify(previous.staged)), beforeImage);
assert.equal(previous.plots.length, 6);
assert.equal(previous.road.length, 544);
assert.ok(previous.road.some(({ at }) => at.every((value, axis) => value === anchor[axis])));

const pins = await openPinnedBuilderSources(resolve(builder));
const original = pins.sources.get(canonicalId);
assert.equal(original.version, sourceVersion);
assert.equal(original.sourceBlob, producer);
assert.equal(pins.git('rev-parse', pins.builderHead + ':' + original.sourcePath), producer);
const { blueprint } = await readPinnedBlueprint(pins.inherited, original);
const builderModule = path => import(pathToFileURL(resolve(builder, path)));
const [{ createHearthFixtureContract }, { planBuildingPlacement }, { auditM1PhysicalSources },
  { hearthsDoorCrossing }] = await Promise.all([
  builderModule('tools/building-pool/fixture-placement-contracts.mjs'),
  builderModule('src/building-pool/unified/placement.mjs'),
  builderModule('src/building-pool/roadmap-1a/m1-physical-sources.mjs'),
  builderModule('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
]);
const { overlay, overrides } = nativeHearthOverlay(blueprint, { buildHearthsDoorSuccessor, auditM1PhysicalSources });
const contract = createHearthFixtureContract(blueprint, { sourceVersion, turns, maxFoundationCells: 624 });
assert.deepEqual(contract.dimensions, [12, 11, 13]);
assert.equal(contract.setbacks, 1);
assert.equal(contract.foundations.length, 156);
assert.deepEqual(overrides, [[558, { variant: 'ledger-service' }], [561, { variant: 'ashstone-bake-oven' }]]);

const assets=new URL('http://127.0.0.1/assets/civilization/');
const {catalog}=await openOrdinaryDesertProduction({assets,fetcher:async url=>{
 const address=new URL(url);if(address.origin!==assets.origin||!address.pathname.startsWith(assets.pathname))return new Response(null,{status:404});
 const bytes=await readFile(resolve('assets/civilization',address.pathname.slice(assets.pathname.length))).catch(()=>null);
 return bytes?new Response(bytes):new Response(null,{status:404});
}});
assert.deepEqual(catalog.get(canonicalId).placement,contract,'current catalog contract equals exact original contract');
const ports={catalog,scope,original:{canonicalId,sourceVersion},pose,placement,paving,
 pins:{before:beforeImage,placement:placementDigest,paving:pavingDigest,contract:sha(JSON.stringify(contract))},
 connection:{anchor,columns:Array.from({length:11},(_,i)=>[anchor[0],anchor[2]+i+1])},
 planBuildingPlacement,buildHearthsDoorSuccessor:()=>overlay,hearthsDoorCrossing,extension,isCurrent:()=>true};
const baseline=await prepareRetainedPrestigeVillageExtension(ports);
assert.equal(baseline.state,'retained-stock-pose-refused',JSON.stringify(baseline));
const noCut=await prepareRetainedPrestigeVillageExtension({...ports,pose:{...pose,origin:[1990,11,329]},allowAuthoredSetbackTrim:true});
assert.equal(noCut.state,'stock-foundation-depth',JSON.stringify(noCut));
const pass=await prepareRetainedPrestigeVillageExtension({...ports,allowAuthoredSetbackTrim:true});
assert.ok(pass.ok,JSON.stringify(pass));
assert.deepEqual(pass.cuts.map(c=>c.at),cuts);
assert.equal(sha(pass.stage),'186bc80621856d50fc09fa6bd1a1ee3aa19e5417d585aae887a6ceef19b79b9d');
await writeFile(output,gzipSync(JSON.stringify({baseline,noCut,...pass,stageSha256:sha(pass.stage),milliseconds:Math.round(performance.now()-start)})),{flag:'wx'});
console.log(JSON.stringify({baseline,noCut,status:pass.kind,cuts:pass.cuts,pavers:pass.pavers,stageSha256:sha(pass.stage),
 milliseconds:Math.round(performance.now()-start)}));
