// Role adapters consume the native course, not an inferred category or plot order.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {forestRows} from './shop-cohort-native.mjs';
import {forgeRole,forgeScene} from './forest-pair-forge.mjs';
import {collides} from '../../src/voxel.mjs';
import {saveFingerprint} from '../../src/persistence.mjs';
import {routePosition} from '../../src/civilization/workplace-citizen.mjs';
import {villageBakeryForPlot} from '../../src/civilization/original-village-bakeries.mjs';
import {reviewedGeneralStoreStreet} from '../../src/civilization/ordinary-reviewed-general-store.mjs';
import {villageBakeryStreet} from '../../src/civilization/ordinary-village-bakery.mjs';
import {generalStoreSources,prepareReviewedGeneralStore} from '../../src/civilization/original-general-store.mjs';
import {inspectVillageWorkplaces} from '../../src/civilization/desert-village-workplaces.mjs';
import {originalShopWares} from '../../src/civilization/original-shop-wares.mjs';
import {openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {verifyPavedVillageConnections} from '../../src/civilization/village-connection.mjs';
import {traverseRetainedDescent} from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import {verifyBakerCounterVisit} from './reviewed-village-bakery-job.mjs';
import {verifyRegisteredShopCounter,storageStands,customerCourse} from './reviewed-general-store.mjs';
import {planShiftAside} from './workday-observer.mjs';
import {bakeryRouteWindow} from './bakery-route-window.mjs';
import {openStagedShopWorld} from './open-staged-shop-world.mjs';
import {validateBakeryWarmExteriorPlan,validateBakeryWarmExteriorSeats} from './bakery-warm-exterior-plan.mjs';
import {validateShopWarmExteriorPlan,validateShopWarmExteriorSeats} from './shop-warm-exterior-plan.mjs';
import {planSourceRelativeViews} from '../../tests/helpers/civ-prestige-visual-views.mjs';

export const sha=value=>createHash('sha256').update(typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value)).digest('hex');
export const centre=([x,y,z])=>[x+.5,y,z+.5];
const same=assert.deepStrictEqual;
const registry=[['r2:bakery:mountain:medium:03','frostmill','baker'],['r2:butcher:mountain:small:04','thornhook','butcher']];

export async function shopRole({plot,scope,sourceBytes,accepted,road,index}) {
  const baker=index===0, source=baker?villageBakeryForPlot(plot):generalStoreSources.find(s=>s.canonicalId===plot.canonicalId);
  const forest=index===1 && plot.canonicalId===forestRows[1].canonicalId;
  assert(source && plot.turns===0 && source.biome===(forest?'enchanted-forest':'mountain') && (source.settlement??'village')==='village');
  same([source.canonicalId,source.key,source.occupation],forest?[forestRows[1].canonicalId,'mosscleaver','butcher']:registry[index]);
  assert.equal(plot.sourceVersion,source.sourceVersion);
  const blueprint=JSON.parse(sourceBytes);
  same([blueprint.id,sha(sourceBytes),sha(blueprint)],[source.canonicalId,source.sourceVersion,source.sourceVersion]);
  const role=baker?source:(await prepareReviewedGeneralStore(blueprint,source.sourceVersion)).role;
  const {canonicalId,sourceVersion,occupation,key}=role;
  same([canonicalId,sourceVersion,key,occupation],[plot.canonicalId,plot.sourceVersion,source.key,source.occupation]);
  const contract=source.placementContractSha256??source.placementSha256;
  assert.equal(accepted.publicApproachCourse.contractSha256,contract);
  const at=local=>local.map((v,i)=>plot.origin[i]+v);
  const {route:course,publicCell:counter,fixtures}=accepted.interiors.nativeWorkday;
  same([counter,fixtures],[at(role.publicCell),role.fixtures]);
  same(course,role.route.map(p=>centre(at(p))));
  const station=course.at(-1), workerId=scope.site+':'+key+':'+occupation;
  const item=originalShopWares.find(w=>w.policy===role.stockPolicyRevision)?.item;
  assert.equal(item?.id,baker?'artifice:material:bread':'artifice:material:salted-provisions');
  const cells=role.fixtures.map(f=>{
    const cell=at(f.at);
    if(f.pack2)return {at:cell,pack2:true,numericId:f.numericId,rotation:f.orientation,open:f.open};
    if(f.asset?.startsWith('pack5:'))return {at:cell,asset:f.asset,variant:f.variant,orientation:f.orientation,anchor:cell};
    assert(Number.isInteger(f.numericId)&&Number.isInteger(f.orientation));
    return {at:cell,numericId:f.numericId,orientation:f.orientation};
  });
  if(!baker)for(const v of storageStands(source,blueprint))cells.push({at:at([v.x,v.y,v.z]),numericId:({'pack4:057':170,'pack4:058':171,'pack4:059':172})[v.material],orientation:0});
  const doors=(baker?role.paired.doors:accepted.mountedEntrances.map(d=>({...d,at:d.at.map((x,i)=>x-plot.origin[i])})))
    .map(d=>({at:at(d.at),rotation:['north','east','south','west'].indexOf(d.facing)}));
  assert(cells.some(c=>c.variant==='ledger-service') && (!baker||cells.some(c=>c.variant==='ashstone-bake-oven')));
  const workdayKey='mythwrought-civ-'+scope.site+':'+key+'-workday-v1:'+scope.seed;
  const identity={canonicalId,sourceVersion,occupation,workerId,workdayKey,plot,placementContractSha256:contract,itemId:item.id,policy:role.stockPolicyRevision};
  return {identity,baker,scope,source,blueprint,plot,role,at,course,counter,station,workerId,item,cells,doors,road,accepted};
}

