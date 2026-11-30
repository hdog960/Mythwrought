import {projectCombatStats} from './statistics.mjs';
import {createDodgeCommand} from './dodge.mjs';
// AV1/AV6 isolated synchronous admission; factories must be trusted and private.
export function createActionController({makeScheduler,makeLedger,resourceOptions,definitions,readContext,authorize,worldEpoch,chargePolicy=null,dodgePolicy=null,statusSession=null,readStatContext=null}){
 if(![makeScheduler,makeLedger,readContext,authorize].every(f=>typeof f==='function')||!Number.isSafeInteger(worldEpoch)||worldEpoch<0||!definitions||typeof definitions!=='object')throw Error('invalid controller');
 if((statusSession===null)!==(readStatContext===null)||statusSession!==null&&(typeof statusSession.combatModifiers!=='function'||typeof statusSession.snapshot!=='function'||typeof readStatContext!=='function'))throw Error('invalid status binding');
 const scheduler=makeScheduler(),ledger=makeLedger(resourceOptions),catalog=new Map();
 const integer=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
 for(const [kind,d] of Object.entries(definitions)){
  if(!['light','heavy','block','parry','dodge','cast'].includes(kind)||!d||!integer(d.cost?.stamina,0,100000000)||!integer(d.cost?.mana,0,100000000))throw Error('invalid action');
  const timing={kind};
  if(['light','heavy'].includes(kind)){for(const k of ['windupMs','activeMs','recoveryMs']){if(!integer(d[k],1,60000))throw Error('invalid timing');timing[k]=d[k];}}
  else if(kind!=='block'){if(!integer(d.durationMs,1,60000))throw Error('invalid timing');timing.durationMs=d.durationMs;}
  catalog.set(kind,Object.freeze({timing:Object.freeze(timing),cost:Object.freeze({stamina:d.cost.stamina,mana:d.cost.mana})}));
 }
 if(chargePolicy!==null&&(!catalog.has('light')||!catalog.has('heavy')||!integer(chargePolicy.minMs,100,2000)||!integer(chargePolicy.maxMs,chargePolicy.minMs,10000)||!Number.isFinite(chargePolicy.maxMultiplier)||chargePolicy.maxMultiplier<1||chargePolicy.maxMultiplier>3))throw Error('invalid charge policy');
 if(dodgePolicy!==null&&(!catalog.has('dodge')||!integer(dodgePolicy.recoveryMs,1,60000)||!integer(dodgePolicy.protectFromMs,0,catalog.get('dodge').timing.durationMs-1)||!integer(dodgePolicy.protectUntilMs,dodgePolicy.protectFromMs+1,catalog.get('dodge').timing.durationMs)||!Number.isFinite(dodgePolicy.reduction)||dodgePolicy.reduction<0||dodgePolicy.reduction>1||!Number.isFinite(dodgePolicy.maxDistance)||dodgePolicy.maxDistance<.01||dodgePolicy.maxDistance>4||typeof dodgePolicy.move!=='function'||typeof dodgePolicy.fixture!=='boolean'||!['worldId','profileId','sourceId'].every(k=>typeof dodgePolicy[k]==='string'&&/^[A-Za-z0-9:._-]{1,128}$/.test(dodgePolicy[k]))))throw Error('invalid dodge policy');
 const dp=dodgePolicy===null?null:Object.freeze({...dodgePolicy});let dodgeWindow=null;
 const policy=chargePolicy===null?null:Object.freeze({...chargePolicy});let hold=null,highestHold=0;
 let retired=false,busy=false;
 const state=()=>Object.freeze({scheduler:scheduler.snapshot(),resources:ledger.snapshot(),retired,...(policy?{charge:hold?Object.freeze({token:hold.token,heldMs:scheduler.snapshot().clock-hold.at,minMs:policy.minMs,maxMs:policy.maxMs,fraction:Math.min(1,(scheduler.snapshot().clock-hold.at)/policy.maxMs)}):null}:{})});
 const result=(ok,reason,events=[])=>Object.freeze({ok,reason,events:Object.freeze([...events]),state:state()});
 function retire(){retired=true;dodgeWindow=null;hold=null;scheduler.abortForLifecycle();ledger.close();return state();}
 function gate(allowExploration=false){
  let c;try{c=readContext();}catch{}
  if(c&&Number.isSafeInteger(c.worldEpoch)&&c.worldEpoch!==worldEpoch)retired=true;
  if(dp&&c&&c.worldEpoch===worldEpoch&&['worldId','profileId','sourceId','fixture'].some(k=>c[k]!==dp[k]))retired=true;
  if(retired){retire();return 'retired';}
  if(c?.worldEpoch===worldEpoch&&c.alive===false){retired=true;dodgeWindow=null;hold=null;scheduler.interrupt('dead');ledger.close();return 'dead';}
  if(c?.worldEpoch!==worldEpoch||c.alive!==true||c.playable!==true||(c.combatMode!==true&&!(allowExploration&&c.combatMode===false))||c.creative!==false||c.mounted!==false||c.readOnly!==false){dodgeWindow=null;hold=null;scheduler.abortForLifecycle();return 'blocked';}
  if(c.combatMode===false){dodgeWindow=null;hold=null;scheduler.abortForLifecycle();return 'exploration';}
  return null;
 }
 function exclusive(fn){if(busy)return result(false,'busy');busy=true;try{return fn();}finally{busy=false;}}
 function projected(){if(!statusSession)return null;const ss=statusSession.snapshot(),rs=ledger.snapshot();if(ss.closed||rs.closed||ss.clock!==rs.clock)throw Error('status clock mismatch');const v=readStatContext();if(!v||!v.base||!v.health||v.layers?.status!==undefined)throw Error('invalid stat authority');const mods=statusSession.combatModifiers(),input={base:v.base,health:v.health,resources:{stamina:rs.stamina/1000,mana:rs.mana/1000},layers:v.layers??{}};const neutral=projectCombatStats(input),actual=projectCombatStats({...input,layers:{...input.layers,status:mods.layer}});return Object.freeze({actual,neutral,movementMultiplier:mods.movementMultiplier});}
 function debit(cost){
  const p=projected(),s=ledger.snapshot(),eff=p?.actual.stats.actionEfficiency??1;
  const adjusted=Object.fromEntries(['stamina','mana'].map(k=>[k,Math.ceil(cost[k]/eff)]));
  if(Object.values(adjusted).some(v=>!integer(v,0,100000000)))return {ok:false,reason:'invalid-adjusted-cost'};
  return ledger.consume({sequence:s.highest+1,expectedRevision:s.revision,cost:adjusted});
 }
 function admitAction(kind,charge=null,dodgeAuthorized=false){
  const denied=gate();if(denied)return result(false,denied);
  if(scheduler.snapshot().state!=='idle'||hold)return result(false,'not-idle');
  if(dp&&kind==='dodge'&&!dodgeAuthorized)return result(false,'movement-required');
  if(policy&&kind==='heavy'&&!charge)return result(false,'charge-required');
  const d=catalog.get(kind);if(!d)return result(false,'undefined-action');
  let permitted=false;try{permitted=authorize(charge?Object.freeze({...d,charge}):d,scheduler.snapshot())===true;}catch{}
  if(!permitted)return result(false,'not-authorized');
  const second=gate();if(second)return result(false,second);
  // Both engines are private, synchronous and have no callbacks during mutation.
  // Provisional start is never published unless debit succeeds.
  const started=scheduler.begin(dodgeAuthorized?{...d.timing,recoveryMs:dp.recoveryMs}:charge?{...d.timing,charge}:d.timing);if(!started.ok)return result(false,started.reason);
  const charged=debit(d.cost);
  if(!charged.ok){scheduler.abortForLifecycle();return result(false,charged.reason);}
  return result(true,'admitted',started.events);
 }
 function request(kind){return exclusive(()=>admitAction(kind));}
 function requestDodge(direction){return exclusive(()=>{
  const denied=gate();if(denied)return result(false,denied);if(!dp||!Array.isArray(direction)||direction.length!==2||direction.some(x=>!Number.isFinite(x)||Math.abs(x)>1)||Math.abs(Math.hypot(...direction)-1)>.001)return result(false,'invalid-dodge');
  const same=()=>{try{const x=readContext();return x&&x.worldEpoch===worldEpoch&&['worldId','profileId','sourceId','fixture'].every(k=>x[k]===dp[k]);}catch{return false;}};
  if(!same())return result(false,'wrong-scope');const admitted=admitAction('dodge',null,true);if(!admitted.ok)return admitted;
  const initial=scheduler.snapshot(),identity={worldId:dp.worldId,profileId:dp.profileId,sourceId:dp.sourceId,actionId:String(initial.actionId)};
  const readAuthority=()=>({...identity,fixture:dp.fixture,state:scheduler.snapshot().state,active:same()&&scheduler.snapshot().actionId===initial.actionId&&scheduler.snapshot().clock===initial.clock&&gate()===null});
  const moved=createDodgeCommand({identity,readAuthority,move:dp.move,maxDistance:dp.maxDistance,durationMs:catalog.get('dodge').timing.durationMs,fixture:dp.fixture}).execute(direction);
  if(moved.status==='authority-uncertain'){dodgeWindow=null;retired=true;ledger.close();scheduler.abortForLifecycle();return result(false,'movement-uncertain');}
  if(gate()!==null||!same()){dodgeWindow=null;retired=true;ledger.close();scheduler.abortForLifecycle();return result(false,'context-lost');}
  if(!['accepted','rejected'].includes(moved.status)){scheduler.abortForLifecycle();return result(false,'movement-denied');}
  if(moved.status==='accepted'&&moved.distance>0)dodgeWindow=Object.freeze({actionId:initial.actionId,from:initial.clock+dp.protectFromMs,until:initial.clock+dp.protectUntilMs,reduction:dp.reduction});
  return result(true,dodgeWindow?'dodge-committed':'dodge-no-protection',admitted.events);
 });}
 function dodgeDefense(impact){if(busy)return Object.freeze({reduction:0,reason:'busy'});return exclusive(()=>{const denied=gate();const q=scheduler.snapshot(),w=dodgeWindow;if(denied||!dp||!w||q.state!=='dodging'||q.actionId!==w.actionId||!impact||impact.worldEpoch!==worldEpoch||impact.worldId!==dp.worldId||impact.profileId!==dp.profileId||impact.targetId!==dp.sourceId||impact.fixture!==dp.fixture||impact.at!==q.clock||impact.dodgeable!==true||impact.kind!=='direct-attack'||q.clock<w.from||q.clock>=w.until)return Object.freeze({reduction:0,reason:'unprotected'});return Object.freeze({reduction:w.reduction,reason:'dodge-window'});});}
 function startAttackHold(token){return exclusive(()=>{const denied=gate();if(denied)return result(false,denied);if(!policy||!integer(token,1,Number.MAX_SAFE_INTEGER)||token<=highestHold)return result(false,'invalid-or-stale-hold');highestHold=token;if(hold||scheduler.snapshot().state!=='idle')return result(false,'not-idle');hold={token,at:scheduler.snapshot().clock};return result(true,'charging');});}
 function releaseAttackHold(token){return exclusive(()=>{const denied=gate();if(denied)return result(false,denied);if(!hold||token!==hold.token)return result(false,'stale-hold');const elapsed=scheduler.snapshot().clock-hold.at;hold=null;if(elapsed>policy.maxMs)return result(false,'charge-expired');if(elapsed<policy.minMs)return admitAction('light');const fraction=policy.maxMs===policy.minMs?1:(elapsed-policy.minMs)/(policy.maxMs-policy.minMs);return admitAction('heavy',Object.freeze({heldMs:elapsed,fraction,damageMultiplier:1+(policy.maxMultiplier-1)*fraction}));});}
 function cancelAttackHold(token){return exclusive(()=>{if(!hold||token!==hold.token)return result(false,'stale-hold');hold=null;return result(true,'charge-cancelled');});}
 function advance(ms){return exclusive(()=>{
  const denied=gate(true);if(denied&&denied!=='exploration')return result(false,denied);
  const a=scheduler.snapshot(),b=ledger.snapshot();
  if(!integer(ms,0,60000)||a.clock!==b.clock||a.clock>Number.MAX_SAFE_INTEGER-ms||b.revision>=Number.MAX_SAFE_INTEGER||b.closed)return result(false,'invalid-advance');
  const p=projected(),offset=p?{stamina:Math.round(1000*(p.actual.stats.staminaRegen-p.neutral.stats.staminaRegen)),mana:Math.round(1000*(p.actual.stats.manaRegen-p.neutral.stats.manaRegen))}:undefined;
  const next=scheduler.advance(ms);if(!next.ok)return result(false,next.reason);if(hold&&scheduler.snapshot().clock-hold.at>policy.maxMs)hold=null;if(dodgeWindow&&scheduler.snapshot().clock>=dodgeWindow.until)dodgeWindow=null;
  const regen=ledger.advance(ms,denied==='exploration'?'exploration':'combat',offset);if(!regen.ok){retired=true;ledger.close();scheduler.abortForLifecycle();return result(false,'resource-clock-fault');}
  return result(true,'advanced',next.events);
 });}
 function restoreResource({resource,amount,at}={}){return exclusive(()=>{const denied=gate(true);if(denied&&denied!=='exploration')return result(false,denied);const v=ledger.snapshot();if(at!==v.clock||typeof ledger.credit!=='function')return result(false,'invalid-resource-tick');const q=ledger.credit({sequence:v.highest+1,expectedRevision:v.revision,resource,amount});return result(q.ok,q.reason);});}
 function guardCharge({actionId,cost,breakMs}={}){return exclusive(()=>{
  const denied=gate();if(denied)return result(false,denied);
  const s=scheduler.snapshot();
  if(!['blocking','parrying'].includes(s.state)||s.actionId!==actionId||!integer(cost,0,100000000)||!integer(breakMs,1,60000)||s.clock>Number.MAX_SAFE_INTEGER-breakMs)return result(false,'invalid-guard');
  const charged=debit({stamina:cost,mana:0});
  if(charged.ok)return result(true,'guard-paid');
  if(charged.reason!=='insufficient'){retired=true;ledger.close();scheduler.abortForLifecycle();return result(false,'resource-fault');}
  const broken=scheduler.interrupt('stagger',breakMs);
  return result(false,'guard-broken',broken.events);
 });}
 function requestAbility({definitionId,durationMs,cost}={}){return exclusive(()=>{
  const denied=gate();if(denied)return result(false,denied);
  if(hold||scheduler.snapshot().state!=='idle'||typeof definitionId!=='string'||!/^[a-z][a-z0-9_-]{0,31}:[a-z0-9][a-z0-9._-]{0,63}$/.test(definitionId)||!integer(durationMs,1,60000)||!integer(cost?.stamina,0,100000000)||!integer(cost?.mana,0,100000000))return result(false,'invalid-or-busy');
  const d=Object.freeze({definitionId,timing:Object.freeze({kind:'cast',durationMs}),cost:Object.freeze({stamina:cost.stamina,mana:cost.mana})});
  let permitted=false;try{permitted=authorize(d,scheduler.snapshot())===true;}catch{}if(!permitted)return result(false,'not-authorized');
  const second=gate();if(second)return result(false,second);
  const started=scheduler.begin(d.timing);if(!started.ok)return result(false,started.reason);
  const charged=debit(d.cost);if(!charged.ok){scheduler.abortForLifecycle();return result(false,charged.reason);}
  return result(true,'admitted',started.events);
 });}
 function cancelAbility(id){return exclusive(()=>{const q=scheduler.snapshot();if(q.state!=='casting'||String(q.actionId)!==id)return result(false,'not-owned-cast');const v=scheduler.cancel(q.actionId);return result(v.ok,v.reason,v.events);});}
 function finishAbility(id,recoveryMs){return exclusive(()=>{const g=gate();if(g)return result(false,g);const v=scheduler.finishCast(id,recoveryMs);return result(v.ok,v.reason,v.events);});}
 function reactToPoise(durationMs){return exclusive(()=>{const g=gate(true);if(g&&g!=='exploration')return result(false,g);const s=scheduler.snapshot();if(['stagger','incapacitated','dead'].includes(s.state))return result(false,'already-interrupted');hold=null;dodgeWindow=null;const v=scheduler.interrupt('stagger',durationMs);return result(v.ok,v.reason,v.events);});}
 return Object.freeze({state,retire,combatStats:()=>projected(),statusBinding:session=>statusSession===null||session===statusSession,cancelAbility,request,requestDodge,dodgeDefense,restoreResource,startAttackHold,releaseAttackHold,cancelAttackHold,requestAbility,finishAbility,reactToPoise,advance,guardCharge,releaseBlock:id=>exclusive(()=>{const g=gate();if(g)return result(false,g);const x=scheduler.releaseBlock(id);return result(x.ok,x.reason,x.events);}),cancel:()=>exclusive(()=>{dodgeWindow=null;hold=null;const x=scheduler.abortForLifecycle();return result(x.ok,x.reason,x.events);})});
}
