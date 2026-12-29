// Read-only evidence for pinned medium barracks. No writer dispatch,
// placement authorization, registration, site selection or one-site fallback.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {requireNewAlphaBuilding} from '../../src/civilization/alpha-building-scope.mjs';
import {deriveGuardPost,createGuardRoutine,createGuardDutyCheck} from '../../src/civilization/barracks-guard-post.mjs';
import {originalModulePlacement} from '../../src/civilization/original-module-placement-contract.mjs';
import {originalModuleStaticPlacements} from '../../src/civilization/settlement-materializer.mjs';
import {smallBarracksSource} from '../../src/civilization/small-barracks-sources.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {settlementClassForSite} from '../../src/civilization/settlement-identity.mjs';
import {VILLAGE_ROAD_PAVING_ID} from '../../src/civilization/village-road.mjs';
import {resolveHearthCell} from '../../src/civilization/hearth-materializer.mjs';
import {BLOCK} from '../../src/voxel.mjs';
import {FIXED_STEP} from '../../src/mobs/engine.mjs';
import {saveFingerprint} from '../../src/persistence.mjs';
import {nativeOwnerGeometry} from './prestige-owner-claims.mjs';
import {inspectAuthoredRoofContact} from './prestige-authored-roof-contact.mjs';
import {fullSourceComposition,fullSourceEnvelope,projectSourceEnvelopeBounds} from './source-composition-screen.mjs';
import {checkColdCustody} from '../../tests/helpers/civ-prestige-cold-custody.mjs';
import {qualifyVisualViews,sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {strictEmbassyFrameOwners,stableEmbassyCaptureOwners} from '../../tests/helpers/civ-embassy-strict-exterior.mjs';
import {verifyCapturedCanvasRaster,verifyCaptureWitness} from '../../tests/helpers/civ-owned-canvas-raster.mjs';

const rootPin='92e7103234fd157c7cc08377aaadf6ec3f6ceb9fca2bd3107af33af94f0b233b';
const head='3cc8806012db03ef830022acf990c5e27b339970';
const role='barracks-guard',generator='mythwrought-world-ascension-v120';
const moraineId='r3:barracks:snow:medium:2';
const moraineHead='50db024add3aa49f65a4ae6c3578d0b962979f4d';
const moraineGO='1af332d8dedcd877e4b6dc3e91f040654de0ea6680ab52f704cb40df3259db9b';
const moraineManifest='d18eb7c144c1d30876954905171fb116691ac18f856babc2a51934663d7c59b0';

// This reservation is Root's exact #700 two-site instruction. The old
// q1455 owner export belongs only to the historical preflight.
export function verifyMorainewatchReservation(go,columns) {
  eq([go.schema,go.head,go.catalog,go.currentOwnerVerificationBy,go.historicalExportsAreCurrent,
    go.publicationAuthorized,go.sites.length,columns.sites.length],
    ['mythwrought.lane09.morainewatch.intake.v1',moraineHead,700,'Root',false,false,2,2]);
  return go.sites.map((o,i)=>{
    const c=columns.sites[i];
    const {label,seed,site,plot,pairSha256,nativeSha256,placementSha256,pavingSha256,
      contractSha256,physicalContactSha256,exclusionColumns,columnSha256,pavers}=o;
    eq([label,seed,site,plot.canonicalId,plot.sourceVersion,plot.origin,plot.turns,contractSha256,o.mode,
      exclusionColumns,c.ownerCount],[i?'B':'A',i?1417612859:9337112,i?'civ:surface-v1:1417612859:-5:0':
      'civ:surface-v1:9337112:1:4',moraineId,columns.version,i?[-3542,10,320]:[1105,8,3448],0,
      columns.contractSha256,i?'fresh-installed':'visual-only',i?4625:4592,i?41:23]);
    for(const k of ['label','seed','site','plot','pairSha256','nativeSha256','contractSha256','placementSha256',
      'pavingSha256','road','pavers','physicalContactSha256'])eq(o[k],c[k],k);
    const union=[...new Set(Object.values(c.columnsByGroup).flat().map(p=>p.join(',')))].sort();
    eq([union.length,hash(union),c.orderedXzList,c.coverage.orderedXzListSha256],
      [exclusionColumns,columnSha256,union,columnSha256]);
    eq(c.visual.map(v=>xy(v.seat)).sort(),c.columnsByGroup.visual.map(p=>p.join(',')).sort());
    eq([c.visual.length,c.guardCourse.length,c.road.length,c.pavers.length],[4,56,5,3]);
    return {owner:moraineId,version:plot.sourceVersion,origin:plot.origin,turns:plot.turns,
      seed,site,pairSha256,nativeReportSha256:nativeSha256,placementSha256,pavingSha256,
      placementContractSha256:contractSha256,nativeRoad:pavers,columns:exclusionColumns,
      cameraPlanSha256:i?o.cameraProposalSha256:'1e48122f042c7db547bccaf8111f806c394c35adadfe7ec7c73f159f59d59e1c'};
  });
}

async function moraineInputs(io) {
  const go=await io.json('Root-GO.json',moraineGO);
  eq(await io.digest('Root-GO.txt'),go.goSha256);
  const members=await io.bytes('SHA256SUMS');
  eq(sha(members),'077e46bd269c390874406db2a3308f8e8305d43a776328271bf3eaa38e25459f');
  const lines=members.toString().trimEnd().split('\n');
  eq(lines.length,99);
  for(const line of lines) {
    const [digest,name]=line.split('  ');
    eq(await io.digest(name),digest,name);
  }
  const prior=await io.json('receipt.json',go.receiptSha256);
  const columns=await io.json('columns.json',go.columnsSha256);
  eq([prior.columnsSha256,prior.id,prior.reserved,prior.liveAuthorized,columns.id,columns.reserved],
    [go.columnsSha256,moraineId,false,false,moraineId,false]);
  const custody=await io.json('custody.json',prior.custodySha256);
  return {go,columns,custody,reservations:verifyMorainewatchReservation(go,columns)};
}

function checkObservers(report,c) {
  const poses=[report.guardObserver,report.entry];
  eq(poses.map(p=>[Math.floor(p.x),Math.floor(p.z)].join(',')).sort(),c.columnsByGroup.observer.map(p=>p.join(',')).sort());
}

// Recover the exclusion sets from the native stage banks, authored cells
// and approved routes. Occupancy of other owners remains a Root decision.
function checkMorainewatchTerrain(c,placed,paved,rows) {
  const groups=c.columnsByGroup,asKey=p=>p.join(',');
  const key=([x,,z])=>[Math.floor(x),Math.floor(z)].join(',');
  const check=(group,points)=>eq([...new Set(points.map(key))].sort(),groups[group].map(asKey).sort(),group);
  const [ox,,oz]=c.plot.origin,[w,,d]=c.nativeOwnerGeometry.dimensions;
  check('footprint',Array.from({length:w*d},(_,i)=>[ox+i%w,0,oz+Math.floor(i/w)]));
  check('structure',rows.map(r=>r.at));
  check('road',c.road);
  check('paved',c.pavers);
  check('guard',c.guardCourse);
  check('approach',c.publicApproach.flatMap(({x,z})=>[[x,0,z],[Math.round(x),0,Math.round(z)]]));
  const edits=[];
  for(const [stage,label] of [[placed,'terrainPlacement'],[paved,'terrainPaving']]) {
    const bank=k=>JSON.parse(stage.staged[k][0]),man=bank('manual14');
    const points=b=>b.map(v=>v.at instanceof Array?v.at:v);
    check(label,points(bank('base').edits));
    for(const batch of [bank('base').edits,bank('pack2').cells,bank('pack3').entries,bank('pack5').entries,
      man.state?man.state.pages.flatMap(p=>p.changes):man.entries])edits.push(...points(batch));
  }
  check('terrainAndEdits',edits);
}

const subjects=new Map([
  [moraineId,{name:'Morainewatch',structural:16076,seal:'3ef282ff617a44d5c36af0a8d99c738cf2ead302e24c9413655c92a8f4864e3a'}],
  ['r3:barracks:desert:medium:1',{name:'Sandglass',receipt:'af110a0232408a9f27b53f18de92d3d17de0fc2bcff7b5bfff0b23c205f85016',structural:15852,seal:'56e908f249fd381d3ce357a8745363f8df4d6074f32535d99ef4c9dd9c0a5d98'}],
  ['r3:barracks:snow:medium:1',{name:'Whitegale',receipt:'4bfd670c64c55c5a2cc57b3afcf7dbff605650b759275627e6e64762105945cc',structural:14260,seal:'e8ee859c2d52734a7e513a0aac09dbc96b060737535da1ff6fc5a792fb0e374b'}],
  ['r3:barracks:temperate:medium:2',{name:'Oakriver',receipt:'64304e202c0345c76ee354b950c2bd1d1c2584e5cbb89d72478f84de929dbe08',structural:17561,seal:'f7c53ed4aac1e4773b71f635122a7a71003d9eda0f6b239219f2ad5b7e20890f'}]
]);
const eq=assert.deepEqual, sha=b=>createHash('sha256').update(b).digest('hex');
const hash=o=>sha(JSON.stringify(o));
const distance=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
const pin=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const sorted=obj=>Object.fromEntries(Object.keys(obj).sort().map(k=>[k,obj[k]]));
const xy=([x,,z])=>x+','+z;

function evidence(readFile) {
  const cache=new Map(), artifacts={};
  const bytes=async path=>{
    assert(/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*(?:\.[a-z0-9]+)*$/.test(path),'Unsafe artifact path');
    if(!cache.has(path)) {
      const value=await readFile(path);
      assert(value instanceof Uint8Array&&value.length,'Missing raw artifact '+path);
      const b=Buffer.from(value);
      cache.set(path,b);
      artifacts[path]=sha(b);
    }
    return cache.get(path);
  };
  const digest=async path=>sha(await bytes(path));
  const json=async (path,expected)=>{
    const raw=await bytes(path);
    if(expected!==undefined)eq(sha(raw),expected,path);
    return JSON.parse(raw);
  };
  const image=async (path,expected)=>{
    const b=await bytes(path);
    eq(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    eq(sha(b),expected,path);
    return {name:path,sha256:expected};
  };
  return {bytes,digest,json,image,artifacts};
}

// Re-derive placements from the sealed original. No substitute roof, footing
// or fixture, no omitted structural boxes, and no equipment used as support.
function physical(source,version,spec) {
  const mounts=originalModuleStaticPlacements(source,version);
  const authored=source.modules.flatMap(m=>m.cells.map(c=>({at:c.slice(0,3),asset:c[3],role:m.role})));
  const index=new Map(mounts.map(c=>[c.at.join(),c]));
  eq([index.size,mounts.length,authored.length],Array(3).fill(spec.structural+12));
  const kinds={foundation:'foundation',floor:'floor',wall:'wall','room-bulkhead':'wall',roof:'roof',
    'source-bearing-roof-mass':'roof','regional-eave-pier':'column','roof-watch-spur':'roof'};
  const ids=[],voxels=[],equipment=[];
  const rows=mounts.map((c,i)=>{
    const {at,asset}=c,{role:kind}=authored[i];
    eq([at,c.originalAsset??asset,c.role??kind],[authored[i].at,authored[i].asset,kind]);
    const stone=asset==='builtin:stone';
    const physical=stone?{numericId:BLOCK.STONE,orientation:0,variant:null}:resolveHearthCell(c);
    ids.push(physical.numericId);
    if(kind==='equipment-store')equipment.push({at,asset});
    else {
      assert(Object.hasOwn(kinds,kind));
      const [x,y,z]=at;
      voxels.push({x,y,z,material:stone?'live:stone':asset,kind:kinds[kind],
        orientation:physical.orientation,physicalVariant:physical.variant??null});
    }
    return {at,asset,role:kind};
  });
  eq([voxels.length,equipment.length],[spec.structural,12]);
  const projection={id:source.id,voxels};
  const roof=inspectAuthoredRoofContact(projection,hash(projection));
  eq([roof.state,roof.rootedRoofCells,roof.unsupportedRoofCells,roof.unresolvedStructuralCells],
    ['verified',roof.roofCells,0,0]);
  return {rows,index,roof,equipment,idsSha256:hash(ids),changed:mounts.filter(c=>c.originalAsset).length};
}

async function nativeSite(io,root,columns,model,label) {
  const {json}=io,{source,contract,spec,rows,index,roof,equipment}=model;
  const {owner:canonicalId,version:sourceVersion,origin,turns,seed,site,pairSha256,nativeReportSha256,
    placementSha256,pavingSha256,placementContractSha256,cameraPlanSha256}=root;
  const a=label==='A', prefix=a?'A/proof/':'B/';
  const scope={site,seed,generator}, plot={canonicalId,sourceVersion,origin,turns};
  if(canonicalId===moraineId)eq(columns.nativeOwnerGeometry.dimensions,contract.dimensions);
  else {
    eq([root.visualOnly,root.stage,root.reservationRevision,root.candidate,root.dimensions,turns],
      [a,'reserved',1455,canonicalId,contract.dimensions,0]);
    eq([root.rootReview.label,root.rootReview.foreign,root.rootReview.geometrySha256],
      [spec.name+label,0,root.reviewedGeometrySha256]);
  }
  eq(settlementClassForSite(site),'village');
  const pair=await json(prefix+'native-pair.json',pairSha256), {placement,paving}=pair;
  eq([sha(placement),sha(paving)],[placementSha256,pavingSha256]);
  assert(consecutiveVillageRoadStages(placement,paving,scope));
  const placed=openVillagePlacementStage(placement,scope).stage,stage=openVillagePlacementStage(paving,scope).stage;
  eq([placed.plots,stage.plots],[[plot],[plot]]);
  assert(stage.road.length>0);
  eq(stage.road.map(p=>p.at),root.nativeRoad);
  const native=await json(prefix+'native-report.json',nativeReportSha256);
  eq([native.site.id,native.site.biome,native.site.classification,native.generator,native.seed,
    native.saveUnchanged,native.productionQualified,native.results.length],[site,source.biome,'village',generator,seed,true,false,1]);
  const row=native.results[0], n=row.accepted, approach=n.publicApproachCourse;
  eq([row.canonicalId,row.sourceVersion,row.role,row.state,n.origin,n.turns,n.stageSha256,n.pavedStageSha256],
    [canonicalId,sourceVersion,role,'native-placement',origin,0,placementSha256,pavingSha256]);
  eq(n.mountedEntrances,source.openings.map(({x,y,z,facing})=>({at:[x+origin[0],y+origin[1],z+origin[2]],facing,road:true})));
  eq([approach.scope,approach.plot,approach.contractSha256,approach.placementSha256,
    approach.companionPavingSha256,approach.mountedImageSha256],
    [scope,plot,placementContractSha256,placementSha256,pavingSha256,hash(placed.staged)]);
  for(const walk of [approach.winner.forward,approach.winner.reverse])
    assert(walk.ok&&walk.reason===null&&walk.frames>0&&walk.reached===approach.winner.course.length);
  assert(n.interiors.courses.some(c=>c.from===source.navigation.entry));
  assert(n.interiors.courses.every(c=>c.movementTicks.length===2&&c.movementTicks.every(x=>Number.isInteger(x)&&x>0)));
  eq(columns.nativeOwnerGeometry,nativeOwnerGeometry(pair,contract,n.institutionRoad.course));
  eq([columns.label,columns.plot,columns.pairSha256,columns.nativeSha256,columns.pavers,columns.road,columns.publicApproach],
    [label,plot,pairSha256,nativeReportSha256,root.nativeRoad,n.institutionRoad.course,approach.winner.course]);
  if(canonicalId===moraineId)eq(new Set(columns.orderedXzList).size,root.columns);
  else {
    eq(columns.orderedXzList,root.terrainApproachColumns.map(xy).sort());
    eq(new Set(columns.orderedXzList).size,root.rootReview.columns);
  }
  const contact=await json(label+'/contact.json',columns.physicalContactSha256);
  eq([contact.nativePairSha256,contact.nativeReportSha256,contact.scope,contact.plot,contact.stockProjectedRoof],
    [pairSha256,nativeReportSha256,scope,plot,roof]);
  eq([contact.placedCells,contact.pavedCells,contact.structuralWithoutEquipment,contact.terrainChecked],
    [rows.length,rows.length,spec.structural,!a||canonicalId===moraineId]);
  eq(contact.equipment.map(({at,asset})=>({at,asset})),equipment);
  assert(contact.equipment.every(c=>c.connections.length>0));
  for(const type of ['visible','collision']) {
    const g=contact.groups[type], e=g.equipmentIncludingAttachments;
    eq([g.structuralCells,g.detachedStructuralCells,g.detachedBoxes,g.detachedStructuralComponents,
      e.cells,e.noPathToFoundation,e.partiallyDetached],[spec.structural,0,0,0,12,0,0]);
  }
  const post=deriveGuardPost(source),guardId=site+':barracks:guard';
  function playerAt([x,y,z]) {
    const floor=index.get([Math.floor(x),y-1,Math.floor(z)].join());
    assert(['pack1:007','pack2:013'].includes(floor.asset)&&!floor.variant);
    return [origin[0]+x,origin[1]+y-(floor.asset==='pack1:007'?.5:0),origin[2]+z];
  }
  const routine=createGuardRoutine(post,{playerAt},{guardId,placementDigest:placementSha256});
  if(!a||canonicalId===moraineId)eq([contact.guardCourse,contact.roads,contact.saveUnchanged],[routine.course,root.nativeRoad,true]);
  eq(columns.guardCourse,routine.course);
  const worldRows=rows.map(({at,asset,role})=>({at:at.map((n,i)=>n+origin[i]),asset,role}));
  const owners=sourceOwnerKeys(worldRows);
  if(canonicalId===moraineId) {
    checkMorainewatchTerrain(columns,placed,stage,worldRows);
    const {ground:g}=contact;
    eq([g.footings,g.fullCubeContacts,g.support.length,g.supportSha256,contact.uneditedFoundationCells],
      [3026,3026,3026,hash(g.support),0]);
  }
  eq([columns.ownerCount,columns.uncovered],[owners.length,[]]);
  const camera=await json(a?'A/current/seats.json':'B/camera.json',cameraPlanSha256);
  if(!a)eq([camera.plot,camera.scope,camera.nativePairSha256,camera.nativeReportSha256,camera.owners,
    camera.rowsSha256,camera.broadCount,camera.uncovered],[plot,scope,pairSha256,nativeReportSha256,owners,hash(worldRows),2,[]]);
  return {root,scope,plot,stage,baselineSha256:hash(placed.before),post,guardId,routine,worldRows,
    owners,camera,roleImages:[],images:[],label,a,dir:a?'A/proof/':'live/'};
}
const reviewPin='5952859e26f60242738b524223b3f9ee9dca899a2e579125b2b449ebf03259a8';
const currentManifest='8edfa13b809675a3601be124b41abca2f8d1608e6b81788584aee3c5ae66236e';
const supplementManifest='ac3952d665fe30b5ebe322f0bb1a5d64e4fa35e1c9d39657ba3ce39121221700';

function verifyOwner(review,site) {
  const {root:r,scope,plot,a}=site;
  const matches=review.results.filter(x=>x.pairSha256===r.pairSha256);
  eq(matches.length,1);
  const [o]=matches;
  eq([o.owner,o.version,o.site,o.seed,o.origin,o.turns,o.dimensions,o.columns,o.foreign,o.selfOnly],
    [plot.canonicalId,plot.sourceVersion,scope.site,scope.seed,plot.origin,0,r.dimensions,r.rootReview.columns,0,true]);
  eq(o.scope==='fresh-B-only',!a);
  for(const key of ['nativeReportSha256','placementSha256','pavingSha256','placementContractSha256',
    'routeProofSha256','cameraPlanSha256'])eq(o[key],r[key]);
  const s=o.stock;
  eq([s.queueRevision,s.snapshotSha256,s.archiveSha256,s.geometrySha256,s.grantsPlacementAuthority,s.unresolved,s.hints],
    [1455,review.snapshotSha256,review.archiveSha256,r.reviewedGeometrySha256,false,[],[]]);
  assert(s.conflicts.length);
  for(const c of s.conflicts)eq([c.owner,c.version,c.pairSha256,c.origin,c.turns],
    [r.owner,r.version,r.pairSha256,r.origin,0]);
  return o;
}

function readDay(raw,{guardId,root}) {
  const {payload,checksum}=JSON.parse(raw);
  eq(checksum,saveFingerprint(payload));
  const day=JSON.parse(payload);
  eq([day.version,day.id,day.placement],[1,guardId,root.placementSha256]);
  assert(day.movement.wait>=0&&day.movement.wait<=60);
  return day.movement;
}

function onDuty(g,{guardId,routine}) {
  eq([g.id,g.registrationRevision,g.placementRevision,g.restored,g.actor.grounded,g.intent],
    [guardId,1,1,true,true,'on-duty']);
  assert(createGuardDutyCheck({guardId,registrationRevision:1,routine,readCitizen:id=>id===guardId?g:null})());
}

// Pure workday gate, shared with the mutation tests. Only the full wrapper
// below binds a site's routine to an authenticated source and raw pair.
export function verifyMediumBarracksShift(r,site) {
  const {scope,plot,root,guardId,routine:{course,station}}=site;
  const w=r.nativeApproach, move=readDay(w.workday,site), saved=readDay(r.day,site);
  eq([w.scope,w.plot,w.pair,w.placementSha256,w.pavingSha256,w.guardId,w.source,w.ordinaryLocationVerified,w.gameplaySaveUnchanged],
    [scope,plot,root.pairSha256,root.placementSha256,root.pavingSha256,guardId,'primary',true,true]);
  eq([w.workdaySha256,w.course,w.fixedStep,w.steps,w.checkpoint],[sha(w.workday),course,FIXED_STEP,w.trace.length,w.trace.length]);
  eq(w.columns,['tick','intent','state','grounded','x','feet','z','duty']);
  let previous=course[0], waypoint=0;
  for(const [i,[tick,intent,state,grounded,x,y,z,duty]] of w.trace.entries()) {
    eq([tick,intent,grounded,duty],[i+1,'report-to-post',true,false]);
    const at=[x,y,z];
    assert(['idle','active','dormant'].includes(state)&&distance(at,previous)<.18,'Discontinuous guard approach');
    if(waypoint<course.length&&distance(course[waypoint],at)<.18)waypoint++;
    previous=at;
  }
  assert(waypoint>=course.length-2,'Skipped guard approach');
  eq([move.position,move.shift,move.wait],[previous,0,0]);
  assert(distance(previous,station)>1&&distance(previous,station)<=1.85);
  eq([r.travel.id,r.travel.registrationRevision,r.travel.placementRevision,r.travel.restored,r.travel.actor.grounded],
    [guardId,1,1,true,true]);
  assert(['report-to-post','on-duty'].includes(r.travel.intent)&&distance(r.travel.actor.position,station)<=1.85);
  eq([r.travel.actor.id,w.actorId],[r.duty.actor.id,r.duty.actor.id]);
  const first=r.trace.findIndex(t=>t.worker!==null);
  assert(first>=0,'No installed guard registration');
  // Raw pre-registration polls remain in the evidence. A missing worker
  // after registration is an interruption and always fails.
  for(const {worker:g} of r.trace.slice(first)) {
    assert(g&&g.id===guardId&&g.actor.grounded&&g.actor.id===r.duty.actor.id,'Guard continuity');
    assert(['report-to-post','on-duty'].includes(g.intent));
  }
  assert(r.trace.some(t=>t.worker?.intent==='on-duty'),'No sampled on-duty guard');
  onDuty(r.duty,site);
  onDuty(r.restored,site);
  eq([saved.shift,saved.waypoint,saved.position],[0,course.length-2,r.duty.actor.position]);
  eq(saved.position,r.restored.actor.position);
  assert.notEqual(w.workday,r.day);
}

function checkHealth(h) {
  assert(h.pose.onGround&&!h.pose.creative);
  eq([h.value,h.source,h.enabled,h.readonly,h.damaged,h.faults],[100,'canonical',true,false,false,[]]);
}

function ecology(site) {
  return {active:true,naturalBirthAllowed:false,...site.scope,placementSha256:site.root.placementSha256,
    pavedStageSha256:site.root.pavingSha256};
}

// Separate from checksum verification so report mutations are rejected even
// before the final artifact digest comparison.
export function verifyMediumBarracksReopen(r,coldBytes) {
  eq([r.originClosed,r.coldBytesBeforeObserver],['ECONNREFUSED',true]);
  eq(r.coldDay,r.day);
  eq(coldBytes,Buffer.from(r.day));
  eq(r.saved,r.cold);
  eq(r.health.warm.actor.id,r.duty.actor.id);
  eq(r.health.cold.actor.id,r.restored.actor.id);
  for(const k of ['warm','saved','cold','final']) {
    checkHealth(r.health[k]);
    eq(r.health[k].pose.seed,r.scope.seed);
  }
  eq([r.finalHeld,r.finalDay,r.finalOccupied],[r.cold,r.day,r.occupied]);
}

async function job(io,site,model,owner) {
  const {dir,root,scope,plot,stage,guardId,routine,a,worldRows,owners}=site;
  const {source}=model, {bytes,json,digest,image}=io;
  const {pairSha256,placementSha256,pavingSha256}=root;
  const r=await json(dir+'actual-job-report.json');
  site.gameplay=await digest(dir+'actual-job-report.json');
  site.persist=site.gameplay;
  site.dependencies=r.manifest;
  eq([r.ok,r.installedCandidateQA,r.errors,r.approval,r.originClosed,r.coldBytesBeforeObserver],
    [true,true,[],false,'ECONNREFUSED',true]);
  assert(!r.error);
  eq([r.scope,r.plot,r.pin,r.placementSha256,r.pavingSha256,r.owners],[scope,plot,pairSha256,placementSha256,pavingSha256,owners]);
  const setup=await json(dir+'barracks-installed-setup.json');
  const manifest=await json(dir+'private-manifest.json',r.manifest);
  eq([setup.version,setup.base,setup.manifest,manifest.version],[r.version,r.officialBase,r.manifest,r.version]);
  const service='./assets/civilization/ordinary-desert-production/services/'+plot.sourceVersion+'.json.gz';
  const gz=await bytes('A/proof/original-source.json.gz');
  eq([manifest.assets[service],sha(gunzipSync(gz))],[sha(gz),plot.sourceVersion]);
  const bind=setup.cases.find(c=>c.pair===pairSha256), door=source.openings[0];
  eq([bind.scope,bind.plot,bind.placementSha256,bind.pavingSha256,bind.guardRoute,bind.door,bind.roads],
    [scope,plot,placementSha256,pavingSha256,routine.course,door,root.nativeRoad]);
  const plan=await json(dir+'observer-plan.json',r.planSha256);
  eq([plan.plot,plan.owners,hash(plan.rows.map(({at,asset,role})=>({at,asset,role}))),hash(plan.rows.map(x=>x.id))],
    [plot,owners,hash(worldRows),model.idsSha256]);
  eq([r.occupied.ok,r.occupied.failures,r.occupied.count,r.occupied.actualIdsSha256,r.occupied.changed],
    [true,[],worldRows.length,model.idsSha256,model.changed]);
  eq(r.occupied,r.coldOccupied);
  eq(r.held,r.saved);
  eq(r.cold,r.saved);
  eq(r.saved.receipts,{placementSha256,pavedStageSha256:pavingSha256,plots:[plot]});
  eq(r.saved.road,stage.road.map(()=>VILLAGE_ROAD_PAVING_ID));
  for(const [key,value] of Object.entries(stage.staged))if(key!=='base')eq(r.saved.owners[key],hash(value));
  const audit=await json(dir+'cold-audit.json');
  checkColdCustody(r.custody,audit);
  const custody=dir+'custody/Default/';
  eq(await digest(custody+'History'),r.custody.launches[1].historySha256);
  for(const session of audit.sessions) {
    const raw=await bytes(custody+'Sessions/'+session.name);
    eq([sha(raw),raw.length],[session.sha256,session.bytes]);
  }
  const time=phase=>r.steps.find(x=>x.phase===phase).ms;
  const t=time('normal Settings Save verified'),cold=time('cold reopened exact barracks and native workday bytes');
  assert(t<cold&&cold<time('same guard restored offline'));
  eq(await json(dir+'guard-trace.json'),r.trace);
  verifyMediumBarracksShift(r,site);
  eq(await bytes(dir+'approach.bin'),Buffer.from(r.nativeApproach.workday));
  eq(await bytes(dir+'workday.bin'),Buffer.from(r.day));
  if(!a||model.spec.name==='Oakriver'||plot.canonicalId===moraineId) {
    eq(r.coldDay,r.day);
    eq(await bytes(dir+'cold-workday.bin'),Buffer.from(r.coldDay));
  } else {
    // The original #556 recorder asserted byte equality inline. The later
    // q1447 cold supplement below additionally retains two separate files.
    eq(r.officialBase,'c628f577e8e8c7e968a119c633c38c3eef0c38ab');
    assert((await bytes(dir+'actual-runner.mjs')).includes('assert.equal(await day(),report.day);'));
  }
  for(const pose of [r.guardObserver,r.entry])eq([pose.seed,pose.creative,pose.onGround],[scope.seed,false,true]);
  assert(distance([r.entry.x,r.entry.feet,r.entry.z],
    [plot.origin[0]+door.x+.5,routine.course[0][1],plot.origin[2]+door.z-.5])<.12);
  for(const [file,key] of Object.entries({'approach':'travelImage','staffed':'dutyImage',
    'settings':'saveImage','offline-duty':'offlineImage','open-door':'doorImage'}))
    site.roleImages.push(await image(dir+file+'.png',r[key].pngSha256));
  if(a) {
    const receipt=await json(dir+'job-ready-receipt.json');
    eq([receipt.verifiedFunctional,receipt.ordinarySitesVerified,receipt.admitted,receipt.exteriorReviewPending,
      receipt.id,receipt.version,receipt.role,receipt.contractSha256,receipt.nativePairSha256,receipt.nativeReportSha256],
      [true,1,false,false,plot.canonicalId,plot.sourceVersion,role,root.placementContractSha256,pairSha256,root.nativeReportSha256]);
    eq([receipt.reportSha256,receipt.manifestSha256,receipt.visualUnionProofSha256,receipt.coldAuditSha256,
      receipt.runnerSha256,receipt.guardTraceSha256,receipt.worker.id,receipt.worker.room,receipt.worker.workdaySha256],
      [site.gameplay,r.manifest,await digest(dir+'visual-union-proof.json'),await digest(dir+'cold-audit.json'),
        await digest(dir+'actual-runner.mjs'),await digest(dir+'guard-trace.json'),guardId,site.post.postRoom,sha(r.day)]);
  } else {
    eq([r.owner,r.runnerSha256,r.warmupSha256],[owner,await digest(dir+'actual-runner.mjs'),await digest(dir+'warmup.mjs')]);
    if(plot.canonicalId===moraineId)
      eq([r.officialBase,r.manifest,r.reservationCatalog,r.ownerReviewSha256,r.queueRevision],
        [moraineHead,moraineManifest,700,moraineGO,undefined]);
    else eq([r.officialBase,r.manifest,r.queueRevision,r.ownerReviewSha256],[head,currentManifest,1455,reviewPin]);
    eq([plan.cameraPlanSha256,plan.pair,plan.planned],[root.cameraPlanSha256,pairSha256,site.camera.views.map(v=>({...v,aspect:site.camera.aspect}))]);
    const closed=time('warm profile closed and origin stopped');
    assert(t<closed&&closed<cold);
    eq(r.ecology,{warm:ecology(site),cold:ecology(site)});
    verifyMediumBarracksReopen(r,await bytes(dir+'cold-workday.bin'));
    const {proof:p}=await json('live/preflight.json');
    eq([p.ready,p.registration.occupation,p.binding.workerId,p.pairSha256,p.nativeSha256,
      p.manifestSha256,p.placementContractSha256,p.binding.placementSha256,p.binding.pavedStageSha256],
      [true,'guard',guardId,pairSha256,root.nativeReportSha256,r.manifest,root.placementContractSha256,
        placementSha256,pavingSha256]);
    const fresh=await json('live/contact.json'), prior=await json('B/contact.json');
    eq([fresh.referenceSha256,fresh.manifestSha256,fresh.installedSourceSha256,fresh.referencePhysicalAgreement],
      [await digest('B/contact.json'),r.manifest,sha(gz),true]);
    for(const key of ['scope','plot','nativePairSha256','nativeReportSha256','placementSha256','pavingSha256',
      'contractSha256','stockProjectedRoof','groups','equipment','structuralWithoutEquipment'])eq(fresh[key],prior[key]);
    const q=fresh.stockAllStructuralContact;
    eq([q.rootedStructural,q.totalStructural,q.unsupported,q.unresolved],
      [model.spec.structural,model.spec.structural,0,0]);

  }
  return {r,plan,manifest};
}

function reviewImage(review,digest) {
  eq([review.accepted,review.imageSha256],[true,digest]);
  assert(typeof review.review==='string'&&review.review.trim().length);
}

// Pure strict capture gate. The caller derives rows and owners from the
// approved source and supplies the exact signed camera seat and PNG bytes.
export function verifyMediumBarracksCapture(v,{rows,owners,spec,broad,png,directSeed}) {
  const {seat,target,countable,aspect}=spec,priorFrame=v.priorFrame;
  const drawing={width:544,height:257};
  eq(v.imageSha256,sha(png));
  eq([v.seat,v.target,v.countable,v.samples.length],[seat,target,countable,4]);
  eq(v.frame,v.samples.at(-1).frame);
  const judge=f=>{
    const w=visualFrameHandoff(rows,f,{target,priorFrame});
    assert(strictEmbassyFrameOwners(w,owners,countable),'Source owners absent');
    if(directSeed!==undefined) {
      eq(f.pose.seed,directSeed);
      assert(w.expected.every(k=>f.drawn.includes(k)&&f.resident.includes(k)&&!f.pending.includes(k)),
        'Selected source owner lacks a direct, resident draw');
    }
    eq(f.camera.aspect,aspect);
    const p=f.pose;
    assert(Math.abs(p.x-seat[0]-.5)<.025&&Math.abs(p.z-seat[2]-.5)<.025&&Math.abs(p.feet-seat[1])<.025);
    if(broad) {
      const env=projectSourceEnvelopeBounds(rows,f.camera);
      assert(!w.offscreen.length&&fullSourceEnvelope(env)&&fullSourceComposition(env),'Cropped facade');
    }
    return w;
  };
  const witnesses=v.samples.map((s,k)=>{
    if(k)eq(s.frame.frame,v.samples[k-1].frame.frame+1);
    eq(judge(s.frame),s.witness);
    return s.witness;
  });
  eq(witnesses.at(-1),v.witness);
  const {before,after,beforeLocator,afterLocator}=v;
  eq(verifyCapturedCanvasRaster(png,before,after,beforeLocator,afterLocator,drawing),v.raster);
  verifyCaptureWitness({before:before.witness,after:after.witness,last:v.frame,
    priorFrame,plannedDrawing:drawing,countable,seat,frameValid:judge});
  eq(stableEmbassyCaptureOwners({owners,planned:countable,witnesses:[
    ...witnesses,judge(before.witness),judge(after.witness)]}),v.stable);
  checkHealth(v.beforeHealth);
  checkHealth(v.afterHealth);
}

async function sustained(io,site,plan,report,reviews,retained=[]) {
  const {a,owners}=site, {rows}=plan;
  const freshA=a&&site.plot.canonicalId===moraineId;
  const specs=freshA?plan.planned:a?site.camera.slice(0,2):plan.planned;
  eq(report.views.length,specs.length);
  assert(specs.length>=2&&specs.length<=6);
  const views=[];
  for(const [i,v] of report.views.entries()) {
    const path=(freshA?'visualA/':a?'A/visual/':'live/')+v.file;
    const note=reviews[(a&&!freshA?'visual/':'')+v.file];
    reviewImage(note,v.imageSha256);
    site.images.push(await io.image(path,v.imageSha256));
    const directSeed=site.plot.canonicalId===moraineId?site.scope.seed:undefined;
    if(directSeed!==undefined) {
      eq([v.beforeHealth.pose.seed,v.afterHealth.pose.seed],[directSeed,directSeed]);
      if(i)assert(v.priorFrame>=views[i-1].after.witness.frame,'Reused observation interval');
    }
    verifyMediumBarracksCapture(v,{rows,owners,spec:specs[i],broad:i<2,png:await io.bytes(path),directSeed});
    views.push({...v,review:note});
  }
  const [x,y]=views.map(v=>v.seat);
  assert(Math.hypot(x[0]-y[0],x[2]-y[2])>=12);
  if(!a||freshA) {
    eq([...new Set(views.flatMap(v=>v.stable))].sort(),owners);
    eq(report.covered,owners);
  }
  const union=qualifyVisualViews(rows,[...views,...retained],{coverageMode:'complete-union'});
  eq([union.ok,union.covered,union.uncovered],[true,owners,[]]);
}

const sandglass='r3:barracks:desert:medium:1';
const oldRoof='A/proof/view-4.png';
const oldRoofPin='7f66fcb914ec53c766506490af051e502111c11e3e3f671af36fc5388f1d7eb6';
const roofSeal='878d536ba6361ef2ca7a03d5412d1c800c04e6e94244c9ff554abebfa01c4435';

// The original q1455 file set and all three seals remain immutable. Only
// Sandglass requires a second, independently sealed set of roof observations.
function verifyArtifactSets(files,spec,message) {
  const base={},roof={};
  for(const [name,digest] of Object.entries(files))
    (name.startsWith('roof/')?roof:base)[name]=digest;
  eq(hash(sorted(base)),spec.seal,message);
  if(spec.name==='Sandglass')eq(hash(sorted(roof)),roofSeal,'Missing or altered Sandglass A roof evidence');
  else eq(roof,{});
}

// Pure gates also used by mutation tests. The authenticated inspector below
// supplies the sealed source rows, saved A session, camera plan and PNG.
export function verifySandglassRoofCapture(v,{rows,owners,spec,png}) {
  eq(v.subject,spec.subject);
  assert(['north','west'].includes(v.subject),'Unknown roof detail');
  const north=v.subject==='north';
  const [sx,sy,sz]=spec.seat;
  eq([v.drop,sy,spec.drop,spec.target],[spec.drop,17.25,[sx,18,sz],north?[-1108,20,1041]:[-1132,19,1066]]);
  assert(rows.some(c=>c.at.join()===[sx,17,sz].join()&&c.role==='roof'&&c.asset==='pack3:023'),
    'Roof seat has no exact supporting surface');
  for(const pose of [v.grounded,v.beforeHealth.pose,v.afterHealth.pose])
    assert(pose.seed===9337112&&pose.onGround&&!pose.creative&&
      Math.abs(pose.x-sx-.5)<.025&&Math.abs(pose.z-sz-.5)<.025&&Math.abs(pose.feet-sy)<.025,
      'Observer not standing on this roof');
  // Original detached silhouettes occupy the north spur columns. The
  // second fragment spans the west eave pier and its adjacent roof mass.
  const cluster=rows.filter(({at:[x,y,z]})=>y>=17&&(north
    ? x>=-1109&&x<=-1108&&z>=1040&&z<=1041
    : (x===-1133&&z===1058)||(x>=-1133&&x<=-1123&&z>=1068&&z<=1071)));
  eq(cluster.length,north?24:220);
  eq(cluster.filter(c=>c.at[1]===17&&c.role==='roof'&&c.asset==='pack2:013').length,north?4:45);
  if(north)eq(cluster.filter(c=>c.role==='roof-watch-spur'&&c.asset==='pack2:022').length,20);
  else {
    eq(cluster.filter(c=>c.role==='regional-eave-pier'&&c.asset==='pack2:022').length,3);
    eq(cluster.filter(c=>c.role==='source-bearing-roof-mass').length,172);
    eq(spec.bases,[[-1133,18,1058],[-1129,21,1068]]);
    assert(spec.bases.every(p=>cluster.some(c=>c.at.join()===p.join())),'Wrong west bearing rays');
  }
  const k=north?'-70,65':'-71,66',required=[k,'sky:'+k+',0'];
  eq([sourceOwnerKeys(cluster),spec.hotspot],[required,required]);
  assert(rows.some(c=>c.at.join()===spec.aimHit.join()),'Camera aim misses this roof');
  assert(required.every(key=>spec.countable.includes(key)),'Upper spur or bearing owner omitted');
  verifyMediumBarracksCapture(v,{rows,owners,spec,png,broad:false});
  const {target,priorFrame}=v;
  for(const f of [...v.samples.map(s=>s.frame),v.before.witness,v.after.witness]) {
    eq(f.pose.seed,9337112);
    const w=visualFrameHandoff(rows,f,{target,priorFrame});
    assert(w.ready&&!w.ineligible.length,'Every visible source owner must be drawn');
    eq(w.expected,spec.countable,'Visible owner set changed');
    assert(w.expected.every(key=>f.drawn.includes(key)&&f.resident.includes(key)&&!f.pending.includes(key)),
      'Missing source draw or pending upload');
    const bounds=projectSourceEnvelopeBounds(cluster,f.camera);
    assert(fullSourceEnvelope(bounds)&&fullSourceComposition(bounds),'Spur or supporting roof cropped');
  }
  eq(v.stable,spec.countable);
  for(const h of [v.beforeHealth,v.afterHealth])eq(h.pose.seed,9337112);
}

export function verifySandglassRoofSession(r,{original,previous,saved,owner,cameras,runner,plan}) {
  eq([r.schema,r.head,r.profileCopy,r.origin],['mythwrought.sandglass.supplemental-roof.v1',
    'dcd20355ae03f8788b8acdeb9746cea20028cee4',true,original.custody.origin]);
  eq([r.historicalReportSha256,r.priorVisualSha256],
    ['c6b25bb07b75bd0a4d6f64dbb58665e161f061353d02ef481044ae5654bd4ee2',
     'b4772f273d96267f3279b74f0405fca3ed8b57972436e495f4e90b11ab12ff7f']);
  eq([r.ok,r.errors,r.approval,r.installedCandidateQA,r.workdayReplayed,r.saveInvoked,r.originClosed],
    [true,[],false,true,false,false,'ECONNREFUSED']);
  eq([r.plot.canonicalId,r.scope.site,r.sourceVersion,r.historicalImageSha256,r.ownerReviewSha256],
    [sandglass,'civ:surface-v1:9337112:-2:1',original.plot.sourceVersion,oldRoofPin,reviewPin]);
  eq([r.owner,r.runnerSha256,r.planRoofSha256],[owner,runner,plan]);
  eq([r.manifest,r.companion,r.history,r.ecology],
    [supplementManifest,previous.companion,previous.history,previous.ecology]);
  eq(r.documents,[{which:'cold',url:original.custody.origin+'/?alpha-preview',status:200,fromServiceWorker:true}]);
  for(const key of ['scope','plot','placementSha256','pavingSha256','pin','owners','planSha256'])
    eq(r[key],original[key]);
  for(const key of ['initial','final','cells','afterCells','version','officialBase'])eq(r[key],previous[key]);
  eq([r.day,r.afterDay],[saved.savedDay,saved.savedDay],'Preserved workday changed');
  assert(pin(r.inputFingerprint),'Missing profile fingerprint');
  eq([r.copyFingerprint,r.afterFingerprint],[r.inputFingerprint,r.inputFingerprint]);
  for(const h of [r.startHealth,r.endHealth]) {
    checkHealth(h);
    eq(h.pose.seed,r.scope.seed);
  }
  eq(r.views.length,cameras.length);
  eq(cameras.map(c=>c.subject),['north','north','west']);
  eq(new Set(cameras.map(c=>c.seat.join())).size,3);
  eq(new Set(r.views.map(v=>v.file)).size,r.views.length);
}

async function sandglassRoof(io,site,original,previous,saved,owner,plan) {
  const r=await io.json('roof/visual.json'),cameras=await io.json('roof/cameras.json');
  const reviews=await io.json('roof/review.json');
  verifySandglassRoofSession(r,{original,previous,saved,owner,cameras,
    runner:await io.digest('roof/runner.mjs'),plan:await io.digest('roof/cameras.json')});
  eq([r.historicalReportSha256,r.priorVisualSha256],[site.gameplay,site.sustained]);
  eq(Object.keys(reviews).sort(),r.views.map(v=>v.file).sort());
  const columns=new Set(site.root.terrainApproachColumns.map(xy));
  for(const [i,v] of r.views.entries()) {
    eq(v.file,'roof-'+v.subject+'-'+(i+1)+'.png');
    assert(columns.has(xy(v.seat)),'Unreserved camera');
    const path='roof/'+v.file;
    reviewImage(reviews[v.file],v.imageSha256);
    assert(v.imageSha256!==oldRoofPin,'Historical image cannot stand in for a live roof observation');
    verifySandglassRoofCapture(v,{rows:plan.rows,owners:site.owners,spec:cameras[i],png:await io.bytes(path)});
    site.images.push(await io.image(path,v.imageSha256));
  }
}

// Both previously closed profiles have their own exact workday and cold
// readback. Only the on-duty timer advanced between those two save points.
export function verifyMorainewatchHistory(original,saved,custody) {
  const site={guardId:original.scope.site+':barracks:guard',root:{placementSha256:original.placementSha256}};
  eq([original.coldDay,saved.prebootDay,saved.warm.day,saved.cold.day,saved.saved,saved.cold.known],
    [original.day,original.day,original.day,saved.savedDay,original.cold,original.cold]);
  eq([custody.localProfileVerification,custody.audits.length,custody.scope,custody.plot,custody.origin],
    [true,2,original.scope,original.plot,original.custody.origin]);
  const moves=[original.day,saved.savedDay].map((bytes,i)=>{
    const move=readDay(bytes,site),audit=custody.audits[i];
    eq([audit.stage,audit.daySha256,audit.byteCount,audit.wait,audit.banks,audit.originalStorageUnchanged],
      [i?'#691':'#557',sha(bytes),Buffer.byteLength(bytes),move.wait,original.cold.owners,true]);
    return move;
  });
  eq({...moves[0],wait:moves[1].wait},moves[1]);
  eq(saved.savedDuty,{originalWait:moves[0].wait,observedWait:moves[1].wait,
    observedSha256:sha(saved.savedDay),onlyTimerChanged:true});
  eq(custody.audits[0].historySha256,original.custody.launches[1].historySha256);
  assert(saved.startup.warm.includes(custody.origin+'/?alpha-preview'));
  assert(saved.startup.cold.length&&saved.startup.cold.every(x=>x==='about:blank'));
}

export function verifyMorainewatchVisual(r,{original,saved,custody,owner}) {
  eq([r.schema,r.head,r.ownerReviewSha256,r.owner,r.sourceVersion,r.profileCopy,r.offline],
    ['mythwrought.morainewatch.supplemental-exterior.v1',moraineHead,moraineGO,owner,original.plot.sourceVersion,true,true]);
  eq([r.ok,r.errors,r.approval,r.installedCandidateQA,r.guardInvoked,r.saveInvoked,r.workdayReplayed],
    [true,[],false,true,false,false,false]);
  eq([r.history,r.sourceHistoryCount,r.origin,r.originClosed,r.startup],
    [custody.audits[1].historySha256,custody.audits[1].visits.length,custody.origin,'ECONNREFUSED',{cold:['about:blank']}]);
  eq(r.documents,[{which:'cold',url:custody.origin+'/?alpha-preview',status:200,fromServiceWorker:true}]);
  eq([r.inputFingerprint,r.copyFingerprint,r.afterFingerprint],
    Array(3).fill('b236551fb3eaba49c0c492340fdf1629c6110710aa9a98dd21d143929492277b'));
  eq([r.manifest,r.version,r.officialBase,r.ecology],[saved.manifest,saved.version,saved.officialBase,saved.cold.ecology]);
  for(const key of ['scope','plot','placementSha256','pavingSha256','pin','owners','planSha256'])
    eq([r[key],saved[key]],[original[key],original[key]]);
  eq([r.initial,r.final,r.cells,r.afterCells],[saved.saved,saved.saved,saved.cold.cells,saved.cold.cells]);
  eq([r.day,r.afterDay,r.savedDay,r.savedDaySha256,r.historicalDaySha256,r.retainedDayWait,r.historicalDayWait],
    [saved.savedDay,saved.savedDay,saved.savedDay,sha(saved.savedDay),sha(original.day),
      custody.audits[1].wait,custody.audits[0].wait]);
  for(const h of [r.startHealth,r.endHealth]) {
    checkHealth(h);
    eq(h.pose.seed,original.scope.seed);
  }
  eq([r.views.length,r.covered,r.uncovered],[4,original.owners,[]]);
  for(const [i,v] of r.views.entries()) {
    const c=custody.plan.proposed[i];
    eq([v.label,v.file,v.seat,v.drop,v.kind,v.target,v.countable],[c.label,c.label+'.png',c.seat,c.seat,c.kind,c.target,c.countable]);
    assert(!custody.plan.proposed.some(x=>x.historicPngSha256===v.imageSha256),'Historical frame substituted');
    const p=v.grounded;
    assert(p.seed===original.scope.seed&&p.onGround&&!p.creative&&Math.abs(p.x-v.seat[0]-.5)<.025&&
      Math.abs(p.z-v.seat[2]-.5)<.025&&Math.abs(p.feet-v.seat[1])<.025);
  }
}

// The offline copy's browser tab list and captured service-worker response
// are separate from its closed History. The latter includes one reload (8)
// preceding the explicit navigation (1). Neither visit is a Save proof.
export function verifyMorainewatchCopy(profile,r,custody) {
  const h=custody.audits[1],url=custody.origin+'/?alpha-preview';
  const prior=h.visits.map(({id,url,visitUs,core})=>[id,url,visitUs,core]);
  const added=profile.newVisits;
  eq([profile.fingerprint,profile.sourceHistory.digest,profile.sourceHistory.visits],
    [r.inputFingerprint,h.historySha256,prior]);
  eq([r.offlineStartupOnly,r.recoveredPriorCold,r.startup.cold],[true,false,['about:blank']]);
  eq(added.map(([,u,,core])=>[u,core]),[[url,8],[url,1]]);
  eq(profile.copyHistory.visits,[...prior,...added]);
  assert(added[0][2]>prior.at(-1)[2]&&added[1][2]>added[0][2]);
  eq([profile.historyHasReload,profile.playwrightStartup,profile.playwrightListedRestoration],
    [true,r.startup,false]);
  eq(profile.historyDetails.map(d=>[d.id,d.url,d.visitUs,d.transition&255]),added);
  const [reload,explicit]=profile.historyDetails;
  assert(reload.durationUs>0&&explicit.durationUs>0&&profile.gapUs>0);
  eq(explicit.visitUs-reload.visitUs-reload.durationUs,profile.gapUs);
  eq([profile.archivedProfileUnchanged,profile.saveInvoked,profile.guardReplayed,profile.nativePin,
    profile.workdaySha256,profile.cells,profile.docs],[true,false,false,r.pin,sha(r.day),r.cells,r.documents]);
}

async function moraineVisual(io,site,original,saved,plan,owner,custody) {
  verifyMorainewatchHistory(original,saved,custody);
  for(const [path,digest] of Object.entries(custody.pins))eq(await io.digest('A/'+path),digest);
  const r=await io.json('visualA/visual.json');
  const manifest=await io.json('A/current/nonblock-stage-assets.json');
  site.sustained=await io.digest('visualA/visual.json');
  verifyMorainewatchVisual(r,{original,saved,custody,owner});
  const profile=await io.json('visualA/profile-check.json');
  verifyMorainewatchCopy(profile,r,custody);
  eq([await io.digest('review700/visualA/archived/History'),await io.digest('review700/visualA/copy/History')],
    [profile.sourceHistory.digest,profile.copyHistory.digest]);
  eq([r.goSha256,r.historicalReportSha256,r.companion,r.custodySha256,r.runnerSha256],
    [await io.digest('Root-GO.txt'),site.gameplay,site.persist,await io.digest('custody.json'),await io.digest('visualA/runner.mjs')]);
  eq([r.offlineDocumentSha256,r.receivedBodySha256],[manifest.assets['./'],manifest.assets['./']]);
  const planned=await io.json('visualA/cameras.json',r.camerasSha256);
  eq(planned,custody.plan.proposed);
  const reviews=await io.json('visualA/review.json');
  eq(Object.keys(reviews).sort(),r.views.map(v=>v.file).sort());
  // Historical stills are retained in the sealed raw inventory. The complete
  // owner union must come from the four new sustained observations alone.
  await sustained(io,site,{...plan,planned},r,reviews);
}

async function supplement(io,site,{r:original,plan},owner,custody) {
  const {json,digest,image,bytes}=io,dir='A/current/';
  const r=await json(dir+'supplement.json');
  site.persist=await digest(dir+'supplement.json');
  site.dependencies=supplementManifest;
  const m=await json(dir+'nonblock-stage-assets.json',supplementManifest);
  eq([r.manifest,r.version,r.officialBase,r.ok,r.errors,r.originClosed,r.approval,r.installedCandidateQA],
    [supplementManifest,m.version,'4b152e108835c725f03de9546c6e6117b9655e97',true,[],'ECONNREFUSED',false,true]);
  eq([r.original.report,r.original.day,r.original.manifest,r.original.history],
    [site.gameplay,sha(original.day),original.manifest,original.custody.launches[1].historySha256]);
  const setup=await json(dir+'barracks-installed-setup.json');
  const binding=setup.cases.find(x=>x.pair===site.root.pairSha256);
  eq([setup.manifest,binding.scope,binding.plot,binding.guardRoute],
    [r.manifest,site.scope,site.plot,site.routine.course]);
  const saved=r.steps.find(s=>s.phase.startsWith('Settings Save verified')).ms;
  const closed=r.steps.find(s=>s.phase==='loopback closed').ms;
  assert(saved<closed&&closed<r.steps.find(s=>s.phase==='cold ecology verified').ms);
  eq([r.saved,r.savedDay,r.prebootDay,r.afterViews],[original.cold,r.cold.day,r.warm.day,original.coldOccupied]);
  eq(await bytes(dir+'workday.bin'),Buffer.from(r.savedDay));
  eq(await bytes(dir+'cold-workday.bin'),Buffer.from(r.savedDay));
  site.roleImages.push(await image(dir+'settings.png',r.settings));
  for(const key of ['warm','cold']) {
    const k=r[key],a=k.actor;
    eq([a.health,a.authority,a.readonly,a.damaged],[100,'canonical',false,false]);
    onDuty(a.guard,site);
    eq(a.guard.actor.position,original.restored.actor.position);
    eq([k.cells,k.known,k.ecology],[original.coldOccupied,r.saved,ecology(site)]);
    site.roleImages.push(await image(dir+key+'-guard.png',k.image));
    assert(r.documents.some(d=>d.which===key&&d.url===original.custody.origin+'/?alpha-preview'&&d.status===200&&d.fromServiceWorker===true));
  }
  if(site.plot.canonicalId===moraineId) {
    await moraineVisual(io,site,original,r,plan,owner,custody);
    return m;
  }
  // Retained reviewed frames cover every owner. The two broad supplement
  // views are independently sustained and must use the exact original save.
  const prior=await json('A/proof/visual-union-proof.json');
  const reviews=await json('A/proof/review.json');
  eq(prior.views,original.views.map(v=>({...v,review:reviews[v.file]})));
  const active=[];
  for(const v of prior.views) {
    const path='A/proof/'+v.file;
    if(site.plot.canonicalId===sandglass&&path===oldRoof) {
      // Hash the historical bytes. They count neither for current owner
      // coverage nor as an image DOT must mark visually acceptable.
      eq(v.imageSha256,oldRoofPin);
      site.historicalImages=[await image(path,oldRoofPin)];
      continue;
    }
    reviewImage(v.review,v.imageSha256);
    site.images.push(await image(path,v.imageSha256));
    active.push(v);
  }
  const originalUnion=qualifyVisualViews(plan.rows,active,{coverageMode:'complete-union'});
  eq([originalUnion.ok,originalUnion.covered],[true,site.owners]);
  const extra=await json('A/visual/visual.json');
  site.sustained=await digest('A/visual/visual.json');
  eq([extra.ok,extra.errors,extra.saveInvoked,extra.workdayReplayed,extra.companion,extra.manifest],
    [true,[],false,false,site.persist,r.manifest]);
  for(const key of ['scope','plot','placementSha256','pavingSha256','pin','owners','planSha256'])
    eq([r[key],extra[key]],[original[key],original[key]]);
  eq([extra.initial,extra.final,extra.cells,extra.afterCells,extra.ecology,extra.afterDay],
    [r.saved,r.saved,r.cold.cells,r.cold.cells,ecology(site),extra.day]);
  checkHealth(extra.startHealth);
  // On the archived Whitegale visual reopen the on-duty wait timer advanced.
  // Every byte of its earlier verified Settings/cold pair is still checked.
  if(site.plot.canonicalId==='r3:barracks:snow:medium:1') {
    eq([extra.postColdTimerOnly,sha(extra.day)],
      [true,'9e637ba24c810ecfc5c1a97b5e2e9bb932121ccb5a50fcac52aa3c0af4519537']);
  } else eq(extra.day,r.savedDay);
  const normalize=raw=>({...readDay(raw,site),wait:0});
  for(const bytes of [r.savedDay,r.prebootDay,extra.day])eq(normalize(bytes),normalize(original.day));
  await sustained(io,site,plan,extra,await json(dir+'review.json'),active);
  if(site.plot.canonicalId===sandglass) {
    eq(prior.views.length-active.length,1);
    await sandglassRoof(io,site,original,extra,r,owner,plan);
  }
  return m;
}

const frozen=new Map([
  ['Morainewatch',{path:'src/building-pool/roadmap-3b/m3-morainewatch-medium-barracks-roadmap-c.mjs',blob:'f51c3155781f97063078dfb2f8ffad3bfe1f2bbe'}],
  ['Sandglass',{path:'src/building-pool/roadmap-3b/m3-sandglass-medium-barracks-roadmap-c.mjs',blob:'1d4442c862e74709f7c171381dc5b23c948cff4b'}],
  ['Whitegale',{path:'src/building-pool/roadmap-3b/m3-whitegale-medium-barracks-roadmap-c.mjs',blob:'40a4b675d07f9c3c10a54904e2a15f88bcc9a8ed'}],
  ['Oakriver',{path:'src/building-pool/master-builder/session14-barracks.mjs',blob:'0afe7374def1990a4f5cad34b7777b7995043153'}]
]);

function verifyDependencies(historical,supplement,current,version) {
  const common=['./assets/civilization/alpha-1515-scope.mjs',
    './assets/civilization/ordinary-desert-production/services/'+version+'.json.gz',
    './src/civilization/barracks-guard-post.mjs','./src/civilization/original-barracks-guard.mjs',
    './src/civilization/placement-stage.mjs','./src/persistence.mjs','./src/mobs/engine.mjs'];
  const currentOnly=['./src/civilization/settlement-materializer.mjs',
    './src/civilization/small-barracks-sources.mjs','./src/civilization/ordinary-single-shop-health.mjs'];
  const code=Object.keys({...supplement.assets,...current.assets}).filter(
    path=>path.startsWith('./src/')&&path!=='./src/app-update.mjs');
  assert(code.length>0);
  for(const path of new Set([...common,...currentOnly,...code])) {
    const digest=current.assets[path];
    assert(pin(digest));
    eq(supplement.assets[path],digest,path);
    if(common.includes(path))eq(historical.assets[path],digest,path);
  }
}

function describe(site) {
  const {root,scope,plot,baselineSha256,dependencies,gameplay,persist,images,roleImages}=site;
  const scopePins={...scope,classification:'village',biome:plot.canonicalId.split(':')[2],
    origin:plot.origin,turns:plot.turns,placementAuthority:'ordinary',servicePath:'ordinary',
    placementSha256:root.placementSha256,pavingSha256:root.pavingSha256,baselineSha256,
    runtimeDependenciesSha256:dependencies};
  const pins={bearing:root.pairSha256,road:root.pairSha256,gameplay,settingsSave:persist,offlineRecovery:persist};
  return {scope:scopePins,pins,images,roleImages,...(site.historicalImages?{historicalImages:site.historicalImages}:{})};
}

async function ownersQ1455(io,handback,A,B) {
  const {owner:canonicalId,version:sourceVersion,placementContractSha256}=A.root;
  const review=await io.json('q1455-review.json',reviewPin);
  eq([handback.version,handback.role,handback.placementContractSha256,handback.reservations],
    [sourceVersion,role,placementContractSha256,review.results.filter(x=>x.owner===canonicalId)]);
  eq([handback.A.worker.id,handback.A.owners,handback.B.worker.id,handback.B.owners,handback.B.worker.course],
    [A.guardId,A.owners.length,B.guardId,B.owners.length,B.routine.course]);
  return [verifyOwner(review,A),verifyOwner(review,B)];
}

async function readQ1455(io,spec,canonicalId) {
  const root=await io.json('Root-Reservation-Receipt-q1455.json',rootPin);
  eq([root.revision,root.head,root.officialCount],[1455,head,693]);
  const handback=await io.json('receipt-q1455.json',spec.receipt);
  eq([handback.schema,handback.head,handback.revision,handback.id,handback.selfOnly,handback.foreign,
    handback.admitted,handback.published,handback.ordinarySitesVerified,handback.newWorkdays,
    handback.A.retained,handback.A.replayed,handback.B.replayed],
    ['mythwrought.lane09.medium-barracks-evidence.q1455.v1',head,1455,canonicalId,true,0,false,false,2,1,true,false,false]);
  // The externally pinned receipt is the sole source of additional paths.
  // Treat files as bytes, including any scripts listed in the receipt.
  for(const set of [handback.assets,handback.A.proof,handback.B.proof,handback.A.images,handback.B.images])
    for(const [path,digest] of Object.entries(set))eq(await io.digest(path),digest,path);
  const reservations=root.reservations.filter(r=>r.owner===canonicalId);
  return {reservations,handback};
}

/** Inspect the raw files from ONE independently extracted ZIP. readFile is
 * relative to its root. This returns unsigned findings for DOT's own review. */
export async function inspectMediumBarracksProof({canonicalId,readFile}) {
  const spec=subjects.get(canonicalId);
  assert(spec,'Only the exact reviewed medium barracks are supported');
  const io=evidence(readFile);
  const current=canonicalId===moraineId?await moraineInputs(io):null;
  const {reservations,handback}=current??await readQ1455(io,spec,canonicalId);
  eq([reservations.length,new Set(reservations.map(r=>r.seed)).size,new Set(reservations.map(r=>r.site)).size],[2,2,2]);
  const [a,b]=reservations;
  const {version:sourceVersion,placementContractSha256,routeProofSha256}=a;
  eq([b.version,b.placementContractSha256,b.routeProofSha256],[sourceVersion,placementContractSha256,routeProofSha256]);
  requireNewAlphaBuilding({canonicalId,sourceVersion});
  const source=await io.json('A/proof/original-source.json',sourceVersion);
  const contract=await io.json('A/proof/contract.json',placementContractSha256);
  eq([source.id,source.type,source.size,source.biome,hash(source),hash(contract)],
    [canonicalId,'barracks','medium',canonicalId.split(':')[2],sourceVersion,placementContractSha256]);
  assert(smallBarracksSource(canonicalId,sourceVersion,source.biome));
  eq(contract,originalModulePlacement(source,sourceVersion,source.biome));
  await io.json('B/original-source.json',sourceVersion);
  await io.json('B/contract.json',placementContractSha256);
  const columns=current?.columns??await io.json('columns.json',routeProofSha256);
  eq([columns.id,columns.version,columns.contractSha256,columns.sites.length],
    [canonicalId,sourceVersion,placementContractSha256,2]);
  const model={spec,source,contract,...physical(source,sourceVersion,spec)};
  const A=await nativeSite(io,a,columns.sites[0],model,'A');
  const B=await nativeSite(io,b,columns.sites[1],model,'B');
  const [ownerA,ownerB]=current?.go.sites??await ownersQ1455(io,handback,A,B);
  const aa=await job(io,A,model,ownerA);
  const retained=await supplement(io,A,aa,ownerA,current?.custody);
  const bb=await job(io,B,model,ownerB);
  if(current) {
    for(const [i,[site,report]] of [[A,aa.r],[B,bb.r]].entries()) {
      const c=columns.sites[i];
      checkObservers(report,c);
      const views=i?site.camera.views:current.custody.plan.proposed;
      eq(views.map(({seat,target,countable,label})=>({seat,target,countable,label})),c.visual);
    }
  }
  verifyDependencies(aa.manifest,retained,bb.manifest,sourceVersion);
  await sustained(io,B,bb.plan,bb.r,await io.json('live/review.json'));
  const files=sorted(io.artifacts);
  verifyArtifactSets(files,spec,'Changed or incomplete two-site artifact set');
  return {
    basis:{schema:current?'mythwrought.medium-barracks.morainewatch.v1':'mythwrought.medium-barracks.q1455.v1',canonicalId,sourceVersion,files},
    sites:[describe(A),describe(B)],source:{...frozen.get(spec.name)},
    rolePins:[A.gameplay,A.persist,A.sustained,B.gameplay],
    grantsPlacementAuthority:false,admitted:false
  };
}

function assertion(receipt,key) {
  const e=receipt.evidence[key];
  assert(e?.assertion===key&&pin(e.artifactSha256),'Missing typed assertion '+key);
  return e.artifactSha256;
}

/** Typed role gate for the stock owner writer. The caller must already have
 * opened the pinned prefab/site receipts and applied ordinary intake rules.
 * DOT supplies the separate direct image review. This verifier only returns
 * the role pins for recordRole. It cannot mint or write a receipt. */
export async function verifyReviewedMediumBarracksGuard({entry,prefab,sites,readArtifact}) {
  const {canonicalId,sourceVersion,placementContractSha256,prefabDependenciesSha256}=entry;
  const spec=subjects.get(canonicalId);
  assert(spec,'Unsupported medium barracks');
  assert(Array.isArray(sites)&&sites.length===2&&new Set(sites.map(s=>s.scope.seed)).size===2&&
    new Set(sites.map(s=>s.scope.site)).size===2,'Two different ordinary seeds and sites required');
  assert(!Object.hasOwn(entry,'alphaSingleSitePolicySha256')&&pin(prefabDependenciesSha256));
  eq([entry.role,entry.biome,entry.classes,hash(entry.placement),entry.source.path,entry.source.blob],
    [role,canonicalId.split(':')[2],['village'],placementContractSha256,frozen.get(spec.name).path,frozen.get(spec.name).blob]);
  eq([prefab.kind,...sites.map(s=>s.kind)],['prefab','site','site']);
  for(const {subject:s} of [prefab,...sites])eq(
    [s.canonicalId,s.sourceVersion,s.role,s.placementContractSha256,s.prefabDependenciesSha256],
    [canonicalId,sourceVersion,role,placementContractSha256,prefabDependenciesSha256]);
  eq(assertion(prefab,'authoredRole'),sourceVersion);
  const read=async digest=>{
    assert(pin(digest),'Expected raw SHA-256');
    const raw=await readArtifact(digest);
    assert(raw instanceof Uint8Array,'Missing raw evidence');
    const bytes=Buffer.from(raw);
    eq(sha(bytes),digest,'Artifact differs from owner pin');
    return bytes;
  };
  const basis=JSON.parse(await read(assertion(prefab,'structure')));
  eq([basis.canonicalId,basis.sourceVersion],[canonicalId,sourceVersion]);
  verifyArtifactSets(basis.files,spec,'Unreviewed artifact list');
  const direct=JSON.parse(await read(assertion(prefab,'visual')));
  eq([direct.acceptedBy,direct.sourceVersion,direct.sites.length],['Dot root',sourceVersion,2]);
  assert(direct.sites.every(s=>[...s.images,...s.roleImages].every(im=>im.accepted===true)),'Image rejected');
  const proof=await inspectMediumBarracksProof({canonicalId,readFile:name=>read(basis.files[name])});
  eq(basis,proof.basis);
  eq(placementContractSha256,basis.files['B/contract.json']);
  const accept=list=>list.map(image=>({...image,accepted:true}));
  for(const expected of proof.sites) {
    const key=expected.scope.site;
    const s=sites.find(x=>x.scope.site===key),d=direct.sites.find(x=>x.site===key);
    assert(s&&d,'Missing site or direct review');
    eq(s.scope,expected.scope);
    for(const [k,v] of Object.entries(expected.pins))eq(assertion(s,k),v,k);
    eq(d.images,accept(expected.images));
    eq(d.roleImages,accept(expected.roleImages));
  }
  return proof.rolePins;
}
