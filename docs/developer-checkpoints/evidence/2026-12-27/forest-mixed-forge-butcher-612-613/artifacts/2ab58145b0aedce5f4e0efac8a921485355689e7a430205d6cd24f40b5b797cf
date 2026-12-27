// Qualification only. Reads the installed game and never writes its clock,
// player, damage, roster, duty, inventory, lease or saved state.
import {setTimeout as sleep} from 'node:timers/promises';
import {approachRisk} from './shop-survival.mjs';

const point = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
const near = (p, q) => point(p) && Math.hypot(p[0]-q[0], p[2]-q[2]) <= .18 && Math.abs(p[1]-q[1]) <= .025;
export function playerFault({incident, health, status, customer: p}, seed, tile, priorHealth) {
  if (incident?.reason === 'player-respawn' ||
      /creature encounter\s*[·—–-]\s*returned safely to (?:the )?(?:spawn|lightning rod)|returned to a safe surface near spawn/i.test(status))
    return 'player-respawn';
  if (health === 0) return 'player-down';
  if (incident) return incident.reason;
  if (!Number.isFinite(health) || health < 50) return 'player-health-unverified';
  if (health < priorHealth) return 'player-health-loss';
  if (p?.seed !== seed || p.creative !== false) return 'player-context-changed';
  if (tile && (!p.onGround || Math.floor(p.x) !== tile[0] || Math.floor(p.z) !== tile[2] ||
      !(Math.abs(p.feet - tile[1]) <= .025))) return 'player-left-required-tile';
}

// A monotone route cursor prevents jitter, walking backwards and repeated
// active/dormant transitions from buying another full progress window.
function cursor(route, position) {
  let best = Infinity, index = 0;
  for (let i=1; i<route.length; i++) {
    const a = route[i-1], d = route[i].map((x,j) => x-a[j]);
    const norm = d.reduce((n,x) => n+x*x, 0);
    if (!norm) continue;
    const t = Math.max(0, Math.min(1, d.reduce((n,x,j) => n+x*(position[j]-a[j]),0)/norm));
    const distance = Math.hypot(...a.map((x,j) => x+t*d[j]-position[j]));
    if (distance < best) { best = distance; index = i-1+t; }
  }
  return {index, distance:best};
}

export function dutyMonitor({scope,id,route,intents,publicShift,tile,cycle,off,actorId,phase}) {
  const end = route.length-1, first = phase === 'first-shift';
  let highest = -1, since = 0, inactive, lastCycle = -1, lastHealth, identity = actorId;
  return (s, ms) => {
    const fault = playerFault(s, scope.seed, tile, lastHealth);
    if (fault) return {reason:fault};
    lastHealth = s.health;
    const w = s.worker, actor = w?.actor;
    if (s.lease !== true) return {reason:'save-lease-lost'};
    if (w && (w.id !== id || w.registrationRevision !== 1 || w.placementRevision !== 1))
      return {reason:'worker-identity-changed'};
    if (w && (!Number.isSafeInteger(w.completedCycles) || w.completedCycles < Math.max(0,lastCycle,off ? cycle-1 : 0) ||
        (!first && w.completedCycles > cycle))) return {reason:'unexpected-cycle'};
    if (w) lastCycle = w.completedCycles;
    if (w && phase === 'cold' && w.restored !== true) return {reason:'cold-worker-not-restored'};
    if (!actor || w.distant || !['active','idle'].includes(actor.state) || actor.grounded !== true || !point(actor.position)) {
      inactive ??= ms;
      const reason = actor?.state === 'dormant' ? 'worker-dormant' : 'worker-unavailable';
      return {stillMs:ms-since, inactiveMs:ms-inactive,
        ...(ms-inactive >= 15000 || ms-since >= 75000 ? {reason} : {})};
    }
    inactive = undefined;
    identity ??= actor.id;
    if (!identity || actor.id !== identity) return {reason:'worker-replaced'};
    const at = cursor(route,actor.position), travel = intents.travel.indexOf(w.intent), rest = intents.rest.indexOf(w.intent);
    if (at.distance > .35 || (travel < 0 && rest < 0)) return {reason:'worker-off-course'};
    if (rest >= 0 && !near(actor.position,route[rest ? 0 : end])) return {reason:'wrong-duty-station'};
    const leg = travel === 0 ? at.index : rest === 0 ? end+1 :
      travel === 1 ? end+2+(end-at.index) : 2*end+3;
    const score = lastCycle*(2*end+4)+leg;
    if (score > highest+.12) { highest = score; since = ms; }
    const stillMs = ms-since;
    // Real slow-renderer oven rests can exceed 40 seconds. Only forward
    // progress can renew the window. The caller's absolute ceiling still applies.
    if (stillMs >= (rest >= 0 ? 75000 : 30000)) return {reason:'workday-no-progress',stillMs};
    if (lastCycle === cycle || (first && lastCycle > cycle)) {
      if (off) {
        if (travel !== 0 && rest !== 0) return {reason:'missed-refill-leg'};
        if (s.tradeAvailable !== false) return {reason:'counter-still-active'};
        return {done:{worker:w,customer:s.customer,tradeAvailable:false}};
      }
      if (w.intent === intents.rest[publicShift] && near(actor.position,route[end]) && s.tradeAvailable === true)
        return {done:w};
    }
    return {stillMs, waypoint:at.index};
  };
}

export function refuseDuty(reason, detail) {
  const error = new Error('Bakery qualification stopped: '+reason);
  error.dutyRefusal = {...detail, reason, decision:'fresh-candidate-required', reusable:false};
  throw error;
}

