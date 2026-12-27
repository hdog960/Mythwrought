// Run in the receiver checkout after applying Lane02-09.patch.
import {readFileSync as read} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sha=b=>createHash('sha256').update(b).digest('hex');
const game=f=>import(pathToFileURL(resolve(f)));
const {openVillagePlacementStage,villagePlacementStageScope,consecutiveVillageRoadStages}=await game('src/civilization/placement-stage.mjs');
const {readManual14ConstructionFence,decodeManual14ExpandedDocument,MANUAL14_EXPANDED_MAX_PAGE_ROWS}=await game('src/builder-assets/manual14-expanded-documents.mjs');
const {MANUAL14_MAX_CELLS}=await game('src/builder-assets/manual14-layer.mjs');
const {prepareReviewedGeneralStore}=await game('src/civilization/original-general-store.mjs');
const {originalTradeManual14Cells}=await game('tools/civilization/audit-original-trade-section-phases.mjs');
assert.equal(MANUAL14_MAX_CELLS,2048);assert.equal(MANUAL14_EXPANDED_MAX_PAGE_ROWS,1024);
const {manual14ChunkKey}=await game('src/builder-assets/manual14-mesh.mjs');

import {writeFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const {nativeOwnerGeometry,ownerFileOptions}=await game('tools/civilization/prestige-owner-claims.mjs');
const {createPlacementContract}=await game('../builder/src/building-pool/unified/placement.mjs');
const {createTradeFixtureContract}=await game('../builder/tools/building-pool/fixture-placement-contracts.mjs');
const {reviewedGeneralStorePlacement}=await game('src/civilization/original-general-store.mjs');
const {originalShopWares}=await game('src/civilization/original-shop-wares.mjs');
const {deliveryStockForPolicy}=await game('src/age-of-discovery/commerce-settlement.mjs');
const {redwashTerms}=await game('src/civilization/redwash-stock-commerce.mjs');
const {priceQuote}=await game('src/age-of-discovery/commerce-quote.mjs');
const {planShiftAside}=await game('tools/civilization/workday-observer.mjs');
const {openStagedShopWorld}=await game('tools/civilization/open-staged-shop-world.mjs');
const {describeProceduralSettlement}=await game('src/civilization/settlement-identity.mjs');
const {physicalRegionAt,runtimeMeshKey}=await game('src/world-height.mjs');
const {sectionWindow,sectionChunkRadius}=await game('src/depth.mjs');
const {collides,chunkWindow}=await game('src/voxel.mjs');
const {planHeightStream}=await game('src/world-height-stream.mjs');
const {verifyPavedVillageConnections}=await game('src/civilization/village-connection.mjs');
const {storefrontRows}=await game('tools/civilization/reviewed-general-store.mjs');
function exterior(world,source,blueprint,plot,paved,accepted,placement,paving){
 const at=local=>local.map((v,i)=>v+plot.origin[i]);
const rows = storefrontRows(source, blueprint).map(row => ({ at: at([row.x, row.y, row.z]) })), regions = [...new Set(rows.map(row => physicalRegionAt(...row.at).key))].sort();
const [door] = accepted.mountedEntrances, [dx, dz] = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }[door.facing];
const stands = ([x, feet, z]) => !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5);
const inside = ([x, , z]) => x >= plot.origin[0] && z >= plot.origin[2] && x < plot.origin[0] + blueprint.extents.x && z < plot.origin[2] + blueprint.extents.z;
function walkFromRoad() {
  const goal = [door.at[0] + dx, door.at[2] + dz].join(), queue = paved.road.map(({ at: [x, y, z] }) => [[x, y + 1, z]]), seen = new Set(queue.map(([cell]) => cell.join()));
  for (const path of queue) {
    const [x, y, z] = path.at(-1);
    if ([x, z].join() === goal && Math.abs(y - door.at[1]) <= 1) return path;
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const feet of [y, y + 1, y - 1]) {
      const next = [x + ax, feet, z + az];
      if (seen.has(next.join()) || path.length > 32 || !stands(next) || !verifyPavedVillageConnections(world, [[[x, y, z], next]]).ok) continue;
      seen.add(next.join());
      queue.push([...path, next]);
    }
  }
}
// Try the signed native entrance course first. Every step remains physically
// checked against the paved mount, independently of the shortened in-game visit.
function nativeApproach() {
  const capture = accepted.publicApproachCourse, winner = capture?.winner;
  if (!winner || capture.placementSha256 !== sha(placement) || capture.companionPavingSha256 !== sha(paving) ||
      winner.entrance.at.join() !== door.at.join() || !winner.forward.ok || !winner.reverse.ok) return;
  const [x,y,z] = paved.road[0].at, approach = [[x, y+1, z]];
  for (const p of winner.course) {
    const cell = [Math.round(p.x),p.feet,Math.round(p.z)];
    if (cell.join()===door.at.join()) break;
    if (cell.join()===approach.at(-1).join()) continue;
    if (Math.abs(cell[0]-approach.at(-1)[0])+Math.abs(cell[2]-approach.at(-1)[2])!==1 || !stands(cell) ||
        !verifyPavedVillageConnections(world, [[approach.at(-1),cell]]).ok) return;
    approach.push(cell);
  }
  const [a,b,c]=approach.at(-1);
  if (a===door.at[0]+dx && c===door.at[2]+dz && Math.abs(b-door.at[1])<=1) return approach;
}
console.log("Mounted road", Math.round(performance.now()));

