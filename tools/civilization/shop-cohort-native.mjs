// Build a proposal from two independently surveyed originals. There is no authority in
// a proposal. A trusted reservation digest and current revision come from outside it.
import assert from 'node:assert/strict';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {alphaBuildingScope} from '../../assets/civilization/alpha-1515-scope.mjs';
import {requireNewAlphaBuilding} from '../../src/civilization/alpha-building-scope.mjs';
import {villageBakeries} from '../../src/civilization/original-village-bakeries.mjs';
import {laterLayoutForgeCandidates} from '../../src/civilization/original-blacksmith-later-layout-candidates.mjs';
import {generalStoreSources} from '../../src/civilization/original-general-store.mjs';
import {settlementClassAtRegion, settlementRegionContains, settlementBiomeAt} from '../../src/civilization/site-discovery.mjs';
import {consecutiveVillageRoadStages, encodeVillagePlacementStage, openVillagePlacementStage,
  villagePlacementStageScope, MAX_VILLAGE_PLACEMENT_STAGE_LENGTH} from '../../src/civilization/placement-stage.mjs';
import {canStepFromPaving} from '../../src/civilization/village-road.mjs';
import {saveFingerprint} from '../../src/persistence.mjs';
import {encodeManual14ConstructionFence, encodeManual14ExpandedDocument, decodeManual14ExpandedDocument,
  prepareManual14LegacyPages} from '../../src/builder-assets/manual14-expanded-documents.mjs';
import {PACK3_RUNTIME_LIMIT} from '../../src/builder-assets/pack3-runtime.mjs';
import {PACK5_BUILDER_MAX_INSTANCES} from '../../src/pack5-integration/construction-layer.mjs';
import {digest, nativeOwnerGeometry, readCohortOwnerMembers, validateOwnerSnapshot,
  positiveOwnerClaim, createPrestigeOwnerIndex} from './prestige-owner-claims.mjs';
import {mergeNativeSpatialBank} from './prestige-cohort-native-spatial-bank.mjs';

export const shopRows = Object.freeze([
  villageBakeries.find(x=>x.canonicalId==='r2:bakery:mountain:medium:03'),
  generalStoreSources.find(x=>x.canonicalId==='r2:butcher:mountain:small:04'),
]);
const forestForge=laterLayoutForgeCandidates.find(r=>r.canonicalId==='r3:blacksmith:enchanted-forest:small:3');
export const forestRows=Object.freeze([
  Object.freeze({...forestForge,occupation:'blacksmith',key:'blacksmith',extents:Object.freeze({x:27,y:28,z:27})}),
  generalStoreSources.find(r=>r.key==='mosscleaver' && r.canonicalId==='r2:butcher:enchanted-forest:medium:02'),
]);
const rowsFor=id=>forestRows.some(r=>r.canonicalId===id)?forestRows:shopRows;

export function checkForestTarget(scope,plots) {
  assert.deepEqual(scope,{site:'civ:surface-v1:1165802:-2:-3',seed:1165802,generator:'mythwrought-world-ascension-v120'},
    'Unexpected Forest scope');
  const origins=[[-1240,10,-1899],[-1094,7,-1855]];
  assert.deepEqual(plots,forestRows.map(({canonicalId,sourceVersion},i)=>({canonicalId,sourceVersion,origin:origins[i],turns:0})),
    'Unexpected Forest originals, origins, order or turns');
}

const hash = value => digest(JSON.stringify(value));
const asText = raw => {
  const text = Buffer.isBuffer(raw) ? raw.toString('utf8') : raw;
  assert(typeof text==='string' && digest(text)===digest(raw),'Expected original UTF-8 bytes');
  return text;
};
const encode = o => Buffer.from(JSON.stringify(o));
const column = ([x,,z]) => x+','+z;
const compare = (a,b) => a[0]-b[0] || a[1]-b[1] || a[2]-b[2];
const checkSize = text => assert(typeof text==='string' && text.length<=MAX_VILLAGE_PLACEMENT_STAGE_LENGTH &&
  Buffer.byteLength(text)<=MAX_VILLAGE_PLACEMENT_STAGE_LENGTH,'Placement stage exceeds stock cap');
