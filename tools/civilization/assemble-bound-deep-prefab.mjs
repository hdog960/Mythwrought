import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openPinnedBuilderSources,readPinnedBlueprint,readPinnedHearthDoors} from './pinned-builder-sources.mjs';
import {passiveEvidenceProfile,verifyLighthouseTicketIntrinsic,verifyLighthouseTicketSite} from './passive-evidence-profile.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o));
const json=o=>Buffer.from(JSON.stringify(o));

/** Derive the unsigned prefab packet only after real stock first-site cold evidence exists. */
export async function assembleBoundDeepPrefab({ticket,ticketSha256,trial,builder,intrinsic,intrinsicSha256,out}){
 const {canonicalId,sourceVersion,role,placementContractSha256}=ticket.subject;
 assert.deepEqual(role,{kind:'passive-public-access',priceCoins:null,worker:false});
 const frozen=await openPinnedBuilderSources(builder),original=frozen.sources.get(canonicalId);
 const {blueprint}=await readPinnedBlueprint(frozen.inherited,original),payload=json(blueprint);
 assert.equal(sha(payload),sourceVersion);
 const profile=passiveEvidenceProfile(blueprint,'frozen-builder');
 assert(profile.lighthouse||blueprint.category==='greenhouse');
 const intrinsicBytes=await readFile(intrinsic), native=JSON.parse(intrinsicBytes);
 assert.equal(sha(intrinsicBytes),intrinsicSha256);
 assert.deepEqual([native.builderHead,native.builderTree],[frozen.builderHead,frozen.builderTree]);
 assert.equal(native.results.length,1);
 const row=native.results[0];
 assert.deepEqual([row.canonicalId,row.sourceVersion,row.state,row.turns,hash(row.placement)],
  [canonicalId,sourceVersion,'native-compatible',0,placementContractSha256]);
 const live=join(trial,'live');
 const [reportBytes,pair,nativeSite,front,inside,returned,depositBytes]=await Promise.all([
   readFile(join(live,'report.json')),readFile(join(trial,'plan/pair.json')),readFile(join(trial,'plan/summary.json')),
   readFile(join(live,'front.png')),readFile(join(live,'inside.png')),readFile(join(live,'returned.png')),
   readFile(join(trial,'plan/admission-native-deposit.json'))
 ]);
 const report=JSON.parse(reportBytes),deposit=JSON.parse(depositBytes),draft=JSON.parse(nativeSite);
 assert.deepEqual([deposit.ticketSha256,deposit.slotIndex,deposit.nativePairSha256,draft.pairSha256],[ticketSha256,0,sha(pair),sha(pair)]);
 assert.deepEqual([report.manifestPin,report.pairPin,report.scope.site,report.plot.sourceVersion],
   [ticket.build.seal,sha(pair),ticket.siteSlots[0].site,sourceVersion]);
 assert(report.ok&&report.originClosed==='ECONNREFUSED'&&report.settingsSave==='World edits verified and saved');
 assert.deepEqual(report.saved,report.cold);
 assert.deepEqual([sha(front),sha(inside),sha(returned)],[report.front,report.inside,report.returnView]);
 assert([front,inside,returned].every(p=>p.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))));
 let reservedWitness={service:role.kind,authoredProgram:blueprint.architecturalIdentity.program};
 if(profile.lighthouse){
   const paired=await readPinnedHearthDoors(original,blueprint,name=>import(pathToFileURL(resolve(builder,name))));
   verifyLighthouseTicketIntrinsic(blueprint,ticket.obligations,row,paired);
   verifyLighthouseTicketSite({source:blueprint,profile,obligations:ticket.obligations,report,
     beaconEvidence:row.nativeAccess.beacon,door:paired[0],intrinsicPin:intrinsicSha256,contractPin:placementContractSha256});
   reservedWitness={...reservedWitness,beacon:row.nativeAccess.beacon,upperRoute:blueprint.architecturalIdentity.upperRoute};
 }
 const closure=[...new Map([...native.dependencies.files,...native.harness.files])].sort(([a],[b])=>
   profile.lighthouse?(a<b?-1:a>b?1:0):a.localeCompare(b,'en'));
 const subject={canonicalId,sourceVersion,role:role.kind,placementContractSha256,prefabDependenciesSha256:hash(closure)};
 const visual={report:sha(reportBytes),pair:sha(pair),nativeSite:sha(nativeSite),plan:report.planSha256,scope:report.scope,
   pose:{origin:report.plot.origin,turns:report.plot.turns},front:sha(front),inside:sha(inside),returned:sha(returned)};
 const artifact=json({subject,source:{record:original,commit:frozen.builderHead,tree:frozen.builderTree,blob:original.sourceBlob,
   path:original.sourcePath,payloadSha256:sourceVersion},closure,
   isoClaims:['structure','collision','entrance','foundationContract','renderBudget','visual','authoredRole'],
   materials:{native:blueprint.placements.length},contacts:row.placement.foundations.length,doors:row.placement.entrances.length,
   archivedPhysicalSha256:intrinsicSha256,rendererScope:{nativeSnapshot:row.nativeSnapshot},
   exportedVisuals:{sha256:visual.front,insideSha256:visual.inside,returnedSha256:visual.returned,views:3},
   evidence:{visual},reservedWitness});
 const manifest=json({schema:'mythwrought.prefab-review-manifest.v1',candidates:[{canonicalId,sourceVersion,role:role.kind,
   placement:row.placement,closure:closure.map(([p])=>p),payload:'artifacts/'+sourceVersion,artifactSha256:sha(artifact)}]});
 await mkdir(out);await mkdir(join(out,'artifacts'));
 for(const [pin,v] of new Map([payload,intrinsicBytes,artifact,reportBytes,pair,nativeSite,front,inside,returned].map(v=>[sha(v),v])))
  await writeFile(join(out,'artifacts',pin),v,{flag:'wx'});
 await writeFile(join(out,'manifest.json'),manifest,{flag:'wx'});
 return sha(manifest);
}
