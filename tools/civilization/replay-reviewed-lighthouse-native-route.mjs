import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {buildStageCacheManifest} from '../../scripts/ci/build-stage-cache-manifest.mjs';
import {pins} from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import {openOrdinaryDesertProduction} from '../../src/civilization/ordinary-desert-production.mjs';
import {bindLighthouseRouteSource,runNativeLighthouseRoute} from './native-lighthouse-route-replay.mjs';
const [slot,out]=process.argv.slice(2);
assert(['1','2'].includes(slot)&&out&&process.argv.length===4,'Pass exact archived Briarwatch slot 1 or 2 and a fresh advisory output');
const dir=new URL('../../docs/developer-checkpoints/evidence/2026-12-22/briarwatch-forest-towns-260/artifacts/',import.meta.url);
const assets=new URL('../../assets/civilization/',import.meta.url);
const sha=b=>createHash('sha256').update(b).digest('hex');
const load=async pin=>{const raw=await readFile(new URL(pin,dir));assert.equal(sha(raw),pin);return raw;};
const slots=[
 ['a43e9ef690cb041ab4e94873ce68837b531828cca0f452306c79e1c373f633f9','06568b76704f4f1ca635edcc7384bb549466cb5aa5a1bcc5c745d69115b479ca','44c2005e4d60883c9851e42c25af3ac48cb4f712ffedcbe0189d4dd39ac47390'],
 ['9264d6d831e202ca59e8c5263dca6bd9b6a8e2708344d9b3da86bc3e81e1a57d','7ca607b83a4d65bad39d349a425365156bc2ee065767240661c62a7e78f9f86d','9e0b08bd6cda72c22724856290a43b4559812c86d6b3fe6989fefc5061e5a1a7']
], [requestSha256,pairSha256,archivedReportSha256]=slots[Number(slot)-1],intrinsicSha256='1bf7ea237ab4ca20ee1643065ac6fcba2a65aa8a08fa55b9cb9871faf1b5f100';
const start=performance.now(),seal=await readFile('nonblock-stage-assets.json');assert.deepEqual(await buildStageCacheManifest(process.cwd()),JSON.parse(seal));
const [requestBytes,pairBytes,archivedReportBytes,intrinsicBytes]=await Promise.all([load(requestSha256),load(pairSha256),load(archivedReportSha256),load(intrinsicSha256)]),request=JSON.parse(requestBytes);
const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),fetcher:async p=>new Response(await readFile(new URL(new URL(p).pathname.slice(1),assets)))});
const received=await stock.inspectReviewedForestTownBeacon({site:request.site,...request.source});
assert(received?.state==='reviewed-town-source-ready'&&received.placementAuthority===false);
const binding=bindLighthouseRouteSource({original:received.blueprint,contract:received.entry.placement,door:received.mounted.doors[0],pairBytes,pairSha256,
 placementContractSha256:request.source.placementContractSha256,intrinsicBytes,intrinsicSha256,
 groundStops:[[16.5,1,5.5],[16.5,1,9.5],[16.5,1,13.5],[16.5,1,15.5],[19.5,1,15.5],[22.5,1,15.5]]});
const proof=await runNativeLighthouseRoute(binding,{archivedReportBytes,archivedReportSha256,allowCompactPack1:true});
const result={...proof,runtimeHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),requestSha256,
 intrinsicSha256,archivedReportSha256,runtimeSeal:sha(seal),runtimeApprovals:pins.expectedApprovalSha256,totalMs:performance.now()-start,sixBanksUnchangedAfterStockReadback:true,authority:false,installed:false,admitted:false};
await writeFile(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:result.ok,state:result.state,scope:result.scope,stops:result.route.length,frames:result.frames,nativeMovementMs:result.elapsedMs,totalMs:result.totalMs,blocked:result.inward.blocked??result.outward?.blocked??null,authority:false}));
if(!result.ok)process.exitCode=2;