// Exactly this tenant's pavers. Never borrow a nearer paver from its neighbour.
export function walkPlan(world,r){
  const {role,at,accepted,road,counter,baker}=r;
  const door=accepted.mountedEntrances[0].at;
  assert.equal(accepted.mountedEntrances[0].facing,'north');
  const queue=road.map(({at:[x,y,z]})=>[[x,y+1,z]]),seen=new Set(queue.map(p=>String(p[0])));
  let link;
  for(const path of queue){
    const [x,y,z]=path.at(-1);
    if(x===door[0]&&z===door[2]-1&&Math.abs(y-door[1])<=1){link=path;break;}
    if(path.length>32)continue;
    for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]])for(const feet of [y,y+1,y-1]){
      const next=[x+dx,feet,z+dz], [a,b,c]=centre(next);
      if(seen.has(String(next))||collides(world,a,b,c)||!collides(world,a,b-.002,c)||
        !verifyPavedVillageConnections(world,[[[x,y,z],next]]).ok)continue;
      seen.add(String(next));queue.push([...path,next]);
    }
  }
  assert(link,'No paved approach for '+role.key);
  const steps=link.map(centre).map(([x,y,z])=>{
    for(let h=y+.02;h>y-.6;h-=.005)if(!collides(world,x,h,z)&&collides(world,x,h-.006,z))return [x,h,z];
    assert.fail('No ground on approach');
  });
  const inside=accepted.interiors.publicCourse;
  assert(inside.forward.ok&&inside.reverse.ok);
  if(role.paired){
    same(accepted.mountedEntrances,role.paired.entrances.map(e=>({...e,at:at(e.at)})));
    same(accepted.interiors.pairedPublicCourses.length,2);
    for(const [i,c] of accepted.interiors.pairedPublicCourses.entries()){
      same(c.course.map(({x,feet,z})=>[x+.5,feet,z+.5].map(Math.floor)),role.paired.publicCourses[i].route.map(at));
      assert(c.forward.ok&&c.reverse.ok&&traverseRetainedDescent(world,c.course).ok&&traverseRetainedDescent(world,c.course.toReversed()).ok);
    }
    same(inside,accepted.interiors.pairedPublicCourses[0]);
  }
  const course=inside.course?.map(({x,feet,z})=>centre([x,feet,z]))??[door,...customerCourse(r.source).map(at)].map(centre);
  if(!role.paired)same(course.map(p=>p.map(Math.floor)),[door,...customerCourse(r.source).map(at)]);
  if(!inside.course){
    const pass=shift=>[steps.at(-1),course[0],course[1]].every(([x,y,z])=>!collides(world,x+shift,y,z));
    const shift=Array.from({length:19},(_,i)=>(i-9)/40).sort((a,b)=>Math.abs(a)-Math.abs(b))
      .find(s=>[-.025,0,.025].every(d=>pass(s+d)));
    assert.notEqual(shift,undefined,'Door blocked');
    for(const i of [0,1])course[i][0]+=shift;
  }
  steps.at(-1)[0]+=course[0][0]-door[0]-.5;
  same(course.at(-1),centre(counter));
  return {from:link[0],stops:[...steps,...course]};
}

