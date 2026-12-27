// Developer browser observations only. No worker input, game clock, save or commerce commands.
import {isDeepStrictEqual as same} from 'node:util';
import {setTimeout as sleep} from 'node:timers/promises';
import {collides,chunkWindow} from '../../src/voxel.mjs';
import {tradePlacementTransform} from '../../src/civilization/trade-materializer.mjs';
import {inspectVillageWorkplaces} from '../../src/civilization/desert-village-workplaces.mjs';
import {readPreparedGeneralStore} from '../../src/civilization/original-general-store.mjs';
import {ELDERWOOD_WORKERS} from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import {sectionChunkRadius,sectionWindow} from '../../src/depth.mjs';
import {physicalBodyRegions,physicalRegionAt,runtimeMeshKey,runtimeSectionForY} from '../../src/world-height.mjs';
import {planHeightStream} from '../../src/world-height-stream.mjs';

// Include the swept body and support probe, not just the owner's feet at each waypoint.
export function routeOwners(course,appearance) {
  const {radius,height}=ELDERWOOD_WORKERS.find(w=>w.id===appearance).species.body;
  const cells=new Map();
  for (const [i,p] of course.entries()) {
    const q=course[i-1]??p;
    const low=[radius+.12,.035,radius+.12].map((d,j)=>Math.floor(Math.min(p[j],q[j])-d));
    const high=[radius+.12,height,radius+.12].map((d,j)=>Math.floor(Math.max(p[j],q[j])+d));
    for(let x=low[0];x<=high[0];x++)for(let z=low[2];z<=high[2];z++)for(let y=low[1];y<=high[1];y++){
      const {key}=physicalRegionAt(x,y,z);
      if(!cells.has(key))cells.set(key,[x,y,z]);
    }
  }
  return [...cells].map(([key,cell])=>({key,cell}));
}

export function selected(world,point,owners) {
  return !firstUnprotected(world,point,owners);
}
function firstUnprotected(world,[x,feet,z],owners) {
  const sections=sectionWindow(feet,false), turns=[];
  const legacy=sections.flatMap(section=>chunkWindow(x,z,sectionChunkRadius(section,sections[0])).map(c=>({...c,section})));
  const plan=planHeightStream(world,{x,feet,z,onGround:true},legacy,turns);
  const keys=new Set(plan.map(c=>runtimeMeshKey(c.cx,c.cz,c.section)));
  // The stock turn exchange can never evict a padded box containing the eye.
  // Leave room for the stock grounded arrival tolerance in all three axes.
  return owners.find(({key,cell})=>{
    if(!keys.has(key))return true;
    const swap=turns.find(t=>t.key===key);
    if(outsideGroundWindow([x,feet,z],cell))return true;
    return swap&&![x,feet+1.55,z].every((n,i)=>n>=swap.padded[i]+.14&&n<=swap.padded[i+3]-.14);
  });
}



const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const distance=(p,q)=>Math.hypot(...p.map((n,i)=>n-q[i]));

// This necessary guard does not depend on future terrain meshes or view direction.
function outsideGroundWindow([x,feet,z],[u,y,v]){
  return runtimeSectionForY(y)===0&&runtimeSectionForY(feet)===0&&
    (Math.abs(Math.floor(u/16)-Math.floor(x/16))>1||Math.abs(Math.floor(v/16)-Math.floor(z/16))>1);
}

function groundObstacle(world,r){
  if(collides(world,...r))return 'blocked';
  if(!collides(world,r[0],r[1]-.002,r[2]))return 'ungrounded';
}

