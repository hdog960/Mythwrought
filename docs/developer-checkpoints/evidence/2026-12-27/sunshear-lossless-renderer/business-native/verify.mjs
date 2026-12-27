// Read only. No discovery, generation of new placement stages, installation, or gameplay.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const game = resolve(process.argv[2] ?? '.');
const file = name => readFileSync(new URL(name, import.meta.url));
const json = name => JSON.parse(file(name+'.json'));
const sha = value => createHash('sha256').update(value).digest('hex');
const digest = value => sha(JSON.stringify(value));
const moduleUrl = name => pathToFileURL(resolve(game,name+'.mjs')).href;
const load = name => import(moduleUrl(name));
const src = name => load('src/'+name);
const tip = 'be6c9e21c9441481bcc7a52cbd68af9ee7e0b7e7';
const canonical = name => execFileSync('git',['-C',game,'show',tip+':'+name],{maxBuffer:32*1024**2});
const summary = json('native/summary'), native = json('native/native-report'), pair = json('native/pair');
const {source,scope} = summary, {canonicalId,sourceVersion,placementContractSha256} = source;
const contract = json('native/contract'), owner = json('native/historical-geometry'), t = json('native/supervisor-timing');
const pin = json('sun-pins').sunshear, index = json('sun-owner');
const approvalPath = 'assets/civilization/ordinary-desert-production/production-approvals.json.gz';
const alphaPath = 'assets/civilization/alpha-1515-scope.mjs', renderer = 'src/terrain-mesh-composition';
assert.deepEqual([summary.checkedTip,canonicalId,sourceVersion,placementContractSha256],[tip,'r1:greenhouse:desert:small:004',
  'bab1adf0685a91fc6bcbd509b0ad80bc95bf28ea1732d07893c5371f0802f632','36dee459aa7f66e569bfdfb886ac24a796f2e023cc1e7969bc922e96b4dd9bba']);
for(const [name,hash] of [[alphaPath,summary.alphaSha256],[approvalPath,summary.approvalsSha256]]) {
  assert.equal(sha(canonical(name)), hash);
  assert.equal(sha(readFileSync(resolve(game,name))), hash);
}
const {admissions} = JSON.parse(gunzipSync(canonical(approvalPath)));
assert.equal(admissions.length,613);
assert(!admissions.some(a=>a.canonicalId===canonicalId||a.sourceVersion===sourceVersion));
assert.equal(index.head,tip);
assert(!index.previousSites.includes(scope.site));
assert.deepEqual([summary.ok,summary.admitted,summary.installed,summary.jobReady,native.saveUnchanged],[true,false,false,false,true]);
assert(t.budgetMs===90000 && t.elapsedMs<t.budgetMs);
assert.deepEqual(pair.scope,scope);
assert.deepEqual([scope.site,native.site.id,native.site.biome,native.site.classification],['civ:surface-v1:1417612859:250:-195',scope.site,'desert','town']);
for(const [path,hash] of [['sun-open.mjs',summary.scriptSha256],['sun-owner.json',owner.screen.indexSha256],['sun-fresh.json',pin.hints],
    ['native/request.json',summary.requestSha256],['native/native-report.json',summary.nativeReportSha256],['native/pair.json',summary.pairSha256],['sun1168-sunshear.json',summary.intrinsicSha256]]) assert.equal(sha(file(path)),hash);
