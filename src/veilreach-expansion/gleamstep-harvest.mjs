import { createHarvestActivity, HARVEST_VERSION } from '../age-of-harvest/activity.mjs';
import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { applyPrivateInventoryDelta, craftPrivateHandcraft, privateCivilizationActor as actorId, privateHandcraftOutcome,
  privateHandcraftRecipe, privateInventoryItems, readPrivateInventory, replacePrivateInventory } from '../age-of-integration/private-inventory-ports.mjs';
import { isGleamstepHarvestGenerator } from '../environment-ground.mjs';
import { GLEAMSTEP_RUSH_ID } from '../veilreach/flora.mjs';
import { BLOCK, collides, raycast, worldKey } from '../voxel.mjs';
import { SKY_DAY_MS } from '../world-clock.mjs';

const source = 'harvest:foraging:gleamstep-rush';
export const gleamstepFiber = privateInventoryItems.find(item => item.id === 'artifice:material:plant-fiber');
export const gleamstepCordageRecipe = privateHandcraftRecipe('artifice:recipe:cordage');
export const gleamstepCordage = privateInventoryItems.find(item => item.id === gleamstepCordageRecipe.outputs[0].itemId);
const recipe = gleamstepCordageRecipe;
const initialState = '{}';
const validCell = cell => Array.isArray(cell) && cell.length === 3 && cell.every(Number.isSafeInteger);
const sameCell = (a,b) => validCell(a) && validCell(b) && a.every((value,index) => value === b[index]);
const claim = (cell,cycle) => 'gleamstep-rush:' + cell.join(':') + (cycle===null?'':':'+cycle);
const validTime = time => Number.isSafeInteger(time) && time >= 0 && time <= Number.MAX_SAFE_INTEGER-SKY_DAY_MS;

function nextCycle(previous,time) {
  if (!validTime(time)) return null;
  if (!previous) return 1;
  return previous.readyAt!==null && time>=previous.readyAt ? previous.cycle+1 : null;
}

function naturalRush(world, cell) {
  const base = world.base ?? world;
  return isGleamstepHarvestGenerator(base.generationProfile?.generator) && validCell(cell) &&
    base.naturalAndLandmarkBlock(...cell) === GLEAMSTEP_RUSH_ID;
}

const hasConstruction = (world,cell) => world.getPack2State?.(...cell) || world.pack3Runtime?.get?.(cell) ||
  world.manual14Layer?.get?.(cell) || world.pack5Layer?.cell?.(cell);

export function canRenewGleamstepRush(world,cell) {
  if (!naturalRush(world,cell) || world.get(...cell)!==BLOCK.AIR || world.edits?.get(worldKey(...cell))!==BLOCK.AIR ||
      hasConstruction(world,cell)) return false;
  const [x,y,z]=cell, support=[x,y-1,z], base=world.base??world;
  return !world.edits?.has(worldKey(...support)) && !hasConstruction(world,support) &&
    world.get(...support)===base.naturalAndLandmarkBlock(...support);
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
    if (!residentAt(...point) || world.edits?.has(key) || hasConstruction(world,point) ||
        world.get(...point) !== base.naturalAndLandmarkBlock(...point)) return null;
  }
  return {cell,distance:hit.distance,revision};
}

