import {checkGeneratedTreeBearing} from './generated-tree-bearing-repair.mjs';
import {verifyDeepPassiveCompanion} from './deep-passive-site-companion.mjs';
import {passiveEvidenceProfile,compilePassiveAccess,verifyLighthouseTicketSite} from './passive-evidence-profile.mjs';
import {checkCaveBearing} from './cave-bearing-repair.mjs';
// Completeness check and unsigned review inputs only. The receiving owner must independently
// authenticate the evidence, two sites and scope before using the qualified writer.
import {openBankSite} from './prestige-site-bank.mjs';
import {checkColdCustody} from '../../tests/helpers/civ-prestige-cold-custody.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import { housePositions, resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';
import { orientPrestigeOriginal } from './prestige-pose.mjs';
import { contractTurn } from './prestige-turn.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint, readPinnedHearthDoors } from './pinned-builder-sources.mjs';
import { pathToFileURL } from 'node:url';
import { resolvePack2BuilderAsset } from '../../src/builder-assets/pack2.mjs';
import { validPrestigeApproachFill } from '../../src/civilization/prestige-approach-fill.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import {physicalRegionAt} from '../../src/world-height.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { preparePrefabReviewPacket } from './prepare-prefab-review-packet.mjs';
import { assessIntrinsicReuse, builderIdentity } from './prefab-intrinsic-reuse.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';
import { verifyReviewedArchiveSite } from './reviewed-archive-passive-site.mjs';
import { lifecycleBuild, lifecycleHarness } from './record-reviewed-archive-lifecycle.mjs';

const [directory, indexSha, out, ...options] = process.argv.slice(2);
const witnessOnly = options.includes('--witness-only');
const unsignedOnly = options.includes('--unsigned-only');
const ticketFile=options.find(s=>s.startsWith('--admission-ticket='))?.slice('--admission-ticket='.length);
const ticketSha=options.find(s=>s.startsWith('--admission-ticket-sha='))?.slice('--admission-ticket-sha='.length);
assert(Boolean(ticketFile)===Boolean(ticketSha)&&(!ticketFile||unsignedOnly),'Admission Ticket needs the read-only pair intake');
const builder = options.find(s=>s.startsWith('--builder='))?.slice('--builder='.length);
assert(out && !(witnessOnly&&unsignedOnly) && options.length===Number(witnessOnly)+Number(unsignedOnly)+Number(Boolean(builder))+2*Number(Boolean(ticketFile)),
  'EVIDENCE_DIRECTORY INPUTS_SHA256 NEW_DRAFT_DIRECTORY [--witness-only|--unsigned-only] [--builder=FROZEN_CHECKOUT]');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = obj => sha(JSON.stringify(obj));
const input = name => readFile(join(directory, name));
const index = await input('inputs.json');
assert.equal(sha(index), indexSha);
const { references, producer, builderTree, approvalsSha256 } = JSON.parse(index);
assert.equal(approvalsSha256, pins.expectedApprovalSha256);
assert(/^[a-z0-9-]+$/.test(producer));
async function checked(name) {
  const raw = await input(name);
  assert.equal(sha(raw), references[name], 'Changed evidence '+name);
  return JSON.parse(raw);
}
const manifest = await checked('manifest.json');
assert.equal(manifest.candidates.length, 1);
const [candidate] = manifest.candidates;
const { placement:contract, canonicalId, sourceVersion } = candidate;
const artifacts = resolve(directory,'artifacts');
assert.match(candidate.artifactSha256, /^[0-9a-f]{64}$/);
candidate.artifact = join(artifacts,candidate.artifactSha256);
const direct = producer==='frozen-builder';
assert.match(sourceVersion,/^[0-9a-f]{64}$/);
if (direct) {
  assert.equal(candidate.payload,'artifacts/'+sourceVersion);
  candidate.payload=join(artifacts,sourceVersion);
  for (const [name,digest] of Object.entries(references)) {
    if (!name.startsWith('artifacts/')) continue;
    assert.match(digest,/^[0-9a-f]{64}$/);
    assert.equal(name,'artifacts/'+digest);
    assert.equal(sha(await input(name)),digest);
  }
  for (const pin of [sourceVersion,candidate.artifactSha256]) assert.equal(references['artifacts/'+pin],pin);
} else assert.equal(candidate.payload, 'assets/civilization/'+producer+'/'+sourceVersion+'.json.gz');
const packet = await preparePrefabReviewPacket({root:process.cwd(),manifest,builderEvidence:artifacts,frozenBuilder:builder});
const [review] = packet.results;
assert.deepEqual([review.status,review.builder,packet.approvalsSha256],
  ['ready-for-owner-review','reverified',approvalsSha256], JSON.stringify(review.missing));
const authored = JSON.parse(await readFile(candidate.artifact));
const { subject, unsignedReceipt, unsignedReceiptSha256:prefabReceiptSha256 } = review;
const raw = await readFile(join(artifacts,sourceVersion)), source = JSON.parse(raw);
assert.equal(sha(raw), sourceVersion);
let original;
if (direct) {
  assert(builder,'A new original requires the pinned Builder checkout');
  const frozen = await openPinnedBuilderSources(builder);
  assert.deepEqual([frozen.builderHead,frozen.builderTree],[pins.expectedBuilderHead,builderTree]);
  original = frozen.sources.get(canonicalId);
  assert.equal(original?.version,sourceVersion);
  assert.deepEqual(authored.source.record,original);
  assert.deepEqual([authored.source.commit,authored.source.tree,authored.source.blob,authored.source.path],
    [frozen.builderHead,frozen.builderTree,original.sourceBlob,original.sourcePath]);
  assert.deepEqual((await readPinnedBlueprint(frozen.inherited,original)).blueprint,source);
} else assert.deepEqual(JSON.parse(gunzipSync(await readFile(candidate.payload))),source);
assert.equal(subject.role, 'passive-public-access');
const passiveProfile=passiveEvidenceProfile(source,producer), accessObligations=compilePassiveAccess(source,passiveProfile);
const {historicLighthouse,currentLighthouse,lighthouse,paired,winter,gallery,nursery,alder,keystone,talus,
  mountainDisplay,recessed,wispglass}=passiveProfile;
// The exact reviewed archived pairs replace a fresh native request; each needs a current stock owner lifecycle record.
const archived = wispglass;
const wispglassExhibits = ['inactive-glowing-seed-rack','moon-orchid-chart','empty-mushroom-tray','root-glass-sample',
  'glasshouse-plant-ledger','elder-fern-record'];