const walk = (proof,n) => {
  assert(n>1 && [proof.forward,proof.reverse].every(d=>d.ok===true && d.frames>0 && d.reached===n),'Incomplete native walk');
};

export function readShopMember(input,index) {
  const row=rowsFor(input.contract.canonicalId)[index];
  requireNewAlphaBuilding(row);
  const {canonicalId,sourceVersion,occupation,biome}=row, {contract}=input;
  const nativeBytes=asText(input.nativeBytes), pairBytes=asText(input.pairBytes);
  const member={nativeBytes,pairBytes,contract,nativeSha256:digest(nativeBytes),pairSha256:digest(pairBytes),contractSha256:hash(contract)};
  assert.equal(member.contractSha256,row.placementContractSha256??row.placementSha256,'Wrong registered contract');
  const native=JSON.parse(nativeBytes), pair=JSON.parse(pairBytes), {placement,paving}=pair;
  checkSize(placement); checkSize(paving);
  assert(!Object.hasOwn(pair,'cohort'));
  const scope=villagePlacementStageScope(placement);
  assert(scope && consecutiveVillageRoadStages(placement,paving,scope),'Nonconsecutive source stages');
  const placed=openVillagePlacementStage(placement,scope).stage, paved=openVillagePlacementStage(paving,scope).stage;
  const [plot]=placed.plots, [rx,rz]=scope.site.split(':').slice(3).map(Number);
  assert.deepEqual([placed.plots.length,plot.canonicalId,plot.sourceVersion,plot.turns],[1,canonicalId,sourceVersion,0]);
  assert.equal(settlementClassAtRegion(scope.seed,rx,rz),'village','Wrong generated class');
  const [x,,z]=plot.origin;
  assert(settlementRegionContains(rx,rz,x,z) && settlementBiomeAt(x,z,scope.seed)===biome,'Wrong generated region or biome');
  assert.deepEqual([native.builderHead,native.builderTree,native.site.classification,native.site.biome,native.site.id,native.seed,
    native.generator,native.saveUnchanged,native.productionQualified,native.results.length],
    [alphaBuildingScope.builderHead,alphaBuildingScope.builderTree,'village',biome,scope.site,scope.seed,scope.generator,true,false,1]);
  const [n]=native.results, a=n.accepted, c=a.publicApproachCourse;
  assert.deepEqual([n.state,n.canonicalId,n.sourceVersion,a.origin,a.turns,a.stageSha256,a.pavedStageSha256],
    ['native-placement',canonicalId,sourceVersion,plot.origin,0,digest(placement),digest(paving)]);
  assert.deepEqual([c.scope,c.classification,c.plot,c.walkedStage,c.contractSha256,c.placementSha256,c.companionPavingSha256,c.mountedImageSha256],
    [scope,'village',plot,'placement',member.contractSha256,a.stageSha256,a.pavedStageSha256,hash(placed.staged)]);
  const at=local=>local.map((v,i)=>v+plot.origin[i]);
  assert.deepEqual(a.mountedEntrances,contract.entrances.map(e=>({...e,at:at(e.at)})));
  const {index:door,...entrance}=c.winner.entrance;
  const selected=a.mountedEntrances[door];
  assert.deepEqual(entrance,{at:selected.at,facing:selected.facing});
  walk(c.winner,c.winner.course.length);
  const fixtures=checkShopInteriors(row,a.interiors,at);
  const pack5=JSON.parse(placed.staged.pack5[0]).entries;
  const pages=manualPages(placed.staged.manual14[0],scope);
  const manual=pages.flatMap(p=>p.changes.map(c=>c.row));
  if(row===forestRows[index]){
    assert.equal(manual.length,index?36:2230,'Wrong Forest fixture bank size');
    assert.equal(pack5.length,index?3:1);
  }
  for(const f of fixtures) {
    const pos=at(f.at).join();
    if(f.pack2)assert(JSON.parse(placed.staged.pack2[0]).cells.some(([x,y,z,id,state])=>
      [x,y,z].join()===pos && id===f.numericId && state.rotation===f.orientation && state.open===f.open),'Missing original door');
    else if(f.asset?.startsWith('pack5:'))assert(pack5.some(p=>p.slice(0,3).join()===pos &&
      p[3]===f.asset && p[4]===f.orientation && p[5]===f.variant),'Missing original shop fixture');
    else assert(manual.some(p=>p.at.join()===pos && p.numericId===f.numericId && p.orientation===f.orientation &&
      (!f.variant||p.variant===f.variant)),'Missing original furnishing');
  }
  const road=a.institutionRoad.course;
  // The archived Mosscleaver A retained its lower final step. The shared
  // proposal below still needs all six actual pavers on the two new roads.
  const keepStep=row===forestRows[1] && !canStepFromPaving(road.at(-2)[1],road.at(-1)[1]);
  assert.deepEqual(road.slice(1,keepStep?-2:-1),paved.road.map(({at:[x,y,z]})=>[x,y+1,z]),'Wrong road or height');
  const start=c.winner.course[0];
  assert.deepEqual(road[0],[start.x,start.feet,start.z],'Street starts outside the authenticated course');
  assert.equal(new Set(road.map(column)).size,road.length,'Repeated street column');
  for (const [i,[x,y,z]] of road.slice(1).entries()) {
    const [u,v,w]=road[i];
    assert(Math.abs(x-u)+Math.abs(z-w)===1 && Math.abs(y-v)<=1,'Nonconsecutive street course');
  }
  const edits=JSON.parse(placed.staged.base[0]).edits;
  const base=new Map(edits.map(p=>[p.slice(0,3).join(),p]));
  const cells=JSON.parse(placed.staged.pack2[0]).cells;
  for(const {at,state} of paved.road) {
    cells.push([...at,71,state]);
    base.set(at.join(),[...at,0]);
  }
  assert.equal(hash(cells.sort(compare)),hash(JSON.parse(paved.staged.pack2[0]).cells),'Extra or missing Pack 2 edits in paving');
  assert.equal(hash([...base.values()].sort(compare)),hash(JSON.parse(paved.staged.base[0]).edits),'Extra or missing base edits in paving');
  const geometry=nativeOwnerGeometry(pair,contract,road);
  return {member,geometry,scope,plot,placed,paved};
}

