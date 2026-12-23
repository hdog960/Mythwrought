// Exact detached output only; no owner lease or persistent world write.
import {createHash} from 'node:crypto';
import {BLOCK} from '../../src/voxel.mjs';
import {draftVillagePlacementStorage,readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages,encodeVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {preparePrestigeSettlement,prestigeProposalKind} from '../../src/civilization/settlement-prestige.mjs';
import {openReviewedHillFooting,confirmReviewedHillFootingRaised} from '../../src/civilization/reviewed-hill-footing.mjs';
import {openInitialHillJointRoad} from '../../src/civilization/prestige-hill-composed.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {openM2World,planM2WorldChoice,saveM2World} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {verifyPavedVillageConnections} from '../../src/civilization/village-connection.mjs';
import {maxPrestigeBrushEdits} from '../../src/civilization/prestige-hill-brush.mjs';
import {readInitialHillReview} from './preview-initial-prestige-grade.mjs';

const js=JSON.stringify, sha=value=>createHash('sha256').update(value).digest('hex'), same=(a,b)=>js(a)===js(b);
const fail=(state,detail)=>({ok:false,state,...(detail&&{detail}),grantsAuthority:false});

export async function stageInitialPrestigeHill({world,storage,site,catalog,preview,buildHearthsDoorSuccessor}={}) {
  if(!['village','town'].includes(site?.classification)||preview?.snowCover)return fail('unsupported-first-additive-hill');
  const read=port=>readVillagePlacementSave(port,world.seed,{includePack3:true}), before=read(storage);
  const reviewed=readInitialHillReview(preview,world,before);
  if(!reviewed)return fail('unreviewed-first-hill');
  const {pose,brush,road,source}=structuredClone(preview),{reservedAt,inputApproach}=reviewed;
  const scope={site:site.id,seed:world.seed,generator:world.base.generationProfile.generator}, beforeSha256=sha(js(before));
  const original={canonicalId:source.canonicalId,sourceVersion:source.sourceVersion};
  const entry=catalog.get(original.canonicalId), contract=entry?.placement;
  if(!contract||entry.sourceVersion!==original.sourceVersion||sha(js(contract))!==source.placementContractSha256||
    !same(preview.scope,{...scope,beforeSha256})||!same(brush.scope,preview.scope)||
    !same(road.route[0],inputApproach.at(-1))||!preview.walk.forward.ok||!preview.walk.reverse.ok||
    !brush.edits.length||brush.edits.length+road.cells.length>maxPrestigeBrushEdits)return fail('wrong-first-hill-contract');
  const originalSave=js(world.save());
  const current=()=>reviewed.current()&&same(read(storage),before)&&js(world.save())===originalSave;
  const rows=brush.edits.map(({at,prior,state})=>({at,before:prior,after:state.id}));
  const stampBytes=js({kind:'mythwrought.dev-hill-stamp.v1',scope,original,pose,contractSha256:source.placementContractSha256,
    beforeSha256,rows});
  const footing=await openReviewedHillFooting({stampBytes,expectedStampSha256:sha(stampBytes),world,storage,site,scope,
    original,pose,contract,reservedAt,reviewStamp:({stamp,readCell})=>current()&&js(stamp)===stampBytes&&
      stamp.rows.every(row=>readCell(...row.at)===BLOCK.AIR&&row.before===BLOCK.AIR)});
  if(!footing||!current())return fail('unverified-first-hill-footing');
  const open=port=>{
    const {source:where,world:opened}=openM2World(port,planM2WorldChoice(String(scope.seed)));
    if(where!=='primary'||opened.base.generationProfile.generator!==scope.generator)throw Error('wrong-first-hill-world');
    mountSettlementConstruction(opened,port,{includePack3:true,allowCompactPack1:true});
    return opened;
  };
  const draft=draftVillagePlacementStorage(scope.seed,before), painter=open(draft);
  for(const row of rows)if(painter.get(...row.at)!==BLOCK.AIR||!painter.set(...row.at,row.after)||painter.get(...row.at)!==row.after)
    return fail('first-hill-native-fill-refused',row.at);
  if(!saveM2World(draft,painter).ok||!current())return fail('first-hill-native-save-refused');
  const raised=open(draft), raisedBanks=read(draft), raisedBeforeSha256=sha(js(raisedBanks));
  if(!await confirmReviewedHillFootingRaised({proof:footing,world:raised,storage:draft,expectedRaisedSha256:raisedBeforeSha256}))
    return fail('unverified-first-raised-banks');
  const token=await openInitialHillJointRoad({originalWorld:world,originalStorage:storage,raised,raisedStorage:draft,
    site,original,pose,footing,approach:inputApproach,road,reservedAt});
  if(!token||!current())return fail('unverified-first-natural-outlet',{approach:inputApproach,route:road.route});
  const proposal={kind:prestigeProposalKind,scope,original,pose,approach:inputApproach,road,beforeSha256:raisedBeforeSha256};
  const result=await preparePrestigeSettlement({world:raised,storage:draft,site,catalog,proposal,reservedAt,
    buildHearthsDoorSuccessor,reviewedHillFooting:footing,composedHillJointRoad:token});
  if(!result.ok)return fail(result.state??'first-hill-stock-refusal',{at:result.at,reason:result.reason,protection:result.protection});
  if(!current()||!consecutiveVillageRoadStages(result.placement,result.paving,scope))return fail('first-hill-native-stage-chain');
  const a=openVillagePlacementStage(result.placement,scope).stage,b=openVillagePlacementStage(result.paving,scope).stage;
  const raisedPlan=JSON.parse(result.planBytes);
  if(!same(a.before,raisedBanks)||!same(a.plots,[{...original,...pose}])||!same(b.road,road.cells)||
    raisedPlan.cuts.length+rows.length+road.cells.length>maxPrestigeBrushEdits||
    raisedPlan.cuts.some(({at})=>rows.some(row=>same(row.at,at))))return fail('different-first-hill-stage');
  // The brush is a part of this *first* placement transaction. Preserve the original six-bank
  // before image and the truthfully mounted stage result, not an invented second surface owner.
  const placement=encodeVillagePlacementStage({...scope,plans:a.plots,before,staged:a.staged});
  if(!consecutiveVillageRoadStages(placement,result.paving,scope))return fail('first-hill-full-stage-chain');
  const paved=open(draftVillagePlacementStorage(scope.seed,b.staged)), supports=new Set(road.cells.map(r=>r.at.join(',')));
  if(!rows.every(r=>supports.has(r.at.join(','))||paved.get(...r.at)===r.after)||
     !verifyPavedVillageConnections(paved,[road.route]).ok||!current())return fail('first-hill-cold-road-refused');
  const hill={kind:'stock-initial-additive-hill-v1',previewSha256:sha(js(preview)),stampSha256:sha(stampBytes),
    raisedBeforeSha256,raisedPlanSha256:result.planSha256,fillCells:rows.length};
  const planBytes=js({...raisedPlan,beforeSha256,initialHill:hill});
  return {ok:true,state:'drafted-first-hill-road',scope,original,pose,planBytes,planSha256:sha(planBytes),placement,
    paving:result.paving,proposal:{...proposal,beforeSha256},hill,grantsAuthority:false};
}