async function checkedRaw(name) {
  const raw = await input(name);
  assert.equal(sha(raw), references[name], 'Changed evidence '+name);
  return raw;
}
if (paired) {
  assert(!witnessOnly && source.architecturalIdentity?.sourceOnly===true);
  assert(source.placements.every(p=>!p.operational&&!p.workingMechanics));
  assert(authored.reservedWitness?.service==='passive-public-access');
}
if (alder || mountainDisplay) assert.equal(Object.keys(references).some(k=>k.startsWith('site-2/')),!witnessOnly);
let panel, access;
if (lighthouse) {
  assert(direct && !witnessOnly);
  assert.deepEqual([source.id,source.category],[canonicalId,'lighthouse']);
  const overlay = await readPinnedHearthDoors(original,source,name=>import(pathToFileURL(resolve(builder,name))));
  assert.equal(overlay.length,1);
  [panel]=overlay;
  assert(panel.from==='outside' && panel.asset==='pack2:020' && panel.initialOpen);
  assert.deepEqual(panel.portalAt,source.portals[0].at);
  const [x,y,z]=panel.portalAt;
  assert.deepEqual(panel.cells,[[x,y,z],[x,y+1,z]]);
} else {
  assert.match(canonicalId, /^r1:greenhouse:[a-z-]+:(small|medium):\d+$/);
  assert.deepEqual([source.id,source.category],[canonicalId,'greenhouse']);
}
const identity = source.architecturalIdentity;
const exhibits = talus ? ['unpowered-mountain-thermometer','dry-soil-inventory','cold-fern-trellis-no-growing','unwatered-rock-garden']
  : keystone ? ['retaining-wall-seed-collection','wool-seal-box','stone-slope-fern-tray','mountain-rock-collection']
  : nursery ? ['unplanted-seed-bench','label-slate','dry-fern-stand','glaze-batten-sample','dry-root-ledger']
  : gallery ? ['permanent-potting-counter','dry-botany-ledger','empty-soil-tray','nonharvestable-floral-stand']
  : ['cold-storage-bench','dry-tools-bin','empty-frost-tray','winter-root-display-no-harvest'];
const post = gallery ? 'glass-gallery-bearing-post' : 'snowbud-winter-rib';
const trim = nursery && source.placements.find(p=>p.purpose==='timber-trim-source-candidate');
const displays = alder && source.placements.filter(p=>p.asset==='pack4:059');
if (lighthouse) {
  assert(source.placements.every(p=>!p.operational && !p.workingMechanics));
  assert(Array.isArray(identity.upperRoute.stairs) && identity.upperRoute.stairs.length>0);
  if (historicLighthouse) assert.equal(identity.upperRoute.stairs.length,10);
} else if (paired) {
  assert(source.architecturalIdentity.sourceOnly === true);
} else if (wispglass) {
  assert.deepEqual([identity.actualPlantGrowth,identity.worldInteractionsEnabled],[false,false]);
  const exhibitCells = source.placements.filter(p=>p.role==='furnishing');
  assert.deepEqual(exhibitCells.map(p=>p.purpose),[...wispglassExhibits,'enchanted-fern-stone-base']);
  assert(source.placements.every(p=>!p.operational && !p.workingMechanics &&
    ['live:stone','live:wood','pack2:013','pack3:023','pack4:030'].includes(p.asset) && (!p.purpose ||
      (p.role==='support' && p.asset==='live:wood' && p.loadApproved===false && p.purpose==='wispglass-roof-structural-column') ||
      (p.role==='furnishing' && p.asset==='live:wood' && p.workingMechanics===false && wispglassExhibits.includes(p.purpose)) ||
      (p.role==='furnishing' && p.asset==='pack2:013' && p.purpose==='enchanted-fern-stone-base' && p.fullPhysicalBoundsApproved===false))));
  assert.equal(source.placements.filter(p=>p.asset==='pack2:013').length,1);
} else if (mountainDisplay) {
  if (talus) assert.deepEqual([identity.plantsGrowing,identity.irrigation],[false,false]);
  else assert.equal(identity.growing,false);
  const pier = talus ? 'talusglass-anchored-ridge-pier' : 'keystone-grounded-rock-frame';
  assert.deepEqual(source.placements.filter(p=>p.role==='furnishing').map(p=>p.purpose),exhibits);
  assert(source.placements.every(p=>!p.operational && !p.workingMechanics &&
    ['live:stone','live:wood','pack4:030'].includes(p.asset) && (!p.purpose ||
      (p.role==='support' && p.asset==='live:stone' && p.loadApproved===false &&
        p.purpose===pier) ||
      (p.role==='furnishing' && p.asset==='live:wood' && p.workingMechanics===false && exhibits.includes(p.purpose)))));
} else if (alder) {
  assert.equal(identity.plantGrowthEnabled,false);
  assert(source.placements.every(p=>!p.workingMechanics && !p.operational &&
    ['live:stone','live:wood','pack4:030','pack4:059','pack3:026'].includes(p.asset)));
  assert(displays.every(p=>p.role==='furnishing' && p.workingMechanics===false && p.orientation==='north'));
  assert.deepEqual(displays.map(p=>p.purpose),['unplanted-glass-bed-reference','winter-seed-labels',
    'inert-orchid-display','botany-study-ledger','empty-tray-storage']);
} else if (nursery) {
  assert.deepEqual([identity.worldInteractionsEnabled,identity.actualPlantGrowth],[false,false]);
  assert.deepEqual([trim.asset,trim.role,trim.orientation,trim.at],['pack1:002','furnishing','north',[8,1,5]]);
  assert(source.placements.every(p=>!p.operational && !p.workingMechanics && (p===trim ||
    (['live:stone','live:wood','pack4:030','pack3:023'].includes(p.asset) &&
      (!p.purpose || (p.asset==='live:wood' && ((p.role==='support' &&
        p.purpose==='rainwold-roof-structural-column' && p.loadApproved===false) ||
        (p.role==='furnishing' && p.workingMechanics===false && exhibits.includes(p.purpose)))))))));
} else if (recessed) {
  assert.deepEqual(gallery ? [identity.harvesting,identity.plantGrowth] : [identity.heating,identity.greenhouseGrowth],[false,false]);
  assert(source.placements.every(p => ['live:stone','live:wood','pack4:030'].includes(p.asset) &&
    !p.operational && !p.workingMechanics && (!p.purpose || (p.asset==='live:wood' &&
      ((p.role==='support' && p.purpose===post && p.loadApproved===false) ||
       (p.role==='furnishing' && p.workingMechanics===false && exhibits.includes(p.purpose)))))));
} else {
  assert.equal(identity.actualGrowing,false);
  assert(source.placements.every(p => ['live:stone','live:wood','live:dirt','pack4:030'].includes(p.asset) &&
    !p.operational && (!p.purpose || (p.operational === false &&
      ['raised-growing-tray','decorative-potting-soil','potting-table'].includes(p.purpose)))));
}
assert(source.walkable.length && source.walkable.every(at=>at[1]===1));
const doors = source.portals.filter(p => p.from === 'outside');
assert.equal(doors.length, 1);
assert(source.portals.every(p => p.passable === true && p.at[1] === 1));
if (lighthouse) assert.deepEqual(source.portals.map(p=>p.opening),['two-high-physical-opening']);
else if (paired) assert(source.portals.every(p=>p.opening==='three-high paired aperture'));
else if (alder) assert.deepEqual(source.portals.map(p=>p.opening),Array(8).fill('two-high-physical-opening'));
else if (talus) assert.deepEqual(source.portals.map(p=>p.opening),['three-wide-front-entry','two-high-authored-opening']);
else if (keystone) assert.deepEqual(source.portals.map(p=>p.opening),Array(3).fill('two-high-authored-opening'));
else if (wispglass) assert.deepEqual(source.portals.map(p=>p.opening),Array(6).fill('two-high-authored-opening'));
else if (nursery) assert.deepEqual(source.portals.map(p=>p.opening),Array(6).fill('two-high-authored-opening'));
else if (recessed) assert.deepEqual(source.portals.map(p=>p.opening),
  [gallery?'three-cell-glass-entry':'wide-storm-vestibule','two-high-authored-opening']);