function walkChoices(course,counter,role,door,obstacle){
  const owners=routeOwners(course,role.appearance);
  const [x,y,z]=counter;
  const choices=[],rejected={},checked=new Map();
  const reject=reason=>{rejected[reason]=(rejected[reason]??0)+1;};
  function obstruction(r){
    const key=r.join();
    if(!checked.has(key)){
      checked.set(key,obstacle(r,owners)??(course.some(c=>distance(c,r)<=.7)?'worker-path':null));
    }
    return checked.get(key);
  }
  function segment(p,q){
    for(let i=0;i<=8;i++){
      const why=obstruction(p.map((v,j)=>v+(q[j]-v)*i/8));
      if(why)return why;
    }
  }
  // Keep the original six endpoints. Approach a corner from either free side.
  for(const pair of [[[-1,0],[-2,0]],[[1,0],[2,0]],[[0,-1],[-1,-1]],[[0,1],[-1,1]],
      [[0,-1],[1,-1]],[[0,1],[1,1]],[[-1,0],[-1,1]],[[1,0],[1,1]],[[-1,0],[-1,-1]],[[1,0],[1,-1]]]){
    const aside=pair.map(([a,b])=>[x+a,y,z+b]);
    if(aside.some(c=>same(c,door))){reject('door');continue;}
    const path=[counter,...aside].map(([u,h,v])=>[u+.5,h,v+.5]);
    const why=segment(path[0],path[1])||segment(path[1],path[2]);
    if(why){reject(why);continue;}
    const [u,feet,v]=path[2], body=physicalBodyRegions({x:u,feet,z:v}).map(r=>r.key);
    choices.push({aside,point:path[2],protectedKeys:owners.map(o=>o.key).filter(k=>body.includes(k))});
  }
  choices.sort((a,b)=>b.protectedKeys.length-a.protectedKeys.length);
  return {owners,choices,rejected};
}

// Negative screen only. An empty result still needs the real paved-world check.
// Before mounting, never use the terrain under a future floor as that floor.
function screenPaths(role,course,counter,door,world){
  const {owners,choices,rejected}=walkChoices(course,counter,role,door,(r,owners)=>{
    const gap=owners.find(o=>outsideGroundWindow(r,o.cell));
    return gap?'unprotected:'+gap.key:world&&groundObstacle(world,r);
  });
  if(!choices.length)return {job:role.key+':'+role.occupation,counter,owners:owners.map(o=>o.key),rejected};
}

export function shopLotScreen(blueprint,contract){
  const role=readPreparedGeneralStore(blueprint,contract.sourceVersion)?.role;
  if(!role||role.canonicalId!==contract.canonicalId||role.publicShift!==0||!role.stockPolicyRevision)
    throw Error('unverified-shop-route');
  // A fitted doorway may move three points laterally. The mounted workplace
  // supplies those actual coordinates. Never predict them from a source cell.
  const adjustable=role.routeOffset||role.paired?.doors.some(d=>role.route.some(c=>same(c,d.at)));
  return plan=>{
    if(adjustable||plan.turns!==role.turns)return;
    const at=tradePlacementTransform(role,plan);
    const course=role.route.map(c=>{const [x,y,z]=at(c);return [x+.5,y,z+.5];});
    return screenPaths(role,course,at(role.publicCell),plan.entrances?.[0]?.at);
  };
}

// Reuse the authenticated source screen at the stock hill nomination pose.
// This only excludes a residency-impossible pose; mounted floor, actual road,
// paid service and continuous stock workday observation remain mandatory.
export function shopHillPoseScreen(contract,shopScreen){
  if(!shopScreen)return;
  const [width,,depth]=contract.dimensions;
  return pose=>{
    const at=tradePlacementTransform({extents:{x:width,z:depth}},pose);
    return shopScreen({...pose,entrances:contract.entrances.map(e=>({...e,at:at(e.at)}))});
  };
}

export function checkMountedShopSeats(world,{route,publicCell},role,door){
  // Only the interior is fixed at this step. Any walk that could reach the
  // future road must wait for the mandatory reopened, paved-world check.
  const [x,,z]=role.publicCell;
  if(x<2||z<2||x+2>=role.extents.x||z+2>=role.extents.z)return;
  if(typeof world?.get!=='function')throw Error('unmounted-shop');
  const refusal=screenPaths(role,route,publicCell,door,world);
  if(refusal)throw Error('no-grounded-resident-aside '+JSON.stringify(refusal));
}

// Keep the two original stock steps each way. Reject a candidate before a paid action.
export function planShiftAside(world,blueprint,plot,door) {
  const role=readPreparedGeneralStore(blueprint,plot.sourceVersion)?.role;
  const [mounted]=role?inspectVillageWorkplaces(world,[plot],[role]):[];
  if(!mounted?.publicCell||role.publicShift!==0||!role.stockPolicyRevision)throw Error('unverified-shop-route');
  return rankShiftSeats(world,mounted,role,door);
}

