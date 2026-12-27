// Exact cold-third smithy. All points are derived from the registered source and reopened physical world.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {collides} from '../../src/voxel.mjs';
import {inspectOriginalBlacksmithWorkplace,registeredForgePavedApproach} from '../../src/civilization/original-blacksmith-workplace.mjs';
import {verifyExactForgeInteriors} from './reviewed-registered-small-forge-job.mjs';
import {originalModuleStaticPlacements} from '../../src/civilization/settlement-materializer.mjs';
import {deliveryStockForPolicy} from '../../src/age-of-discovery/commerce-settlement.mjs';
import {routeOwners,selected} from './workday-observer.mjs';
import {forestRows} from './shop-cohort-native.mjs';
import {sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {verifyPavedVillageConnections} from '../../src/civilization/village-connection.mjs';

const same=assert.deepStrictEqual;
const hash=b=>createHash('sha256').update(b).digest('hex');
const tile=([x,y,z])=>[x+.5,y,z+.5];
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const free=(w,p)=>!collides(w,...p);
const standing=(w,[x,y,z])=>free(w,[x,y,z])&&collides(w,x,y-.006,z);
const intents={travel:['walk-to-anvil','return-to-forge-stock'],rest:['work-at-anvil','sort-forge-stock']};

function forgePath(world,accepted,road,work,origin,dimensions){
  const approach=accepted.publicApproachCourse.winner.course;
  const first=approach[0],start=[first.x,first.feet,first.z];
  const from=road.map(({at:[x,y,z]})=>[x,y+1,z]).find(p=>
    Math.abs(p[0]-start[0])+Math.abs(p[2]-start[2])===1&&verifyPavedVillageConnections(world,[[p,start]]).ok);
  assert(from,'No independent smithy paver at the native approach');
  const stops=[tile(from),...approach.map(({x,feet,z})=>tile([x,feet,z]))].map(([x,y,z])=>{
    for(let h=y+.02;h>y-1.1;h-=.005)if(standing(world,[x,h,z]))return [x,h,z];
    assert.fail('Unsupported smithy approach');
  });
  const [gx,y,gz]=work.publicCell,[x,,z]=stops.at(-1).map(Math.floor);
  const queue=[[[x,z]]],seen=new Set([[x,z].join()]),station=work.route.at(-1);
  for(const path of queue){
    const [a,b]=path.at(-1);
    if(a===gx&&b===gz)return {from,stops:[...stops,...path.slice(1).map(([u,v])=>tile([u,y,v]))]};
    for(const [dx,dz] of [[0,-1],[1,0],[-1,0],[0,1]]){
      const u=a+dx,v=b+dz,p=tile([u,y,v]),key=[u,v].join();
      if(u<origin[0]||u>=origin[0]+dimensions[0]||v<origin[2]||v>=origin[2]+dimensions[2]||
         seen.has(key)||distance(p,station)<.8||!standing(world,p)||!free(world,[p[0]-dx/2,y,p[2]-dz/2]))continue;
      seen.add(key);queue.push([...path,[u,v]]);
    }
  }
  assert.fail('No grounded walk to the public anvil stance');
}

// The original Forest A used this six-step path around the horn. Check all
// swept segments again on B. No teleport, actor replacement or speed override.
export function forgeNeutral(world,work){
  const [x,y,z]=tile(work.publicCell),course=work.route;
  const path=[[0,0],[0,1],[1,1],[2,1],[2,0],[2,-1],[2,-2]].map(([a,b])=>[x+a,y,z+b]);
  for(const [i,p] of path.entries()){
    const prior=path[i-1]??p;
    for(let k=0;k<=8;k++){
      const q=p.map((v,j)=>prior[j]+(v-prior[j])*k/8);
      assert(standing(world,q)&&course.every(c=>distance(c,q)>.7),'Blocked smith observer walk');
    }
  }
  const point=path.at(-1),owners=routeOwners(course,'aw:seed-trader');
  assert(course.every(p=>distance(point,p)<=16.5)&&selected(world,point,owners),'Smith route outside neutral observation window');
  return {point,out:path.slice(1),back:path.slice(0,-1).reverse(),owners:owners.map(o=>o.key)};
}

export function forgeRole(world,{plot,scope,sourceBytes,accepted,road,contract,allRoads=road}){
  const [role]=forestRows, {canonicalId,sourceVersion,occupation,stockPolicyRevision:policy,placementContractSha256}=role;
  const blueprint=JSON.parse(sourceBytes);
  same([plot.canonicalId,plot.sourceVersion,plot.turns,blueprint.id,hash(sourceBytes),hash(JSON.stringify(blueprint))],
    [canonicalId,sourceVersion,0,role.producerId,sourceVersion,sourceVersion]);
  same([hash(JSON.stringify(contract)),accepted.publicApproachCourse.contractSha256,accepted.origin],
    [placementContractSha256,placementContractSha256,plot.origin]);
  verifyExactForgeInteriors(blueprint,accepted.interiors);
  const work=inspectOriginalBlacksmithWorkplace(world,blueprint,plot);
  assert(work,'Unverified hearth, anvil or smith route');
  for(const list of [road,allRoads])assert(registeredForgePavedApproach(world,scope,plot,contract,list.map(c=>c.at.join())));
  const at=p=>p.map((n,i)=>n+plot.origin[i]);
  same([work.anvil,work.hearth],[at(role.anvil),at(role.hearth)]);
  const cells=[{at:work.anvil,asset:'pack5:088',variant:'blackiron-horn',orientation:0,anchor:work.anvil},
    {at:work.hearth,numericId:177,orientation:0}];
  const supply=deliveryStockForPolicy(policy), item={id:supply.itemId,name:'Flint Flake'};
  same([supply.canonicalId,supply.capacity,supply.foundingLots,item.id,supply.crafting.id],
    [canonicalId,8,4,'artifice:material:flint-flake','artifice:recipe:flint-flake']);
  const workerId=scope.site+':blacksmith',workdayKey='mythwrought-civ-'+workerId+'-workday-v1:'+scope.seed;
  const identity={canonicalId,sourceVersion,occupation,workerId,workdayKey,plot,placementContractSha256,itemId:item.id,
    policy,recipe:supply.crafting,producerId:role.producerId,route:work.route,publicCell:work.publicCell,anvil:work.anvil,hearth:work.hearth};
  const rows=originalModuleStaticPlacements(blueprint,sourceVersion).map(v=>({at:at(v.at)}));
  assert.equal(rows.length,2879);
  return {identity,forge:true,role:{...role,intents},source:role,scope,plot,blueprint,at,road,accepted,cells,doors:[],
    workerId,item,counter:work.publicCell,station:work.route.at(-1),course:work.route,rows,
    path:forgePath(world,accepted,road,work,plot.origin,contract.dimensions),neutral:forgeNeutral(world,work)};
}

export function checkForgePlan(plan,identity,rows,extents){
  for(const [k,v] of Object.entries(identity))same(plan[k],v);
  const owners=sourceOwnerKeys(rows),seen=new Set(),labels=new Set();
  same([plan.schema,plan.aspect,plan.owners,plan.uncovered],['mythwrought.forge-warm-exterior-plan.v1',596/459,owners,[]]);
  const [x,,z]=identity.plot.origin;
  assert(plan.views.length>0&&plan.views.length<=6);
  for(const v of plan.views){
    assert(v.label&&!labels.has(v.label)&&v.seat.length===3&&v.seat.every(Number.isSafeInteger)&&
      v.target.length===3&&v.target.every(Number.isFinite));
    labels.add(v.label);
    assert(v.seat[0]<x||v.seat[0]>=x+extents.x||v.seat[2]<z||v.seat[2]>=z+extents.z);
    assert(v.countable.length&&v.countable.every(o=>owners.includes(o)));
    for(const o of v.countable)seen.add(o);
  }
  assert(owners.every(k=>seen.has(k)));
  return {plan,owners,rows};
}

import {materialBalancedShellPlan} from './material-balanced-shell-plan.mjs';
import {requireBroadForgePreflight,verifyBroadForgeDispatch,verifyFreshBroadForgeActual} from './require-broad-forge-preflight.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';

// Replan against BOTH mounted sources, but retain the smith's signed, unmerged
// report and pair for stock dispatch. Never treat another tenant as a supplement.
export function signedForgeStagePins(pairBytes){
  // Stage values are already encoded UTF-8. A second JSON serialization changes both digests.
  const {placement,paving}=JSON.parse(pairBytes);
  assert(typeof placement==='string' && typeof paving==='string');
  return [hash(placement),hash(paving)];
}
export function forgeScene(world,r,native,identity,prior){
  const {scope,plot,rows}=r,aspect=596/459,owners=sourceOwnerKeys(rows);
  const balanced=materialBalancedShellPlan(world,rows,{plot,aspect});
  const view=balanced.views.find(v=>!v.kind&&!v.ineligible.length&&v.countable.length===owners.length&&v.visible.length===owners.length);
  assert(view,'No strict first broad forge view in the combined world');
  const expected=signedForgeStagePins(native.members[0].pairBytes);
  const broad={installed:false,ready:true,scope,plot,expected,
    cohortExpected:native.expected,cohortNativeSha256:native.nativeSha256,cohortPairSha256:native.pairSha256,
    manifestSha256:identity.manifestSha256,regions:owners.length,alternatives:{owners},balanced,cameraCohorts:[[view]]};
  requireBroadForgePreflight(broad);
  const plan={schema:'mythwrought.forge-warm-exterior-plan.v1',...identity,aspect,coverageMode:'strict',owners,views:[view],uncovered:[]};
  if(prior!==undefined)same(prior,plan,'Different forge view');
  return {identity,broad,checked:checkForgePlan(plan,identity,rows,r.source.extents)};
}

export function checkForgeDispatch(n,broad,preflightBytes,expectedPreflightSha256,manifestBytes,sourceBytes){
  const {nativeBytes,pairBytes}=n.members[0];
  same(preflightBytes,Buffer.from(JSON.stringify(broad)),'Preflight differs from mounted world');
  same([broad.cohortExpected,broad.cohortNativeSha256,broad.cohortPairSha256],[n.expected,n.nativeSha256,n.pairSha256]);
  return verifyBroadForgeDispatch({preflightBytes,expectedPreflightSha256,nativeBytes,pairBytes,manifestBytes,
    sourceBytes,expectedManifestSha256:broad.manifestSha256});
}

export function checkForgeCapture({broad,checked:{rows,plan,owners}},c,image,sourceBytes){
  const [view]=plan.views;
  same([plan.coverageMode,plan.views,c.seat,c.target],['strict',broad.cameraCohorts[0],view.seat,view.target]);
  assert.equal(c.sustained?.length,4,'Four actual broad witnesses required');
  let last=c.priorFrame;
  for(const frame of c.sustained){
    const w=visualFrameHandoff(rows,frame,{target:view.target,priorFrame:c.priorFrame});
    assert(Number.isSafeInteger(frame.frame)&&frame.frame>last&&w.ready&&frame.camera.aspect===plan.aspect);
    same(w.offscreen,[]);same(w.expected,[...owners].sort());
    const {x,z,feet}=frame.pose;
    same([Math.floor(x),Math.floor(z)],[view.seat[0],view.seat[2]]);
    assert(Math.abs(feet-view.seat[1])<.025);
    last=frame.frame;
  }
  same(c.sustained.at(-1),c.frame);
  const sha256=c.imageSha256,witness={...c.witness,n:c.sustained.length};
  const frontage={required:owners,uncovered:[],views:[{view,frame:c.frame,witness,sha256}],sha256};
  return verifyFreshBroadForgeActual(broad,{scope:plan.scope,plot:plan.plot,expected:broad.expected,frontage},image,sourceBytes);
}