else assert(source.portals.every(p=>p.opening==='passage'));
assert.deepEqual(contract.entrances,[{at:doors[0].at,facing:'north',road:true}]);
// Only a current lighthouse has been read at another turn here. Every other original keeps its turn-zero rules.
const turns = contractTurn(contract);
assert(turns===0 || turns!==undefined && currentLighthouse && !historicLighthouse, 'This review reads other originals at turn zero');

const sessionHashes = new Set();
// Both detached sites must cite the same pinned intrinsic report in the
// seven-check packet when the archive has no Village placement membership.
const physical = gallery || direct ? authored.archivedPhysicalSha256 : null;
if (gallery || direct) {
  assert(builder,'Cross-class original requires the pinned, clean Builder checkout');
  assert.match(physical,/^[0-9a-f]{64}$/);
  if (direct) assert.equal(references['artifacts/'+physical],physical);
  const bytes = await readFile(join(artifacts,physical));
  const frozen = await builderIdentity(builder);
  assert.equal(frozen.tree,builderTree);
  const evidence = await assessIntrinsicReuse({root:process.cwd(),builder:frozen,approvedBuilderHead:pins.expectedBuilderHead,
    reportBytes:bytes,reportSha256:physical,
    request:{canonicalId,sourceVersion,placementContractSha256:hash(contract),turns,mode:'--selected-hearth-services'}});
  assert.equal(evidence.decision,'reuse',JSON.stringify(evidence.reasons));
  assert.deepEqual(evidence.row.placement,contract);
  assert.deepEqual(evidence.row.fixtureOverrides,[]);
  if (lighthouse) {
    assert.equal(evidence.row.pairedDoorSha256,hash([panel]));
    access=evidence.row.nativeAccess;
    assert(access.doorPairsChecked===1 && access.beacon.beaconReached);
    if (currentLighthouse) assert.equal(access.beacon.stairs,identity.upperRoute.stairs.length);
    assert.deepEqual(authored.reservedWitness.beacon,access.beacon);
    if (currentLighthouse) {
      const prior=authored.installedIntrinsicSha256 ?? physical;
      assert.match(prior,/^[0-9a-f]{64}$/);
      assert.equal(references['artifacts/'+prior],prior);
      const audited=JSON.parse(await input('artifacts/'+prior));
      assert.deepEqual([audited.builderHead,audited.builderTree,audited.scopeMode],
        [frozen.head,builderTree,'--selected-hearth-services']);
      assert.deepEqual(audited.results.find(r=>r.canonicalId===canonicalId),evidence.row);
    }
    assert.deepEqual(authored.reservedWitness.upperRoute,identity.upperRoute);
    assert.deepEqual([authored.contacts,authored.materials.native,authored.doors],[contract.foundations.length,source.placements.length,1]);
    assert.deepEqual(candidate.closure,[...new Set(['dependencies','harness'].flatMap(key=>
      JSON.parse(bytes)[key].files.map(([path])=>path)))].sort());
  }
}
// Preserve the earlier installed seal. Re-evaluate the archived intrinsic with
// its own module, and require the complete native result to match today's.
async function earlierLighthouse(prefix,report) {
  const seal=await checked(prefix+'seal.json'), current=JSON.parse(await readFile('nonblock-stage-assets.json'));
  assert.equal(references[prefix+'seal.json'],'d4b3bba44e3539b3a2c63a6bfd43b7f0aebf32720d22cbfdf9b77d815b37dd37');
  assert.equal(sha(await readFile('nonblock-stage-assets.json')),'a6f0c8e97707022b45a78a1c46f8a1bc256750d17b2930d099f313679b46ac1f');
  const path='src/civilization/trade-materializer.mjs',old=await input(prefix+'trade-materializer.mjs');
  assert.equal(sha(old),seal.assets['./'+path]);
  assert.equal(sha(await readFile(path)),current.assets['./'+path]);
  assert.deepEqual({...seal.assets,['./'+path]:current.assets['./'+path]},current.assets);
  const historical=await checked(prefix+'intrinsic.json');
  assert.deepEqual(historical.results,JSON.parse(await input('artifacts/'+physical)).results);
  const reuse=await assessIntrinsicReuse({root:process.cwd(),builder:await builderIdentity(builder),
    approvedBuilderHead:pins.expectedBuilderHead,reportBytes:await input(prefix+'intrinsic.json'),
    reportSha256:report.beacon.intrinsicPin,read:p=>p===resolve(path)?old:readFile(p),
    request:{canonicalId,sourceVersion,placementContractSha256:hash(contract),turns:0,mode:'--selected-hearth-services'}});
  assert.equal(reuse.decision,'reuse',JSON.stringify(reuse.reasons));
}
async function verifySite(prefix) {
  let native = archived ? undefined : await checked(prefix+'native.json');
  const pair = await checked(prefix+'pair.json'), report = await checked(prefix+'report.json');
  const { scope, placement, paving, planBytes, proposal } = pair, plan = JSON.parse(planBytes);
  const earlier=historicLighthouse && prefix==='site-2/';
  let request;
  if (earlier) {
    // The transferred original pair predates the CLI summary. Verify the raw
    // descriptor, before banks and actual consecutive stages at their own pins.
    await earlierLighthouse(prefix,report);
    const site=await checked(prefix+'site.json'), before=await checked(prefix+'before.json');
    const pending=await checked(prefix+'pending-source.json');
    for (const f of ['site.json','before.json','pair.json','placement-contract.json','authored-doors.json'])
      assert.equal(native.files[f],references[prefix+f]);
    assert.deepEqual(await checked(prefix+'placement-contract.json'),contract);
    assert.deepEqual(await checked(prefix+'authored-doors.json'),[panel]);
    assert.equal(native.files['original.json'],sourceVersion);
    assert.equal(native.planning,'d53c152c2d69032c9c816c2ac4a84895aea33603');
    assert.deepEqual([pending.canonicalId,pending.sourceVersion,pending.contractSha256,pending.turns],
      [canonicalId,sourceVersion,hash(contract),0]);
    assert.deepEqual([site.id,site.biome,site.classification],[scope.site,source.biome,'village']);
    assert.deepEqual(native.scope,scope);
    assert.deepEqual(native.plot,report.plot);
    assert.deepEqual([sha(placement),sha(paving)],[native.placementSha256,native.pavingSha256]);
    assert.equal(report.pairPin,references[prefix+'pair.json']);
    request={before};
  } else if (archived) {
    // Exact stock registry pins and a current owner lifecycle on these bytes; no invented request.
    const checkedArchive = await verifyReviewedArchiveSite({pairBytes:await checkedRaw(prefix+'pair.json'),sourceBytes:raw,
      measurementBytes:references[prefix+'measurement.json'] ? await checkedRaw(prefix+'measurement.json') : undefined,
      lifecycleBytes:await checkedRaw(prefix+'lifecycle.json'),harnessBytes:await readFile(lifecycleHarness),build:lifecycleBuild()});
    assert.deepEqual(checkedArchive.scope,scope);
    // Archived measurement pins its historical intrinsic independently. The current exact source / contract
    // are rebuilt above; do not require a historical report to masquerade as that current proof.
    if (checkedArchive.pendingIntrinsic) assert.deepEqual(checkedArchive.pendingIntrinsic,
      {sha256:authored.archivedNativeMeasurementIntrinsicSha256,builderHead:pins.expectedBuilderHead,settlement:'village'});
    native = {planSha256:checkedArchive.planSha256, beforeSha256:checkedArchive.beforeSha256};
    request = {before:openVillagePlacementStage(placement,scope).stage.before};
    assert.equal(report.pairPin, references[prefix+'pair.json']);
  } else {
    request = await checked(prefix+'request.json');
    assert.equal(references[prefix+'request.json'],native.inputSha256);
    assert.equal(hash(request.site),native.siteSha256);
    assert.equal(request.siteSha256,native.siteSha256);
    assert.equal(request.beforeSha256,plan.beforeSha256);
    assert.equal(request.site.classification,'village');
    assert.equal(request.site.id,scope.site);
    assert.equal(request.seed,scope.seed);
    assert.equal(request.site.biome,source.biome);
    assert.equal(request.producer,producer);
    if (currentLighthouse || paired || ticketFile) {
      const reacquired=openBankSite(request);
      assert(reacquired,'Site and before banks must independently rederive from stock');
      assert.deepEqual([reacquired.seed,reacquired.site],[scope.seed,request.site]);
    } else if (direct) {
      const acquired = await checked(prefix+'acquisition.json');
      if (lighthouse) {
        const [match]=acquired.regions.filter(r=>r.descriptor?.id===scope.site);
        assert.deepEqual([acquired.seed,acquired.generator,match.descriptor,acquired.beforeSha256],
          [scope.seed,scope.generator,request.site,request.beforeSha256]);
      } else assert.deepEqual([acquired.seed,acquired.generator,acquired.site,acquired.siteSha256,acquired.beforeSha256],
        [scope.seed,scope.generator,request.site,request.siteSha256,request.beforeSha256]);
    }
    assert.deepEqual(request.source,native.source);
    assert(native.ok && native.sourceUnchanged && !native.admitted && native.authority==='detached-only');
    if (gallery || direct) assert.deepEqual(native.pendingIntrinsic,{sha256:currentLighthouse?(authored.installedIntrinsicSha256 ?? physical):physical,builderHead:pins.expectedBuilderHead,settlement:'village'});
    else assert.equal(native.pendingIntrinsic,undefined);
    assert.deepEqual(native.proposal, proposal);
    assert.equal(native.pairSha256, references[prefix+'pair.json']);
    assert.equal(report.pairPin, native.pairSha256);
  }
  assert.equal(sha(planBytes), native.planSha256);
  assert.equal(report.planSha256, native.planSha256);
  assert.equal(plan.kind, 'mythwrought.settlement-prestige.v1');
  assert.equal(settlementClassForSite(scope.site),'village');
  assert.equal(scope.generator,'mythwrought-world-ascension-v120');
  assert.deepEqual(plan.scope, scope);
  const [dx,dy,dz] = doors[0].at;
  assert(paired ? dz===4 : alder ? dz===2 : [0,1].includes(dz));
  const [ox,oy,oz] = plan.pose.origin;
  // Stock house positions of the authored source at this pose. At turn zero this is the plain origin offset.
  const { at:worldAt, playerAt } = housePositions({original:source},{...plan.pose,turns,entrances:[{facing:['north','east','south','west'][turns]}]});
  // A recessed entrance prepends the original authored porch to the exterior proposal.
  if (dz===1) assert.deepEqual(plan.approaches[0][0],worldAt([dx,dy,0]));
  assert.deepEqual(proposal, { kind:plan.kind, scope, beforeSha256:plan.beforeSha256, original:plan.original,
    pose:plan.pose, road:plan.road, approach:plan.approaches[0].slice(dz), ...(plan.caveBearing&&{caveBearingColumns:plan.caveBearing.columns.map(({x,z})=>[x,z])}), ...(plan.forestTrees&&{forestTreeContacts:proposal.forestTreeContacts}), ...(plan.snowTrees&&{snowTreeContacts:proposal.snowTreeContacts}) });
  assert.deepEqual(report.scope, scope);
  assert.deepEqual(plan.original, { canonicalId, sourceVersion });
  if (!earlier && !archived) assert.deepEqual(native.source, { ...plan.original, placementContractSha256:hash(contract), ...((paired||ticketFile)&&{turns}) });
  assert.equal(plan.pose.turns, turns);
  assert.equal(plan.approaches.length, 1);
  assert.deepEqual(plan.approaches[0].at(-1),plan.road.route[0]);
  const supportKeys = paired ? ['recessLanding','caveFoundation'] : lighthouse ? ['derivedApproachFill'] : recessed || wispglass ? ['recessLanding','derivedApproachFill'] : [];
  assert(!Object.keys(plan).some(k => !['kind','scope','beforeSha256','original','pose','approaches','volumeSha256',
    'volumeCells','cuts','foundation','road','caveBearing','forestTrees','snowTrees',...supportKeys].includes(k)), 'Special support or access needs separate review');
  assert(plan.volumeCells > 0 && plan.road.cells.length && consecutiveVillageRoadStages(placement,paving,scope));
  const placed = openVillagePlacementStage(placement,scope).stage, paved = openVillagePlacementStage(paving,scope).stage;
  assert.equal(hash(placed.before),plan.beforeSha256);
  if(plan.caveBearing)checkCaveBearing(plan,placed,paved,contract,report.identity.biome);
  if(plan.forestTrees||plan.snowTrees)checkGeneratedTreeBearing(plan,proposal,placed,paved,contract,report.identity.biome);
  assert.equal(report.beforeSha256,plan.beforeSha256);
  if (!earlier) assert.equal(native.beforeSha256,plan.beforeSha256);
  assert.deepEqual(Object.keys(placed.before).sort(), ['base','manual14','pack2','pack3','pack5','profile']);
  assert.deepEqual(JSON.parse(placed.before.base[0]).edits,[]);
  assert(['pack2','manual14','pack5','pack3'].every(k=>placed.before[k].every(v=>v===null)));
  assert(!placed.extension && !paved.extension);
  assert.deepEqual(request.before,placed.before);
  assert.deepEqual(placed.staged,paved.before);
  assert.deepEqual(placed.plots,[{...plan.original,...plan.pose}]);
  assert.deepEqual(placed.plots,paved.plots);
  if (lighthouse) {
    if (earlier) assert.deepEqual([hash(placed.staged),hash(paved.before),hash(paved.staged)],
      [native.placedSha256,native.pavingBeforeSha256,native.pavedSha256]);
    const [x,feet,z]=proposal.approach[0];
    const support=plan.derivedApproachFill;
    if (support!==undefined) {
      assert(validPrestigeApproachFill(support,proposal.approach));
      assert.deepEqual(support,[{x,z,fromY:feet-1,toYExclusive:feet}]);
      assert.deepEqual([x,feet,z],worldAt([dx,0,-1]));
      assert(!plan.foundation.some(f=>f.x===x && f.z===z));
      assert(!plan.cuts.some(c=>c.at[0]===x && c.at[2]===z));
    }
    for (const stage of [placed,paved]) {
      const edits=JSON.parse(stage.staged.base[0]).edits;
      assert.deepEqual(edits.filter(e=>e[0]===x && e[2]===z),support ? [[x,feet-1,z,BLOCK.STONE]] : []);
    }
    assert(plan.foundation.reduce((n,r)=>n+r.toYExclusive-r.fromY,0)+plan.cuts.length+(support?.length??0)<=contract.maxFoundationCells);
  }
  if (recessed || wispglass) {
    // Exact unoccupied recess only. Support must be in the normal placement edits, still present
    // after paving, and walked at its finished level. No caller-proposed support is admissible.
    const [lip,tread] = plan.approaches[0];
    if (alder) {
      assert.equal(plan.recessLanding?.kind,'one-block');
      assert.equal(plan.derivedApproachFill,undefined);
      assert.deepEqual(plan.approaches[0].slice(1,3),[[ox+dx,oy,oz],[ox+dx,oy,oz-1]]);
    }
    assert.deepEqual(lip,[ox+dx,oy+1,alder ? oz+1 : oz]);
    assert.equal(tread[0],lip[0]);
    assert.equal(tread[2],lip[2]-1);
    const at = [lip[0],oy,lip[2]];
    const row = ([x,y,z])=>({x,z,fromY:y-1,toYExclusive:y});
    const natural = plan.recessLanding?.kind==='natural';
    assert.deepEqual(plan.recessLanding,natural ? {at,kind:'natural'} : {at,kind:'one-block',rows:[row(lip)]});
    const support = natural ? [] : [row(lip)];
    if (plan.derivedApproachFill !== undefined) {
      assert.equal(tread[1],oy);
      support.push(row(tread));
      assert.deepEqual(plan.derivedApproachFill,support);
    }
    // Check both columns even when the supplied plan claims a natural step. A missing
    // support declaration must not turn a real staged edit into a natural landing.
    // Wispglass only: generated forest-tree clearing above the approach is its own record (checkGeneratedTreeBearing).
    const treeCleared = new Set(wispglass ? (plan.forestTrees?.cells??[]).map(c=>c.slice(0,3).join()) : []);
    for (const stage of [placed,paved]) {
      const edits = JSON.parse(stage.staged.base[0]).edits.filter(e=>!treeCleared.has(e.slice(0,3).join()));
      for (const [x,feet,z] of plan.approaches[0].slice(0,alder?3:2)) {
        const expected = support.some(f=>f.x===x && f.z===z) ? [[x,feet-1,z,BLOCK.STONE]] : [];
        assert.deepEqual(edits.filter(e=>e[0]===x && e[2]===z),expected);
      }
    }
    for (const {x,z,fromY:y} of support) {
      assert(!plan.foundation.some(f=>f.x===x && f.z===z && f.fromY<=y && f.toYExclusive>y));
      assert(!plan.cuts.some(c=>c.at[0]===x && c.at[1]===y && c.at[2]===z));
    }
    assert(plan.foundation.reduce((n,r)=>n+r.toYExclusive-r.fromY,0)+plan.cuts.length+support.length<=contract.maxFoundationCells);
  }
  assert.deepEqual(paved.road,plan.road.cells);
  assert.deepEqual(report.plot,placed.plots[0]);
  assert(!report.settlementApproval && !report.catalogApproval);
  const { origin } = plan.pose;
  assert.deepEqual(report.mounted.walk.entrance.at,worldAt(doors[0].at));
  if (turns!==0 || report.orientation!==undefined) {
    const pose = orientPrestigeOriginal(source,placed.plots[0],contract), { at, facing } = report.mounted.walk.entrance;
    assert.deepEqual(report.orientation,{...pose.orientation,roadEndFacesDoor:pose.facesDoor(report.route[0])});
    assert.deepEqual({at,facing},pose.threshold);
  }
  assert(report.mounted.walk.forward.ok && report.mounted.walk.reverse.ok);
  assert.deepEqual([report.identity.biome,report.identity.classification,report.identity.id],[source.biome,'village',scope.site]);
  const seal = earlier ? await input(prefix+'seal.json') : await readFile('nonblock-stage-assets.json');
  assert.equal(sha(seal),report.manifestPin);
  const shell = await readFile('sw-m5.js','utf8');
  assert.equal(report.release,shell.match(/const ASSET_RELEASE='([^']+)'/)[1]);
  assert.equal(report.worker.release, report.release);
  assert.equal(report.worker.count,Object.keys(JSON.parse(seal).assets).length-2);
  const stages = [sha(placement),sha(paving)];
  assert.deepEqual(report.expected,stages);
  assert.deepEqual(report.errors,[]);
  assert(report.ok && report.settingsSave==='World edits verified and saved' && report.originClosed==='ECONNREFUSED');
  // Preserve corroboration from Chromium itself alongside the original unchanged report.
  const launch = await checked(prefix+'launch.json');
  assert.equal(launch.reportSha256,references[prefix+'report.json']);
  assert.equal(launch.launcherSha256,sha(await readFile('tests/civ-prestige-initial-road-browser.mjs')));
  checkColdCustody(report.browserCustody,launch);
  if(paired&&report.warmTerrainProbeAttached){
    const observer=await input(prefix+'observer.mjs'), observerPin=references[prefix+'observer.mjs'];
    assert.equal(sha(observer),observerPin);
    const observerReview=await checked(prefix+'observer-review.json');
    assert.deepEqual(observerReview,{kind:'read-only-render-trace-wrapper',observerSha256:observerPin,stockLauncherSha256:launch.launcherSha256});
    // An observed stock run has its real wrapper and source recorded.
    // The owner independently reviews the difference; it isn't a stock launcher signature.
    assert(report.warmTerrainProbeAttached && observerPin!==launch.launcherSha256);
  }
  assert.equal(launch.sessions.length,2);
  const [warm,cold] = launch.sessions;
  assert.match(warm.visits[0],/^http:\/\/127\.0\.0\.1:\d+\/preboot$/);
  const preview = new URL('/?alpha-preview',warm.visits[0]).href;
  assert.deepEqual(warm.visits,[warm.visits[0],preview]);
  assert.deepEqual(cold.visits,[preview]);
  assert(launch.launcherModifiedMs <= warm.createdMs && warm.createdMs <= launch.frontMs &&
    launch.frontMs < launch.returnMs && launch.returnMs < cold.createdMs && warm.modifiedMs < cold.createdMs &&
    cold.createdMs <= launch.reportMs && warm.name !== cold.name);
  for (const session of launch.sessions) {
    assert.match(session.sha256,/^[0-9a-f]{64}$/);
    assert(!sessionHashes.has(session.sha256) && session.bytes>0);
    sessionHashes.add(session.sha256);
  }
  const banks = Object.fromEntries(Object.entries(paved.staged).map(([k,v])=>[k,hash(v)]));
  assert.equal(Object.keys(banks).length,6);
  let panels;
  if (lighthouse) {
    const {state,blockId}=resolvePack2BuilderAsset(panel.asset,(panel.yaw+turns)%4,{open:panel.initialOpen});
    const cells=panel.cells.map(worldAt);
    for (const stage of [placed,paved]) {
      const bank=JSON.parse(stage.staged.pack2[0]);
      assert.equal(bank.seed,scope.seed);
      for (const at of cells) assert.deepEqual(bank.cells.filter(c=>c.slice(0,3).join()===at.join()),[[...at,blockId,state]]);
    }
    const lights=source.placements.filter(p=>p.role==='lighting');
    assert(lights.length===1 && lights[0].asset==='live:crystal');
    const crystal=worldAt(lights[0].at), {approach,stairs,upperWalk}=identity.upperRoute;
    assert.deepEqual(stairs.at(-1).landing,upperWalk[0]);
    const upper=[approach,...stairs.map(s=>s.landing),...upperWalk.slice(1)].map(p=>{
      const [x,y,z]=worldAt(p);return [x+.5,y,z+.5];
    });
    assert.deepEqual(report.route.slice(-upper.length),upper);
    assert.deepEqual(report.mounted.beacon,access.beacon);
    assert.deepEqual(report.beacon,{intrinsicPin:earlier?references[prefix+'intrinsic.json']:currentLighthouse?(authored.installedIntrinsicSha256 ?? physical):physical,
      contractPin:hash(contract),doorPin:hash([panel]),cells,state,crystal,deck:upper.at(-1)});
    panels=[...cells.map(at=>({at,purpose:'authored-entrance',id:blockId})),{at:crystal,purpose:'beacon',id:BLOCK.CRYSTAL}];
  }
  const features = lighthouse ? panels : alder || paired ? [] : wispglass ?
    source.placements.filter(p=>p.role==='furnishing' && p.asset==='live:wood').map(p=>({at:worldAt(p.at),purpose:p.purpose,id:BLOCK.WOOD})) :
    source.placements.filter(p=>p!==trim && p.purpose && (!recessed || p.role==='furnishing')).map(p=>({at:worldAt(p.at),purpose:p.purpose,
    id:p.asset==='live:dirt'?BLOCK.DIRT:BLOCK.WOOD}));
  if (recessed && !alder) assert.deepEqual(features.map(f=>f.purpose),exhibits);
  else if (wispglass) assert.deepEqual(features.map(f=>f.purpose),wispglassExhibits);
  else if (!lighthouse && !alder && !paired) assert(features.some(f=>f.purpose==='potting-table') && features.some(f=>f.purpose==='decorative-potting-soil'));
  for (const readback of [report.before,report.saved,report.cold]) {
    assert.deepEqual(readback,{revisions:[1,2,2],expected:stages,name:report.identity.name,
      roads:paved.road.map(c=>c.at.join(',')),blocks:paved.road.map(()=>71),features,faults:[],banks});
  }
  const { route } = report;
  const covers = ([x,y,z]) => route.some(([u,v,w])=>Math.floor(u)===x && Math.floor(w)===z && Math.abs(y-v)<.18);
  assert(paved.road.every(({at:[x,y,z]})=>covers([x,y+1,z])));
  assert(plan.road.route.every(covers) && plan.approaches[0].every(covers));
  assert(accessObligations.browserPortals.every(p=>covers(worldAt(p.at))));
  if(paired){
    const proof=await checked(prefix+'supplemental-interior-native.json');
    verifyDeepPassiveCompanion({source,plan,placed,paved,report,proof,reportSha256:references[prefix+'report.json']});
  }
  const stops = [...features];
  if (wispglass) {
    // The original fern base is a pack2 cell, not a base block: read it from both stock stages, then require an approach.
    const fern = source.placements.find(p=>p.asset==='pack2:013'), at = worldAt(fern.at);
    const {state,blockId} = resolvePack2BuilderAsset(fern.asset,0,{});
    for (const stage of [placed,paved]) {
      const bank = JSON.parse(stage.staged.pack2[0]);
      assert.equal(bank.seed,scope.seed);
      assert.deepEqual(bank.cells.filter(c=>c.slice(0,3).join()===at.join()),[[...at,blockId,state]]);
    }
    stops.push({at});
  }
  if (lighthouse || alder || mountainDisplay || paired || wispglass) {
    // Current-seal direct evidence must show the road aperture before both
    // captures and every authored owner somewhere on the actual walk. Never
    // mistake a complete-looking screenshot for a full residency record.
    const [rx,,rz]=report.route[0], sections=new Map();
    for(const item of source.placements){
      const r=physicalRegionAt(...worldAt(item.at));
      assert(r);
      sections.set(r.key,r);
    }
    const inView=[...sections.values()].filter(r=>Math.abs(r.cx-Math.floor(rx/16))<=2&&
      Math.abs(r.cz-Math.floor(rz/16))<=2).map(r=>r.key).sort();
    assert(inView.length);
    for(const view of [report.frontResidency,report.returnResidency]){
      assert.deepEqual(view.keys,inView);
      for(const [sample,n] of [[view.before,4],[view.after,1]]){
        assert(sample.ok&&sample.last.ready&&Number.isSafeInteger(sample.consecutive)&&sample.consecutive>=n);
        assert(Number.isSafeInteger(sample.last.frame)&&sample.last.frame>=sample.first.frame+n-1);
        for(const field of ['missing','pending','faults'])assert.deepEqual(sample.last[field],[]);
      }
      assert(view.after.last.frame>=view.before.last.frame);
    }
    const {keys,hits}=report.ownerCoverage;
    assert.deepEqual(keys,[...sections.keys()].sort());
    assert.deepEqual(hits.map(h=>h.key).sort(),keys);
    for(const h of hits){
      assert([h.x,h.feet,h.z].every(Number.isFinite)&&Number.isSafeInteger(h.count)&&h.count>=4);
      assert(Number.isSafeInteger(h.frame)&&h.frame>=report.frontResidency.after.last.frame&&
        h.frame<=report.returnResidency.after.last.frame);
    }
  }
  if (alder) {
    for (const stage of [placed,paved]) {
      const entries = JSON.parse(stage.staged.manual14[0]).entries.filter(e=>e.asset==='pack4:059');
      assert.equal(entries.length,displays.length);
      for (const cell of displays) {
        const {numericId,orientation,variant} = resolveHearthCell(cell);
        assert.deepEqual([numericId,orientation,variant],[172,0,null]);
        const at = worldAt(cell.at);
        assert.deepEqual(entries.filter(e=>e.at.every((v,i)=>v===at[i])),[{asset:cell.asset,numericId,at,orientation}]);
      }
    }
    stops.push(...displays.map(p=>({at:worldAt(p.at)})));
  }
  if (nursery) {
    // The browser re-reads the complete Manual 1/4 bank at boot, Save and cold.
    // Verify the exact native entry in both stages. Never assign a trim variant.
    const {numericId,orientation,variant} = resolveHearthCell(trim);
    const at = worldAt(trim.at);
    for (const stage of [placed,paved]) {
      const entries = JSON.parse(stage.staged.manual14[0]).entries;
      assert.deepEqual(entries.filter(e=>e.asset===trim.asset),[{asset:trim.asset,numericId,at,orientation,variant}]);
    }
    stops.push({at});
  }
  if (recessed || wispglass) for (const {at:[x,y,z]} of stops)
    assert(route.some(([a,b,c])=>Math.abs(Math.floor(a)-x)+Math.abs(Math.floor(c)-z)===1 &&
      b===y && source.walkable.some(([i,j,k])=>i+ox===Math.floor(a) && j+oy===b && k+oz===Math.floor(c))));
  const room=accessObligations.room;
  const corners = [room.min,room.max].map(playerAt);
  assert(route.at(-1).every((v,i)=>v>=Math.min(...corners.map(c=>c[i])) && v<Math.max(...corners.map(c=>c[i]))));
  for (const [trip,points] of [[report.inward,route],[report.outward,route.toReversed()]]) {
    assert.deepEqual(trip.completed.map(c=>c.point),points);
    for (const {point:[x,y,z],reached:p} of trip.completed) assert(p.seed===scope.seed && p.onGround &&
      p.creative===false && Math.abs(p.feet-y)<=.025 && Math.hypot(p.x-x,p.z-z)<=.18);
  }
  for (const [file,key] of [['front','front'],['inside','inside'],['returned','returnView']])
    assert.equal(sha(await input(prefix+file+'.png')),report[key]);

  if (direct && prefix==='site-1/') {
    const visual = authored.evidence.visual;
    assert.deepEqual([visual.report,visual.pair,visual.nativeSite,visual.plan,visual.scope,visual.pose],
      [references[prefix+'report.json'],report.pairPin,references[prefix+(archived?'lifecycle.json':'native.json')],report.planSha256,scope,plan.pose]);
    assert.deepEqual([visual.front,visual.inside,authored.exportedVisuals.sha256,authored.exportedVisuals.insideSha256],
      [report.front,report.inside,report.front,report.inside]);
    if (lighthouse || alder || mountainDisplay || paired || wispglass) {
      assert.equal(visual.returned,report.returnView);
      assert.equal(authored.exportedVisuals.returnedSha256,report.returnView);
      assert.equal(references['artifacts/'+report.returnView],report.returnView);
    }
    for (const digest of [visual.report,visual.pair,visual.nativeSite,visual.front,visual.inside])
      assert.equal(references['artifacts/'+digest],digest);
  }
  const siteScope = { ...scope, biome:source.biome, classification:'village', origin, turns,
    placementAuthority:'prestige', servicePath:'ordinary', placementSha256:stages[0], pavingSha256:stages[1],
    baselineSha256:plan.beforeSha256, runtimeDependenciesSha256:report.manifestPin,
    prestigePlanSha256:report.planSha256, prestigeBeforeSha256:plan.beforeSha256 };
  const gameplayArtifact = paired ? await checked(prefix+'combined-gameplay.json') : null;
  if(paired)assert.deepEqual(gameplayArtifact,{kind:'mythwrought.passive-gameplay-evidence.v1',
    exteriorBrowserSha256:references[prefix+'report.json'],
    stockNativeInteriorSha256:references[prefix+'supplemental-interior-native.json'],
    observerSha256:report.warmTerrainProbeAttached?references[prefix+'observer.mjs']:null});
  const evidence = {};
  for (const check of ['bearing','road','gameplay','settingsSave','offlineRecovery']) {
    const artifactSha256 = references[prefix+(['bearing','road'].includes(check)?'pair.json':check==='gameplay'&&paired?'combined-gameplay.json':'report.json')];
    evidence[check] = {artifactSha256, assertion:check};
  }
  return {schema:'mythwrought.production-qualification-receipt.v1',kind:'site',subject,scope:siteScope,evidence};
}