// Planning only. Both native and installed callers obtain the fitted route from
// the same verified workplace above. Count a seat only if the entire walk fits.
export function rankShiftSeats(world,{route:course,publicCell:counter},role,door) {
  const {owners,choices,rejected}=walkChoices(course,counter,role,door,(r,owners)=>{
    const gap=firstUnprotected(world,r,owners);
    return gap?'unprotected:'+gap.key:groundObstacle(world,r);
  });
  const job=role.key+':'+role.occupation;
  if(!choices.length){
    const diagnostic={job,counter,owners:owners.map(o=>o.key),rejected};
    throw Object.assign(Error('no-grounded-resident-aside '+JSON.stringify(diagnostic)),{diagnostic});
  }
  const [best]=choices;
  return {job,intents:role.intents,appearance:role.appearance,
    course,owners,counter,...best,ranked:choices.map(c=>c.aside),rejected,
    alternate:choices.find(c=>same(c.aside[0],best.aside[0])&&!same(c.point,best.point)&&
      c.protectedKeys.some(k=>!best.protectedKeys.includes(k)))};
}

// Closest point on the actual ordered route, in waypoint units. Ignore repeated jitter.
function progress(route,position) {
  let best=Infinity,at=0;
  for(let i=1;i<route.length;i++){
    const p=route[i-1],d=route[i].map((x,j)=>x-p[j]);
    const t=Math.min(1,Math.max(0,d.reduce((n,x,j)=>n+x*(position[j]-p[j]),0)/d.reduce((n,x)=>n+x*x,0)));
    const delta=distance(position,p.map((x,j)=>x+t*d[j]));
    if(delta<best){best=delta;at=i-1+t;}
  }
  return {at,error:best};
}

// Installed by Playwright before releasing the counter. No game hooks are replaced.
// Drain every animation-frame observation, including those during a stock walk.
export function watchFrames({site,job,owners,cold,player}) {
  const t=window.__mythwroughtTest, scene=document.getElementById('scene');
  const keys=owners.map(o=>o.key), cells=owners.map(o=>o.cell);
  const queue=[];
  let failure,task,lastCheck=-Infinity,health,intent,priorWriter;
  const sample=()=>{
    const now=performance.now(),s=t.snapshot(),a=t.ordinaryVillageAcceptance(site);
    const w=t.ordinaryVillageWorkday(job,site),status=t.ordinarySettlementStatus();
    const writer=cold?scene.dataset.mobWriter:undefined,profile=cold?t.fourBiomeProfile():null;
    // This stock status call includes synchronous gl.getError(). Never issue it every frame.
    if(now-lastCheck>=5000||intent!==w?.intent||writer!==priorWriter){
      priorWriter=writer;
      intent=w?.intent;
      const m=t.mobAcceptanceSnapshot();
      health={health:m.health,elapsed:m.elapsed,glError:m.glError,lost:m.contextLost};
      lastCheck=now;
    }
    return {now,frame:Number(scene.dataset.renderedFrames),...health,...player?.read(),
      p:t.m5ObservedPose(),w,site:a.site,
      registered:a.citizens.includes(site+':'+job),available:a.tradeAvailable,
      ...(cold&&{writer,citizens:a.citizens,pack5Ready:status.pack5Ready,
        world:{seed:profile?.seed,generator:profile?.generator}}),
      lease:status.saveLease,graphics:s.graphics,faults:t.gpuUploadFaults(),
      live:t.frontierFormationResidency(cells),chunks:keys.filter(k=>s.chunks.includes(k)),
      pending:keys.filter(k=>s.pending.includes(k))};
  };
  function tick(){
    try{
      if(queue.length>=512)throw Error('observation-overflow');
      queue.push(sample());
      task=requestAnimationFrame(tick);
    }catch(e){failure=String(e);}
  }
  tick();
  return {stop(){cancelAnimationFrame(task);},drain(){
    if(failure)throw Error(failure);
    return [...queue.splice(0),sample()];
  }};
}

