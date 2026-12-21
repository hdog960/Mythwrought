import {isReviewedHillFooting,reviewedHillFootingStamp} from '../../src/civilization/reviewed-hill-footing.mjs';

// Summaries only. The caller has already opened the exact source, stage chain and retained
// road. Never accept a submitted disposition as input to a planner or evidence reader.
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const point=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isSafeInteger);
export function rejectFrontage(failure){
  const {reason,state,missing,at,x,z}=failure??{};
  const where=at??[x,z];
  return {state:'reject',advisoryOnly:true,
    reason:reason??(missing?.length?'missing-native-artifact':state??'missing-owner-pinned-native-stage'),
    ...(missing?.length&&{input:missing[0]}),
    ...(Array.isArray(where)&&[2,3].includes(where.length)&&where.every(Number.isSafeInteger)&&{at:[...where]})};
}

export function describeOpenedFrontage(plan,pavers,planSha256,hill){
  const reject=reason=>rejectFrontage({reason});
  if(!Array.isArray(pavers)||!pavers.length)return reject('missing-retained-road');
  if(plan?.kind!=='mythwrought.settlement-prestige.v1'||!digest(planSha256)||!digest(plan?.volumeSha256)||!Number.isSafeInteger(plan.volumeCells)||plan.volumeCells<1||
    !Array.isArray(plan.cuts)||!Array.isArray(plan.foundation))return reject('missing-native-bearing-plan');
  const path=plan.approaches?.[0];
  if(plan.approaches?.length!==1||!Array.isArray(path)||!path.length||!path.every(point))
    return reject('missing-native-approach');
  // A joint plan's optional natural landing is before the actual retained paver.
  const route=plan.road===null?path:plan.road?.route;
  if(!Array.isArray(route)||!route.length||!route.every(point)||
    (route!==path&&route[0].some((v,i)=>v!==path.at(-1)[i])))return reject('missing-connected-road-route');
  const anchor=route.at(-1);
  if(!point(anchor)||!pavers.some(({at})=>point(at)&&at[0]===anchor[0]&&at[2]===anchor[2]&&[0,1].includes(anchor[1]-at[1])))
    return reject('missing-retained-road-landing');
  const common={advisoryOnly:true,anchor:[...anchor],planSha256};
  if(!hill&&!Object.hasOwn(plan,'reviewedHillFootingStamp')&&plan.road===null)
    return {state:'ready-verified-frontage',...common};
  if(!isReviewedHillFooting(hill?.proof)||reviewedHillFootingStamp(hill.proof)!==plan.reviewedHillFootingStamp||
    !digest(hill.brushSha256))return reject('missing-authenticated-brush-plan');
  return {state:'repairable-with-authenticated-brush',...common,brushSha256:hill.brushSha256};
}