function checkShopInteriors(row,interiors,at) {
  if(row===forestRows[0]){
    // The original module records room navigation, not a general-store worker.
    assert.deepEqual(interiors.rooms,[{id:'front',accessNode:'front'},{id:'rear',accessNode:'rear'}]);
    assert.deepEqual(interiors.courses.map(({from,to,positions,movementTicks})=>{
      assert(movementTicks.length===2 && movementTicks.every(t=>Number.isSafeInteger(t)&&t>0),'Missing two-way room walk');
      return [from,to,positions];
    }),[['entry','front',7],['front','rear',17]]);
    return [{at:row.anvil,asset:'pack5:088',orientation:0,variant:'blackiron-horn'},
      {at:row.hearth,numericId:177,orientation:0,variant:'open-flue'}];
  }
  const {occupation}=row;
  const {role,nativeWorkday:w,publicCourse,pairedPublicCourses}=interiors;
  assert.deepEqual([role,w.publicCell,w.route],[occupation,at(row.publicCell),row.route.map(local=>
    at(local).map((v,j)=>j===1?v:v+.5))]);
  if (row.paired) {
    assert.equal(pairedPublicCourses.length,row.paired.publicCourses.length);
    assert.deepEqual(publicCourse,pairedPublicCourses[0]);
    pairedPublicCourses.forEach((p,i)=>{
      assert.equal(p.course.length,row.paired.publicCourses[i].route.length);walk(p,p.course.length);
    });
    if(row===forestRows[1])assert.equal(hash(w.fixtures),'680d66618b9ea2da6807e08d3986b6e85b2d3f5d4f5620d4222336e77f7c9931',
      'Changed Mosscleaver furnishing or either double door');
    else assert.deepEqual(w.fixtures,row.fixtures);
  } else {
    walk(publicCourse,row.customerCourse.length);
    // All five original ledger counters and two retained lanterns from Thornhook's reviewed builder payload.
    assert.equal(hash(w.fixtures),'270ea4cd5a9c9de28f9a9c8269b369753378ea9c17005ae57d116fc33fdef66e');
  }
  return w.fixtures;
}

