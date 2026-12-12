import {STEP_HEIGHT} from '../physics.mjs';
import {BLOCK,worldKey} from '../voxel.mjs';
import {observeExpeditionIsland} from './frontier-expedition-quests.mjs';

function validPose(pose){
  return pose?.mode==='survival'&&Number.isSafeInteger(pose.tick)&&pose.tick>=0&&
    [pose.x,pose.feet,pose.z].every(Number.isFinite);
}

function originalSpanFooting(source,world,pose,isResident){
  if(!pose.onGround||Math.abs(pose.feet-Math.round(pose.feet))>.025)return false;
  const cell=[Math.floor(pose.x),Math.round(pose.feet)-1,Math.floor(pose.z)];
  const block=source.get(...cell);
  return block!==BLOCK.AIR&&isResident(...cell)&&world.get(...cell)===block&&
    !world.edits?.has(worldKey(...cell))&&!world.getPack2State?.(...cell)&&
    !world.pack3Runtime?.get?.(cell)&&!world.manual14Layer?.get?.(cell)&&!world.pack5Layer?.cell?.(cell);
}

// The movement owner verifies contiguous committed poses before Adventure consumes the observation.
export function qualifyArchipelagoSegment({source,world,trace,isResident,verifyPose}){
  const archipelago=source.archipelago;
  if(!archipelago||!Array.isArray(trace)||trace.length<30||trace.length>4800||
     typeof isResident!=='function'||typeof verifyPose!=='function')return null;
  const first=trace[0],last=trace.at(-1);
  if(!validPose(first)||!validPose(last))return null;
  const from=observeExpeditionIsland(source,world,first,isResident);
  const to=observeExpeditionIsland(source,world,last,isResident);
  if(!from||!to||from.id===to.id)return null;
  const startId=from.id.slice('veilreach:island:'.length),endId=to.id.slice('veilreach:island:'.length);
  const span=archipelago.spans.find(row=>row.from===startId&&row.to===endId||row.from===endId&&row.to===startId);
  if(!span)return null;
  const middle=(span.start+span.stop)/2,minFeet=Math.min(span.floor,span.endFloor)+.75;
  const maxFeet=Math.max(span.floor,span.endFloor)+3;
  let previous=null,crossed=false;
  for(const pose of trace){
    if(!validPose(pose)||Math.abs(pose[span.across]-span.constant-.5)>1.25||
       pose.feet<minFeet||pose.feet>maxFeet||verifyPose(pose)!==true)return null;
    if(previous&&(pose.tick!==previous.tick+1||
       Math.hypot(pose.x-previous.x,pose.z-previous.z)>.45||Math.abs(pose.feet-previous.feet)>STEP_HEIGHT+.025))return null;
    if(!crossed&&Math.abs(pose[span.axis]-middle-.5)<=1)crossed=originalSpanFooting(source,world,pose,isResident);
    previous=pose;
  }
  if(!crossed)return null;
  return Object.freeze({kind:'frontier-route-segment-completed',sourceRef:startId+':'+endId,quantity:1,
    beginTick:first.tick,endTick:last.tick});
}
