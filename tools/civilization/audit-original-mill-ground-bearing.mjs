import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openPinnedBuilderSources,readPinnedBlueprint} from './pinned-builder-sources.mjs';
import {originalModulePlacement} from './original-module-placement.mjs';
import {storageForVillageImage} from './village-plot-replay.mjs';
import {openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {discoverProceduralSettlementSite,readSettlementPlotBearing,settlementBiomeAt,settlementRegionContains} from '../../src/civilization/site-discovery.mjs';
import {surveyCityServicePlot} from '../../src/civilization/village-plot.mjs';
// Pass the pinned Builder checkout and a fresh report path. The optional source-only mode generates no terrain.
const [builder,output,...args]=process.argv.slice(2), start=performance.now();
assert.ok(builder&&output&&args.length<=2&&new Set(args).size===args.length);
const sourceOnly=args.includes('--function-only');
const cache=args.find(value=>!value.startsWith('--'));
assert.equal(args.length,Number(sourceOnly)+Number(Boolean(cache)));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const {sources,inherited,builderHead,builderTree}=await openPinnedBuilderSources(builder);
const original=sources.get('r3:mill:desert:medium:1'),{blueprint}=await readPinnedBlueprint(inherited,original,cache);
const windRotor=blueprint.features.find(row=>row.name==='wind-rotor');
assert.ok(windRotor?.assetRef===null&&windRotor.unresolvedDependency);
const file=new URL('../../docs/developer-checkpoints/evidence/2026-12-14/',import.meta.url);
if(sourceOnly){
 const saved=readFileSync(new URL('original-desert-medium-mill-expanded-composed-native.json',file));
 const composedSha256=sha(saved);
 assert.equal(composedSha256,'3ede883b889744c7d6a262aa4c715999a27f6a00433758d2ffc403644d5fb7db');
 const composed=JSON.parse(saved);
 assert.deepEqual([composed.id,composed.sourceVersion,composed.builderHead,composed.builderTree],
  [original.canonicalId,original.version,builderHead,builderTree]);
 assert.deepEqual(composed.refusals,[]);
 const cells=new Map(blueprint.modules.flatMap(module=>module.cells.map(cell=>[cell.slice(0,3).join(','),cell])));
 assert.equal(cells.size,composed.originalCells);
 const features=blueprint.features.map(row=>({...row,physicalCell:cells.get(row.position.join(','))??null}));
 assert.equal(features.find(row=>row.name==='wind-rotor').physicalCell,null);
 writeFileSync(output,JSON.stringify({scope:'Exact authenticated source roles with inherited scoped native construction evidence',
  original:original.canonicalId,sourceVersion:original.version,producer:{path:original.sourcePath,blob:original.sourceBlob},
  builderHead,builderTree,composedSha256,composedScope:composed.scope,manualRows:composed.manualRows,touchedSections:composed.touchedSections,
  authoredMaterials:blueprint.dependencies,features,gameplayDependency:windRotor.unresolvedDependency,
  elapsedMs:Math.round(performance.now()-start)},null,2)+'\n',{flag:'wx'});
 process.exit(0);
}
const {createPlacementContract,planBuildingPlacement}=await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')));
const contract=createPlacementContract(originalModulePlacement(blueprint,original.version,'desert'));
const binding=JSON.parse(readFileSync(new URL('original-sirocco-city-native-workplace-binding.json',file)));
const districtPair='ordinary-neg1763390187-city-v1232-catalog-district-2-house-018-placement.json.gz';
const districtScope={site:'civ:surface-v1:-1763390187:0:-1',seed:-1763390187,generator:'mythwrought-world-ascension-v120'};
const districtNative=JSON.parse(gunzipSync(readFileSync(new URL('ordinary-neg1763390187-city-v1227-district-2-native.json.gz',file))));
const archivedDistrict=districtNative.rows.find(row=>row.site?.id===districtScope.site).site;
const district={ pairEvidence:districtPair,scope:districtScope,center:archivedDistrict.center,
 pairSha256:'f4dc4bdef832e206cf067c0d7f9b3128d8c4e2ff5f5585a6eae0983f27047bbb' };
const residues=[[7,10],[8,9],[8,10],[9,10]], mod=n=>(n%16+16)%16;
const scopeRows=[];
for(const exact of [...binding.sites,district]){
 const input=readFileSync(new URL(exact.pairEvidence,file));
 assert.equal(sha(input),exact.pairSha256);
 const decoded=gunzipSync(input).toString();
 const pair=exact.center?decoded:JSON.parse(decoded).placement;
 if(exact.placementSha256)assert.equal(sha(pair),exact.placementSha256);
 const {scope}=exact,{stage}=openVillagePlacementStage(pair,scope);
 const storage=storageForVillageImage(scope.seed,stage.before);
 assert.deepEqual(readVillagePlacementSave(storage,scope.seed,{includePack3:Object.hasOwn(stage.before,'pack3')}),stage.before);
 const {world}=openM2World(storage,planM2WorldChoice(String(scope.seed)));
 const region=scope.site.split(':').slice(-2).map(Number);
 const site=exact.center?[0,1,2,3].map(index=>discoverProceduralSettlementSite(world,...region,index))
   .find(row=>row?.center.join(',')===exact.center.join(',')):discoverProceduralSettlementSite(world,...region);
 assert.ok(site);
 assert.equal(site.id,scope.site);
 assert.equal(site.biome,'desert');assert.equal(site.classification,'city');
 const [width,,depth]=contract.dimensions, [siteX,,siteZ]=site.center;
 const heights=new Map();
 function bearing(x,z){
  const key=[x,z].join(',');
  if(!heights.has(key))heights.set(key,settlementRegionContains(...region,x,z)&&settlementBiomeAt(x,z,scope.seed)==='desert'
    ?readSettlementPlotBearing(world,x,z,'desert'):null);
  return heights.get(key);
 }
 const tallies={},reasons={},eligible=[];
 const originList=[],foundations=new Set(contract.foundations.map(row=>row.join(',')));
 for(let ceX=siteX-site.radius;ceX<=siteX+site.radius;ceX++)
  for(let ceZ=siteZ-site.radius;ceZ<=siteZ+site.radius;ceZ++){
   const x=ceX-Math.floor(width/2),z=ceZ-Math.floor(depth/2);
   if(residues.some(([dx,dz])=>mod(x)===dx&&mod(z)===dz))originList.push([x,z,ceX,ceZ]);
  }
 for(const [x,z,ceX,ceZ] of originList){
  const sampled=[[0,0],[width-1,0],[0,depth-1],[width-1,depth-1],[ceX-x,ceZ-z]];
  if(sampled.some(([dx,dz])=>{const s=bearing(x+dx,z+dz);return !s||s.water||s.topY<12||s.topY>16;})){
    reasons['insufficient-sample-bearing']=(reasons['insufficient-sample-bearing']??0)+1;
    continue;
  }
  let top=-1,reason;
  for(let px=x-contract.setbacks;px<x+width+contract.setbacks&&!reason;px++)
   for(let pz=z-contract.setbacks;pz<z+depth+contract.setbacks;pz++){
    const ground=bearing(px,pz);
    if(!ground||ground.water){reason='non-bearing-setback';break;}
    top=Math.max(top,ground.topY);
   }
  if(!reason&&top!==16)reason='no-exact-surface-level';
  if(!reason)for(const [dx,dz] of contract.foundations){
   if(bearing(x+dx,z+dz).topY<12){reason='actual-foundation-too-low';break;}
  }
  if(!reason){
   const checked=surveyCityServicePlot(world,site,contract,planBuildingPlacement,{
    centers:[[ceX,17,ceZ]],radius:1,stride:1,bearingColumnAt:bearing,
    screenFoundation(px,pz){return px===x&&pz===z?'':'different-source-residue';},
    screenPose({origin}){return origin[1]===17;},
    acceptPlacement({plan}){return plan.origin.join(',')===[x,17,z].join(',');}
   });
   if(checked.candidate)eligible.push(checked.candidate);
   else reason='stock-'+JSON.stringify(checked.refusals);
  }
  if(reason)reasons[reason]=(reasons[reason]??0)+1;
 }
 for(const b of heights.values()){
  const name=b?.water?'water':b?.topY??'unavailable';
  tallies[name]=(tallies[name]??0)+1;
 }
 assert.deepEqual(readVillagePlacementSave(storage,scope.seed,{includePack3:Object.hasOwn(stage.before,'pack3')}),stage.before);
 scopeRows.push({scope,site,beforeSha256:sha(JSON.stringify(stage.before)),input:exact.pairEvidence,inputSha256:sha(input),origins:originList.length,checkedColumns:heights.size,tallies,reasons,eligible});
 console.log(JSON.stringify({scope,origins:originList.length,checkedColumns:heights.size,tallies,reasons,eligible:eligible.length}));
}
writeFileSync(output,JSON.stringify({scope:'North original Mill signed Desert City bearing and owner clearance only. Source and archived saves unchanged.',
 original:original.canonicalId,sourceVersion:original.version,producer:{path:original.sourcePath,blob:original.sourceBlob},
 sourceFunction:windRotor,builderHead,builderTree,residues,scopeRows,elapsedMs:Math.round(performance.now()-start)},null,2)+'\n',{flag:'wx'});

