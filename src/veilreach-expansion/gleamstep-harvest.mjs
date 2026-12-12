import { createHarvestActivity, HARVEST_VERSION } from '../age-of-harvest/activity.mjs';
import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { applyPrivateInventoryDelta, privateCivilizationActor as actorId, privateInventoryItems,
  readPrivateInventory, replacePrivateInventory } from '../age-of-integration/private-inventory-ports.mjs';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR as profileId } from '../environment-ground.mjs';
import { GLEAMSTEP_RUSH_ID } from '../veilreach/flora.mjs';
import { BLOCK, collides, raycast, worldKey } from '../voxel.mjs';

const source = 'harvest:foraging:gleamstep-rush';
export const gleamstepFiber = privateInventoryItems.find(item => item.id === 'artifice:material:plant-fiber');
const initialState = '{}';
const validCell = cell => Array.isArray(cell) && cell.length === 3 && cell.every(Number.isSafeInteger);
const sameCell = (a,b) => validCell(a) && validCell(b) && a.every((value,index) => value === b[index]);
const claim = cell => 'gleamstep-rush:' + cell.join(':');

function naturalRush(world, cell) {
  const base = world.base ?? world;
  return base.generationProfile?.generator === profileId && validCell(cell) &&
    base.naturalAndLandmarkBlock(...cell) === GLEAMSTEP_RUSH_ID;
}

export function observeGleamstepFiber({world,player,eye,direction,residentAt,creative,revision}) {
  if (creative !== false || !player?.onGround || !Number.isSafeInteger(revision) || revision < 0 ||
      !collides(world,player.x,player.feet-.025,player.z)) return null;
  const hit = raycast(world,eye,direction,6);
  const cell = hit?.hit;
  if (!naturalRush(world,cell)) return null;
  const [x,y,z] = cell, support = [x,y-1,z], base = world.base ?? world;
  for (const point of [cell,support]) {
    const key = worldKey(...point);
    if (!residentAt(...point) || world.edits?.has(key) || world.getPack2State?.(...point) ||
        world.pack3Runtime?.get?.(point) || world.manual14Layer?.get?.(point) || world.pack5Layer?.cell?.(point) ||
        world.get(...point) !== base.naturalAndLandmarkBlock(...point)) return null;
  }
  return {cell,distance:hit.distance,revision};
}

