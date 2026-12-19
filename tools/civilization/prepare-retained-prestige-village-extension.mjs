import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {allowsNewAlphaBuilding} from '../../src/civilization/alpha-building-scope.mjs';
import {consecutiveVillageRoadStages, openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {discoverProceduralSettlementSite,readSettlementPlotBearing,settlementRegionContains} from '../../src/civilization/site-discovery.mjs';
import {settlementFootprintBounds} from '../../src/civilization/settlement-footprint-cuts.mjs';
import {prepareHearthVillagePlacement,surveyHearthVillagePlot} from '../../src/civilization/village-plot.mjs';
import {inspectAuthoredSetbackTrim} from './authored-setback-trim.mjs';
import {inspectSavedVillageStage,replayVillageExtension} from './village-plot-replay.mjs';

const sha=v=>createHash('sha256').update(v).digest('hex');
const json=JSON.stringify,same=(a,b)=>json(a)===json(b),hash=v=>sha(json(v));
const isDigest=x=>/^[a-f0-9]{64}$/.test(x??'');
const point=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isSafeInteger);
const stableOwner=world=>hash([world.save(),world.pack2Snapshot(),world.manual14Layer.snapshot(),
  world.pack5Layer.snapshot(), world.pack3Runtime?.serialize()]);

/** Detached retained-road Hearth extension only; not generator intake or
 * typed writer authority. Nothing supplied here is a write grant. */