export async function mountShopRoles(native,sources){
  const {scope,plots,stage,members}=native;
  const world=await openStagedShopWorld(stage.staged,scope),roles=[];
  for(const [index,plot] of plots.entries()){
    const m=members[index], accepted=JSON.parse(m.nativeBytes).results[0].accepted;
    const road=openVillagePlacementStage(JSON.parse(m.pairBytes).paving,scope).stage.road;
    if(index===0 && plot.canonicalId===forestRows[0].canonicalId){
      roles.push(forgeRole(world,{plot,scope,sourceBytes:sources[index],accepted,road,contract:m.contract,allRoads:stage.road}));
      continue;
    }
    const r=await shopRole({plot,scope,sourceBytes:sources[index],accepted,road,index:plot.canonicalId===forestRows[1].canonicalId?1:index});
    const [mounted]=inspectVillageWorkplaces(world,[plot],[r.role]);
    assert(mounted,'Stock workplace refused '+r.workerId);
    same([mounted.route,mounted.publicCell],[r.course,r.counter]);
    r.path=walkPlan(world,r);
    const street=r.baker?villageBakeryStreet:reviewedGeneralStoreStreet;
    for(const streets of [road,stage.road])
      assert(street(world,scope,plot,streets.map(cell=>cell.at.join())),'Stock street refused '+r.workerId);
    if(r.baker){
      r.window=bakeryRouteWindow(plot,mounted);
      assert.notEqual(r.window.decision,'fresh-candidate-required');
      r.aside=r.at(r.role.publicCourse.at(-2));
    }else r.shift=planShiftAside(world,r.blueprint,plot,accepted.mountedEntrances[0].at);
    roles.push(r);
  }
  assert.equal(new Set(roles.flatMap(r=>r.cells.map(c=>String(c.at)))).size,roles.reduce((n,r)=>n+r.cells.length,0));
  return {world,roles};
}

export function planExterior(world,r,native,manifestSha256,prior) {
  const {scope,plot,blueprint,baker}=r,sourceVersion=plot.sourceVersion;
  const identity={scope,plot,sourceVersion,manifestSha256,pairSha256:native.pairSha256,nativeReportSha256:native.nativeSha256,
    ...(baker?{canonicalId:plot.canonicalId}:{sourcePayloadSha256:sourceVersion})};
  const aspect=596/459,rows=r.rows??blueprint.voxels.map(v=>({at:r.at([v.x,v.y,v.z])}));
  if(r.forge)return forgeScene(world,r,native,identity,prior);
  const extents=blueprint.extents;
  const span=Math.max(extents.x,extents.z);
  let plan=prior;
  if(!plan){
    const options={aspect,coverageMode:'complete-union'};
    const outside=([x,,z])=>x<plot.origin[0]||x>=plot.origin[0]+extents.x||z<plot.origin[2]||z>=plot.origin[2]+extents.z;
    let chosen=planSourceRelativeViews(world,rows,{...options,distances:[.18,.33,.44,.55].map(x=>Math.round(x*span)),band:[-5,20],seatFilter:s=>outside(s)&&s[1]>=plot.origin[1]-3});
    if(chosen.uncovered.length)chosen=planSourceRelativeViews(world,rows,{...options,distances:[4,8,12,18,26],band:[-10,22],seatFilter:outside});
    plan={schema:'mythwrought.'+(baker?'bakery':'shop')+'-warm-exterior-plan.v1',...identity,...chosen,...options};
  }
  const checked=(baker?validateBakeryWarmExteriorPlan:validateShopWarmExteriorPlan)(plan,{...identity,blueprint});
  assert.equal(plan.coverageMode,'complete-union');
  (baker?validateBakeryWarmExteriorSeats:validateShopWarmExteriorSeats)(world,checked);
  return {identity,checked};
}

export function checkWorkerDay(raw,r,placement){
  const {payload,checksum}=JSON.parse(raw);
  assert.equal(saveFingerprint(payload),checksum);
  const {id,version,placement:pin,movement}=JSON.parse(payload);
  same([version,id,pin],[1,r.workerId,sha(placement)]);
  const route=r.course;
  assert(routePosition(movement,route[0],[route.slice(1),route.slice(0,-1).reverse()]),'Workday not on authored route');
  assert(Number.isSafeInteger(movement.completedCycles));
  return movement.completedCycles;
}