export async function openGleamstepHarvest({indexedDB,world,isCurrent,readTarget,projectHarvest,readCraftPose,readRevision,readTime}) {
  const base = world.base ?? world;
  const profileId = base.generationProfile?.generator;
  if (!isGleamstepHarvestGenerator(profileId) || !isCurrent()) throw Error('Gleamstep gathering is unavailable');
  const scope = {worldId:'world:'+base.seed,profileId,generation:'frontier-survival-v1'};
  const identify = (cell,cycle) => ({world:scope.worldId,profile:profileId,actor:actorId,attempt:claim(cell,cycle),source,kind:'foraging',cell});
  const evidence = (cell,epoch,cycle) => ({version:HARVEST_VERSION,...identify(cell,cycle),expectedRevision:epoch,outcome:'harvest-request'});
  const outcome = (cell,readyAt) => JSON.stringify({kind:'harvest-collected',cell,itemId:gleamstepFiber.id,quantity:1,
    ...(readyAt===null?{}:{readyAt})});
  let revision = 0, inventory = readPrivateInventory(initialState,actorId), harvested = new Map();
  let adventureEvents=Object.freeze([]);
  let pending = null, pendingTime = null, crafting = null, inFlight = false, disposed = false;
  const available = () => !disposed && isCurrent() === true;
  function observation(attempt) {
    const target = available() && readTarget();
    if (!target || !sameCell(target.cell,attempt.cell)) return null;
    const cycle=nextCycle(harvested.get(worldKey(...target.cell)),readTime());
    if (cycle===null || claim(target.cell,cycle)!==attempt.attempt) return null;
    return {...identify(target.cell,cycle),revision:target.revision,distance:target.distance,durationMs:500,
      resident:true,creative:false,placed:false,allowed:true,protected:false,natural:true,
      eligible:true,toolEligible:true,available:true,obstructed:false,sourceClass:'fiber',harvestable:true};
  }
  function grant(raw) {
    const before = readPrivateInventory(raw,actorId);
    if (!before || (before.stock[gleamstepFiber.id] ?? 0) >= gleamstepFiber.stackMax) return null;
    const after = applyPrivateInventoryDelta(before,{itemId:gleamstepFiber.id,playerItemDelta:1});
    return after && replacePrivateInventory(raw,actorId,after);
  }
  const craftEvidence = (pose,worldRevision) => JSON.stringify({elapsedTicks:recipe.durationTicks,worldRevision,pose});
  const atCraftPose = (pose,worldRevision) => available() && readRevision() === worldRevision &&
    JSON.stringify(pose) === JSON.stringify(readCraftPose());
  function planCraft(request,raw) {
    const before = readPrivateInventory(raw,actorId);
    const {pose,worldRevision} = JSON.parse(request.evidence);
    if (!before || request.actorId !== actorId || request.sourceRevision !== String(before.revision) ||
        !Array.isArray(pose) || pose.length !== 3 || !pose.every(Number.isFinite) ||
        !Number.isSafeInteger(worldRevision) || worldRevision < 0 || request.evidence !== craftEvidence(pose,worldRevision)) return null;
    const after = craftPrivateHandcraft(before,recipe,request.attemptId,recipe.durationTicks);
    const state = after && replacePrivateInventory(raw,actorId,after);
    return state && {claim:'craft:'+request.attemptId,state,outcome:privateHandcraftOutcome(recipe,after)};
  }
  function recordHarvest(request,known) {
    const parsed=JSON.parse(request.evidence), modern=Object.hasOwn(parsed,'activity');
    const detail=modern?parsed.activity:parsed, {cell}=detail, epoch=Number(request.sourceRevision);
    if (!naturalRush(world,cell) || request.source!==source || request.actorId!==actorId ||
        !Number.isSafeInteger(epoch) || epoch<0 || request.sourceRevision!==String(epoch)) return null;
    const previous=known.get(worldKey(...cell));
    const cycle=modern?nextCycle(previous,parsed.time):null;
    if (modern?cycle===null:Boolean(previous)) return null;
    const exact=evidence(cell,epoch,cycle);
    if (request.attemptId!==exact.attempt || request.evidence!==JSON.stringify(modern?{activity:exact,time:parsed.time}:exact)) return null;
    return {cell,cycle,readyAt:modern?parsed.time+SKY_DAY_MS:null};
  }
  function project() {
    if (!available()) return false;
    const time=readTime();
    if (!validTime(time)) return false;
    const changes=[];
    for (const {cell,readyAt} of harvested.values()) {
      const mature=readyAt!==null&&time>=readyAt;
      if (mature&&canRenewGleamstepRush(world,cell)) changes.push([...cell,GLEAMSTEP_RUSH_ID]);
      if (!mature&&world.get(...cell)===GLEAMSTEP_RUSH_ID) changes.push([...cell,BLOCK.AIR]);
    }
    return changes.length===0 || projectHarvest(changes)===true;
  }
  const owner = await openGameplayTransactions({indexedDB,scope,
    readContext:()=>({...scope,actorId,mode:'survival',active:available(),writable:available()}),
    canInitialize:available,initialState,
    validateState(raw) {
      const state = JSON.parse(raw);
      return Object.keys(state).every(key => key === 'inventory') && Boolean(readPrivateInventory(raw,actorId));
    },
    plan(request,raw) {
      if (request.source === recipe.id) {
        return crafting && JSON.stringify(request) === JSON.stringify(crafting.request) &&
          atCraftPose(crafting.pose,crafting.worldRevision) ? planCraft(request,raw) : null;
      }
      if (!pending || request.attemptId !== pending.attempt || request.evidence !== JSON.stringify({activity:pending,time:pendingTime}) ||
          observation(pending)?.revision !== pending.expectedRevision) return null;
      const record=recordHarvest(request,harvested);
      if (!record) return null;
      const state = grant(raw);
      return state && {claim:pending.attempt,state,outcome:outcome(record.cell,record.readyAt)};
    }
  });
  const createActivity = () => createHarvestActivity({observe:observation,submit:request => { pending = request; }});
  let activity = createActivity();
  async function refresh() {
    const snapshot = await owner.snapshot();
    if (!snapshot.ok || !available()) return false;
    const saved = JSON.parse(snapshot.raw), known = new Map(), activities=[];
    let replayed = initialState;
    for (const receipt of saved.receipts) {
      const {request} = receipt;
      if (request.source === recipe.id) {
        const plan = planCraft(request,replayed);
        if (!plan || plan.claim !== receipt.claim || plan.outcome !== receipt.outcome) return false;
        replayed = plan.state;
        activities.push(Object.freeze({revision:receipt.revision,claim:receipt.claim,
          kind:'artifice-crafted',sourceRef:recipe.id}));
        continue;
      }
      const record=recordHarvest(request,known);
      if (!record || receipt.claim!==request.attemptId || receipt.outcome!==outcome(record.cell,record.readyAt)) return false;
      known.set(worldKey(...record.cell),record);
      activities.push(Object.freeze({revision:receipt.revision,claim:receipt.claim,
        kind:'gathering-harvested',sourceRef:source}));
      replayed = grant(replayed);
      if (!replayed) return false;
    }
    if (replayed !== saved.state || !available()) return false;
    harvested = known;
    revision = saved.revision;
    inventory = readPrivateInventory(saved.state,actorId);
    adventureEvents=Object.freeze(activities);
    return project();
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
    adventureEvidence:()=>available()?{revision,events:adventureEvents}:null,
    dispose() { disposed = true; owner.close(); },
    renew() { if (!inFlight&&!crafting) return project(); },
    start(now) {
      const observed = available() && readTarget();
      if (crafting || inFlight || !observed) return false;
      const cycle=nextCycle(harvested.get(worldKey(...observed.cell)),readTime());
      return cycle!==null && activity.start(identify(observed.cell,cycle),now).ok;
    },
    working:() => !inFlight && activity.snapshot() !== null,
    async advance(now) {
      if (inFlight || !activity.snapshot()) return null;
      const progress = activity.advance(now);
      if (!progress.ok || progress.stage !== 'ready') return progress.ok ? null : progress;
      if (!activity.finish(now).ok || !pending) return {ok:false};
      inFlight = true;
      try {
        pendingTime=readTime();
        const request = {actorId,source,attemptId:pending.attempt,sourceRevision:String(pending.expectedRevision),
          expectedRevision:revision,evidence:JSON.stringify({activity:pending,time:pendingTime})};
        const committed = await owner.commit(request).catch(() => null);
        const result = committed?.ok ? committed : await owner.recover(request);
        return {ok:await refresh() && result.ok};
      } finally {
        pending = null;
        pendingTime = null;
        inFlight = false;
        activity = createActivity();
      }
    },
    async craft(recipeId) {
      const pose = available() && readCraftPose(), worldRevision = readRevision();
      if (recipeId !== recipe.id || !pose || inFlight || crafting || activity.snapshot()) return false;
      crafting = {pose,worldRevision,request:null};
      try {
        for (let tick=0;tick<recipe.durationTicks;tick++) {
          await new Promise(requestAnimationFrame);
          if (!atCraftPose(pose,worldRevision)) return false;
        }
        const request = {actorId,source:recipe.id,attemptId:crypto.randomUUID(),expectedRevision:revision,
          sourceRevision:String(inventory.revision),evidence:craftEvidence(pose,worldRevision)};
        crafting.request = request;
        const committed = await owner.commit(request).catch(() => null);
        const result = committed?.ok ? committed : await owner.recover(request);
        return await refresh() && result.ok;
      } finally { crafting = null; }
    },
  });
}
