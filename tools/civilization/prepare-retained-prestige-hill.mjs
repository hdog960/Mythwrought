import {createHash} from 'node:crypto';
import {BLOCK} from '../../src/voxel.mjs';
import {describeOpenedFrontage,rejectFrontage} from './retained-frontage-disposition.mjs';
import {orientFoundationContact} from '../../src/civilization/settlement-foundation-centers.mjs';
import {draftVillagePlacementStorage,readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages,encodeVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {preparePrestigeSettlement,prestigeProposalKind} from '../../src/civilization/settlement-prestige.mjs';
import {openReviewedHillFooting,confirmReviewedHillFootingRaised} from '../../src/civilization/reviewed-hill-footing.mjs';
import {openPrestigeHillComposed} from '../../src/civilization/prestige-hill-composed.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {openM2World,planM2WorldChoice,saveM2World} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {discoverProceduralSettlementSite,settlementCellProtected} from '../../src/civilization/site-discovery.mjs';
import {inspectTerrainPreparationCell} from '../../src/civilization/terrain-preparation-protection.mjs';
import {verifyPavedVillageConnections} from '../../src/civilization/village-connection.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex'), js=JSON.stringify, same=(a,b)=>js(a)===js(b);
const fail=state=>({ok:false,state});
const pins=/^[a-f0-9]{64}$/;
const directions=['north','east','south','west'], vectors=[[0,-1],[1,0],[0,1],[-1,0]];
const regionOf=id=>id?.split(':').slice(-2).map(Number);

/** Developer-only receiver. Call with an independently reviewed input pin and
 * the authenticated candidate-only stock catalog/approved mounting adapter.
 * No input is a lease; output bytes may not be installed by this tool. */
export async function prepareRetainedPrestigeHillDraft(input={}){
  const result=await prepareDraft(input);
  return input.includeFrontage===true&&!result.ok?{...result,frontage:rejectFrontage(result)}:result;
}