// Only a cold writer still opening its roster can explain an absent registration.
// As soon as it publishes a roster, identity, revisions and saved cycle must match.
export const coldLimit=30000;
function coldStart(scope,id,cycles) {
  let active=false,first,previous,actorId;
  return (s,ms)=>{
    const {site,w,p,writer,world,citizens}=s;
    if(s.incident)return s.incident.reason;
    if(s.lease!==true||world?.seed!==scope.seed||world.generator!==scope.generator||
       p?.seed!==scope.seed||p.creative!==false)return 'owner-or-lease-changed';
    if(s.glError!==0||s.lost!==false||s.graphics?.lost!==false||s.graphics.shaderReady!==true||
       s.faults?.length!==0||s.health!==undefined&&!(s.health>0))return 'health-or-graphics';
    if(!Number.isSafeInteger(s.frame)||s.frame<1||!Number.isFinite(ms)||ms<0||
       previous&&(s.frame<previous.frame||ms<previous.ms))return 'clock-or-document-changed';
    first??=s.frame;
    previous={frame:s.frame,ms};
    if(writer==='pending'&&!active&&site===null&&w===null&&s.registered===false&&same(citizens,[]))
      return 'registering';
    if(writer!=='active'||s.pack5Ready!==true||site?.site!==scope.site||site.seed!==scope.seed||
       site.generator!==scope.generator||s.registered!==true||!Array.isArray(citizens)||!citizens.includes(id)||
       w?.id!==id||w.registrationRevision!==1||w.placementRevision!==1)return 'owner-or-lease-changed';
    active=true;
    if(w.restored!==true||w.completedCycles!==cycles)return 'cold-workday-changed';
    if(!(s.health>0)||!Number.isFinite(s.elapsed))return 'health-or-graphics';
    if(w.actor){
      actorId??=w.actor.id;
      if(!actorId||actorId!==w.actor.id)return 'worker-replaced';
    }
    if(s.frame===first||p.onGround!==true||w.actor?.grounded!==true||w.distant||w.actor.state==='dormant')
      return 'grounding';
  };
}