const first = await verifySite('site-1/');
if (witnessOnly) {
  // Preserve one complete witness for a later pair without entering either production writer.
  await mkdir(out);
  await writeFile(join(out,'site1.unsigned.json'),JSON.stringify(first),{flag:'wx'});
  await writeFile(join(out,'prefab.unsigned.json'),unsignedReceipt,{flag:'wx'});
  const status={status:'needs-independent-site',sitePins:[hash(first)],prefabReceiptSha256,
    approvalGranted:false,newlyAdmitted:0};
  await writeFile(join(out,'review.json'),JSON.stringify(status,null,2)+'\n',{flag:'wx'});
  console.log(status);
} else await preparePair();

async function preparePair() {
  const second = await verifySite('site-2/');
  for (const field of ['site','seed','placementSha256','pavingSha256','prestigePlanSha256','prestigeBeforeSha256'])
    assert.notEqual(first.scope[field],second.scope[field], 'Two independent Prestige sites required: '+field);
  assert.notEqual(first.evidence.gameplay.artifactSha256,second.evidence.gameplay.artifactSha256);
  const sites = [first,second], sitePins = sites.map(hash);
  const entry = {...subject,biome:source.biome,classes:['village'],placement:contract};
  if(unsignedOnly){
    await mkdir(out);
    for(const [name,value] of Object.entries({prefab:JSON.parse(unsignedReceipt),site1:first,site2:second,entry}))
      await writeFile(join(out,name+'.unsigned.json'),JSON.stringify(value),{flag:'wx'});
    const handoff=ticketFile?await handoffVerifiedPassiveTicket({entry,sites}):null;
    const status={status:'pending-independent-review',prefabReceiptSha256,sitePins,baselineApprovalsSha256:approvalsSha256,
      ...(handoff&&{admissionHandoff:handoff.state,readyEventSha256:handoff.eventSha256}),
      approvalGranted:false,newlyAdmitted:0};
    await writeFile(join(out,'review.json'),JSON.stringify(status,null,2)+'\n',{flag:'wx'});
    console.log(status);return;
  }
  const builderHead = pins.expectedBuilderHead;
  const ports = await openOriginalServiceProduction('assets/civilization/ordinary-desert-production',{builderHead,builderTree});
  assert(!ports.packet.admissions.some(r=>r.canonicalId===canonicalId));
  if (direct) {
    const {catalog,geometry} = ports;
    for (const rows of [catalog.sources,catalog.geometry.records])
      assert(!rows.some(r=>r.canonicalId===canonicalId || r.version===sourceVersion));
    assert(!Object.hasOwn(geometry,sourceVersion));
    catalog.sources.push({...original,sourceSelection:'bounded'});
    const {sourcePath,sourceExport,sourceBlob} = original;
    catalog.geometry.records.push({canonicalId,version:sourceVersion,sourcePath,sourceExport,sourceBlob,
      producerId:source.id,bytes:raw.length});
    geometry[sourceVersion]='ordinary-desert-production/services';
  } else {
    const producerCatalog = JSON.parse(gunzipSync(await readFile('assets/civilization/'+producer+'/catalog.json.gz')));
    assert.equal(producerCatalog.geometry.builderTree,builderTree);
    for (const [from,to] of [[producerCatalog.sources,ports.catalog.sources],
        [producerCatalog.geometry.records,ports.catalog.geometry.records]]) {
      const matches = from.filter(r=>r.canonicalId===canonicalId && r.version===sourceVersion);
      assert.equal(matches.length,1);
      assert(!to.some(r=>r.canonicalId===canonicalId));
      to.push(matches[0]);
    }
    ports.geometry[sourceVersion] = producer;
  }
  const ref = pin => 'sha256:'+pin+'#'+canonicalId;
  await mkdir(out);
  const status = await writeOriginalServiceProduction({...ports,output:join(out,'pending-only'),builderHead,builderTree,
    payloads:new Map([[sourceVersion,raw]]), candidateOnly:true, entries:[{...entry, native:ref(candidate.artifactSha256),
      originalVisual:ref(candidate.artifactSha256), functional:ref(first.evidence.gameplay.artifactSha256), placementReceipt:ref(sitePins[0]),
      prefabQualificationReceiptSha256:prefabReceiptSha256, siteQualificationReceiptsSha256:sitePins}]});
  for (const [name,value] of Object.entries({prefab:JSON.parse(unsignedReceipt),site1:first,site2:second,entry}))
    await writeFile(join(out,name+'.unsigned.json'),JSON.stringify(value),{flag:'wx'});
  const summary = {status:'pending-independent-review', ...status, prefabReceiptSha256,sitePins,
    baselineApprovalsSha256:approvalsSha256,
    approvalGranted:false, newlyAdmitted:0};
  await writeFile(join(out,'review.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
  console.log(summary);
}

/** This function is below the actual stock prefab and both complete site checks.
 * Its verifier can acknowledge only the exact receipts just produced there. */
async function handoffVerifiedPassiveTicket({entry,sites}){
  const {recordAdmissionSiteDeposit,assessAdmissionTicketHandoff}=await import('./admission-ticket-handoff.mjs');
  const {exactCurrentBuild}=await import('./compile-passive-admission-ticket.mjs');
  const ticketBytes=await readFile(ticketFile);
  assert.equal(sha(ticketBytes),ticketSha);
  const ticket=JSON.parse(ticketBytes),currentBuild=await exactCurrentBuild();
  assert.deepEqual(ticket.build,currentBuild,'A receiving build change requires independent compatibility outside this same-build automatic flow');
  assert.deepEqual(ticket.obligations.receiptRoom,accessObligations.room.id??(lighthouse?accessObligations.room.use:undefined));
  assert.deepEqual(ticket.obligations.browserInteriorPortals,accessObligations.indoorBrowserPortals.map(p=>p.at));
  assert.deepEqual(ticket.obligations.requireSupplementalStockNativeInterior,accessObligations.nativeInterior.map(({from,to,at})=>({from,to,at})));
  const trustedReceipts=new Map([[prefabReceiptSha256,Buffer.from(unsignedReceipt)],...sites.map(site=>[hash(site),Buffer.from(JSON.stringify(site))])]);
  const artifacts=new Map(Object.entries(references).map(([name,pin])=>[pin,name]));
  const readArtifact=async pin=>trustedReceipts.get(pin)??(artifacts.has(pin)?input(artifacts.get(pin)):null);
  const verifiedSlots=new Map(),deposits=[];
  for(const [slotIndex,site] of sites.entries()){
    const prefix='site-'+(slotIndex+1)+'/',nativeDeposit=await checked(prefix+'admission-native-deposit.json');
    const observed=await checked(prefix+'admission-browser-observation.json');
    if(lighthouse)verifyLighthouseTicketSite({source,profile:passiveProfile,obligations:ticket.obligations,
      report:await checked(prefix+'report.json'),beaconEvidence:access.beacon,door:panel,
      intrinsicPin:authored.installedIntrinsicSha256??physical,contractPin:hash(contract)});
    assert.deepEqual(observed,{schema:'mythwrought.admission-browser-observation.v1',ticketSha256:ticketSha,slotIndex,
      nativePairSha256:references[prefix+'pair.json'],reportSha256:references[prefix+'report.json'],
      launchSha256:references[prefix+'launch.json'],authority:false});
    const deposit=await recordAdmissionSiteDeposit({ticketBytes,expectedTicketSha256:ticketSha,slotIndex,
      requestSha256:references[prefix+'request.json'],nativePairSha256:references[prefix+'pair.json'],
      siteReceiptSha256:hash(site),readArtifact,nativeDeposit});
    verifiedSlots.set(hash(site),JSON.stringify(ticket.siteSlots[slotIndex]));deposits.push(deposit);
    await writeFile(join(out,'site'+(slotIndex+1)+'.admission-deposit.json'),JSON.stringify(deposit)+'\n',{flag:'wx'});
  }
  const {packet}=await openOriginalServiceProduction('assets/civilization/ordinary-desert-production',
    {builderHead:pins.expectedBuilderHead,builderTree});
  const existing=packet.admissions.find(x=>x.canonicalId===canonicalId);
  const handoff=await assessAdmissionTicketHandoff({ticketBytes,expectedTicketSha256:ticketSha,entry,prefabReceiptSha256,
    deposits,readArtifact,currentBuild,existing,
    verifyAssertion:({receipt,check,reference,bytes})=>{
      const checked=trustedReceipts.get(receipt.sha256);
      return Boolean(checked)&&hash(JSON.parse(checked).evidence[check])===hash(reference)&&sha(bytes)===reference.artifactSha256;
    },
    verifyObligations:({site,slot})=>verifiedSlots.get(site.sha256)===JSON.stringify(slot)});
  await writeFile(join(out,'admission-handoff.json'),JSON.stringify(handoff,null,2)+'\n',{flag:'wx'});
  return handoff;
}