export function requireSeparateShopLots([a,b]) {
  const bounds=({origin:[x,,z],dimensions:[w,,d]})=>[x,z,x+w,z+d];
  const [x,z,r,s]=bounds(a),[u,v,t,h]=bounds(b);
  assert(a.turns===0 && b.turns===0 && a.owner!==b.owner && a.version!==b.version,'Duplicate or rotated original');
  assert(r<=u || t<=x || s<=v || h<=z,'Shop footprints overlap');
  for(const [one,other] of [[a,b],[b,a]]) {
    const [x,z,r,s]=bounds(other), occupied=new Set(other.road.map(column));
    for(const p of one.road) {
      assert(!occupied.has(column(p)),'Overlapping road columns');
      assert(p[0]<x || p[0]>=r || p[2]<z || p[2]>=s,'Road overlaps other footprint');
    }
  }
}

function journal(bank,seed,raw,backup) {
  const checksum=saveFingerprint(raw);
  return [raw,JSON.stringify(bank==='pack2'?{version:1,seed,raw,checksum}:{version:1,seed,checksum,raw}),backup];
}

function manualPages(raw,scope) {
  if(!JSON.parse(raw)?.state)return prepareManual14LegacyPages(raw,scope);
  const {revision,sources,pages}=decodeManual14ExpandedDocument(raw,scope);
  assert(revision===1 && !sources.length && pages.every(p=>p.changes.every(c=>c.row)),
    'Expected a fresh fully stored Manual 1/4 generation');
  return pages;
}

// Convert each exact legacy image separately. No legacy layer ever exceeds its 2048-cell limit.
// The stock fenced encoder then enforces per-page, total row and document budgets.
export function combineShopManual(scope,images) {
  const pages=new Map();
  for(const image of images) for(const {key,changes} of manualPages(image,scope)) {
    if(!pages.has(key))pages.set(key,{key,changes:[]});
    pages.get(key).changes.push(...changes);
  }
  return [encodeManual14ExpandedDocument(scope,1,{sources:[],pages:[...pages.values()]}),
    encodeManual14ExpandedDocument(scope,0,{sources:[],pages:[]})];
}