assert.equal(summary.intrinsicSha256,pin.intrinsic);
assert.equal(digest(contract),placementContractSha256);
const [intrinsic] = json('sun1168-sunshear').results;
assert.deepEqual(intrinsic.placement,contract);
assert.deepEqual(intrinsic.fixtureOverrides,[]);
assert.equal(intrinsic.state,'native-compatible');
assert.equal(native.hearthEvidenceSha256,summary.intrinsicSha256);
const geometry = gunzipSync(file('sun1168-sunshear.json.geometry/'+sourceVersion+'.json.gz'));
assert.equal(sha(geometry),sourceVersion);
const original = JSON.parse(geometry);
assert.equal(original.placements.length,17047);
const [result] = native.results, a = result.accepted;
assert.deepEqual([result.state,result.canonicalId,result.sourceVersion,a.turns],['native-placement',canonicalId,sourceVersion,0]);
assert.deepEqual([sha(pair.placement),sha(pair.paving)],[a.stageSha256,a.pavedStageSha256]);
const request=json('native/request');
assert.equal(sha(canonical(request.bank.path)),request.bank.sha256);
assert.equal(sha(readFileSync(resolve(game,summary.audit.path))),summary.audit.candidate);
assert.equal(sha(canonical(summary.audit.path)),summary.audit.original);
const {nativeOwnerGeometry} = await load('tools/civilization/prestige-owner-claims');
const {openVillagePlacementStage,consecutiveVillageRoadStages} = await src('civilization/placement-stage');
assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
const p = openVillagePlacementStage(pair.placement,scope).stage, q = openVillagePlacementStage(pair.paving,scope).stage;
assert.deepEqual(p.staged,q.before);
assert.equal(digest(p.before),summary.beforeSha256);
assert.deepEqual(q.plots,p.plots);
assert.deepEqual(nativeOwnerGeometry(pair,contract,a.institutionRoad.course),owner.candidate);
assert.equal(owner.candidate.road.length,5);
assert.equal(q.road.length,3);
const c = a.publicApproachCourse;
assert.deepEqual([c.contractSha256,c.placementSha256,c.companionPavingSha256],[placementContractSha256,a.stageSha256,a.pavedStageSha256]);
for(const leg of [c.winner.forward,c.winner.reverse]) assert(leg.ok && leg.reached===c.winner.course.length && leg.frames>0);
const {inventoryInspectionFor} = await src('civilization/original-inventory-inspection');
const role = inventoryInspectionFor({...source,turns:0});
assert.deepEqual(role,json('native/role-source').role);
assert.deepEqual(intrinsic.workday.nativeBinding,role);
assert.deepEqual(intrinsic.workday.verifiedMovementTicks,[1146,1146]);
assert.deepEqual(role.inspectionStations.map(s=>role.fixtures[s.fixture].numericId),[172,172]);
assert.equal(inventoryInspectionFor({...source,sourceVersion:'0'.repeat(64),turns:0})??null,null);
assert.equal(inventoryInspectionFor({...source,turns:1})??null,null);
const {inspectVillageWorkplaces} = await src('civilization/desert-village-workplaces');
const {inspectSavedVillageStage} = await load('tools/civilization/village-plot-replay');
const {sectionWindow,sectionChunkRadius}=await src('depth');
const {planHeightStream}=await src('world-height-stream');
const {admitUpperGpuBatch,upperGpuStats,UPPER_GPU_OWNERS,SURFACE_CONSTRUCTION_GPU_OWNERS}=await src('world-height-budget');
const {pack3RoofInstanceBytes}=await src('builder-assets/pack3-roof-instancing');
const {meshChunk,BLOCK,chunkWindow} = await src('voxel');
const {meshManual14Chunk} = await src('builder-assets/manual14-mesh');
const {pack2WaterSectionVertices} = await src('pack2-integration');
const {runtimeMeshKey,runtimeSectionForY} = await src('world-height');
const {validateUpperSectionGeometry,UPPER_SECTION_BYTES,UPPER_STAGE_BYTES} = await src('world-height-budget');
const {validateIndexedTerrainStylePacket} = await src('indexed-terrain-style-gpu');
const {composeTerrainMesh} = await load(renderer);
const stockBytes = canonical(renderer+'.mjs');
assert.equal(sha(stockBytes),summary.stockRendererSha256);
assert.equal(sha(readFileSync(resolve(game,renderer+'.mjs'))),summary.rendererSha256);
assert.deepEqual([UPPER_SECTION_BYTES,UPPER_STAGE_BYTES],[884736,2097152]);
// Import the exact pinned stock module under a distinct URL, sharing the same dependencies.
const url=moduleUrl(renderer)+'?canonical='+tip;
const hook=registerHooks({load(name,ctx,next){
  return name===url ? {format:'module',shortCircuit:true,source:stockBytes} : next(name,ctx);
}});
const {composeTerrainMesh:control} = await import(url);
hook.deregister();
const at = pos => pos.map((v,i)=>a.origin[i]+v);
const words = view => new Uint32Array(view.buffer,view.byteOffset,view.length);
const packets=[];
const report = await inspectSavedVillageStage(pair.paving,world=>{
  const workers = inspectVillageWorkplaces(world,q.plots,[role]);
  assert.equal(workers.length,1);
  assert.deepEqual(workers[0].route,a.interiors.route);
  assert.deepEqual(workers[0].publicCell,a.interiors.publicCell);
  const bad = structuredClone(role);
  bad.fixtures[0].numericId++;
  assert.equal(inspectVillageWorkplaces(world,q.plots,[bad]).length,0);
  const roof = world.pack3Runtime, rows = new Map(roof.entries().map(r=>[r.at.join(),r]));
  const keys = new Map(), counts = {};
  for (const cell of original.placements) {
    const pt=at(cell.at), [x,y,z]=pt, section=runtimeSectionForY(y);
    counts[cell.role]=(counts[cell.role]??0)+1;
    if(cell.asset==='pack3:023'){
      const r=rows.get(pt.join());
      assert.deepEqual([r?.asset,r?.yaw,cell.orientation],['pack3:023',0,'north']);
      rows.delete(pt.join());
    } else if(cell.asset.startsWith('pack4:')){
      const r=world.manual14Layer.get(pt);
      assert.deepEqual([r?.asset,r?.orientation],[cell.asset,0]);
    } else {
      assert(['live:wood','live:stone'].includes(cell.asset));
      assert.equal(world.get(x,y,z),cell.asset==='live:wood'?BLOCK.WOOD:BLOCK.STONE,pt.join());
    }
    if(section>0) {
      const args=[Math.floor(x/16),Math.floor(z/16),section];
      keys.set(runtimeMeshKey(...args),args);
    }
  }
  assert.equal(rows.size,0);
  const sections=[],items=new Map();
  for(const [key,args] of keys) {
    const manual = meshManual14Chunk(world.manual14Layer,...args);
    assert(!manual.opaque.length&&!manual.transparent.length&&!manual.indexedOpaque&&!manual.indexedTransparent&&!manual.packedOpaque);
    assert(!world.pack5Layer.upperSection(key)?.dense);
    const water = pack2WaterSectionVertices(world,...args);
    assert.equal(water.length,0);
    const make = composer => composer(meshChunk(world,...args),roof,manual.opaque,null,...args,manual.packedOpaque,manual.indexedOpaque,
       {reuseSurfaceSource:true,retainedTransparent:manual.transparent});
    const size = o => validateUpperSectionGeometry(o.vertices,water,o.indices,manual.packedOpaque,o.roofInstances,o.indexedRoofSelectors,o.styledOpaque,undefined,key);
    const before=make(control), after=make(composeTerrainMesh), bytes=size(after);
    assert(bytes<=UPPER_SECTION_BYTES);
    const m={key,bytes};
    const item={key,section:args[2],...after,water};
    items.set(key,item);
    let refused;
    try {assert.equal(size(before),bytes);} catch(e) {if(!e.renderBudget)throw e; refused=e.renderBudget;}
    if(refused) {
      assert.equal(refused.phase,'section-resident');
      assert.equal(refused.cap,UPPER_SECTION_BYTES);
      const styled=after.styledOpaque, count=validateIndexedTerrainStylePacket(styled);
      assert.equal(count,before.vertices.length/9);
      assert.deepEqual(after.indices,before.indices);
      const dense=words(before.vertices),pos=words(styled.positions),tex=words(styled.texels);
      for(let i=0;i<count;++i) {
        for(let j=0;j<3;++j)assert.equal(pos[i*3+j],dense[i*9+j]);
        for(let j=0;j<6;++j)assert.equal(tex[styled.styleIds[i]*8+j],dense[i*9+3+j]);
      }
      packets.push(item);
      Object.assign(m,{stockRefusal:refused,identicalVertexWords:dense.length,identicalIndices:after.indices.length,
        vertexSha256:sha(dense),indexSha256:sha(before.indices),positionSha256:sha(styled.positions),
        texelSha256:sha(styled.texels),styleIdSha256:sha(styled.styleIds)});
    } else assert.deepEqual(after,before);
    sections.push(m);
  }
  assert(sections.some(s=>s.stockRefusal));
  const changed = admitUpperGpuBatch(new Map(),packets);
  assert.equal(changed.owners,3);
  const stream={samples:0,peakBytes:0,peakOwners:0,peakSingleUpload:0,affectedVisibleKeys:[]};
  const points=[...c.winner.course,...workers[0].route.map(([x,feet,z])=>({x,feet,z})),
    {x:role.publicCell[0]+.5+a.origin[0],feet:role.publicCell[1]+a.origin[1],z:role.publicCell[2]+.5+a.origin[2]}];
  for (const point of points) {
    const window=sectionWindow(point.feet,false);
    const legacy=window.flatMap(section=>chunkWindow(point.x,point.z,sectionChunkRadius(section,window[0])).map(c=>({...c,section})));
    const plan=planHeightStream(world,{...point,onGround:true},legacy,[],null,[]).filter(row=>row.section>0&&row.occupied);
    const capacity=Math.max(UPPER_GPU_OWNERS,Math.min(SURFACE_CONSTRUCTION_GPU_OWNERS,plan.length));
    const resident=new Map();
    for(const {cx,cz,section} of plan){
      const key=runtimeMeshKey(cx,cz,section),item=items.get(key);
      assert(item,'Missing planned section '+key);
      if(packets.includes(item)&&!stream.affectedVisibleKeys.includes(key))stream.affectedVisibleKeys.push(key);
      const admission=admitUpperGpuBatch(resident,[item],capacity);
      const {vertices,indices,styledOpaque}=item;
      const instanceBytes=pack3RoofInstanceBytes(item.roofInstances,item.indexedRoofSelectors);
      resident.set(key,{section,instancedRoof:instanceBytes?{bytes:instanceBytes+indices.byteLength}:null,count:vertices.length/9,waterCount:0,indexCount:styledOpaque?0:indices?.length??0,
        styledOpaque:styledOpaque?{bytes:styledOpaque.geometryBytes}:null});
      assert.equal(upperGpuStats(resident).bytes,admission.bytes);
      stream.peakBytes=Math.max(stream.peakBytes,admission.bytes);
      stream.peakOwners=Math.max(stream.peakOwners,admission.owners);
      stream.peakSingleUpload=Math.max(stream.peakSingleUpload,admission.staged);
    }
    stream.samples++;
  }
  return {surfacePlanStatic:stream,changedPacketsAdmission:changed,authoredCounts:counts,sourceCellsChecked:original.placements.length,routePoints:workers[0].route.length,
    inspectionStations:role.inspectionStations.map(s=>at(role.fixtures[s.fixture].at)),publicCell:workers[0].publicCell,
    sectionCount:sections.length,affectedSections:sections.filter(s=>s.stockRefusal).length,
    peakResident:Math.max(...sections.map(s=>s.bytes)),sections};
},{allowCompactPack1:true,includePack3:true});
if(process.argv.includes('--gpu')){
  const {run}=await import('./gpu.mjs');
  report.isolatedWebGL2=await run(game,packets);
}
console.log(JSON.stringify({schema:'lane08-sunshear-saved-stage-control-v1',tip,source,scope,owner:owner.candidate,
  paved:q.road,approach:c.winner,supervisedMs:t.elapsedMs,role:role.occupation,publicService:role.publicService,
  controlledMovementTicks:intrinsic.workday.verifiedMovementTicks,cap:UPPER_SECTION_BYTES,stageCap:UPPER_STAGE_BYTES,
  ...report,installed:false,reserved:false,jobReady:false,poolCredit:false},null,2));
