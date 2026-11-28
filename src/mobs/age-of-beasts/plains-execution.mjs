// AB4 isolated execution of a single candidate using the ORIGINAL moveBody.
// Not a new population manager. Only owner-provided target damage commit;
// no world edits or production admission. Special abilities not yet executed.
import {swoopGoal,leapGoal,climbDirection,wallDeparture} from './physical-maneuvers.mjs';
import {territoryDecision,observeDirePack,snowRollSurface} from './advanced-tactics.mjs';
import {moveBody} from '../movement.mjs';
import {nextPlainsIntent} from './plains-intents.mjs';
import {nextDesertIntent} from './desert-intents.mjs';
import {nextSnowIntent} from './snow-intents.mjs';
import {nextForestIntent} from './forest-intents.mjs';
import {nextAlpineIntent,nextCaveIntent} from './alpine-cave-intents.mjs';
import {matchesRequiredTime} from './roster-contract.mjs';
import {observeWildlife,settleWildlife,shallowWade} from './wildlife-activities.mjs';
import {beastProjectilePolicy,proposeBeastProjectile} from './ranged-abilities.mjs';
import {multiHitProfile} from './multi-hit.mjs';
import {observeExpansionSocial} from './social-behavior.mjs';
import {hearExpansionDisturbance} from './sound-perception.mjs';
import {expansionSupport} from './environment-support.mjs';
import {planBodyVolume} from './body-contract.mjs';
const dt=1/30;
const attackActions=new Set(['claw','ambush','heavy-melee','lunge','restrain','defend','melee','pincer','tail-strike','branch-strike','root-strike','drop-attack','combo-strike']);
const point=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<2**26);
function createActor(candidate,position,query,biome){
 if(candidate?.requirement?.biome!==biome)throw TypeError('Wrong candidate biome');
 if(!candidate?.record||!point(position)||query.volume(position,candidate.record.body)!=='clear')throw TypeError('Invalid actor spawn');
 if(biome==='cave'){
  const {record:r,capability:c}=candidate,env=query.environment(position);
  if(env?.biome!=='cave'||env.hazard!==false||position[1]<c.depth[0]||position[1]>c.depth[1]||!c.spawnSupport.some(k=>expansionSupport(query,position,r.body,k)))throw TypeError('Invalid cave habitat');
 }
 return {candidate,species:candidate.record,position:[...position],home:Object.freeze([...position]),returningHome:false,rollTicks:0,rollCooldown:0,velocity:[0,0,0],yaw:0,grounded:false,cooldown:0,windup:0,windupTarget:null,dropState:null,dropTarget:null,combo:null,visual:'idle',state:'idle',action:'idle'};
}
function stepActor(actor,query,{target,threat,goal,facts={},commitDamage,readDisturbances,readPeers,ownerView,navigator,launchProjectile,flowerCell,commitPollination,controllerTick}={},biome,decide){
 if(actor?.candidate?.requirement?.biome!==biome)return false;
 const r=actor.species,rev=query.revision();
 if(!Number.isSafeInteger(rev)||query.volume(actor.position,r.body)!=='clear')return false;
 const start={...actor,position:[...actor.position],velocity:[...actor.velocity]};
 const distance=p=>point(p)?Math.hypot(...p.map((n,i)=>n-actor.position[i])):1e6;
 const sight=p=>point(p)&&distance(p)<=r.perception.sight&&query.lineOfSight([actor.position[0],actor.position[1]+r.body.height*.6,actor.position[2]],p)===true;
 const env=query.environment(actor.position);
 const visible=sight(target?.position),threatVisible=sight(threat?.position);
 const grounded=expansionSupport(query,actor.position,r.body,'ground');
 const attackTarget=['bison','dunewalker','woolly-mammoth','griffin','geodeback'].includes(r.id)?threat:target;
 const heard=hearExpansionDisturbance(query,actor,readDisturbances,rev);
 const reattachWall=r.id==='ceiling-lurker'&&actor.dropState==='recovering'&&expansionSupport(query,actor.position,r.body,'climb-surface')?
  [[1,0],[-1,0],[0,1],[0,-1]].find(([x,z])=>query.volume([actor.position[0]+x*.18,actor.position[1],actor.position[2]+z*.18],r.body)==='solid'):null;
 const social=typeof readPeers==='function'?observeExpansionSocial(actor,query,ownerView,readPeers,rev):null;
 const landingBird=['golden-eagle','meadowlark','ptarmigan'].includes(r.id)||r.id==='griffin'&&['bird-flight','bird-rest'].includes(facts.birdActivity);
 const landingGoal=landingBird&&point(goal)&&expansionSupport(query,goal,r.body,'ground')&&query.revision()===rev?goal:null;
 const perchReady=Boolean(landingGoal&&grounded&&distance(landingGoal)<=.18);
 const glideThreshold=facts.alpineFlight===true?.025:.25;
 const glideReady=r.id==='skyray'&&point(goal)&&goal[1]<actor.position[1]-glideThreshold&&Math.hypot(goal[0]-actor.position[0],goal[2]-actor.position[2])>glideThreshold&&expansionSupport(query,actor.position,r.body,'air');
 const obs={...facts,perchReady,landingSite:landingBird?Boolean(landingGoal):facts.landingSite,glideReady,...(social?{herdSeparated:social.herdSeparated}:{}),heard,reattachWall:Boolean(reattachWall),
  climbContact:r.id==='cliff-reaver'&&expansionSupport(query,actor.position,r.body,'climb-surface'),
  climbGoal:point(goal)&&goal[1]>actor.position[1]+.1,
  dropState:actor.dropState,dropTargetMatches:actor.dropTarget===target,
  targetBelow:visible&&target.position[1]<actor.position[1]-.5&&Math.hypot(target.position[0]-actor.position[0],target.position[2]-actor.position[2])<=.8,
  ceilingContact:biome==='cave'&&expansionSupport(query,actor.position,r.body,'ceiling'),ready:env?.hazard===false&&env.biome===biome&&(biome!=='cave'||actor.position[1]>=actor.candidate.capability.depth[0]&&actor.position[1]<=actor.candidate.capability.depth[1]),dayPhase:env?.dayPhase,darkness:Number.isFinite(env?.light)&&env.light<=.3,targetVisible:visible,targetDistance:visible?distance(target.position):1e6,threatDistance:threatVisible?distance(threat.position):1e6,grounded,cooldownRemaining:Math.max(0,actor.cooldown-dt),windupElapsed:actor.windupTarget===attackTarget?actor.windup:0};
 const profile=multiHitProfile(r),ranged=beastProjectilePolicy(r);
 const territory=obs.ready?territoryDecision(actor,query,target,rev):null;
 const pack=observeDirePack(actor,query,target,readPeers,rev,controllerTick);
 if(typeof readPeers==='function'&&r.id==='dire-hound')obs.packNearby=!!pack;
 const rolling=r.id==='snowdrifter'&&obs.ready&&threatVisible&&obs.threatDistance<5&&actor.rollCooldown<=0&&snowRollSurface(query,ownerView,actor.position,r.body,rev);
 let intent=decide(actor.candidate,obs);
 // A Scarefiend must physically awaken before its normal attack windup.
 // Lost visibility or daylight resets an unfinished awakening.
 if(r.id==='scarefiend'){
  if(!obs.ready||!matchesRequiredTime(actor.candidate.requirement,obs.dayPhase,obs.darkness)||!visible||obs.targetDistance>5){
   actor.awakeTicks=0;actor.awakeTarget=null;
  }else{
   if(actor.awakeTarget!==target){actor.awakeTarget=target;actor.awakeTicks=0;}
   if((actor.awakeTicks??0)<12){actor.awakeTicks=(actor.awakeTicks??0)+1;intent={action:'awaken',visual:'idle'};}
  }
 }
 // Bind the physical attack choice to its own windup; changing range
 // mid-windup must start a new windup instead of switching strikes instantly.
 const variant=r.id==='giant-scorpion'?(obs.targetDistance<r.combat.reach*.6?'pincer':'tail-strike'):
   r.id==='corrupted-treant'?(obs.targetDistance<r.combat.reach*.55?'root-strike':'branch-strike'):null;
 if(variant){
  if(!obs.ready||!visible||obs.targetDistance>r.combat.reach||obs.cooldownRemaining>0)actor.windupVariant=null;
  else if(actor.windupVariant!==variant){
   actor.windupVariant=variant;obs.windupElapsed=0;intent=decide(actor.candidate,obs);
  }
 }
 let activity=obs.ready&&matchesRequiredTime(actor.candidate.requirement,obs.dayPhase,obs.darkness)?observeWildlife(actor,query,ownerView,{goal,flowerCell,threatVisible,targetVisible:visible,target,revision:rev}):null;
 const shoreActivity=r.id==='oasis-ibis'&&obs.ready&&point(goal)&&['shore-rise','shore-flight','shore-rest'].includes(facts.shoreActivity);
 const forestRest=['sproutling','prismwing'].includes(r.id)&&obs.ready&&!threatVisible&&point(goal)&&['hover-rest','rest-approach','shelter-rest'].includes(facts.forestRest);
 if(shoreActivity||forestRest)activity={action:shoreActivity?facts.shoreActivity:facts.forestRest,destination:goal};
 if(activity)intent={action:activity.action,visual:activity.action};
 else if(landingBird&&!['golden-eagle','griffin'].includes(r.id)&&landingGoal&&!threatVisible&&obs.ready&&matchesRequiredTime(actor.candidate.requirement,obs.dayPhase,obs.darkness))intent=perchReady?{action:'perch',visual:'idle'}:{action:'perch-approach',visual:'fly'};
 if(landingBird&&obs.ready&&matchesRequiredTime(actor.candidate.requirement,obs.dayPhase,obs.darkness)&&point(goal)&&['bird-flight','bird-rest'].includes(facts.birdActivity))intent={action:facts.birdActivity,visual:facts.birdActivity==='bird-flight'?'fly':'idle'};
 else if(r.id==='gravehand'&&actor.refugeState==='exposed'&&obs.ready)intent=decide(actor.candidate,{...obs,emerged:true});
 const rangedCandidate=typeof launchProjectile==='function'&&ranged&&obs.ready&&visible&&target?.alive===true&&obs.targetDistance>r.combat.reach&&obs.targetDistance<=ranged.range&&proposeBeastProjectile(actor,target,query,rev);
 if(rangedCandidate)intent=obs.cooldownRemaining>0?{action:'recover',visual:'idle'}:obs.windupElapsed<r.combat.windup?{action:'prepare-attack',visual:'idle'}:{action:'launch-projectile',visual:'attack'};
 if(actor.combo){
  if(!profile||!obs.ready||!visible||target!==actor.combo.target||target?.alive===false||distance(target.position)>r.combat.reach)actor.combo=null;
  else if(actor.combo.ticks>1){
   actor.combo=Object.freeze({...actor.combo,ticks:actor.combo.ticks-1});
   intent={action:'combo-windup',visual:'idle'};
  }else intent={action:'combo-strike',visual:'attack'};
 }
 if(territory){intent={action:territory.action,visual:'walk'};actor.combo=null;actor.returningHome=territory.action==='return-territory';}
 else actor.returningHome=false;
 if(pack&&intent.action==='lunge'&&!pack.mayStrike)intent={action:'prepare-attack',visual:'idle'};
 if(rolling)intent={action:'snow-roll',visual:'walk'};
 // Controller-proposed physical air escape only, validated again by the
 // original medium-aware movement and final body/revision guards.
 const airEscape=facts.airEscape===true&&obs.ready&&threatVisible&&point(goal)&&r.classification==='passive'&&r.movement.capabilities.includes('fly')&&expansionSupport(query,actor.position,r.body,'air');
 if(airEscape)intent={action:'air-escape',visual:'fly'};
 const groundEscape=facts.groundEscape===true&&obs.ready&&threatVisible&&!activity&&['flee','evade','herd'].includes(intent.action)&&grounded;
 if(groundEscape&&intent.action==='herd')intent={action:'flee',visual:'walk'};
 let swoop=null;
 if(r.id==='blizzard-drake'){
  // An already committed physical descent must finish before the normal
  // melee windup; entering melee range is not a cancellation condition.
  const prior=actor.swoop;
  if(prior){
   if(visible&&obs.ready&&target===prior.target&&target.alive!==false&&prior.revision===rev&&prior.ticks<48)
    swoop=swoopGoal(actor,query,target,rev,prior.goal);
   actor.swoop=swoop?Object.freeze({...prior,ticks:prior.ticks+1}):null;
  }else if(intent.action==='pursue'&&visible&&obs.ready&&target.alive!==false){
   swoop=swoopGoal(actor,query,target,rev);
   if(swoop)actor.swoop=Object.freeze({target,goal:Object.freeze([...swoop]),revision:rev,ticks:1});
  }
  if(swoop)intent={action:'swoop',visual:'fly'};
 }
 const wallApproach=facts.climbActivity==='approach'&&obs.ready&&grounded&&point(goal)&&!reattachWall&&(r.id==='ceiling-lurker'&&actor.dropState==='recovering'||r.id==='cliff-reaver'&&!visible);
 if(wallApproach)intent={action:'wall-approach',visual:'walk'};
 // Recompute the initial departure against the actual owner view. A
 // supplied fact alone is not permission to launch from a wall.
 if(r.id==='cliff-reaver'&&facts.climbActivity==='wall-release'&&ownerView?.query===query&&obs.ready&&!visible&&!actor.wallFlight){
  const plan=wallDeparture(actor,ownerView,readPeers?.()?.entities??[]);
  if(plan)actor.wallFlight=Object.freeze({...plan,remaining:plan.ticks});
 }
 let wallFlight=actor.wallFlight;
 if(wallFlight&&(r.id!=='cliff-reaver'||wallFlight.revision!==rev||!obs.ready||wallFlight.remaining<=0||grounded))actor.wallFlight=wallFlight=null;
 if(wallFlight)intent={action:'wall-release',visual:'walk'};
 let leapStart=false;
 if(r.id==='cliff-reaver'&&!wallFlight){
  if(actor.leapDestination&&grounded){actor.leapDestination=null;actor.leapTicks=0;}
  if(!actor.leapDestination&&obs.ready&&!visible&&intent.action==='idle'){
   const p=leapGoal(actor,query,goal,rev);
   if(p){actor.leapDestination=p;actor.leapTicks=0;leapStart=true;}
  }
  if(actor.leapDestination){
   if(!obs.ready||actor.leapTicks>=30)actor.leapDestination=null;
   else{actor.leapTicks++;intent={action:'leap',visual:'walk'};}
  }
 }
 actor.rollCooldown=Math.max(0,actor.rollCooldown-1);
 if(!rolling)actor.rollTicks=0;
 actor.cooldown=obs.cooldownRemaining;
 actor.windup=intent.action==='prepare-attack'?Math.min(r.combat.windup+dt,obs.windupElapsed+dt):0;
 actor.windupTarget=intent.action==='prepare-attack'?attackTarget:null;
 actor.action=intent.action;actor.visual=intent.visual;
 if(['honeybee','faerie','prismwing'].includes(r.id)&&activity?.action!=='flower-contact'){actor.flowerKey=null;actor.flowerTicks=0;}
 if(social&&intent.action==='graze'){actor.action=social.grazing?'graze':'forage';actor.visual=social.grazing?'graze':'idle';if(r.id==='glimmerstag'&&!social.grazing&&point(goal)&&obs.ready){intent={action:'forage',visual:'walk'};actor.visual='walk';}}
 let destination=null,away=false;
 if(['pursue','pack-flank','charge','stalk'].includes(intent.action)&&visible)destination=target.position;
 if(['flee','evade'].includes(intent.action)&&threatVisible){destination=threat.position;away=true;}
 if(['herd','forage','fly','land','return-hive','flower-visit','swim','ceiling-crawl','climb','glide','perch-approach','bird-flight'].includes(intent.action)&&point(goal))destination=goal;
 if(intent.action==='investigate'&&heard){
  destination=heard;
  // A distant sound is not a target within the bounded original navigator's
  // radius. Approach it via a physically supported local stage.
  if(typeof navigator?.steer==='function'){
   const d=Math.hypot(heard[0]-actor.position[0],heard[2]-actor.position[2]);
   if(d>4){
    const dx=(heard[0]-actor.position[0])/d,dz=(heard[2]-actor.position[2])/d;
    destination=null;
    for(let n=16;n>=3;n--){
     const p=[actor.position[0]+dx*n*.25,actor.position[1],actor.position[2]+dz*n*.25];
     if(query.environment(p)?.hazard===false&&query.environment(p)?.biome===biome&&expansionSupport(query,p,r.body,'ground')){destination=p;break;}
    }
   }
  }
 }
 if(intent.action==='herd'&&social)destination=social.goal;
 if(activity)destination=activity.destination;
 if(territory)destination=territory.destination;
 if(rolling){destination=threat.position;away=true;}
 if(swoop)destination=swoop;
 if(intent.action==='leap')destination=actor.leapDestination;
 if(airEscape){destination=goal;away=false;}
 if(groundEscape){destination=facts.escapeBlocked?null:goal;away=false;}
 if(wallApproach)destination=goal;
 if(wallFlight)destination=wallFlight.landing;
 let heading=[0,0],vertical=0;
 if(destination){let dx=destination[0]-actor.position[0],dz=destination[2]-actor.position[2],n=Math.hypot(dx,dz);if(n>1e-5)heading=[dx/n*(away?-1:1),dz/n*(away?-1:1)];vertical=Math.sign(destination[1]-actor.position[1]);}
 if(wallFlight)heading=wallFlight.direction;
 if(intent.action==='reattach-climb'&&reattachWall)heading=reattachWall;
 if(intent.action==='climb'&&facts.climbActivity==='climb')heading=climbDirection(query,actor.position,r.body)??[0,0];
 if(wallApproach&&destination){const d=Math.hypot(destination[0]-actor.position[0],destination[2]-actor.position[2]);heading=heading.map(n=>n*Math.min(1,d/(r.movement.speed*dt)));}
 // Existing LocalNavigator supplied and tick-budgeted by controller owner.
 if(destination&&!away&&grounded&&r.movement.capabilities.includes('walk')&&typeof actor.id==='string'&&typeof navigator?.steer==='function'&&['herd','investigate','pursue','forage','return-territory'].includes(intent.action)){
  const steer=navigator.steer(actor,destination);if(Array.isArray(steer)&&steer.length===2&&steer.every(Number.isFinite))heading=steer;
 }
 if(activity?.action==='flower-contact'){heading=[0,0];vertical=0;}
 if(activity?.action==='flower-approach'&&destination){const delta=destination.map((v,i)=>v-actor.position[i]),scale=Math.min(1,Math.hypot(...delta)/(r.movement.speed*dt));const n=Math.hypot(...delta)||1;heading=[delta[0]/n*scale,delta[2]/n*scale];vertical=delta[1]/n*scale;}
 // Physical floating approach for the three spectral creatures. The
 // exact spatial direction avoids overshoot; only the original integrator
 // commits position. No invisibility, spell, light or vision effect.
 const spectral=['mirage-djinn','dreamweaver','pale-reaper'].includes(r.id);
 const spectralTravel=spectral&&destination&&['fly','pursue','stalk'].includes(intent.action);
 if(spectralTravel){
  const d=destination.map((v,i)=>v-actor.position[i]),n=Math.hypot(...d)||1;
  const pace=intent.action==='stalk'?.65:1,scale=Math.min(1,n/(r.movement.speed*pace*dt));
  heading=[d[0]/n*scale,d[2]/n*scale];vertical=d[1]/n*scale;
 }
 const alpineFlight=facts.alpineFlight===true&&['skyray','griffin'].includes(r.id)&&['fly','glide'].includes(intent.action)&&point(destination);
 if((intent.action==='bird-flight'||airEscape||alpineFlight||['shore-rise','shore-flight','rest-approach'].includes(intent.action))&&destination){const d=destination.map((v,i)=>v-actor.position[i]),n=Math.hypot(...d)||1,scale=Math.min(1,n/(r.movement.speed*dt));heading=[d[0]/n*scale,d[2]/n*scale];vertical=d[1]/n*scale;}
 if(intent.action==='swoop'&&destination){const d=destination.map((v,i)=>v-actor.position[i]),n=Math.hypot(...d)||1,scale=Math.min(1,n/(r.movement.speed*1.3*dt));heading=[d[0]/n*scale,d[2]/n*scale];vertical=d[1]/n*scale;}
 if(intent.action==='leap'&&destination){const d=Math.hypot(destination[0]-actor.position[0],destination[2]-actor.position[2]),scale=Math.min(1,d/(r.movement.speed*1.5*dt));heading=heading.map(n=>n*scale);}
 const flying=r.movement.capabilities.includes('fly')&&(!grounded||['fly','land','evade','return-hive','pursue','flower-visit','glide','perch-approach','flower-approach','flower-contact','swoop','bird-flight','stalk','air-escape','shore-rise','shore-flight','hover-rest'].includes(intent.action));
 if(intent.action==='land')vertical=-1;
 if(intent.action==='perch-approach'&&landingGoal){const d=Math.hypot(landingGoal[0]-actor.position[0],landingGoal[2]-actor.position[2]);vertical=d>.3&&landingGoal[1]<actor.position[1]?0:Math.max(-.5,Math.min(.5,(landingGoal[1]-actor.position[1])*2));if(d<.16)heading=[0,0];}
 if(intent.action==='glide'&&!alpineFlight)vertical=-.32;
 if(biome==='cave'&&r.id==='cave-bat'&&obs.ceilingContact&&intent.action==='fly')vertical=-1;
 if(r.id==='cave-bat'&&facts.colonyFlight===true&&intent.action==='fly'&&destination){const delta=destination.map((v,i)=>v-actor.position[i]),d=Math.hypot(...delta),scale=d>0?Math.min(1,d/(r.movement.speed*dt))/d:0;heading=[delta[0]*scale,delta[2]*scale];vertical=delta[1]*scale;}
 if(intent.action==='pack-flank'&&visible&&destination){const [x,z]=heading;const sign=pack?.flank??1;heading=[x*.55-z*.835*sign,z*.55+x*.835*sign];}
 const jump=leapStart||intent.action==='evade'&&r.movement.capabilities.includes('jump')&&grounded&&!(groundEscape&&facts.escapeBlocked);
 if(intent.action==='fly'&&grounded&&vertical<=0&&!alpineFlight)vertical=1;
 try{
  const wading=intent.action==='wade',waterOnly=r.id==='blind-cavefish',roost=intent.action==='roost',climbing=['climb','reattach-climb'].includes(intent.action);
  if(r.id==='ceiling-lurker'){
   if(intent.action==='drop-fall'&&actor.dropState!=='descending'){actor.dropState='descending';actor.dropTarget=target;actor.velocity=[0,0,0];}
   if(intent.action==='drop-recover'){actor.dropState='recovering';actor.dropTarget=null;}
   if(intent.action==='ceiling-crawl'&&obs.ceilingContact){actor.dropState=null;actor.dropTarget=null;}
  }
  const ceilingOnly=r.id==='ceiling-lurker'&&!actor.dropState;
  const support=waterOnly?'water':ceilingOnly||roost?'ceiling':r.id==='cave-bat'&&facts.colonyFlight===true||spectralTravel||airEscape||alpineFlight||['swoop','bird-flight','shore-flight','hover-rest'].includes(intent.action)?'air':null;
  if(support&&!expansionSupport(query,actor.position,r.body,support)){Object.assign(actor,start);return false;}
  if(!obs.ready&&biome==='cave'){Object.assign(actor,start);return false;}
  const releasePeers=wallFlight?(readPeers?.()?.entities??[]).filter(e=>e.id!==actor.id&&['active','idle'].includes(e.state)).map(e=>planBodyVolume(e.position,e.species.body)):[];
  const releaseClear=(p,b)=>{const plan=planBodyVolume(p,b),env=query.environment(p);return !!plan&&ownerView?.query===query&&ownerView.revision()===rev&&env?.biome==='alpine'&&env.hazard===false&&plan.cells.every(c=>ownerView.materialAt(c.x,c.y,c.z)!==undefined)&&releasePeers.every(v=>v&&![0,1,2].every(i=>plan.bounds[i+3]>v.bounds[i]+1e-5&&v.bounds[i+3]>plan.bounds[i]+1e-5));};
  const movementQuery={...query,grounded:(p,b)=>expansionSupport(query,p,b,ceilingOnly||roost?'ceiling':'ground'),
   volume:(p,b)=>{if(wallFlight&&!releaseClear(p,b))return 'unknown';const state=query.volume(p,b);return state==='clear'&&((support&&!expansionSupport(query,p,b,support))||(wading&&!shallowWade(query,p,b)))?'solid':state;},
   environment:p=>({...query.environment(p),climbable:climbing&&expansionSupport(query,p,r.body,'climb-surface')})};
  if(intent.action==='perch'&&perchReady){actor.velocity=[0,0,0];actor.motionMode='perch';actor.grounded=true;}
  else if(roost){actor.velocity=[0,0,0];actor.motionMode='roost';actor.grounded=false;}
  else moveBody(movementQuery,actor,heading,dt,{mode:waterOnly?'swim':flying?'fly':'walk',vertical:ceilingOnly?0:vertical,jump,climb:climbing,pace:rolling?1.6:intent.action==='stalk'?.65:intent.action==='swoop'?1.3:['leap','wall-release'].includes(intent.action)?1.5:wading?.55:intent.action==='charge'?1.5:away||groundEscape?1.2:1});
  if(support&&!expansionSupport(query,actor.position,r.body,support)){Object.assign(actor,start);return false;}
  if(wallApproach&&!expansionSupport(query,actor.position,r.body,'ground')){Object.assign(actor,start);return false;}
  if(climbing&&(!expansionSupport(query,actor.position,r.body,'climb-surface')||actor.motionMode!=='climb')){Object.assign(actor,start);return false;}
  if(intent.action==='glide'&&!expansionSupport(query,actor.position,r.body,'air')){Object.assign(actor,start);return false;}
  if(intent.action==='hover-rest')actor.motionMode='hover-rest';
  if(intent.action==='shore-rest'&&grounded)actor.motionMode='forage';
  if(intent.action==='shore-rise'||intent.action==='shore-flight')actor.motionMode='fly';
  if(intent.action==='bird-rest'&&grounded){actor.motionMode=['golden-eagle','griffin'].includes(r.id)?'perch':'forage';}
  if(intent.action==='stalk')actor.motionMode='stalk';
  if(intent.action==='glide')actor.motionMode='glide';
  if(intent.action==='swoop')actor.motionMode='swoop';
  if(wallFlight){
   if(!releaseClear(actor.position,r.body)){Object.assign(actor,start);return false;}
   actor.motionMode='leap';
   const moved=Math.hypot(actor.position[0]-start.position[0],actor.position[2]-start.position[2]);
   actor.wallFlight=actor.grounded||moved<.02?null:Object.freeze({...wallFlight,remaining:wallFlight.remaining-1});
  }
  if(intent.action==='leap'){actor.motionMode='leap';if(actor.grounded){actor.leapDestination=null;actor.leapTicks=0;}}
  if(waterOnly&&actor.motionMode!=='swim'){Object.assign(actor,start);return false;}
  if(ceilingOnly||intent.action==='reattach-climb'&&expansionSupport(query,actor.position,r.body,'ceiling')){actor.dropState=null;actor.dropTarget=null;actor.motionMode='ceiling-crawl';actor.velocity=[0,0,0];actor.grounded=false;}
  if(query.revision()!==rev||query.volume(actor.position,r.body)!=='clear'||query.revision()!==rev){Object.assign(actor,start);return false;}
  if(rolling){
   if(!snowRollSurface(query,ownerView,actor.position,r.body,rev)){Object.assign(actor,start);return false;}
   actor.motionMode='roll';actor.rollTicks++;
   if(actor.rollTicks>=18){actor.rollTicks=0;actor.rollCooldown=30;}
  }
  if(activity&&!settleWildlife(actor,query,ownerView,activity,rev,commitPollination)){Object.assign(actor,start);return false;}
  if(wading)actor.motionMode='wade';
  if(r.id==='dune-serpent'&&actor.motionMode==='walk'&&Math.hypot(actor.position[0]-start.position[0],actor.position[2]-start.position[2])>1e-5)actor.motionMode='slither';
  // Publish only successfully committed original-engine physical phases.
  // Windup is variant-bound; impacts become visible only after damage commits.
  const physicalPose=r.id==='headless-knight'?'sword':r.id==='corrupted-treant'?(variant==='root-strike'?'root':'branch'):r.id==='giant-scorpion'?(variant==='pincer'?'pincer':'tail'):null;
  if(physicalPose&&intent.action==='prepare-attack')actor.motionMode=physicalPose+'-windup';
  if(r.id==='scarefiend'&&['disguise','awaken'].includes(intent.action)&&expansionSupport(query,actor.position,r.body,'ground'))actor.motionMode=intent.action;
  if(intent.action==='launch-projectile'){
   const proposal=proposeBeastProjectile(actor,target,query,rev);
   if(!proposal||launchProjectile(proposal)!==true){Object.assign(actor,start);return false;}
   actor.cooldown=r.combat.cooldown;
  }
  if(attackActions.has(intent.action)){
   const victim=intent.action==='defend'?threat:target;
   if(!victim||!sight(victim.position)||distance(victim.position)>r.combat.reach||query.revision()!==rev||typeof commitDamage!=='function'){Object.assign(actor,start);return false;}
   // Commit must atomically check owner revision and identity; false is no mutation.
   const first=profile&&intent.action==='heavy-melee',follow=profile&&intent.action==='combo-strike';
   const strike=first?0:follow?actor.combo.index:null;
   const amount=strike===null?r.combat.damage:profile.amounts[strike];
   const kind=strike===null?intent.action:profile.prefix+'-'+(strike+1);
   if(commitDamage(victim,amount,rev,kind)!==true){Object.assign(actor,start);return false;}
   if(physicalPose)actor.motionMode=physicalPose+'-strike';
   if(!follow)actor.cooldown=r.combat.cooldown;
   if(variant)actor.windupVariant=null;
   if(strike!==null)actor.combo=strike===2?null:Object.freeze({target:victim,index:strike+1,ticks:profile.interval});
   if(intent.action==='drop-attack'){actor.dropState='recovering';actor.dropTarget=null;}
  }
  return true;
 }catch{Object.assign(actor,start);return false;}
}

export const createPlainsActor=(c,p,q)=>createActor(c,p,q,'meadow');
export const stepPlainsActor=(a,q,o)=>stepActor(a,q,o,'meadow',nextPlainsIntent);
export const createDesertActor=(c,p,q)=>createActor(c,p,q,'desert');
export const stepDesertActor=(a,q,o)=>stepActor(a,q,o,'desert',nextDesertIntent);

export const createSnowActor=(c,p,q)=>createActor(c,p,q,'snow');
export const stepSnowActor=(a,q,o)=>stepActor(a,q,o,'snow',nextSnowIntent);

export const createForestActor=(c,p,q)=>createActor(c,p,q,'forest');
export const stepForestActor=(a,q,o)=>stepActor(a,q,o,'forest',nextForestIntent);

export const createAlpineActor=(c,p,q)=>createActor(c,p,q,'alpine');
export const stepAlpineActor=(a,q,o)=>stepActor(a,q,o,'alpine',nextAlpineIntent);
export const createCaveActor=(c,p,q)=>createActor(c,p,q,'cave');
export const stepCaveActor=(a,q,o)=>stepActor(a,q,o,'cave',nextCaveIntent);