// Structural encoder only. The mounted preflight must still reopen real geometry.
// The runner and writer always reconstruct via prepareShopNative and checkShopReservation.
export function combineStages(scope,plots,inputs) {
  assert.equal(inputs.length,2);
  assert.equal(plots.length,2);
  const [a,b]=inputs.map(m=>m.placed);
  const forest=plots[0].canonicalId===forestRows[0].canonicalId;
  if(forest){
    assert.deepEqual(a.before.constructionFence,[null]);
    assert.deepEqual(a.staged.constructionFence,[encodeManual14ConstructionFence(scope,null)]);
    assert.deepEqual(a.staged.constructionFence,inputs[0].paved.staged.constructionFence);
    assert.equal(a.staged.manual14[1],encodeManual14ExpandedDocument(scope,0,{sources:[],pages:[]}));
    assert.deepEqual(a.before,{...b.before,constructionFence:[null]},'Different world baselines');
    assert(!b.before.constructionFence && a.staged.pack3[0] && b.staged.pack3.every(x=>x===null));
  } else assert.deepEqual(a.before,b.before,'Different world baselines');
  assert.deepEqual(a.before.base,journal('base',scope.seed,JSON.stringify({schema:1,seed:scope.seed,edits:[]}),null));
  for(const bank of ['manual14','pack2','pack3','pack5'])assert(a.before[bank].every(x=>x===null),'Expected fresh owner banks');
  if(!forest)assert(!a.before.constructionFence);
  const before={...a.before,constructionFence:[null]};
  function combine(phase,prior) {
    const [one,two]=inputs.map(m=>m[phase].staged);
    const out={...prior};
    for(const p of [one,two])assert.deepEqual(p.profile,before.profile);
    for(const bank of ['base','pack2','pack3','pack5']) {
      if(phase==='paved' && (bank==='pack3'||bank==='pack5'))continue;
      for(const m of inputs) {
        const {before,staged}=m[phase];
        if(bank!=='pack3')assert.deepEqual(staged[bank],journal(bank,scope.seed,staged[bank][0],before[bank][0]));
      }
      const merged=forest && bank==='pack3'?one.pack3[0]:mergeNativeSpatialBank(bank,one[bank][0],two[bank][0]);
      const value=JSON.parse(merged);
      if(bank==='pack2')assert(value.cells.length<=50000,'Pack 2 save sidecar cap');
      if(bank==='pack3' || bank==='pack5') {
        assert(value.entries.length<=(bank==='pack3'?PACK3_RUNTIME_LIMIT:PACK5_BUILDER_MAX_INSTANCES),'Shop fixture or roof bank cap');
        value.entries.sort((a,b)=>bank==='pack3'?compare(a.at,b.at):compare(a,b));
      }
      const raw=JSON.stringify(value);
      out[bank]=bank==='pack3'?[raw,null]:journal(bank,scope.seed,raw,prior[bank][0]);
    }
    if(phase==='placed') {
      out.constructionFence=[encodeManual14ConstructionFence(scope,null)];
      out.manual14=combineShopManual(scope,[one.manual14[0],two.manual14[0]]);
      if(forest)assert.equal(manualPages(out.manual14[0],scope).reduce((n,page)=>n+page.changes.length,0),2266);
    }else for(const m of inputs) for(const key of ['pack3','pack5','manual14'])
      assert.deepEqual(m.placed.staged[key],m.paved.staged[key],'Paving changed construction');
    return out;
  }
  const staged=combine('placed',before), final=combine('paved',staged);
  const placement=encodeVillagePlacementStage({...scope,plans:plots,before,staged});
  const paving=encodeVillagePlacementStage({...scope,plans:plots,before:staged,staged:final,road:inputs.flatMap(m=>m.paved.road)});
  checkSize(placement); checkSize(paving);
  assert(consecutiveVillageRoadStages(placement,paving,scope));
  return {placement,paving};
}

export function prepareShopNative(members) {
  assert.equal(members.length,2,'Exactly two independent sources required');
  const rows=rowsFor(members[0].contract.canonicalId);
  assert.equal(new Set(rows.map(r=>r.occupation)).size,2);
  assert.equal(new Set(rows.map(r=>r.key)).size,2);
  const inputs=members.map(readShopMember), {scope}=inputs[0], plots=inputs.map(m=>m.plot);
  assert.deepEqual(inputs[1].scope,scope,'Different site, seed or generator');
  assert.deepEqual(plots.map(p=>p.canonicalId),rows.map(r=>r.canonicalId),'Unregistered mixed shop combination');
  const geometry=inputs.map(m=>m.geometry);
  if(rows===forestRows){
    checkForestTarget(scope,plots);
    assert(inputs.every(m=>m.paved.road.length>=2 && m.geometry.road.length===m.paved.road.length+2) &&
      inputs.flatMap(m=>m.paved.road).length===6,'Wrong Forest paver count');
    assert.equal(new Set(geometry.flatMap(g=>g.road.map(column))).size,10,'Expected ten separate Forest road columns');
  }
  requireSeparateShopLots(geometry);
  const {placement,paving}=combineStages(scope,plots,inputs);
  const expected=[digest(placement),digest(paving)];
  const pairBytes=encode({placement,paving});
  const nativeBytes=encode({schema:'mythwrought.shop-cohort-native.v1',candidateOnly:true,admitted:false,
    scope,plots,placementSha256:expected[0],pavingSha256:expected[1],members:inputs.map(m=>m.member)});
  if(rows===forestRows){
    // Byte identity of Scout's two reports, contracts and original pairs, then the independently reconstructed union.
    assert.equal(digest(nativeBytes),'1ef232634dc48dbe13121399d24c217ac91074645c4c70d9fd8d186f5e1ca836','Changed Scout member packet');
    assert.equal(digest(pairBytes),'2b4d661243eab5a7806265c38f5addf744e7e164497891c901b11c5f5a8c573e','Changed Scout combined pair');
  }
  return {nativeBytes,pairBytes,scope,plots,geometry,expected};
}