export function verifyRoleVisit(r,run,placement,savedDay){
  const {scope,role,counter,station,workerId,course,at,road}=r;
  for(const [k,v] of Object.entries(r.identity))same(run[k],v,'Changed '+k);
  const served=(worker,pose)=>verifyRegisteredShopCounter({workerId,role,station,scope,counter},worker,pose);
  const walked=(walk,points)=>{
    assert(!walk.blocked);
    same(walk.completed.map(c=>c.point),points);
    for(const {point:[x,y,z],reached:p} of walk.completed)assert(p.seed===scope.seed&&p.onGround&&!p.creative&&
      Math.abs(p.feet-y)<.045&&Math.hypot(p.x-x,p.z-z)<.14,'Grounded walk required');
  };
  const w=run.customerWalk;
  same([w.from,w.fullWalk,w.completed,w.stops,w.arrived],[r.path.from,true,r.path.stops.length,r.path.stops.length,w.steps.at(-1).reached]);
  walked({completed:w.steps,blocked:w.blocked},r.path.stops);
  served(run.firstShift,r.forge?run.firstCustomer:w.arrived);
  const first=run.firstShift.completedCycles;
  assert(run.firstShift.restored===false&&first>=1&&run.trades.length===(r.forge?2:3));
  for(const t of run.trades){
    served(t.worker,t.customer);
    same([t.worker.actor.id,t.worker.completedCycles],[run.firstShift.actor.id,first]);
    assert(t.text.includes(t.actual.totalUnits+' coins — confirm to trade.') && t.text.includes(r.item.name));
  }
  if(r.forge){
    same(first,1);
    for(const step of [run.initialMovement,run.restockMovement]){
      walked(step.out,r.neutral.out);walked(step.back,r.neutral.back);
      const {p,w,available}=step.off,cycle=step===run.initialMovement?1:2;
      assert.equal(step.off.resident,true);
      same([available,w.completedCycles,w.actor.id],[false,cycle,run.firstShift.actor.id]);
      verifyRegisteredShopCounter({...r,counter:r.neutral.point.map((x,i)=>i===1?x:Math.floor(x))},w,p);
      assert(Math.hypot(p.x-r.neutral.point[0],p.z-r.neutral.point[2])<.14);
    }
    assert(run.trades.length===2);
    checkForgeTrace(r,run);
  }else if(r.baker)verifyBakerCounterVisit(run,{scope,row:role,course,counter,at,road});
  else{
    const {out,back,off,relocation}=run.restockMovement;
    assert(r.shift.ranked.some(steps=>JSON.stringify(steps)===JSON.stringify(out.completed.map(c=>c.point.map(Math.floor)))));
    const path=out.completed.map(c=>c.point.map(Math.floor));
    assert.equal(path.length,2);
    walked(out,path.map(centre));
    if(relocation){
      assert(r.shift.alternate && String(path)===String(r.shift.aside));
      walked(relocation,r.shift.alternate.aside.map(centre));
    }
    const away=(relocation??out).completed.at(-1).reached;
    same([off.w.id,off.w.actor.grounded,off.w.actor.id,off.w.completedCycles,off.available],
      [workerId,true,run.firstShift.actor.id,first+1,false]);
    assert(off.p.onGround&&!off.p.creative&&off.p.seed===scope.seed&&Math.hypot(off.p.x-away.x,off.p.z-away.z)<.14&&Math.abs(off.p.feet-away.feet)<.025);
    walked(back,[centre(path[0]),centre(counter)]);
  }
  served(run.refill.worker,run.refill.customer);
  same([run.refill.worker.completedCycles,run.refill.worker.actor.id],[first+1,run.firstShift.actor.id]);
  const saved=checkWorkerDay(savedDay,r,placement);
  // Another worker may keep moving while the customer is away. Credit only actual deliveries.
  assert(saved===run.savedCycles&&saved>=first+1 && run.refill.unchanged===true);
  served(run.cold.worker,run.cold.customer);
  assert(run.cold.worker.restored===true&&run.cold.worker.completedCycles>=saved);
  assert.equal(run.cold.health,100);
  assert.equal(run.health,100);
}

export function checkForgeTrace(r,run){
  const {rest,travel}=r.role.intents, traces=run.warmTrace;
  const actorId=run.firstShift.actor.id;
  let t=-1,cursor=0;
  const expected=[[rest[0],1,r.station],[travel[1],1],[rest[1],1,r.course[0]],[travel[0],2],[rest[0],2,r.station]];
  for(const row of traces){
    same([row.workerId,row.actorId],[r.workerId,actorId]);
    assert(Number.isFinite(row.ms)&&row.ms>t);t=row.ms;
    if(cursor===expected.length||!row.grounded)continue;
    const [intent,cycle,point]=expected[cursor];
    if(row.intent===intent&&row.cycle===cycle&&(!point||Math.hypot(...point.map((n,i)=>n-row.position[i]))<=.18))cursor++;
  }
  assert.equal(cursor,expected.length,'Incomplete actual smith return, sorting or anvil duty');
}

export function bankPins(banks){
  const base=JSON.parse(banks.base[0]);
  base.edits.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3]);
  const journal=JSON.parse(banks.base[1]);
  same([journal.version,journal.seed,journal.raw,journal.checksum],[1,base.seed,banks.base[0],saveFingerprint(banks.base[0])]);
  // Match both stock site verifiers. Settings Save may reorder edits and rotate the base backup.
  // Compare the complete primary and require its exact integrity journal, plus every other bank.
  return Object.fromEntries(Object.entries(banks).map(([k,v])=>[k,sha(k==='base'?base:v)]));
}
export function expectedOwners({stage,expected,plots},roles){
  return {receipt:{placementSha256:expected[0],pavedStageSha256:expected[1],plots},
    banks:bankPins(stage.staged),road:stage.road.map(()=>71),fixtures:roles.map(r=>r.cells),
    doors:roles.map(r=>r.doors.map(d=>({...d,open:true})))};
}
