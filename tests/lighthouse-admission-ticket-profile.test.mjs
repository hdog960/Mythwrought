import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {requireNewAlphaBuilding} from '../src/civilization/alpha-building-scope.mjs';
import {isSettlementSizeEligible} from '../src/civilization/settlement-catalog-offer.mjs';
import {passiveEvidenceProfile,preflightPassiveStops,verifyLighthouseTicketIntrinsic,verifyLighthouseTicketSite} from '../tools/civilization/passive-evidence-profile.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const artifacts=new URL('../docs/developer-checkpoints/evidence/2026-12-22/mountain-lighthouse002-catalog/artifacts/',import.meta.url);
const exact=pin=>{const raw=readFileSync(new URL(pin,artifacts));assert.equal(sha(raw),pin);return JSON.parse(raw)};
const source=exact('9a20b2f6d341dffc6fc609201750447e2fe6872af9bf76ddb200e51b8102b665');
const row=exact('e563abc4893441200a4a9e4a2244e66cd30f492b36b814fbb1b0152b68712f45').results.find(r=>r.canonicalId===source.id);
const stops=[[16.5,1,12.5]], compile=(s=source,p=stops)=>preflightPassiveStops(s,passiveEvidenceProfile(s,'frozen-builder'),p);
test('actual prior admitted source reproduces exact authored 15 stair steps and 11 deck positions',()=>{
 const ticket=compile(), beacon=ticket.lighthouseBeacon;
 assert.equal(ticket.receiptRoom,'beacon-service');
 assert.equal(beacon.stairs.length,15);assert.equal(beacon.upperWalk.length,11);
 assert.deepEqual(beacon.route.slice(-11),beacon.upperWalk);
 assert.deepEqual(beacon.station,[26,16,12]);
 assert.deepEqual(beacon.crystal,[22,17,17]);
 assert.deepEqual(row.nativeAccess.beacon.stations,beacon.stations);
});
test('missing crystal, stair, wrong entrance, wrong ground approach and second entrance refuse',()=>{
 let s=structuredClone(source);s.placements=s.placements.filter(p=>p.role!=='lighting');assert.throws(()=>compile(s),/beacon crystal/);
 s=structuredClone(source);s.placements=s.placements.filter(p=>p.at.join()!=='16,1,13');assert.throws(()=>compile(s),/staircase/);
 s=structuredClone(source);s.portals[0].opening='two-high-authored-opening';assert.throws(()=>compile(s),/one physical/);
 s=structuredClone(source);s.portals.push({...s.portals[0],at:[19,1,1]});assert.throws(()=>compile(s),/exactly one/);
 assert.throws(()=>compile(source,[]),/stair approach/);
});
test('exact original Desert001 is not a stock beacon source (optional pinned local archive)',{skip:!process.env.MYTHWROUGHT_DESERT_LIGHTHOUSE_SOURCE},()=>{
 const bytes=gunzipSync(readFileSync(process.env.MYTHWROUGHT_DESERT_LIGHTHOUSE_SOURCE));
 assert.equal(sha(bytes),'90e69c6c66a89d52262d7f77909ccfbfe50246f24e358d8bfff8a8c865359d99');
 const desert=JSON.parse(bytes);
 assert.equal(desert.architecturalIdentity.upperTowerAccess,false);
 assert.throws(()=>compile(desert,[]),/target room/);
});
test('exact prior native witness and original paired overlay required before ticket compilation',{skip:!process.env.MYTHWROUGHT_FROZEN_BUILDER},async()=>{
 const builder=await import(pathToFileURL(resolve(process.env.MYTHWROUGHT_FROZEN_BUILDER,'src/building-pool/unified/regional-lighthouses.mjs')));
 const matching=builder.buildRegionalLighthouseOverlays().filter(o=>o.original.id===source.id);
 assert.equal(matching.length,1);const [overlay]=matching;
 assert.deepEqual(overlay.original,source);const {doors}=overlay,obligations=compile();
 assert(verifyLighthouseTicketIntrinsic(source,obligations,row,doors));
 let bad=structuredClone(row);delete bad.nativeAccess.beacon;assert.throws(()=>verifyLighthouseTicketIntrinsic(source,obligations,bad,doors),/grounded/);
 bad=structuredClone(doors);bad[0].portalAt=[1,1,1];assert.throws(()=>verifyLighthouseTicketIntrinsic(source,obligations,row,bad));
 bad=structuredClone(row);bad.nativeAccess.beacon.stairs--;assert.throws(()=>verifyLighthouseTicketIntrinsic(source,obligations,bad,doors),/grounded/);
});
test('actual independent beacon installed tapes and normal cold readbacks compile and verify exact route', {skip:!process.env.MYTHWROUGHT_FROZEN_BUILDER},async()=>{
 const builder=await import(pathToFileURL(resolve(process.env.MYTHWROUGHT_FROZEN_BUILDER,'src/building-pool/unified/regional-lighthouses.mjs')));
 const [door]=builder.buildRegionalLighthouseOverlays().find(o=>o.original.id===source.id).doors;
 const profile=passiveEvidenceProfile(source,'frozen-builder');
 for(const pin of ['37d89a1caa038c695b35a0ba7e2f0838e588b0f8dad62330c12fb55b361b8a7b','49f2a65ca9be11dce4e63291860e3a03129e909b5ecf3804dd526a2198c99d70']){
  const report=exact(pin),prefix=report.mounted.road.length+report.mounted.walk.course.length;
  const length=source.architecturalIdentity.upperRoute.stairs.length+source.architecturalIdentity.upperRoute.upperWalk.length-1;
  const ground=report.route.slice(prefix,-length).map(p=>p.map((v,i)=>v-report.plot.origin[i]));
  const obligations=compile(source,ground);
  const ctx={source,profile,obligations,report,beaconEvidence:row.nativeAccess.beacon,door,
     intrinsicPin:report.beacon.intrinsicPin,contractPin:report.beacon.contractPin};
  assert(verifyLighthouseTicketSite(ctx));
  let bad=structuredClone(report);bad.route.pop();assert.throws(()=>verifyLighthouseTicketSite({...ctx,report:bad}));
  bad=structuredClone(report);bad.cold.features.pop();assert.throws(()=>verifyLighthouseTicketSite({...ctx,report:bad}));
  bad=structuredClone(report);bad.mounted.beacon.beaconReached=false;assert.throws(()=>verifyLighthouseTicketSite({...ctx,report:bad}));
 }
});
test('Beta exact Mountain003 fails Alpha scope before any world launch; true Forest large004 is not Village-sized',()=>{
 assert.throws(()=>requireNewAlphaBuilding({canonicalId:'r1:lighthouse:mountain:small:003',sourceVersion:'49967a483468e79fc030f3544510e04d69356a96c01fec3b9e54a7c98bea5598'}),/outside the exact web Alpha scope/);
 assert.equal(isSettlementSizeEligible('village','large'),false);
});