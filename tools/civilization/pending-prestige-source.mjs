import {isOpenRecess,openRecessPlacement} from './open-hearth-recess.mjs';
// Developer input for the existing read-only frontage screen. No catalog admission or site authority.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { isHearthLiveMaterial, resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources, readPinnedHearthDoors } from './pinned-builder-sources.mjs';
import { inspectPack5SourceAdmissibility } from './prestige-pack5-source-precheck.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const hash=value=>sha(JSON.stringify(value));
const check=(ok,message)=>{if(!ok)throw Error(message);};
const classes=['village','town','city'];
// Copperdate's frozen residential evidence. Pin the ordered fixture patches and the
// final door-successor overlay separately. Neither digest is a placement receipt.
const copperdate={
  id:'r1:house:desert:small:013',
  version:'b96cc816b3f8f9d2ebca4ca86c8bdac24373e9a9ff6f463645a56d02dec3e643',
  contract:'f4ed48c5eeaa6089d7a79c260bc30628bc5e494e4d1ee512992b9976857eb5e2',
  fixture:'71c1e70e0858c0eaf55c46a174eb5872115b41bb2ed4c455cc12d416fa8fcbc7',
  overlay:'8830992ea7915dd331b82bec66ca34611067cecacce63fc82583773dfc2add31',
};
// The stage codec rejects a repeated original type except for houses (placement-stage.mjs).
// Reject an already occupied type before opening terrain. No match here is never a site grant.
export function occupiedOriginalType(plots,id) {
  const type=key=>/^r[1-4][ab]?:([a-z0-9-]+):[a-z-]+:(small|medium|large):\d+$/.exec(key)?.[1];
  const wanted=type(id);
  return wanted && wanted!=='house' ? plots.find(plot=>type(plot.canonicalId)===wanted)?.canonicalId : undefined;
}