function reproduce(nativeBytes,pairBytes) {
  const {members}=JSON.parse(nativeBytes);
  const proposal=prepareShopNative(members);
  assert.equal(digest(proposal.nativeBytes),digest(nativeBytes),'Native proposal changed');
  assert.equal(digest(proposal.pairBytes),digest(pairBytes),'Shared banks differ from native originals');
  return {...proposal,...JSON.parse(pairBytes),members,nativeSha256:digest(nativeBytes),pairSha256:digest(pairBytes)};
}

export function shopOwnerPair(nativeBytes,pairBytes,reportSha256) {
  const {scope,placement,paving,members,expected,nativeSha256}=reproduce(nativeBytes,pairBytes);
  // Reuse the existing geometry envelope only. It is not evidence of a material job.
  const result={scope,placement,paving,cohort:{schema:'mythwrought.material-cohort-owner-pair.v1',members,
    placementSha256:expected[0],pavingSha256:expected[1],sharedNativeSha256:nativeSha256,sharedReportSha256:reportSha256}};
  readCohortOwnerMembers(result);
  return result;
}

function requestedRows({scope,geometry}) {
  const region=scope.site.split(':').slice(3).map(Number);
  return geometry.map(({owner,version,seed,origin,turns,dimensions,road})=>
    ({owner,version,seed,region,origin,turns,dimensions,road,stage:'reserved'}));
}

// The sealed shared proposal retains its original paved/native road digest.
// Forest reservation custody must additionally cover every authenticated
// public approach column, retaining the original road height/prefix.
export function fullShopReservationGeometry(proposal) {
  if(rowsFor(proposal.geometry[0].owner)!==forestRows)return proposal.geometry;
  return proposal.geometry.map((g,i)=>{
    const member=proposal.members[i], n=JSON.parse(member.nativeBytes).results[0].accepted;
    assert.equal(member.nativeSha256,digest(member.nativeBytes));
    const prefix=g.road, occupied=new Set(prefix.map(column));
    const extras=[];
    for(const p of n.publicApproachCourse.winner.course){
      const at=[Math.floor(p.x),Math.floor(p.feet),Math.floor(p.z)], k=column(at);
      assert(at.every(Number.isSafeInteger),'Invalid public road position');
      if(!occupied.has(k)){occupied.add(k);extras.push(at);}
    }
    assert.equal(prefix.length,5);assert.equal(extras.length,6);
    const road=[...prefix,...extras];
    assert.equal(new Set(road.map(column)).size,11);
    return {...g,road};
  });
}