const outside=nativeApproach()??walkFromRoad();
assert(outside?.length>0);
const target = [door.at[0] + .5, door.at[1] + 1.8, door.at[2] + .5], front = [];
// A long north facade can include the last corner of the camera's surface
// window. Check the real stock owner plan before selecting an exterior view.
const projected=new Map(),previewSpan=Math.ceil(blueprint.extents.x/2);
function projectsFullFront({at:[x,feet,z]}) {
  if (!previewSpan) return true;
  const key = [Math.floor(x/16),feet,Math.floor(z/16)].join();
  if (!projected.has(key)) {
    const sections = sectionWindow(feet);
    const ground = sections.flatMap(section => chunkWindow(x+.5,z+.5,sectionChunkRadius(section,sections[0])).map(c=>({...c,section})));
    const plan = planHeightStream(world,{x:x+.5,z:z+.5,feet,onGround:true,vX:0,vZ:0},ground);
    const selected = new Set(plan.map(c=>runtimeMeshKey(c.cx,c.cz,c.section)));
    projected.set(key,regions.every(k=>selected.has(k)));
  }
  return projected.get(key);
}
const span = previewSpan ?? 6;
for (let reach = 8; reach <= 15; reach++) for (let side = -span; side <= span; side++) {
  const x = door.at[0] + dx * reach - dz * side, z = door.at[2] + dz * reach + dx * side;
  const feet = Array.from({ length: 12 }, (_, drop) => door.at[1] + 3 - drop).find(y => stands([x, y, z]));
  if (feet === undefined || inside([x, feet, z])) continue;
  const eye = [x + .5, feet + 1.55, z + .5], clear = [[0, 0], [-3, 0], [3, 0], [-3, 2], [3, 2], [0, 3], [-5, 1], [5, 1]].filter(([across, up]) => {
    const goal = [target[0] - dz * across, target[1] + up, target[2] + dx * across], steps = Math.ceil(Math.hypot(...goal.map((value, axis) => value - eye[axis])) * 5);
    for (let step = 1; step < steps; step++) {
      const cell = goal.map((value, axis) => Math.floor(eye[axis] + (value - eye[axis]) * step / steps));
      if (inside(cell)) return true;
      if (world.get(...cell) || world.manual14Layer?.get(cell) || world.pack5Layer?.cell(cell)) return false;
    }
    return true;
  }).length;
  front.push({ at: [x, feet, z], clear, score: clear * 100 - Math.abs(reach - 12) * 5 - Math.abs(side) * 4 });
}
// The game draws the 16-block sections up to two away from the customer. Stand where all of the required front is among them, if such a clear place exists.
const drawsWholeFront = ({ at: [x, , z], clear }) => clear >= 5 && regions.every(key => {
  const [cx, cz] = key.replace('sky:', '').split(',').map(Number);
  return Math.max(Math.abs(cx - Math.floor(x / 16)), Math.abs(cz - Math.floor(z / 16))) <= 2;
});
front.sort((a, b) => drawsWholeFront(b) - drawsWholeFront(a) || b.score - a.score);

 const view=front.find(v=>drawsWholeFront(v)&&projectsFullFront(v));
 return {mountedRoadToDoor:outside,frontageSections:regions,exteriorSeat:view??null,gameplay:false};
}
import {execFileSync} from 'node:child_process';
const single=process.argv.includes('--single');
if(single)process.stdout.write(execFileSync('python3',[root+'patches.py']));
const owners=resolve(root,'owners');
const opts=ownerFileOptions(['--queue-revision=0','--owner-snapshot='+owners+'/snapshot.json','--owner-sha256='+sha(read(owners+'/snapshot.json')),'--owner-pairs='+owners+'/collected.json','--owner-pairs-sha256='+sha(read(owners+'/collected.json'))]);
const save=(file,v)=>{
 const raw=JSON.stringify(v,null,2)+'\n';
 if(process.argv.includes('--prepare'))writeFileSync(file,raw);
 assert.equal(sha(read(file)),sha(raw));return sha(raw);
};
const rows=JSON.parse(read(root+'scope.json')),regions=new Set(),summary=[];
for(const tag of readdirSync(root+'sites').sort()) {
 const site=root+'sites/'+tag+'/',run=JSON.parse(read(site+'native-run.json')),key=run.key;
 const data=f=>read(['original-source.json','role.json','contract.json'].includes(f)?root+'sources/'+key+'/'+f:site+f),get=f=>JSON.parse(data(f+'.json'));
 const spec=rows.find(r=>r.id===run.source.canonicalId),{pack1,pack4}=spec;
 assert(!spec.admitted&&!spec.excludedPrior);
 if(!single)assert.equal(run.auditSha256,sha(read('tools/civilization/audit-original-city-service-terrain.mjs')));
 assert.equal(sha(data('bank.json')),run.bankSha256);
 assert(run.elapsedMs>0&&run.elapsedMs<90000&&run.timeoutMs===90000&&run.exitCode===0&&!run.signal);
 const {placement,paving}=get('native-pair'),native=get('native-report'),scope=villagePlacementStageScope(placement);
 const {accepted,sourceVersion,canonicalId}=native.results[0],bp=get('original-source');
 assert(consecutiveVillageRoadStages(placement,paving,scope));assert.equal(native.saveUnchanged,true);
 assert.equal(sha(data('original-source.json')),sourceVersion);assert.equal(bp.id,canonicalId);
 const {role}=await prepareReviewedGeneralStore(bp,sourceVersion);
 assert.deepEqual(JSON.parse(JSON.stringify(role)),get('role'));
 assert.deepEqual([role.occupation,role.itemId,role.dailyTopUp],['shopkeeper',key==='granitevial'?'artifice:material:frontier-meadow-dawn-dew':'artifice:material:frontier-cliff-light-dust',true]);
 assert.deepEqual([accepted.stageSha256,accepted.pavedStageSha256],[sha(placement),sha(paving)]);
 assert.equal(accepted.turns,0);
 const [x,y,z]=accepted.origin,expected=originalTradeManual14Cells(bp,sourceVersion);
 const want=new Map(expected.map(r=>[r.at.join(),r.asset]));
 assert.deepEqual([want.size,expected.filter(r=>r.asset.startsWith('pack1:')).length,expected.filter(r=>r.asset.startsWith('pack4:')).length],[pack1+pack4,pack1,pack4]);
 assert.equal(role.manual14Rows,want.size);
 let first=null,pageCount;
 for(const sealed of [placement,paving]){
  const {stage}=openVillagePlacementStage(sealed,scope);assert.deepEqual(stage.plots,[{canonicalId,sourceVersion,origin:accepted.origin,turns:0}]);
  const {manual14,constructionFence}=stage.staged;
  assert(readManual14ConstructionFence(constructionFence[0],scope));
  const raw=manual14[0],document=decodeManual14ExpandedDocument(raw,scope);
  if(first)assert.equal(sha(raw),first);first=sha(raw);
  assert.throws(()=>decodeManual14ExpandedDocument(raw,{...scope,seed:scope.seed+1}));
  assert.throws(()=>decodeManual14ExpandedDocument(raw.replace('pack1:','pack4:'),scope));
  assert.throws(()=>readManual14ConstructionFence(constructionFence[0],{...scope,seed:scope.seed+1}));
  const seen=new Map();
  for(const {changes} of document.pages){
   assert(changes.length<=MANUAL14_EXPANDED_MAX_PAGE_ROWS);
   for(const {at,row} of changes){
    assert.deepEqual(at,row.at);
    const cell=[at[0]-x,at[1]-y,at[2]-z].join();
    assert(!seen.has(cell));seen.set(cell,row.asset);
   }
  }
  const expectedPages=new Set(expected.map(({at:[a,b,c]})=>manual14ChunkKey([a+x,b+y,c+z])));
  if(!pageCount)pageCount=expectedPages.size;assert.equal(expectedPages.size,pageCount);
  assert.deepEqual(new Set(document.pages.map(p=>p.key)),expectedPages);
  assert.equal(document.pages.length,pageCount);
  assert.equal(seen.size,want.size);
  for(const [at,asset]of want)assert.equal(seen.get(at),asset,key+' '+at);
 }
 const doors=bp.openings.filter(o=>o.type==='entrance').map(o=>({at:[o.x,o.y,o.z],facing:o.intendedFacing,road:true}));
 assert.deepEqual(doors,get('contract').entrances);
 assert(accepted.interiors.pairedPublicCourses.length===2&&accepted.interiors.pairedPublicCourses.every(c=>c.forward.ok&&c.reverse.ok));
 assert(accepted.publicApproachCourse.winner.forward.ok&&accepted.publicApproachCourse.winner.reverse.ok);
 const stock=createTradeFixtureContract(bp,{sourceVersion,turns:0,maxFoundationCells:bp.voxels.filter(v=>v.kind==='foundation').length*4});
 const contract=await reviewedGeneralStorePlacement(bp,sourceVersion,stock,createPlacementContract);
 assert.deepEqual(contract,get('contract'));assert.equal(sha(data('contract.json')),role.placementSha256);
 assert.equal(sha(JSON.stringify(stock)),spec.contract);assert.equal(spec.version,sourceVersion);
 assert.deepEqual([native.site.id,run.site,scope.seed,native.site.classification,native.site.biome,native.site.waterSamples],[scope.site,scope.site,native.seed,'village',role.biome,0]);
 assert(!regions.has(scope.site));regions.add(scope.site);
 assert.deepEqual(native.ownerObservation,opts.stamp);
 const candidate=nativeOwnerGeometry(get('native-pair'),contract,accepted.institutionRoad?.course);
 const review=opts.forSeed(scope.seed).review(candidate);
 assert.deepEqual(review,accepted.ownerReview);
 assert.equal(review.state,'pending-root-reservation');assert.equal(review.grantsPlacementAuthority,false);
 for (const flag of ['hints','unresolved','existing','conflicts'])assert.deepEqual(review[flag],[]);
 const pairSha256=sha(data('native-pair.json')),contractSha256=role.placementSha256;
 const ownerSha256=save(site+'owner-check.json',{...review,candidate,pairSha256,contractSha256});
 const {stage:paved}=openVillagePlacementStage(paving,scope);
 const {publicApproachCourse:approach,interiors:{nativeWorkday:w,publicCourse:main,pairedPublicCourses:paths}}=accepted;
 assert.deepEqual([approach.placementSha256,approach.companionPavingSha256,approach.contractSha256],[sha(placement),sha(paving),contractSha256]);
 assert(main.forward.ok&&main.reverse.ok);
 assert.equal(w.route.length,role.route.length);assert.deepEqual(w.fixtures,role.fixtures);
 const world=await openStagedShopWorld(paved.staged,scope);
 const plan=planShiftAside(world,bp,paved.plots[0],accepted.mountedEntrances[0].at);
 assert.deepEqual(JSON.parse(JSON.stringify(plan)),accepted.shiftPlan);
 assert.deepEqual(plan.course,w.route);assert.equal(plan.job,key+':shopkeeper');
 assert.equal(plan.aside.length,2);assert(plan.owners.length);
 const {item,policy}=originalShopWares.find(r=>r.canonicalId===canonicalId);
 assert.equal(item.id,role.itemId);assert.equal(policy,role.stockPolicyRevision);
 const stockRule=deliveryStockForPolicy(policy);
 assert.deepEqual(stockRule,{canonicalId,itemId:item.id,capacity:8,dailyTopUp:true});
 const quotes=['buy','sell'].map(side=>{
  const q={...redwashTerms,itemId:item.id,merchantId:canonicalId,stock:side==='buy'?8:7,revision:1,side,quantity:1};
  return priceQuote(q,t=>t===q&&q.itemId===role.itemId&&q.merchantId===role.canonicalId);
 });
 assert.deepEqual(quotes.map(q=>q.totalUnits),[120,80]);
 const access=exterior(world,role,bp,paved.plots[0],paved,accepted,placement,paving);
 const accessSha256=save(site+'access.json',access);
 console.log('Native exterior projection',access.exteriorSeat,access.frontageSections.length);
 const row={tag,accessSha256,source:key,canonicalId,sourceVersion,contractSha256,site:scope.site,seed:scope.seed,generator:scope.generator,
  settlement:describeProceduralSettlement(native.site).name,origin:accepted.origin,turns:0,dimensions:contract.dimensions,
  worker:scope.site+':'+plan.job,role:role.occupation,item:item.name,itemId:item.id,policy,stockRule,
  unitQuoteCheckOnly:quotes,storage:role.workstations,counter:role.fixtures.find(f=>f.asset==='pack5:086'),publicCell:role.publicCell,
  workerStops:plan.course.length,worldCounter:plan.counter,worldAside:plan.aside,routeOwners:plan.owners,
  road:candidate.road,entrances:accepted.mountedEntrances,approachFrames:[approach.winner.forward.frames,approach.winner.reverse.frames],
  doorFrames:paths.map(p=>[p.forward.frames,p.reverse.frames]),manual14:{pack1,pack4,count:want.size,pages:pageCount,documentSha256:first},
  roleSha256:sha(data('role.json')),reportSha256:sha(data('native-report.json')),pairSha256,ownerSha256,geometrySha256:review.geometrySha256,
  placementSha256:sha(placement),pavingSha256:sha(paving),elapsedMs:run.elapsedMs,ownerState:review.state,
  liveQueueChecked:false,gameplay:false,jobReady:false,admitted:false};
 save(site+'reservation.json',row);summary.push(row);
 console.log('PASS',key,scope.site,row.settlement,row.origin,plan.course.length,want.size,pageCount,review.state);
}
opts.checkCurrent();assert(summary.length);
save(root+'prospects.json',summary);
