import {physicalBodyRegions} from '../../src/world-height.mjs';
import {getSpecies} from '../../src/mobs/species.mjs';

// A conservative reason to decline a visit, never evidence of a hit or a safe route.
// live-game checks for active hostiles within eight blocks. A stationary attacker
// can also land a blow within its own melee reach during windup.
export function approachRisk(roster,stops){
  for(const {id,species,state,position} of roster){
    const type=getSpecies(species);
    if(type?.classification!=='hostile'||!['active','idle'].includes(state))continue;
    for(const point of stops){
      const distance=Math.hypot(...position.map((v,i)=>v-point[i]));
      if(state==='active'?distance<8:distance<=type.combat.reach)
        return {reason:'hostile-near-route',id,species,state,position,point,distance};
    }
  }
}

// Consider only paths already cleared by rankShiftSeats on this exact mounted
// workplace. Keep every previously body-protected worker owner. No rerouting
// after the monitored departure, even if a new hostile arrives.
export function selectRetreat(plan,roster){
  const center=([x,y,z])=>[x+.5,y,z+.5];
  const start=center(plan.counter);
  const risk=approachRisk(roster,[start,...plan.aside.map(center)]);
  if(!risk)return {plan};
  for(const aside of plan.ranked){
    const stops=aside.map(center);
    if(approachRisk(roster,[start,...stops]))continue;
    const [x,feet,z]=stops[1],body=physicalBodyRegions({x,feet,z}).map(r=>r.key);
    if(!plan.protectedKeys.every(k=>body.includes(k)))continue;
    const protectedKeys=plan.owners.map(o=>o.key).filter(k=>body.includes(k));
    return {avoided:risk,plan:{...plan,aside,point:stops[1],protectedKeys,alternate:undefined}};
  }
  return {risk};
}

// One private Playwright handle per real game document. No game hooks or writes.
// Sample through approach, commerce and Save, including gaps between workday waits.
export function trackShopPlayer(){
  const game=window.__mythwroughtTest,status=document.getElementById('status');
  let prior,loss,respawn;
  // A cold bakery can observe the lease before the first mob session. Preserve
  // the distinction between that initial null and any later gap or injury,
  // including animation frames between Playwright reads. Other guards keep
  // the existing read() result and thresholds.
  let coldHealth='pending';
  let healthReadiness='pending', measured, firstHealth, readinessFault;
  const observed=()=>({now:performance.now(),pose:game.m5ObservedPose(),
    frame:Number(document.getElementById('scene').dataset.renderedFrames)});
  function messages(records){
    for(const record of records)for(const node of record.addedNodes){
      const message=node.textContent;
      if(/^CREATURE ENCOUNTER [·—–-] returned safely to (?:spawn|the lightning rod)$/.test(message)||
        message==='Returned to a safe surface near spawn (prototype void recovery)'&&!respawn)
        respawn={...observed(),message};
    }
  }
  // The creature message can replace the generic recovery text in the same tick.
  const observer=new MutationObserver(messages);
  observer.observe(status,{childList:true});
  function read(){
    messages(observer.takeRecords());
    const mob=game.mobStatus(), {health,elapsed}=mob??{};
    if(mob!==null&&mob!==undefined){
      const authority=mob.healthAuthority;
      if(!Number.isFinite(health)||health<0||health>100||!Number.isFinite(elapsed)||elapsed<0||authority!=='canonical'){
        readinessFault??='invalid-authoritative-health';healthReadiness='invalid';
      }else{
        firstHealth??=health;measured={health,elapsed,authority};
        if(!readinessFault)healthReadiness='ready';
      }
    }else if(healthReadiness!=='pending'){
      readinessFault??='authoritative-health-lost';healthReadiness='invalid';
    }
    if(coldHealth!=='invalid' && (mob!==null || coldHealth!=='pending'))
      coldHealth=health===100?'ready':'invalid';
    if(Number.isFinite(health)){
      if(health<prior||health<50)
        loss??={...observed(),prior,health,reason:health<prior?'player-health-loss':'player-low-health'};
      prior=health;
    }
    const incident=respawn?{reason:'player-respawn',respawn,loss}:loss;
    return {health,elapsed,...(incident&&{incident})};
  }
  function tick(){read();requestAnimationFrame(tick);}
  tick();
  return {read,coldHealth:()=>coldHealth,readiness:()=>{const current=read();return {state:healthReadiness,measured,firstHealth,readinessFault,incident:current.incident,customer:game.m5ObservedPose(),lease:game.ordinarySettlementStatus().saveLease};}};
}