// Offline only. Root must independently supply the reservation pin and current revision.
// Neither a request, an archived A claim, nor a clean negative mask authorizes a launch.
export function checkShopReservation(proposal,{owner,reservationSha256,queueRevision}) {
  const {reservationBytes,snapshotBytes,archiveBytes}=owner;
  assert.equal(digest(reservationBytes),reservationSha256,'Reservation digest mismatch');
  const snapshotSha256=digest(snapshotBytes),archiveSha256=digest(archiveBytes);
  const snapshot=JSON.parse(snapshotBytes),archive=JSON.parse(archiveBytes);
  validateOwnerSnapshot(snapshot,queueRevision);
  assert(queueRevision>=(rowsFor(proposal.geometry[0].owner)===forestRows?1160:1144),'Pre-cohort owner snapshot');
  const {nativeSha256,pairSha256}=proposal;
  assert.deepEqual(JSON.parse(reservationBytes),{schema:'mythwrought.shop-cohort-reservation.v1',queueRevision,
    snapshotSha256,archiveSha256,nativeSha256,pairSha256},'Changed owner scope or proposal');
  assert.match(snapshot.registry.commit,/^[a-f0-9]{40}$/);
  assert.deepEqual([archive.schema,archive.commit,archive.queueRevision,archive.snapshotSha256],
    ['mythwrought.owner-pairs.v1',snapshot.registry.commit,queueRevision,snapshotSha256]);
  assert(Array.isArray(archive.rows));
  const accessGeometry=fullShopReservationGeometry(proposal);
  const expected=requestedRows({...proposal,geometry:accessGeometry});
  const self=expected.map(want=>{
    const matches=snapshot.reservations.filter(r=>positiveOwnerClaim(r) && r.owner===want.owner && r.seed===want.seed);
    assert.equal(matches.length,1,'Missing or ambiguous live reservation');
    const [row]=matches;
    for(const k in want)assert.deepEqual(row[k],want[k],'Different live reservation '+k);
    assert(!snapshot.claims.some(c=>positiveOwnerClaim(c) && c.owner===want.owner && c.seed===want.seed),
      'Cannot reuse a live claim as a fresh B');
    if(row.pairSha256!==undefined)assert.equal(row.pairSha256,pairSha256);
    if(row.site!==undefined)assert.equal(row.site,proposal.scope.site);
    return row;
  });
  // Remove only the two positively identified reservation records from the
  // private observation, after checking mutual separation. All other holds stay.
  requireSeparateShopLots(accessGeometry);
  const others={...snapshot,reservations:snapshot.reservations.filter(r=>!self.includes(r))};
  const index=createPrestigeOwnerIndex({ownerSnapshot:others,queueRevision,ownerPairs:archive.rows,snapshotSha256,archiveSha256});
  for(const g of accessGeometry) {
    const review=index.forSeed(g.seed).review(g);
    assert.equal(review.state,'pending-root-reservation','Another owner, road or unresolved turn blocks a member');
    assert(!review.hints.length,'Unresolved site claims require owner review');
  }
  return {queueRevision,snapshotSha256,archiveSha256,reservationSha256};
}

export function verifyShopNative({nativeBytes,pairBytes,...options}) {
  const proposal=reproduce(nativeBytes,pairBytes);
  const ownerStamp=checkShopReservation(proposal,options);
  const stage=openVillagePlacementStage(proposal.paving,proposal.scope).stage;
  return {...proposal,rows:rowsFor(proposal.plots[0].canonicalId),ownerStamp,stage};
}

if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const [mode,...args]=process.argv.slice(2);
  if(mode==='prepare') {
    assert.equal(args.length,2,'prepare INPUT.json NEW_FOLDER');
    const [path,folder]=args, read=f=>readFileSync(resolve(dirname(path),f));
    const members=JSON.parse(readFileSync(path)).map(m=>({nativeBytes:read(m.native),pairBytes:read(m.pair),contract:JSON.parse(read(m.contract))}));
    const proposal=prepareShopNative(members), {nativeBytes,pairBytes}=proposal;
    const request={schema:'mythwrought.shop-cohort-request.v1',scope:proposal.scope,nativeSha256:digest(nativeBytes),
      pairSha256:digest(pairBytes),requested:requestedRows(proposal),installed:false,grantsPlacementAuthority:false};
    mkdirSync(folder);
    for(const [name,data] of Object.entries({native:nativeBytes,pair:pairBytes,request:encode(request)}))
      writeFileSync(join(folder,name+'.json'),data,{flag:'wx'});
    console.log(JSON.stringify(request));
  } else {
    assert(mode==='check' && args.length===6,'check FOLDER RESERVATION SNAPSHOT ARCHIVE RESERVATION_SHA256 QUEUE_REVISION');
    const [dir,pin,snapshot,archive,reservationSha256,revision]=args;
    const owner={reservationBytes:readFileSync(pin),snapshotBytes:readFileSync(snapshot),archiveBytes:readFileSync(archive)};
    const {scope,expected,ownerStamp}=verifyShopNative({nativeBytes:readFileSync(join(dir,'native.json')),
      pairBytes:readFileSync(join(dir,'pair.json')),owner,reservationSha256,queueRevision:Number(revision)});
    console.log(JSON.stringify({scope,expected,ownerStamp,installed:false,grantsPlacementAuthority:false}));
  }
}