export async function openGleamstepHarvest({ indexedDB, world, isCurrent, readTarget, removeHarvested }) {
  const base = world.base ?? world;
  if (base.generationProfile?.generator !== profileId || !isCurrent()) throw Error('Gleamstep gathering is unavailable');
  const scope = {worldId:'world:'+base.seed,profileId,generation:'frontier-survival-v1'};
  const identify = cell => ({world:scope.worldId,profile:profileId,actor:actorId,attempt:claim(cell),source,kind:'foraging',cell});
  const evidence = (cell,epoch) => JSON.stringify({version:HARVEST_VERSION,...identify(cell),expectedRevision:epoch,outcome:'harvest-request'});
  const outcome = cell => JSON.stringify({kind:'harvest-collected',cell,itemId:gleamstepFiber.id,quantity:1});
  let revision = 0, inventory = readPrivateInventory(initialState,actorId), harvested = new Set();
  let pending = null, inFlight = false, disposed = false;
  const available = () => !disposed && isCurrent() === true;
  function observation(attempt) {
    const target = available() && readTarget();
    if (!target || harvested.has(attempt.attempt) || !sameCell(target.cell,attempt.cell)) return null;
    return {...identify(target.cell),revision:target.revision,distance:target.distance,durationMs:500,
      resident:true,creative:false,placed:false,allowed:true,protected:false,natural:true,
      eligible:true,toolEligible:true,available:true,obstructed:false,sourceClass:'fiber',harvestable:true};
  }
  function grant(raw) {
    const before = readPrivateInventory(raw,actorId);
    if (!before || (before.stock[gleamstepFiber.id] ?? 0) >= gleamstepFiber.stackMax) return null;
    const after = applyPrivateInventoryDelta(before,{itemId:gleamstepFiber.id,playerItemDelta:1});
    return after && replacePrivateInventory(raw,actorId,after);
  }
  const owner = await openGameplayTransactions({indexedDB,scope,
    readContext:()=>({...scope,actorId,mode:'survival',active:available(),writable:available()}),
    canInitialize:available,initialState,
    validateState(raw) {
      const state = JSON.parse(raw);
      return Object.keys(state).every(key => key === 'inventory') && Boolean(readPrivateInventory(raw,actorId));
    },
    plan(request,raw) {
      if (!pending || request.actorId !== actorId || request.source !== source || request.attemptId !== pending.attempt ||
          request.sourceRevision !== String(pending.expectedRevision) || request.evidence !== evidence(pending.cell,pending.expectedRevision) ||
          observation(pending)?.revision !== pending.expectedRevision) return null;
      const state = grant(raw);
      return state && {claim:pending.attempt,state,outcome:outcome(pending.cell)};
    }
  });
  const createActivity = () => createHarvestActivity({observe:observation,submit:request => { pending = request; }});
  let activity = createActivity();
  async function refresh() {
    const snapshot = await owner.snapshot();
    if (!snapshot.ok || !available()) return false;
    const saved = JSON.parse(snapshot.raw), cells = [], known = new Set();
    let replayed = initialState;
    for (const receipt of saved.receipts) {
      const {request} = receipt, cell = JSON.parse(request.evidence).cell, epoch = Number(request.sourceRevision);
      if (!naturalRush(world,cell) || request.source !== source || request.actorId !== actorId ||
          !Number.isSafeInteger(epoch) || epoch < 0 || request.sourceRevision !== String(epoch) ||
          request.attemptId !== claim(cell) || receipt.claim !== request.attemptId || known.has(receipt.claim) ||
          request.evidence !== evidence(cell,epoch) || receipt.outcome !== outcome(cell)) return false;
      known.add(receipt.claim);
      cells.push(cell);
      replayed = grant(replayed);
      if (!replayed) return false;
    }
    if (replayed !== saved.state || !available()) return false;
    harvested = known;
    revision = saved.revision;
    inventory = readPrivateInventory(saved.state,actorId);
    // The receipt owns depletion. Reapply missing edits after interruption
    // without touching an already removed or player-replaced cell.
    const remaining = cells.filter(cell => world.get(...cell) === GLEAMSTEP_RUSH_ID);
    return remaining.length === 0 || removeHarvested(remaining) === true;
  }
  try {
    const snapshot = await owner.read();
    if ((!snapshot.ok && (snapshot.reason !== 'missing-profile' || !(await owner.initialize()).ok)) || !await refresh())
      throw Error('Gleamstep harvest receipt recovery failed');
  } catch(error) {
    owner.close();
    throw error;
  }
  return Object.freeze({
    inventory:() => inventory,
    dispose() { disposed = true; owner.close(); },
    start(now) {
      const observed = available() && readTarget();
      return Boolean(!inFlight && observed && activity.start(identify(observed.cell),now).ok);
    },
    working:() => !inFlight && activity.snapshot() !== null,
    async advance(now) {
      if (inFlight || !activity.snapshot()) return null;
      const progress = activity.advance(now);
      if (!progress.ok || progress.stage !== 'ready') return progress.ok ? null : progress;
      if (!activity.finish(now).ok || !pending) return {ok:false};
      inFlight = true;
      try {
        const result = await owner.commit({actorId,source,attemptId:pending.attempt,
          sourceRevision:String(pending.expectedRevision),expectedRevision:revision,evidence:JSON.stringify(pending)});
        return {ok:await refresh() && result.ok};
      } finally {
        pending = null;
        inFlight = false;
        activity = createActivity();
      }
    }
  });
}
