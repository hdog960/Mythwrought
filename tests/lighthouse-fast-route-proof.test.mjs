import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fixtureOverlays} from '../assets/civilization/ordinary-desert-production/service-receiving.mjs';
import {bindLighthouseRouteSource} from '../tools/civilization/native-lighthouse-route-replay.mjs';
import {compileLighthouseFastInstalledPlan,verifyLighthouseFastRepresentative} from '../tools/civilization/lighthouse-fast-route-proof.mjs';
const nativePath=process.env.MYTHWROUGHT_BRIARWATCH_NATIVE_ROUTE_PROOF;
const sha=b=>createHash('sha256').update(b).digest('hex');
const hash=x=>sha(JSON.stringify(x)),dir=new URL('../docs/developer-checkpoints/evidence/2026-12-22/briarwatch-forest-towns-260/artifacts/',import.meta.url),raw=pin=>{const b=fs.readFileSync(new URL(pin,dir));assert.equal(sha(b),pin);return b;};
const original=JSON.parse(raw('d228b347a329887337269b0ddde9d6d364095962f7ed576abdd3b2170862b98e')),intrinsicSha256='1bf7ea237ab4ca20ee1643065ac6fcba2a65aa8a08fa55b9cb9871faf1b5f100',intrinsicBytes=raw(intrinsicSha256),contract=JSON.parse(intrinsicBytes).results[0].placement;
const pairSha256='06568b76704f4f1ca635edcc7384bb549466cb5aa5a1bcc5c745d69115b479ca',archivedReportSha256='44c2005e4d60883c9851e42c25af3ac48cb4f712ffedcbe0189d4dd39ac47390';
const build={commit:'bc0a3793a8573e49745ee71cece39905aeec75c0',seal:'a80ac9e0bf9ef8b188d195ce189a2ebc4641ee5d88cecd49d44c2a65cad26145',approvals:'c8bb4246c0cd39b05036f170d4c93417365c1b298261ebabf2882f0345a65310'};
const nativeSha256='4efd95f03e6ffd4f5363d256acb83e87c2b0ef0549fd7b3efe481560c6208b67';
const binding=bindLighthouseRouteSource({original,contract,door:fixtureOverlays[original.id].pairedDoors[0],pairBytes:raw(pairSha256),pairSha256,groundStops:[[16.5,1,5.5],[16.5,1,9.5],[16.5,1,13.5],[16.5,1,15.5],[19.5,1,15.5],[22.5,1,15.5]],intrinsicBytes,intrinsicSha256,placementContractSha256:hash(contract)});
test('actual bc0 fixed-step + actual old full-browser tape yields only a representative plan, never installed authority',{skip:!nativePath},()=>{
 const nativeBytes=fs.readFileSync(nativePath),archivedReportBytes=raw(archivedReportSha256);
 const input={binding,nativeBytes,nativeSha256,currentBuild:build,archivedReportBytes,archivedReportSha256};
 const plan=compileLighthouseFastInstalledPlan(input);
 assert.equal(plan.nativeStopsPerDirection,39);assert.deepEqual(plan.segments.map(s=>s.points.length),[4,3]);assert.equal(plan.representativeStopsPerDirection,7);
 assert.equal(plan.installed,false);assert.equal(plan.catalogAuthority,false);assert.equal(plan.historicalFullBrowserReportSha256,archivedReportSha256);
 assert.throws(()=>compileLighthouseFastInstalledPlan({...input,currentBuild:{...build,seal:'f'.repeat(64)}}));
 const forged=JSON.parse(nativeBytes);forged.outward.completed.pop();const b=Buffer.from(JSON.stringify(forged));assert.throws(()=>compileLighthouseFastInstalledPlan({...input,nativeBytes:b,nativeSha256:sha(b)}));
 // An old full report is never silently reclassified as the new representative schema.
 const launch=raw('6bb3e0109e65ed4656073c82e01537857a6a91a8fab351cafdbdbffd60810be3');
 assert.throws(()=>verifyLighthouseFastRepresentative({plan,reportBytes:archivedReportBytes,reportSha256:archivedReportSha256,launchBytes:launch,launchSha256:sha(launch),visuals:{}}),/Not a dedicated/);
 console.log(JSON.stringify({nativeStops:plan.nativeStopsPerDirection,representativeStops:plan.representativeStopsPerDirection,segments:plan.segments.map(s=>({kind:s.kind,start:s.start,end:s.points.at(-1)})),authority:false}));
});