function sample(player, {site,stops,keys,coldStart}) {
  const game = window.__mythwroughtTest;
  const stream = keys && game.snapshot();
  return {...player.read(), ...(keys && {missing:keys.filter(k=>!stream.chunks.includes(k)),
      pending:keys.filter(k=>stream.pending.includes(k))}), customer:game.m5ObservedPose(), status:document.querySelector('#status')?.textContent,
    ...(coldStart && {coldHealth:player.coldHealth(), lease:game.ordinarySettlementStatus().saveLease}),
    ...(site && {worker:game.ordinaryVillageWorkday('baker',site),
      tradeAvailable:game.ordinaryVillageAcceptance(site).tradeAvailable, lease:game.ordinarySettlementStatus().saveLease}),
    ...(stops && {roster:game.mobRoster()})};
}

async function read(player, args, detail, limit=12000) {
  let timer;
  try {
    return await Promise.race([player.evaluate(sample,args), new Promise((_,reject) => {
      timer = setTimeout(() => reject(Error('live-read-timeout')),limit);
    })]);
  } catch (error) { refuseDuty('observer-unavailable',{...detail,error:error.message}); }
  finally { clearTimeout(timer); }
}

// Only the first pre-movement cold guard may wait. A hung page evaluation
// spends the same wall budget as all the completed observations together.
async function coldCustomer(player, seed, phase) {
  const start=performance.now(), deadline=start+(phase==='before-warm-first-approach'?15000:3000);
  let reads=0, last;
  for (;;) {
    const left=deadline-performance.now();
    if (left<=0) refuseDuty('cold-health-timeout',{phase,reads,last});
    const s=await read(player,{coldStart:true},{phase,reads,last},left);
    const now=performance.now();
    last={phase,reads:++reads,ms:Math.round(now-start),sample:s};
    const reason=playerFault(s,seed);
    if (reason && reason!=='player-health-unverified') refuseDuty(reason,last);
    if (s.incident || s.coldHealth==='invalid') refuseDuty('player-health-unverified',last);
    if (s.customer?.seed!==seed || s.customer.creative!==false) refuseDuty('player-context-changed',last);
    if (s.lease!==true) refuseDuty('save-lease-lost',last);
    if (now>=deadline) refuseDuty('cold-health-timeout',last);
    if (s.coldHealth==='ready' && s.health===100 && Number.isFinite(s.elapsed) && s.elapsed>=0) {
      console.log('installed-shop-initial-health',JSON.stringify(last));
      return last;
    }
    if (s.coldHealth!=='pending' || s.health!==undefined || s.elapsed!==undefined)
      refuseDuty('player-health-unverified',last);
    await sleep(Math.min(50,deadline-now));
  }
}

export async function checkCustomer(player, seed, phase, tile, stops) {
  if (['before-cold-counter','before-warm-first-approach'].includes(phase) && tile===undefined && stops===undefined)
    return coldCustomer(player,seed,phase);
  const {roster, ...s} = await read(player,{stops},{phase});
  const reason = playerFault(s,seed,tile) ?? (!Number.isFinite(s.elapsed)||s.elapsed<0?'player-health-unverified':undefined);
  if (reason) refuseDuty(reason,{phase,sample:s});
  const risk = stops && approachRisk(roster,stops);
  if (risk) refuseDuty(risk.reason,{phase,risk,sample:s});
}

// Replace the existing pre-confirmation read. No second poll or trade.
export async function confirmDuty(player, options, keys) {
  const {phase,cycle,scope} = options;
  const s = await read(player,{site:scope.site,keys},{phase,cycle});
  const {reason,done} = dutyMonitor(options)(s,0);
  const blocked = reason || (!done && 'counter-not-staffed') ||
    (!keys?.length || s.missing?.length !== 0 || s.pending?.length !== 0) && 'route-not-resident';
  if (blocked) refuseDuty(blocked,{phase,cycle,sample:s});
}

export async function waitForDuty(player, options, timeout=60000) {
  const {scope,phase,cycle} = options, check = dutyMonitor(options);
  const start = performance.now();
  let last, next = 5000;
  while (true) {
    const left = timeout-(performance.now()-start);
    if (left <= 0) refuseDuty('duty-deadline',{phase,cycle,last});
    const s = await read(player,{site:scope.site},{phase,cycle,last},Math.min(12000,left));
    const ms = Math.round(performance.now()-start);
    const {done,reason,...progress} = check(s,ms);
    last = {phase,cycle,ms,...progress,sample:s};
    if (reason || ms >= timeout) refuseDuty(reason ?? 'duty-deadline',last);
    if (done) return done;
    if (ms >= next) {
      console.log('bakery-duty',JSON.stringify({phase,ms,cycle:s.worker?.completedCycles,intent:s.worker?.intent,
        state:s.worker?.actor?.state,position:s.worker?.actor?.position,health:s.health,...progress}));
      next = ms+5000;
    }
    await sleep(100);
  }
}

// A change in the stock cycle counter alone is insufficient. Check the
// existing live trace before Save, using the same sequence as site review.
export function requireRefillTrace(trace, route, {rest,travel}, prior) {
  let index = 0;
  for (const [intent,cycle,station] of [[rest[0],prior,route.at(-1)], [travel[1],prior],
      [rest[1],prior,route[0]], [travel[0],prior+1], [rest[0],prior+1,route.at(-1)]]) {
    const found = trace.findIndex((p,i) => i >= index && p.grounded === true && point(p.position) &&
      p.intent === intent && p.completedCycles === cycle && (!station || near(p.position,station)));
    if (found < 0) refuseDuty('missing-duty-observation',{phase:'before-save',intent,cycle});
    index = found+1;
  }
}