// Run once per batch. All code loaded below comes from the pinned checkout, never an input export name.
export async function openPendingPrestigeSources(builder,production) {
  const frozen=await openPinnedBuilderSources(builder);
  check(frozen.builderHead===pins.expectedBuilderHead,'foreign-builder');
  const load=name=>import(pathToFileURL(resolve(builder,name)));
  const {createHearthFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs');
  const {planBuildingPlacement,createPlacementContract}=await load('src/building-pool/unified/placement.mjs');
  const overlays=new Map();
  async function inspect(canonicalId) {
    const original=frozen.sources.get(canonicalId), registered=production.catalog.get(canonicalId);
    check(original && registered,'unknown-original');
    const sourceVersion=original.version, subject={canonicalId,sourceVersion};
    requireNewAlphaBuilding(subject);
    check(!registered.sourceVersion && !registered.placement && registered.settlements.length===0,'occupied-production-row');
    check(frozen.git('rev-parse',frozen.builderHead+':'+original.sourcePath)===original.sourceBlob,'changed-producer');
    const {entry,fixture,blueprint}=await frozen.inherited.inspectPlacementSource(canonicalId,sourceVersion);
    check(authenticatePinnedBlueprint(blueprint,original)===sourceVersion,'requires-separate-payload-version');
    const {category,biome,size}=entry;
    assert.deepEqual([registered.category,registered.biome,registered.size,entry.sourceVersion],[category,biome,size,sourceVersion]);
    const eligibleClasses=classes.filter(c=>isSettlementSizeEligible(c,size));
    const ordinaryClasses=eligibleClasses.filter(classification=>production.acceptsSite({biome,classification}));
    if(category==='theater' && !fixture && ordinaryClasses.includes('village')) {
      const {singleTheaterContract}=await import('./paired-theater-frontage.mjs');
      const {createTradeFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs');
      const {placement,targets,turnContracts,refusedTurns}=singleTheaterContract(blueprint,original,createTradeFixtureContract);
      const contractSha256=hash(placement);
      return {report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,sourcePath:original.sourcePath,
        sourceBlob:original.sourceBlob,contractSha256,turns:placement.orientations[0],turnContracts,refusedTurns,
        dimensions:placement.dimensions,contacts:placement.foundations.length,
        entrance:placement.entrances[0],targets,voxels:blueprint.voxels.length,state:'pending-source-derived',
        basis:'single-trade-constructor',initialRequest:{producer:'frozen-builder',source:{...subject,placementContractSha256:contractSha256,turnContracts}},
        receiver:'--pending-theater',requires:['prefab-receipt','site-evidence','owner-review']},
        retainedRefusal:'requires-initial-theater-receiver'};
    }
    const portals=blueprint.portals?.filter(p=>p.from==='outside');
    const deep=!fixture && category==='greenhouse' && isOpenRecess(blueprint);
    if(!Array.isArray(blueprint.placements) || !Array.isArray(blueprint.walkable) || portals?.length!==1 ||
      portals[0].passable!==true || (portals[0].at[2]!==1&&!deep))
      return {report:{...subject,category,biome,size,eligibleClasses,ordinaryClasses,state:'refused',
        reason:'requires-different-entrance-receiver',outside:portals?.map(p=>p.at)??[]}};
    const contacts=blueprint.placements.filter(p=>p.role==='foundation').length;
    check(contacts>0,'no-authored-footing');
    // Same non-fixture standard entrance constructor and limits as qualify-residential-building-family.
    // This derivation is only a geometry candidate. It never substitutes for an intrinsic receipt.
    const turns=fixture ? fixture.testedSite.turns : 0;
    const placement=deep ? openRecessPlacement(blueprint,sourceVersion,createPlacementContract) :
      createHearthFixtureContract(blueprint,{sourceVersion,turns,
      maxFoundationCells:fixture ? fixture.placement.maxFoundationCells : contacts*4});
    assert.deepEqual(placement.dimensions,original.dimensions);
    let witness=null;
    if(fixture){
      const prior=fixture.testedSite;
      assert.deepEqual(placement,fixture.placement);
      const raw=await readFile(resolve(builder,'docs/building-pool/unified',prior.evidence));
      check(sha(raw)===prior.evidenceSha256,'stale-native-evidence');
      const matches=JSON.parse(raw).rows.filter(row=>row.canonicalId===canonicalId && row.version===sourceVersion);
      check(matches.length===1,'missing-unique-native-source');
      const [r]=matches;
      assert.deepEqual([r.origin,r.turns,r.contactColumns,r.entrances??[r.entrance],r.replay.snapshotSha256??r.replay.snapshotDigest],
        [prior.origin,turns,contacts,prior.entrances,prior.snapshotSha256]);
      witness={file:prior.evidence,sha256:prior.evidenceSha256,snapshot:prior.snapshotSha256};
    }
    const contractSha256=hash(placement);
    const report={...subject,sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,category,biome,size,
      eligibleClasses,ordinaryClasses,contractSha256,turns,contacts,dimensions:placement.dimensions,
      entrance:placement.entrances[0],basis:fixture?'frozen-fixture':deep?'open-recess-intrinsic':'standard-intrinsic-constructor',witness};
    let mounted;
    try {
      const paired=original.pairedDoorOverlay;
      let review={};
      if(canonicalId===copperdate.id){
        check(!paired && sourceVersion===copperdate.version && contractSha256===copperdate.contract,
          'stale-copperdate-source');
        const {nativeHearthOverlay}=await import('./native-hearth-overlay.mjs');
        const {auditM1PhysicalSources}=await load('src/building-pool/roadmap-1a/m1-physical-sources.mjs');
        const {overrides}=nativeHearthOverlay(blueprint,{buildHearthsDoorSuccessor,auditM1PhysicalSources});
        const binding={sourceVersion,overrides};
        check(overrides.length===835 && hash(binding)===copperdate.fixture,'stale-copperdate-fixtures');
        review={fixtureOverlays:{[canonicalId]:binding}};
      } else if(paired){
        const doors=await readPinnedHearthDoors(original,blueprint,load,overlays);
        review={doorOverlays:{[canonicalId]:doors}};
      }
      mounted=buildReviewedHearthOverlay(blueprint,sourceVersion,review,buildHearthsDoorSuccessor);
      report.doorCount=mounted.doors.length;
      report.doorSha256=hash(mounted.doors);
      report.overlaySha256=hash(mounted);
      if(canonicalId===copperdate.id)check(report.overlaySha256===copperdate.overlay,'stale-copperdate-overlay');
      report.pack5=inspectPack5SourceAdmissibility({...subject,blueprint,mountedOverlay:mounted,expectedOverlaySha256:report.overlaySha256});
      check(report.pack5.state==='verified','unresolved-pack5-source');
      for(const cell of mounted.staticPlacements) {
        if(isHearthLiveMaterial(cell.asset))continue;
        const shape=resolveHearthCell(cell);
        if(turns && (shape.sourcePack===1 || shape.sourcePack===4))
          resolveHearthCell({...cell,orientation:(shape.orientation+turns)%4});
      }
    } catch(error) {
      return {report:{...report,state:'refused',reason:error.message.slice(0,200)}};
    }
    report.state='pending-source-derived';
    report.freshOrdinary=ordinaryClasses.length?'requires-exact-site':'unsupported-ordinary-biome-and-size';
    report.requires=['prefab-receipt','site-evidence','owner-review'];
    report.candidate={...subject,contractSha256,source:'frozen-builder-pending'};
    // No production classes are assigned. The scoped view is local to a read-only road job.
    function forScreen(candidate,site){
      check(candidate.source==='frozen-builder-pending' && candidate.canonicalId===canonicalId && candidate.sourceVersion===sourceVersion &&
        candidate.contractSha256===contractSha256 && hash(placement)===contractSha256 &&
        hash(blueprint)===sourceVersion,'stale-pending-source');
      const {classification}=site;
      check(eligibleClasses.includes(classification) && site.biome===biome,'incompatible-pending-class-or-biome');
      const row=Object.freeze({...subject,category,biome,size,settlements:Object.freeze([classification]),placement});
      const matches=(id,o)=>id===canonicalId && o?.version===sourceVersion && o.settlement===classification;
      return Object.freeze({get:id=>id===canonicalId?row:null,
        loadBlueprint:async(id,o)=>matches(id,o)?structuredClone(blueprint):null,
        planPlacement:(id,o,terrain)=>matches(id,o)&&o.turns===turns?
          planBuildingPlacement(placement,{origin:o.origin,turns},terrain):null});
    }
    return {report,forScreen,mounted};
  }
  return {builderHead:frozen.builderHead,builderTree:frozen.builderTree,async inspect(id){
    const start=performance.now();
    let item;
    try { item=await inspect(id); }
    catch(e){ item={report:{canonicalId:id,state:'refused',reason:e.message.slice(0,200)}}; }
    Object.assign(item.report,{milliseconds:Math.round(performance.now()-start),grantsPlacementAuthority:false,admitted:false});
    return item;
  }};
}