export function workdayMonitor(scope,plan,before,cycles) {
  const {course,job,counter,intents,owners}=plan,id=scope.site+':'+job;
  const serving=cycles!==undefined, prior=before?.completedCycles;
  const service=[counter[0]+.5,counter[1],counter[2]+.5];
  if(serving&&(!Number.isSafeInteger(cycles)||cycles<1))throw Error('invalid-counter-cycle');
  if(!point(plan.point)||course.length<2||!course.every(point)||
     !same(owners,routeOwners(course,plan.appearance))||
     !serving&&(before?.id!==id||!before.actor?.id||before.registrationRevision!==1||before.placementRevision!==1||
     before.intent!==intents.rest[0]||before.actor.grounded!==true||!point(before.actor.position)||
     distance(before.actor.position,course.at(-1))>.18||!Number.isSafeInteger(prior)||prior<1))
    throw Error('invalid-preceding-workday');
  let actorId=before?.actor?.id,last,armed=false,frameAt=0,progressAt=0,simAt=0,high=-1;
  let returned=false,rested=false,started=false;
  return (s,ms,seat=serving?service:plan.point)=>{
    const {p,w,live}=s,actor=w?.actor;
    const missing=owners.filter((o,i)=>!live?.[i]?.resident||!s.chunks?.includes(o.key)).map(o=>o.key);
    const result={ms,missing,...s};
    const stop=reason=>({...result,reason});
    if(s.incident)return stop(s.incident.reason);
    if(last&&s.health<last.health)return stop('player-health-loss');
    if(s.health>0&&s.health<50)return stop('player-low-health');
    if(s.site?.site!==scope.site||s.site.seed!==scope.seed||s.site.generator!==scope.generator||
       p?.seed!==scope.seed||s.lease!==true||!s.registered||w?.id!==id||w.registrationRevision!==1||
       w.placementRevision!==1)return stop('owner-or-lease-changed');
    if(!(s.health>0)||s.glError!==0||s.lost!==false||s.graphics?.lost!==false||
       s.graphics.shaderReady!==true||s.faults?.length!==0)return stop('health-or-graphics');
    // A null seat denotes the actual walk. It can never close a stage.
    if(serving&&!armed&&ms<16000&&p.creative===false&&!p.onGround)return {...result,phase:'landing'};
    if(p.creative!==false||seat&&(p.onGround!==true||!(Math.hypot(p.x-seat[0],p.z-seat[2])<.14)||
       !(Math.abs(p.feet-seat[1])<(serving ? .025 : .045))))return stop('observer-left-seat');
    if(!serving&&seat&&(Math.floor(p.x)===counter[0]||s.available!==false))return stop('counter-still-active');
    if(!Array.isArray(live)||live.length!==owners.length||!Array.isArray(s.pending)||!Array.isArray(s.chunks)||
       owners.some(({key,cell},i)=>live[i]?.key!==key||!same(live[i].cell,cell)||typeof live[i].resident!=='boolean'||
       live[i].resident!==s.chunks.includes(key)))return stop('unverified-route-owners');
    if(!Number.isSafeInteger(s.frame)||s.frame<1||!Number.isFinite(s.elapsed)||last&&(s.frame<last.frame||s.elapsed<last.elapsed))
      return stop('clock-or-document-changed');
    if(!last||last.frame!==s.frame)frameAt=ms;
    if(ms-frameAt>=10000)return stop('frames-stopped');
    if(!Number.isSafeInteger(w.completedCycles)||w.completedCycles<Math.max(prior??0,last?.w.completedCycles??0)||
       !serving&&w.completedCycles>prior+1)return stop('invalid-cycle');
    if(missing.length||s.pending.length){
      if((serving?armed:started)||!serving&&(w.distant||w.intent!==intents.rest[0]||w.completedCycles!==prior||!actor||
         actor.id!==actorId||!actor.grounded||!point(actor.position)||distance(actor.position,course.at(-1))>.18))
        return stop('route-residency-lost');
      if(ms>=16000)return stop('route-never-resident');
      armed=false;last=s;
      return {...result,phase:'loading'};
    }
    if(serving&&!armed&&ms<16000&&(!actor||actor.state==='dormant'||w.distant)){
      last=s;return {...result,phase:'activating'};
    }
    if(!actor||!point(actor.position)||w.distant||!['active','idle'].includes(actor.state))return stop('inactive-worker');
    actorId??=actor.id;
    if(!actorId||actor.id!==actorId)return stop('worker-replaced');
    const rest=intents.rest.indexOf(w.intent),travel=intents.travel.indexOf(w.intent);
    if(rest<0&&travel<0)return stop('unexpected-intent');
    const target=course.at(rest===0?-1:0),pos=progress(course,actor.position);
    result.route=pos;
    if(pos.error>.35||rest>=0&&(!actor.grounded||distance(actor.position,target)>.18))return stop('worker-off-route');
    if(!serving){
      if(!armed&&rest!==0)return stop('unwitnessed-departure');
      if(rest!==0)started=true;
      if(travel===1)returned=true;
      if(rest===1&&returned)rested=true;
      if(travel===0&&rested&&w.completedCycles===prior)return stop('cycle-not-committed');
      if(w.completedCycles>prior&&(!rested||travel!==0))return stop('unobserved-cycle');
    }
    const forward=travel===1?course.length-1-pos.at:pos.at;
    if(!armed||w.intent!==last.w.intent||travel>=0&&forward>high+.12){
      high=forward;progressAt=ms;simAt=s.elapsed;
    }
    armed=true;last=s;
    result.stillMs=ms-progressAt;
    const complete=serving?rest===0&&w.completedCycles>=cycles&&s.available===true&&Math.abs(actor.position[1]-target[1])<=.025:w.completedCycles===prior+1;
    if(complete&&seat&&actor.grounded===true)return {...result,phase:'observed'};
    if(rest>=0&&s.elapsed-simAt>8)return stop('rest-overrun');
    if(travel>=0&&ms-progressAt>=12000&&s.elapsed-simAt>=2)return stop('travel-stalled');
    if(ms-progressAt>=20000&&s.elapsed===simAt)return stop('simulation-not-advancing');
    return {...result,phase:rest>=0?'rest':'travel'};
  };
}

// At most one extra two-stop walk via the same first tile. Never move to
// explain away a stall, lost ownership mid-shift, pending mesh, or bad write.
export function relocation(plan,status) {
  const other=plan.alternate;
  if(!other||status.phase!=='loading'||status.reason||!status.missing.length||
      same(other.point,plan.point)||!same(other.aside[0],plan.aside[0])||
      status.pending.length||status.ms<2000||status.ms>=16000||
      !status.missing.every(k=>other.protectedKeys.includes(k))||
      !status.missing.some(k=>!plan.protectedKeys.includes(k)))return;
  return other;
}