async function prepareDraft({
  reviewBytes, expectedReviewSha256, placement, paving, brushPlan, specBytes, reservationBytes, catalog, buildHearthsDoorSuccessor, includeFrontage,
}={}) {
  try {
    if(typeof reviewBytes!=='string'||!pins.test(expectedReviewSha256??'')||sha(reviewBytes)!==expectedReviewSha256)
      return fail('unreviewed-hill-input');
    const r=JSON.parse(reviewBytes), {scope,original,pose}=r;
    const joint=r.kind==='mythwrought.dev-retained-hill-joint-input.v1';
    if((!joint&&r.kind!=='mythwrought.dev-retained-hill-input.v1')||!pins.test(r.raisedBeforeSha256??'')||
       joint&&(!pins.test(r.roadSha256??'')||!pins.test(r.planSha256??'')||!pins.test(r.buildingSha256??'')||
         !pins.test(r.jointPavingSha256??'')||!pins.test(r.extensionSha256??'')||!/^hill-road-[a-z0-9-]{1,22}$/.test(r.extension??'')||
         !Array.isArray(r.approach)||r.approach.length<3||r.approach.length>5)||
       !same([sha(placement),sha(paving),sha(js(brushPlan)),sha(specBytes),sha(reservationBytes)],
             [r.placementSha256,r.pavingSha256,r.brushSha256,r.specSha256,r.reservationSha256]))
      return fail('wrong-reviewed-hill-artifact');
    if(!consecutiveVillageRoadStages(placement,paving,scope))return fail('wrong-retained-road-owner');
    const p=openVillagePlacementStage(placement,scope).stage, old=openVillagePlacementStage(paving,scope).stage;
    const originalBanks=old.staged, bankOptions={includePack3:true};
    const storage=draftVillagePlacementStorage(scope.seed,originalBanks), read=port=>readVillagePlacementSave(port,scope.seed,bankOptions);
    const originalOwnerBytes=js(read(storage));
    if(sha(originalOwnerBytes)!==r.beforeSha256||p.plots.some(x=>x.canonicalId===original.canonicalId))
      return fail('wrong-retained-road-owner');
    const spec=JSON.parse(specBytes), reservation=JSON.parse(reservationBytes);
    if(!same(spec.scope,scope)||spec.outlet?.kind!=='retained-road'||spec.outlet.stageSha256!==r.pavingSha256||
       !same(spec.outlet.at,r.anchor)||!old.road.some(x=>same(x.at,[r.anchor[0],r.anchor[1]-1,r.anchor[2]])))
      return fail('wrong-retained-road-anchor');
    const open=(s,mount=true)=>{
      const o=openM2World(s,planM2WorldChoice(String(scope.seed)));
      if(o.source!=='primary'||o.world.base.generationProfile?.generator!==scope.generator)throw Error('foreign-draft');
      if(mount)mountSettlementConstruction(o.world,s,{includePack3:originalBanks.pack3!==undefined,allowCompactPack1:true});
      return o.world;
    };
    const before=open(storage), pristine=open(draftVillagePlacementStorage(scope.seed,p.before),false);
    const site=discoverProceduralSettlementSite(pristine,...regionOf(scope.site));
    if(site?.id!==scope.site||site.classification!==r.classification||site.biome!==r.biome)return fail('wrong-stock-hill-descriptor');
    const entry=catalog.get(original.canonicalId),contract=entry?.placement;
    if(entry?.sourceVersion!==original.sourceVersion||!entry.settlements.includes(site.classification)||
       !contract||sha(js(contract))!==r.contractSha256||contract.entrances.length!==1||!contract.entrances[0].road)
      return fail('wrong-reviewed-hill-original');
    const source=await catalog.loadBlueprint(original.canonicalId,{settlement:site.classification,version:original.sourceVersion});
    if(!source||sha(js(source))!==original.sourceVersion)return fail('wrong-reviewed-hill-original');
    const [x,y,z]=pose.origin,[w,,d]=contract.dimensions,{turns}=pose;
    const e=contract.entrances[0],f=(directions.indexOf(e.facing)+turns)%4;
    const [localX,localZ]=orientFoundationContact(e.at[0],e.at[2],w,d,turns);
    const door=[x+localX,y+e.at[1],z+localZ], [dx,dz]=vectors[f];
    const inside=(a,b)=>a>=x&&a<x+(turns%2?d:w)&&b>=z&&b<z+(turns%2?w:d);
    const step=inside(door[0]+dx,door[2]+dz)?2:1, dock=spec.door?.dock;
    const first=joint?r.approach[0]:dock;
    if(joint&&(!same(r.approach.at(-1),dock)||!same(spec.footprint,{min:[x,z],max:[x+(turns%2?d:w),z+(turns%2?w:d)]})))
      return fail('wrong-reviewed-joint-footprint');
    if(!same(spec.door?.entry,{at:door,facing:directions[f]})||!first||
       !same([first[0],first[2]],[door[0]+step*dx,door[2]+step*dz])||Math.abs(first[1]-door[1])>1)
      return fail('wrong-authored-hill-dock');
    const composed=await openPrestigeHillComposed({before,storage,site,beforeSha256:r.beforeSha256,specBytes,
      specSha256:r.specSha256,brushPlan,reservationBytes,reservationSha256:r.reservationSha256});
    if(!composed.ok)return composed;
    let course;
    if(!joint){
    const [minX,minZ,maxX,maxZ]=r.routeBounds;
    if(!r.routeBounds.every(Number.isSafeInteger)||maxX<=minX||maxZ<=minZ)return fail('wrong-retained-route-envelope');
    course=await composed.planRoad({reserved:(a,b)=>a<minX||a>maxX||b<minZ||b>maxZ,
      retainedPavingBytes:paving,reviewedExteriorDock:dock});
    if(!course.ok||course.kind!=='retained-approach'||course.paving.length||course.supports.length||
       !same(course.route.at(-1),r.anchor)||sha(js(course.route))!==r.routeSha256)
      return { ...fail('no-exact-retained-hill-route'), routeState:course.state??course.reason, route:course.route };
    }
    const columns=new Set(reservation.reservedColumns.map(x=>x.join(','))), {min,max}=reservation.coverage;
    const reservedAt=(x,y,z)=>x<min[0]||x>=max[0]||z<min[1]||z>=max[1]||columns.has(x+','+z)||
      Boolean(settlementCellProtected(before,x,y,z)||before.getPack2State(x,y,z));
    const knownEmptyOwners=['manual14','pack3','pack5'].filter(k=>read(storage)[k].every(v=>v===null));
    const rows=brushPlan.edits.map(({at,prior,state})=>({at,before:prior,after:state.id}));
    const stampBytes=js({kind:'mythwrought.dev-hill-stamp.v1',scope,original,pose,contractSha256:r.contractSha256,
      beforeSha256:r.beforeSha256,rows});
    const proof=await openReviewedHillFooting({stampBytes,expectedStampSha256:sha(stampBytes),world:before,storage,site,scope,
      original,pose,contract,reservedAt,reviewStamp:({stamp,readCell})=>composed.current()&&js(stamp)===stampBytes&&
      stamp.rows.every(q=>readCell(...q.at)===BLOCK.AIR&&composed.world.get(...q.at)===q.after&&
        inspectTerrainPreparationCell(before,q.at,'fill',{reservedAt,knownEmptyOwners}).ok)});
    if(!proof)return fail('unverified-retained-hill-footing');
    const draft=draftVillagePlacementStorage(scope.seed,originalBanks), privateWorld=open(draft);
    for(const row of rows)if(!privateWorld.set(...row.at,row.after)||privateWorld.get(...row.at)!==row.after)
      return fail('native-retained-hill-write-refused');
    if(!saveM2World(draft,privateWorld).ok)return fail('native-retained-hill-save-refused');
    const raised=open(draft);
    if(!await confirmReviewedHillFootingRaised({proof,world:raised,storage:draft,expectedRaisedSha256:r.raisedBeforeSha256}))
      return fail('wrong-raised-retained-owner-image');
    const frontage=result=>({frontage:describeOpenedFrontage(JSON.parse(result.planBytes),old.road,
      result.planSha256,{proof,brushSha256:r.brushSha256})});
    const retained=w=>old.road.every(({at,state})=>same(w.getPack2State(...at),state));
    if(!retained(raised)||!joint&&!verifyPavedVillageConnections(raised,[course.route]).ok)return fail('wrong-raised-retained-road');
    if(joint){
      const jointBytes=js({schema:'mythwrought.dev-composed-hill-joint-road.v1',specSha256:r.specSha256,
        stamp:sha(stampBytes),raisedBeforeSha256:r.raisedBeforeSha256,scope,original,pose,
        approach:r.approach,roadSha256:r.roadSha256});
      // This derived internal description is a planning input, NOT a review or
      // issuer. All provenance and output pins come from the already opened review.
      const planned=await composed.planJointRoad({reviewBytes:jointBytes,reviewSha256:sha(jointBytes),retainedPavingBytes:paving});
      if(!planned.ok)return planned;
      const got=await preparePrestigeSettlement({world:raised,storage:draft,site,catalog,reservedAt,buildHearthsDoorSuccessor,
        reviewedHillFooting:proof,composedHillJointRoad:planned.token,proposal:{kind:prestigeProposalKind,scope,original,pose,
          beforeSha256:r.raisedBeforeSha256,approach:r.approach,road:planned.road}});
      if(!got.ok)return fail(got.state??'stock-joint-draft-refused');
      if(typeof got.paving!=='string'||!same([got.planSha256,sha(got.placement),sha(got.paving)],
        [r.planSha256,r.buildingSha256,r.jointPavingSha256])||!consecutiveVillageRoadStages(got.placement,got.paving,scope))
        return fail('different-stock-joint-result');
      const placed=openVillagePlacementStage(got.placement,scope).stage, paved=openVillagePlacementStage(got.paving,scope).stage;
      const after=open(draftVillagePlacementStorage(scope.seed,paved.staged));
      if(sha(js(placed.before))!==r.raisedBeforeSha256||!same(paved.road,planned.road.cells)||!retained(after)||
         !composed.current()||!verifyPavedVillageConnections(after,[planned.road.route]).ok||
         js(read(storage))!==originalOwnerBytes)return fail('wrong-final-joint-owner-image');
      // Preserve every prior Pack2 member, including unrelated non-pavers.
      const pack2=b=>new Map(JSON.parse(b.pack2[0]).cells.map(row=>[row.slice(0,3).join(','),js(row)]));
      const finalCells=pack2(paved.staged);
      if([...pack2(originalBanks)].some(([k,v])=>finalCells.get(k)!==v))return fail('changed-retained-pack2-owner');
      const extension=encodeVillagePlacementStage({...scope,plans:[...old.plots,...placed.plots],
        before:originalBanks,staged:paved.staged,extension:r.extension});
      if(sha(extension)!==r.extensionSha256)return fail('different-stock-joint-extension');
      return {ok:true,state:'detached-unapplied-joint-hill-road-stage',scope,original,pose,reviewSha256:expectedReviewSha256,
        ...(includeFrontage===true&&frontage(got)),retainedPavers:old.road.length,newPaving:paved.road.length,road:planned.road,
        planSha256:got.planSha256,placement:got.placement,paving:got.paving,extension,grantsAuthority:false};
    }
    const prepared=await preparePrestigeSettlement({world:raised,storage:draft,site,catalog,reservedAt,buildHearthsDoorSuccessor,
      reviewedHillFooting:proof,proposal:{kind:prestigeProposalKind,scope,original,pose,beforeSha256:r.raisedBeforeSha256,approach:course.route}});
    if(!prepared.ok||prepared.paving!==undefined)return fail(prepared.state??'unexpected-paving');
    const placed=openVillagePlacementStage(prepared.placement,scope).stage;
    const after=open(draftVillagePlacementStorage(scope.seed,placed.staged));
    if(sha(js(placed.before))!==r.raisedBeforeSha256||!retained(after)||!composed.current()||
       !rows.every(row=>after.get(...row.at)===row.after)||js(read(storage))!==originalOwnerBytes)
      return fail('wrong-final-retained-hill-image');
    return {ok:true,state:'detached-unapplied-retained-road-stage',scope,original,pose,reviewSha256:expectedReviewSha256,
      ...(includeFrontage===true&&frontage(prepared)),originalOwnerSha256:r.beforeSha256,raisedBeforeSha256:r.raisedBeforeSha256,retainedRoadSha256:r.pavingSha256,
      retainedPavers:old.road.length,hillRows:rows.length,newPaving:0,route:course.route,planSha256:prepared.planSha256,
      placement:prepared.placement,placementSha256:sha(prepared.placement),grantsAuthority:false};
  } catch(error) {return fail('retained-hill-input-refused');}
}
