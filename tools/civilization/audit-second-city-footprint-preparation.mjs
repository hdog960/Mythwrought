import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync,writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const root = new URL('../../', import.meta.url);
const load=m=>import(new URL(m,root));
const [stage,adapter,bridge,siteOwner,material,grading,placement,catalogModule]=await Promise.all([
 'src/civilization/placement-stage.mjs','tools/civilization/village-plot-replay.mjs','src/manual-biomes/m2-runtime-bridge.mjs',
 'src/civilization/site-discovery.mjs','src/civilization/settlement-materializer.mjs','src/civilization/settlement-footprint-cuts.mjs',
 'src/civilization/village-plot.mjs','src/civilization/ordinary-desert-production.mjs',
].map(load));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const folder = name => new URL('docs/developer-checkpoints/evidence/2026-12-14/' + name, root);
const stem='ordinary-neg1763390187-city-';
const signed=readFileSync(folder(stem + 'v1232-catalog-district-2-house-018-placement.json.gz'));
assert.equal(sha(signed),'f4dc4bdef832e206cf067c0d7f9b3128d8c4e2ff5f5585a6eae0983f27047bbb');
const record=gunzipSync(signed).toString();
const scope=stage.villagePlacementStageScope(record);
const {stage: original}=stage.openVillagePlacementStage(record,scope);
const {seed,generator}=scope;
assert.equal(scope.site,'civ:surface-v1:-1763390187:0:-1');
const storage=adapter.storageForVillageImage(seed,original.before);
const {world,source}=bridge.openM2World(storage,bridge.planM2WorldChoice(String(seed)));
assert.equal(source,'primary');
assert.equal(world.base.generationProfile.generator,generator);
material.mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
const site=siteOwner.discoverProceduralSettlementSite(world,0,-1,2);
assert.equal(site.id,scope.site);
assert.deepEqual(site.center,[510,8,-305]);
const before=JSON.stringify({native:world.save(),pack2:world.pack2Snapshot()});
const localhost=new URL('http://localhost/assets/civilization/');
const local=new URL('assets/civilization/',root);
const prod=await catalogModule.openOrdinaryDesertProduction({assets:localhost,async fetcher(url){
 return new Response(readFileSync(new URL(new URL(url).pathname.slice(localhost.pathname.length),local)));
}});
const screen=material.createCityPlotBudgetScreen(prod.catalog,prod.buildHearthsDoorSuccessor,{allowCompactPack1:true});
const template='r1:house:desert:large:';
const specs=[
 {entry:template+'014',sourceVersion:'ccf35219cc0a4e18aee71b75cb6ae6b35118b59244d4839581da7ee7869c1756',
  filename:stem+'v1239-house-014-keeps-residence-input.json',
  centers:[[461,-260],[436,-272],[461,-314]]},
 {entry:template+'014',sourceVersion:'ccf35219cc0a4e18aee71b75cb6ae6b35118b59244d4839581da7ee7869c1756',
  filename:stem+'v1238-house-014-keeps-temple-input.json',
  centers:[[461,-314],[411,-272]]},
 {entry:template+'018',sourceVersion:'cb08671cb1d2b7a4a6254c19eb2da2b080e64bf9c94d5f1eee1586ca2fc76b8e',
  filename:stem+'v1232-catalog-district-2-house-018-retained-bounds.json',
  centers:[[440,-127],[443,-176],[488,-62]],
  extraHeld:[[486,-278,505,-261],[459,-261,505,-221]]},
];
const cache=new Map();
function bearing(x,z){
 const key=x+','+z;
 if(!cache.has(key))cache.set(key, siteOwner.settlementBiomeAt(x,z,seed)===site.biome?
  siteOwner.readSettlementPlotBearing(world,x,z,site.biome):null);
 return cache.get(key);
}
const reports=[];
for(const {entry:id,sourceVersion,filename,centers,extraHeld=[]} of specs){
 const entry=prod.catalog.get(id), contract=entry.placement, [d,,w]=contract.dimensions;
 const turns=1, setback=contract.setbacks;
 assert.equal(entry.sourceVersion,sourceVersion);
 assert.deepEqual(contract.orientations,[turns]);
 const input=readFileSync(folder(filename));
 const held=[...JSON.parse(input).held.map(row=>row.bounds),...extraHeld];
 assert.ok(held.length>=17);
 const reserved=(x,z)=>!siteOwner.settlementRegionContains(0,-1,x,z)||held.some(([l,b,r,t])=>x>=l&&x<r&&z>=b&&z<t);
 const counts={}, passed=[], causes=[], seen=new Set();
 const add=key=>{counts[key]=(counts[key]??0)+1;};
 let preparedScreen=false;
 for(const [cx,cz] of centers)for(let dz=-6;dz<=6;dz+=2)for(let dx=-6;dx<=6;dx+=2){
  const x=cx+dx,z=cz+dz,key=x+','+z;
  if(seen.has(key))continue;seen.add(key);
  if(held.some(([l,b,r,t])=>x-setback<r&&x+w+setback>l&&z-setback<t&&z+d+setback>b)){add('held-footprint');continue;}
  let top=-Infinity,edge=-Infinity,reason=null;const yValues=[];
  for(let pz=z-setback;pz<z+d+setback&&!reason;pz++)for(let px=x-setback;px<x+w+setback;px++){
   const found=bearing(px,pz);
   if(!siteOwner.settlementRegionContains(0,-1,px,pz)||!found||found.water){reason='bearing-unavailable';break;}
   const y=found.topY;
   yValues.push(y); top=Math.max(top,y);
   if(px<x||px>=x+w||pz<z||pz>=z+d)edge=Math.max(edge,y);
  }
  if(reason){add(reason);continue;}
  if(edge>=top){add('unchanged-setback-height');continue;}
  for(const y of [top,top-1]){
   if(edge>=y){add('unchanged-setback-height');continue;}
   const count=yValues.reduce((n,h)=>n+Math.max(0,h-y+1),0);
   if(count>grading.maxSettlementFootprintCuts){add('cut-volume');causes.push({origin:[x,y,z],count});continue;}
   const grade=grading.planSettlementFootprintCuts(world,site,contract,{origin:[x,y,z],turns},
    {bearingAt:bearing,reservedAt:(px,_y,pz)=>reserved(px,pz)});
   if(!grade.ok){add(grade.reason);continue;}
   if(!preparedScreen){await screen.preparePlot(entry,site);preparedScreen=true;}
   const plan=(_contract,pose,terrain)=>prod.catalog.planPlacement(id,{...pose,settlement:'city',version:sourceVersion},terrain);
   const options={centers:[[x+Math.floor(w/2),y+1,z+Math.floor(d/2)]],radius:1,stride:1,supportApproach:true,detourApproach:true,
    isReserved:reserved, bearingColumnAt:bearing, screenPose: pose=>screen.verifyPose(entry,pose)?undefined:'section-budget',
    screenFoundation:(px,pz,t)=>px===x&&pz===z&&t===turns?undefined:'other-pose'};
   const natural=placement.surveyHearthCityPlot(world,site,contract,plan,options);
   if(natural.candidate){add('natural-win');continue;}
   const adapted=placement.surveyHearthCityPlot(world,site,contract,plan,{...options,adaptFootprintTerrain:true});
   const {candidate}=adapted;
   if(!candidate){add('prepared-placement-refused');causes.push({origin:[x,y,z],count,natural:natural.refusals,adapted:adapted.refusals});continue;}
   passed.push({origin:candidate.plan.origin,cuts:candidate.footprintCuts,fills:candidate.footingFills,total:candidate.totalFoundationCells});
  }
 }
 reports.push({id,sourceVersion,filename,heldInputsSha256:sha(input),centers,poses:seen.size,counts,
  lowestCutRefusals:causes.sort((a,b)=>a.count-b.count).slice(0,5),passed});
}
assert.equal(JSON.stringify({native:world.save(),pack2:world.pack2Snapshot()}),before);
const [dst, ...extra] = process.argv.slice(2);
assert.ok(dst && !extra.length, 'Supply a fresh output JSON path');
writeFileSync(dst,JSON.stringify({scope,worldUnchanged:true,columns:cache.size,reports},null,2),{flag:'wx'});
for(const report of reports)console.log(JSON.stringify(report));