export async function observeWorkday(page,{scope,plan,player,before,cycles,cold=false,coldUntil=Infinity,move,deadline=Infinity,log=console.log}) {
  const serving=cycles!==undefined, check=workdayMonitor(scope,plan,before,cycles);
  if(cold&&(!serving||before||move))throw Error('invalid-cold-stage');
  const startup=cold&&coldStart(scope,scope.site+':'+plan.job,cycles);
  let waiting=cold,armedAt=0;
  const start=performance.now(),budget=Math.min(serving?240000:120000,deadline-Date.now());
  let next=0,last,previous,stream,began,seat=plan.point,relocated=false,motion,walkError;
  const elapsed=()=>Math.round(performance.now()-start);
  // Use the remainder of the launcher's lease wait, never another 30 seconds.
  const readyBudget=Math.min(coldLimit,coldUntil-start);
  const remaining=()=>Math.min(budget,waiting?readyBudget:Infinity)-elapsed();
  const bounded=async task=>{
    let timer;
    try{return await Promise.race([task,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error(waiting&&elapsed()>=readyBudget?'cold-start-timeout':'read-timeout')),
        Math.min(5000,remaining()));
    })]);}finally{clearTimeout(timer);}
  };
  function walk(target,kind){
    seat=target.point;
    motion=move(kind,target.aside).then(()=>{motion=null;},error=>{walkError=error;});
  }
  try{
    if(!(budget>0))throw Error('stage-deadline');
    if(waiting&&!(readyBudget>0))throw Error('cold-start-timeout');
    stream=await bounded(page.evaluateHandle(watchFrames,{job:plan.job,site:scope.site,owners:plan.owners,cold,player}));
    let depart=!serving,arrived=false;
    while(remaining()>0){
      const walking=Boolean(motion), rows=await bounded(stream.evaluate(h=>h.drain()));
      if(remaining()<=0)break;
      for(const [i,s] of rows.entries()){
        began??=s.now;
        const at=serving?undefined:depart||walking||(!arrived&&i<rows.length-1)?null:seat;
        const ms=Math.round(s.now-began);
        const stateAtStart=startup&&startup(s,ms);
        if(waiting&&(ms>=readyBudget||elapsed()>=readyBudget))throw Error('cold-start-timeout');
        if(stateAtStart&&!['registering','grounding'].includes(stateAtStart)){
          last={...s,ms,reason:stateAtStart};throw Error(stateAtStart);
        }
        if(waiting&&stateAtStart){
          last={...s,ms,phase:stateAtStart,missing:plan.owners.map(o=>o.key).filter(k=>!s.chunks.includes(k))};
        }else{
          // Feed the releasing sample to the unchanged strict monitor. Never re-arm.
          if(waiting){waiting=false;armedAt=ms;next=0;}
          last=check(s,ms-armedAt,at);
        }
        if(last.reason)throw Error(last.reason);
        const state=last.phase+' '+last.w?.intent;
        if(last.ms>=next||state!==previous){log(last);next=last.ms+5000;previous=state;}
      }
      if(walkError)throw walkError;
      if(last.phase==='observed'){
        const {p,w,available}=last;
        return serving?{p,w}:{p,w,available};
      }
      if(depart&&last.phase==='rest'){
        if(last.available!==true||!last.p.onGround||Math.floor(last.p.x)!==plan.counter[0]||
           Math.floor(last.p.z)!==plan.counter[2])throw Error('unverified-paid-departure');
        depart=false;walk(plan,'walk');
      }else if(!serving&&!depart&&!walking){
        arrived=true;
        const other=!relocated&&relocation(plan,last);
        if(other){arrived=false;relocated=true;log({relocation:other,fault:last});walk(other,'relocation');}
      }
      await sleep(Math.min(250,remaining()));
    }
    throw Error(waiting&&elapsed()>=readyBudget?'cold-start-timeout':'stage-deadline');
  }catch(error){
    const diagnostic={reason:error.message,elapsedMs:elapsed(),site:scope.site,job:plan.job,relocated,last};
    log(diagnostic);
    throw Object.assign(Error('workday '+error.message),{diagnostic});
  }finally{
    if(stream)await bounded(stream.evaluate(h=>h.stop()).then(()=>stream.dispose())).catch(()=>{});
  }
}
