import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {inspectForestTownLighthouseSource,openForestTownLighthouseReview,forestTownLighthouseOverlay,forestTownLighthousePolicy} from './forest-town-passive-lighthouse-receiver.mjs';
import {inspectTypedTownRoadEvidence} from './typed-town-road-evidence.mjs';
import {deriveFreshTownProspectiveRequest} from './fresh-town-descriptor-prospect.mjs';
import {lighthouseDoorway} from './pending-lighthouse.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o)),pin=/^[a-f0-9]{64}$/;
const read=async(path,digest)=>{const b=await readFile(path);assert(pin.test(digest)&&sha(b)===digest,'Unpinned Forest Town installation evidence');return b;};
const parsed=b=>JSON.parse(b[0]===31?gunzipSync(b):b);
export async function openForestTownInstalledLighthouse({stock,builder,original,pairBytes,pairPin,intrinsic,intrinsicPin,requestPath,requestPin,summaryPath,summaryPin,descriptorPath,descriptorPin,nativeIntrinsicPath,nativeIntrinsicPin,archivedRequestPath,archivedRequestPin}){
 const [requestBytes,summaryBytes,descriptorBytes,currentBytes,oldBytes,archivedBytes]=await Promise.all([
  read(requestPath,requestPin),read(summaryPath,summaryPin),read(descriptorPath,descriptorPin),read(intrinsic,intrinsicPin),read(nativeIntrinsicPath,nativeIntrinsicPin),read(archivedRequestPath,archivedRequestPin)]);
 const request=parsed(requestBytes),summary=parsed(summaryBytes),descriptor=parsed(descriptorBytes),current=parsed(currentBytes),old=parsed(oldBytes),pair=parsed(pairBytes);
 const policy=forestTownLighthousePolicy,scope={site:request.site.id,seed:request.seed,generator:'mythwrought-world-ascension-v120',classification:'town',biome:'enchanted-forest'};
 assert.deepEqual(request.source,policy);
 assert.equal(hash(request.site),request.siteSha256);assert.equal(hash(request.before),request.beforeSha256);assert.equal(hash(request.heldLots),request.heldLotsSha256);
 assert.deepEqual([request.site.classification,request.site.biome],[scope.classification,scope.biome]);
 assert.deepEqual([descriptor.state,descriptor.source,descriptor.scope,descriptor.beforeSha256,descriptor.worldOpened,descriptor.worldUnchanged,descriptor.poses,descriptor.placementAuthority,descriptor.admitted],
  ['descriptor-only',policy,scope,request.beforeSha256,true,true,0,false,false]);
 if(descriptor.context.ok){assert.equal(descriptor.requestPin,requestPin);assert.equal(descriptor.context.siteSha256,request.siteSha256);assert.deepEqual(descriptor.context.heldLots,request.heldLots);}
 else {assert.equal(descriptor.context.reason,'stock-descriptor-changed');assert.equal(descriptor.context.currentSha256,request.siteSha256);assert.deepEqual(descriptor.context.current,request.site);}
 assert.equal(descriptor.context.grantsPlacementAuthority,false);
 const refreshed=deriveFreshTownProspectiveRequest({archivedBytes,archivedSha256:archivedRequestPin,descriptorBytes,descriptorSha256:descriptorPin});
 assert.equal(refreshed.requestSha256,requestPin);assert.deepEqual(refreshed.requestBytes,requestBytes);
 assert.deepEqual([summary.ok,summary.inputSha256,summary.pairSha256,summary.source,summary.siteSha256,summary.beforeSha256,summary.sourceUnchanged,summary.authority,summary.admitted,summary.pendingIntrinsic?.sha256,summary.pendingIntrinsic?.settlement],
  [true,requestPin,pairPin,policy,request.siteSha256,request.beforeSha256,true,'detached-only',false,nativeIntrinsicPin,'town']);
 assert.equal(sha(pairBytes),pairPin);assert.equal(summary.planSha256,sha(pair.planBytes));assert.deepEqual(summary.proposal,pair.proposal);
 // Preserve the old native report; require the independently current stock source qualifier to be exactly equivalent.
 assert.equal(old.builderHead,current.builderHead);assert.equal(old.builderTree,current.builderTree);assert.equal(old.originalFixtureSha256,current.originalFixtureSha256);
 assert.equal(old.scopeMode,current.scopeMode);assert.equal(old.results.length,1);assert.deepEqual(old.results,current.results,'Actual current intrinsic result changed');
 const row=current.results[0];
 const sourceHandle=await inspectForestTownLighthouseSource({stock,builder,source:policy});
 const handle=await openForestTownLighthouseReview({...request,sourceHandle,intrinsic:{reportBytes:currentBytes,reportSha256:intrinsicPin}});
 assert.deepEqual(handle.scope,scope);
 const mounted=forestTownLighthouseOverlay(handle,original),contract=handle.catalog.get(policy.canonicalId).placement;
 const geometry=gunzipSync(await readFile(resolve(intrinsic+'.geometry',policy.sourceVersion+'.json.gz')));
 assert.equal(sha(geometry),policy.sourceVersion);assert.deepEqual(parsed(geometry),mounted.original);
 assert.deepEqual(mounted.staticPlacements,mounted.original.placements);
 const road=inspectTypedTownRoadEvidence({pairBytes,pairSha256:pairPin,scope,source:policy,blueprint:original,contract,beforeSha256:request.beforeSha256,heldLots:request.heldLots});
 const doorway=lighthouseDoorway(mounted,contract,row,row.pairedDoorSha256);
 const {auditLighthouseNavigation}=await import(pathToFileURL(resolve(builder,'tools/building-pool/audit-lighthouse-navigation.mjs')));
 return Object.freeze({catalog:handle.catalog,mounted,turns:policy.turns,doorway,contractPin:policy.placementContractSha256,doorPin:row.pairedDoorSha256,
  installation:{scope,requestPin,summaryPin,descriptorPin,archivedRequestPin,nativeIntrinsicPin,currentIntrinsicPin:intrinsicPin,road,heldLots:request.heldLots,admitted:false},
  checkBeacon(world,{at,playerAt}){assert.equal(world.seed,scope.seed);assert.equal(world.base.generationProfile.generator,scope.generator);const access=auditLighthouseNavigation(mounted.original,{world,playerAt,placeAt:at},policy.turns);assert.deepEqual(access,row.nativeAccess.beacon);return access;}});
}