export async function prepareRetainedPrestigeVillageExtension({catalog,scope,original,pose,placement,paving,pins,
  connection,planBuildingPlacement,buildHearthsDoorSuccessor,hearthsDoorCrossing,extension,
  allowAuthoredSetbackTrim=false,isCurrent}) {
  const refuse=(state,detail)=>({ok:false,state,...(detail&&{detail})});
  if(typeof allowAuthoredSetbackTrim!=='boolean'||typeof isCurrent!=='function'||!isCurrent()||
    !point(pose?.origin)||!point(connection?.anchor)||!Array.isArray(connection.columns)||
    connection.columns.length>24||connection.columns.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isSafeInteger))||
    !/^[a-z0-9-]{1,48}$/.test(extension??'')||
    ![pins?.before,pins?.placement,pins?.paving,pins?.contract,original?.sourceVersion].every(isDigest)||
    typeof placement!=='string'||typeof paving!=='string'||sha(placement)!==pins.placement||sha(paving)!==pins.paving||
    !consecutiveVillageRoadStages(placement,paving,scope))return refuse('invalid-retained-prestige-input');
  const previous=openVillagePlacementStage(paving,scope).stage;
  if(!previous?.road?.some(({at})=>same(at,connection.anchor))||hash(previous.staged)!==pins.before||
    previous.plots.some(p=>p.canonicalId===original.canonicalId))return refuse('wrong-retained-prestige-predecessor');
  const entry=catalog.get(original.canonicalId),contract=entry?.placement;
  if(!contract||entry.sourceVersion!==original.sourceVersion||hash(contract)!==pins.contract||
    !allowsNewAlphaBuilding(entry)||!entry.settlements.includes('village')||
    !contract.orientations.includes(pose.turns))return refuse('wrong-retained-prestige-original');
  const blueprint=await catalog.loadBlueprint(original.canonicalId,{settlement:'village',version:original.sourceVersion});
  if(!blueprint||hash(blueprint)!==original.sourceVersion||!isCurrent())return refuse('wrong-retained-prestige-blueprint');
  const [,,,rx,rz]=scope.site.split(':').map(Number);
  const site=await inspectSavedVillageStage(paving,w=>discoverProceduralSettlementSite(w,rx,rz),{allowCompactPack1:true});
  if(site?.id!==scope.site||site.classification!=='village'||site.biome!==entry.biome)return refuse('wrong-retained-prestige-site');
  const hard=new Set(JSON.parse(previous.staged.base[0]).edits.map(([x,,z])=>x+','+z));
  for(const {at:[x,,z]} of previous.road)hard.add(x+','+z);
  for(const plot of previous.plots){
    const retained=catalog.get(plot.canonicalId);
    if(retained?.sourceVersion!==plot.sourceVersion||!retained.placement)return refuse('unknown-retained-plot-owner');
    const {dimensions:[width,,depth],setbacks:s}=retained.placement;
    const {min,max}=settlementFootprintBounds({width,depth},plot);
    for(let x=min[0]-s;x<max[0]+s;x++)for(let z=min[1]-s;z<max[1]+s;z++)hard.add(x+','+z);
  }
  const reservedAt=(x,_y,z)=>hard.has(x+','+z)||!settlementRegionContains(rx,rz,x,z);
  const isReserved=(x,z)=>reservedAt(x,0,z);
  const [w,,d]=contract.dimensions,[width,depth]=pose.turns%2?[d,w]:[w,d];
  const [x,y,z]=pose.origin;
  const options={isReserved,supportApproach:true,detourApproach:true,centers:[[x+Math.floor(width/2),y,z+Math.floor(depth/2)]],
    stride:1,radius:1,screenFoundation:(px,pz,turns)=>px===x&&pz===z&&turns===pose.turns?undefined:'outside-exact-reviewed-pose',
    acceptPlacement:({plan})=>same(plan.origin,pose.origin)&&plan.turns===pose.turns};
  const check=world=>surveyHearthVillagePlot(world,site,contract,planBuildingPlacement,options);
  let baseline,cuts=[],witness,gate;
  try{
    const native=replayVillageExtension({sourceFixture:{record:paving},expectedSourceSha256:pins.paving,seed:scope.seed,site,
      planBuildingPlacement,buildHearthsDoorSuccessor,hearthsDoorCrossing,extension,measureStage:true,
      constructionOptions:{includePack3:true,allowCompactPack1:true},
      captureStage:value=>{witness=value;},
      prepareTerrain(world,prior){
        assert.equal(hash(prior.staged),pins.before);
        const mounted=stableOwner(world),still=()=>isCurrent()&&stableOwner(world)===mounted;
        baseline=check(world);
        if(baseline.candidate)return;
        gate='retained-stock-pose-refused';
        if(!allowAuthoredSetbackTrim)throw Error(gate);
        const trim=inspectAuthoredSetbackTrim({world,site,contract,pose,planBuildingPlacement,reservedAt,isCurrent:still});
        if(!trim.ok){gate=trim.reason;throw Error(gate);}
        cuts=trim.cuts;
        return {world:trim.world,apply(){
          assert.ok(still(),'stale before/roles');assert.equal(hash(contract),pins.contract);
          assert.equal(hash(blueprint),original.sourceVersion);
          const written=trim.apply();assert.ok(written.ok,written.reason);
        }};
      },
      preparePlot:(getWorld,s,c,p,candidate)=>prepareHearthVillagePlacement(getWorld,s,c,p,candidate,options),
      additions(world){
        const {candidate}=check(world);assert.ok(candidate,'same exact fresh stock bearing/entrance required');
        const route=[[connection.anchor[0],connection.anchor[1]+1,connection.anchor[2]]];
        for(const [rx,rz] of connection.columns){
          const bearing=readSettlementPlotBearing(world,rx,rz,site.biome);
          assert.ok(!isReserved(rx,rz)&&bearing&&!bearing.water,'exact route native bearing');
          route.push([rx,bearing.topY+1,rz]);
        }
        route.push(...candidate.approaches[0].toReversed());
        assert.ok(route.every(([x,,z],i)=>!i||Math.abs(x-route[i-1][0])+Math.abs(z-route[i-1][2])===1),'distinct connected road course');
        return [{blueprint,contract,candidate,supportApproach:true,links:[{route}]}];
      }});
    const result=openVillagePlacementStage(witness.record,scope).stage;
    assert.ok(isCurrent());assert.equal(hash(result.before),pins.before);
    assert.deepEqual(result.plots,[...previous.plots,{...original,...pose}]);
    const pavers=st=>JSON.parse(st.pack2[0]).cells.filter(row=>row[3]===71);
    assert.deepEqual(pavers(result.staged),pavers(previous.staged));
    const olds=new Set(JSON.parse(previous.staged.base[0]).edits.map(([x,y,z])=>[x,y,z].join(',')));
    const newCuts=JSON.parse(result.staged.base[0]).edits.filter(([x,y,z,id])=>id===0&&!olds.has([x,y,z].join(',')));
    assert.deepEqual(newCuts.map(row=>row.slice(0,3)).sort(),cuts.map(c=>c.at).sort());
    return {ok:true,kind:'detached-retained-road-prestige-extension',stage:witness.record,native,
      cuts,stockBaseline:baseline.refusals,pavers:pavers(result.staged).length,beforeSha256:pins.before};
  }catch(e){return refuse(gate??'retained-prestige-stock-refused',String(e.message));}
}
