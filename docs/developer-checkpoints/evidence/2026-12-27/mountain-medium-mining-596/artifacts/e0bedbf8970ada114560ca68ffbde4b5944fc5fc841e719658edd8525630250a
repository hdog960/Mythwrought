import { createHarvestActivity, HARVEST_VERSION } from '../age-of-harvest/activity.mjs';
import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { applyPrivateInventoryDelta, craftPrivateHandcraft, privateCivilizationActor as actorId, privateHandcraftOutcome,
  grantPrivateBotanicalHarvest, grantPrivateMineralHarvest, privateBotanicalItem, privateHandcraftRecipe, privateInventoryItems,
  privateWaxSeal, privateWeatherSealant, privateSplitSlate, privateSurveyMarkerPlates,
  frontierWindWindow, frontierLichenDye, frontierRimeSightWindow, frontierLichenMordant,
  frontierKiteQuill, frontierKiteVane, frontierVaneFletching, grantPrivateWindcutQuill,
  frontierNeedlebeakFeather, grantPrivateNeedlebeakFeather,
  frontierBellfloatThread, grantPrivateBellfloatThread, bellfloatThreadResource, frontierAshlarBrush, frontierAshlarBrushRecipe,
  frontierSpringhareFleece, grantPrivateSpringhareFleece, springhareFleeceResource,
  frontierWallrunnerPadScale, grantPrivateWallrunnerPadScale, wallrunnerPadScaleResource, grantPrivateFrontierAtmosphere,
  frontierColdSampler, frontierColdSamplerRecipe, frontierSleetLining, frontierWinterHandlingPouch, frontierWinterHandlingPouchRecipe,
  frontierWindReader, frontierWindReaderRecipe, frontierSparBearing, frontierSparBearingRecipe,
  readPrivateInventory, replacePrivateInventory } from '../age-of-integration/private-inventory-ports.mjs';
import { frontierSleetLiningRecipe } from './frontier-recipes.mjs';
import { isGleamstepHarvestGenerator } from '../environment-ground.mjs';
import { GLEAMSTEP_RUSH_ID, veilreachBotanicalId } from '../veilreach/flora.mjs';
import { BLOCK, collides, raycast, worldKey } from '../voxel.mjs';
import { SKY_DAY_MS } from '../world-clock.mjs';
import { windcutKitePerches } from './mounted-windcut-kite.mjs';
import { BELLFLOAT_SPECIES, NEEDLEBEAK_MOLT_SPECIES, SPRINGHARE_SPECIES, WALLRUNNER_SPECIES,
  bellfloatShedPerch, needlebeakMoltPerch, springhareShedPerch, wallrunnerEncounterPerch } from './mounted-surveyed-frontier-fauna.mjs';
import { frontierAncientItem, frontierAncientSource, frontierClayLump, frontierMineralItems, frontierNativeMaterial,
  frontierStarterItems } from './frontier-material-sources.mjs';
import { observeAncientFrontierMaterial, observeArchipelagoOrganic } from './frontier-rare-materials.mjs';
import { frontierAtmosphereBindings, frontierAtmosphereItems, frontierFieldVial, frontierFieldVialRecipe,
  hasFrontierFieldVial, lightDustMarker, lightDustMarkerRecipe, verifyFrontierAtmosphereEvidence } from './frontier-field-vial.mjs';

export { frontierAshlarBrush };

export const gleamstepFiber = privateInventoryItems.find(item => item.id === 'artifice:material:plant-fiber');
export const gleamstepCordageRecipe = privateHandcraftRecipe('artifice:recipe:cordage');
export const gleamstepCordage = privateInventoryItems.find(item => item.id === gleamstepCordageRecipe.outputs[0].itemId);
const flintFlakeRecipe=privateHandcraftRecipe('artifice:recipe:flint-flake');
const flintFlake=privateInventoryItems.find(item=>item.id===flintFlakeRecipe.outputs[0].itemId);
const stoneGritRecipe=privateHandcraftRecipe('artifice:recipe:stone-grit');
const stoneGrit=privateInventoryItems.find(item=>item.id===stoneGritRecipe.outputs[0].itemId);
const fiberMatRecipe=privateHandcraftRecipe('artifice:recipe:fiber-mat');
const fiberMat=privateInventoryItems.find(item=>item.id===fiberMatRecipe.outputs[0].itemId);
const rush = Object.freeze({ slug: 'gleamstep-rush', source: 'harvest:foraging:gleamstep-rush',
  block: GLEAMSTEP_RUSH_ID, item: gleamstepFiber, renewal: SKY_DAY_MS, sourceClass: 'fiber' });
const initialState = '{}';
const needlebeakResource='veilreach:resource:needlebeak-flight-feather';
const padScaleSource='harvest:encounter:wallrunner-pad-scale';
const atmosphereBySource=new Map(frontierAtmosphereBindings.map(binding=>[binding.source,binding]));
const atmosphereByResource=new Map(frontierAtmosphereBindings.map(binding=>[binding.resourceId,binding]));
const coldWeatherReferenceIds = new Set([
  'veilreach:resource:rime-needle-cluster',
  'veilreach:resource:hollowstone-cold-bloom',
].map(id => atmosphereByResource.get(id).item.id));
const atmosphereKey=(binding,cell)=>binding.slug+':'+worldKey(...cell);
const atmosphereClaim=(binding,cell,cycle)=>binding.slug+':'+cell.join(':')+':'+cycle;
const validCell = cell => Array.isArray(cell) && cell.length === 3 && cell.every(Number.isSafeInteger);
const sameCell = (a,b) => validCell(a) && validCell(b) && a.every((value,index) => value === b[index]);
const claim = (binding,cell,cycle) => binding.slug + ':' + cell.join(':') + (cycle===null?'':':'+cycle);
const validTime = time => Number.isSafeInteger(time) && time >= 0 && time <= Number.MAX_SAFE_INTEGER-SKY_DAY_MS;
const harvestKind = binding => binding.kind??'foraging';
const attemptOutcome = Object.freeze({foraging:'harvest-request',mining:'mining-request',woodcutting:'timber-request'});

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

function bindingAt(world, cell) {
  if (naturalRush(world, cell)) return rush;
  if (!validCell(cell)) return null;
  const base = world.base ?? world;
  const row = (base.celestialFrontierBotany??base.celestialFrontierLanterncaps)?.find(row => sameCell(row.cell,cell));
  if(!row)return frontierNativeMaterial(world,cell);
  const {plant}=row,item=privateBotanicalItem(plant.id);
  if(!item)return null;
  const slug=plant.id.slice('veilreach:flora:'.length);
  return {slug,source:'harvest:foraging:'+slug,block:veilreachBotanicalId(plant.id),item,
    renewal:plant.harvest.renewAfter,sourceClass:slug==='hollow-lanterncap'?'fungal':'herb',plantId:plant.id};
}

export function frontierBotanicalItems(world) {
  const base=world.base??world, sources=base.celestialFrontierBotany??base.celestialFrontierLanterncaps??[];
  return [...new Set(sources.map(({plant})=>privateBotanicalItem(plant.id)).filter(Boolean))];
}

export function frontierInventoryCatalog(world) {
  const base=world.base??world, botanical=frontierBotanicalItems(world);
  const rushes=isGleamstepHarvestGenerator(base.generationProfile?.generator);
  const wax=rushes&&botanical.includes(privateBotanicalItem('veilreach:flora:gleamstep-crown-cushion'));
  const mining=Boolean(base.celestialFrontierBotany),kites=windcutKitePerches(world).length>0;
  const ancient=frontierAncientItem(world);
  const boundWedge=mining||Boolean(ancient);
  const canFitBearing=mining&&Boolean(base.celestialFrontierNeedlewalkVault);
  const pegRecipe=privateHandcraftRecipe('artifice:recipe:wooden-peg');
  const peg=privateInventoryItems.find(item=>item.id==='artifice:material:wooden-peg');
  const field=hasFrontierFieldVial(world);
  const wallrunner=wallrunnerEncounterPerch(world);
  const bellfloat=bellfloatShedPerch(world);
  const blank=privateInventoryItems.find(item=>item.id==='artifice:material:clay-blank');
  const slat=privateInventoryItems.find(item=>item.id==='artifice:material:splitwood-slat');
  const slatRecipe=privateHandcraftRecipe('artifice:recipe:splitwood-slat');
  const hasLichen=mining&&botanical.includes(privateBotanicalItem('veilreach:flora:windcut-sill-lichen'));
  const windReader=kites&&hasLichen;
  const canMakeSlat=windReader||ancient?.id==='artifice:material:frontier-lantern-cairn-washer';
  const marker=field&&hasLichen&&base.celestialFrontierArchipelago?.id==='windfold-chain';
  const sleetLining=rushes&&botanical.includes(privateBotanicalItem('veilreach:flora:sleet-tassel'))&&
    botanical.includes(privateBotanicalItem('veilreach:flora:white-lip-lichen'));
  const winterPouch=sleetLining&&field&&wallrunner;
  const atmosphere = field ? frontierAtmosphereItems(world) : [];
  const pouchItems = winterPouch ? atmosphere.filter(({ id }) => coldWeatherReferenceIds.has(id)) : [];
  return {
    ...(pouchItems.length && { stockGroup: {
      requiredItem: frontierWinterHandlingPouch.id, label: 'Winter Handling Pouch',
      itemIds: pouchItems.map(({ id }) => id),
    } }),
    items:[...botanical,...(rushes?[gleamstepFiber,gleamstepCordage]:[]),...(wax?[privateWeatherSealant]:[]),
      ...(boundWedge?frontierStarterItems:[]),
      ...(mining?[...frontierMineralItems,flintFlake,privateSurveyMarkerPlates,stoneGrit,frontierRimeSightWindow]:[]),
      ...(ancient?[ancient]:[]),...(needlebeakMoltPerch(world)?[frontierNeedlebeakFeather]:[]),
      ...(bellfloat?[frontierBellfloatThread,frontierAshlarBrush]:[]),
      ...(springhareShedPerch(world)?[frontierSpringhareFleece]:[]),
      ...(wallrunner?[frontierWallrunnerPadScale]:[]),...(field&&wallrunner?[frontierColdSampler]:[]),
      ...(hasLichen?[frontierLichenMordant]:[]),...(kites?[frontierKiteQuill,frontierVaneFletching]:[]),
      ...(kites||field?[peg]:[]),...(field?[frontierClayLump,blank,frontierFieldVial,...atmosphere]:[]),
      ...(marker?[lightDustMarker]:[]),
      ...(sleetLining?[fiberMat,frontierSleetLining]:[]),...(winterPouch?[frontierWinterHandlingPouch]:[]),
      ...(canMakeSlat?[slat]:[]),...(windReader?[frontierWindReader]:[]),...(canFitBearing?[frontierSparBearing]:[])],
    recipes:[...(rushes?[gleamstepCordageRecipe]:[]),...(wax?[privateWaxSeal]:[]),
      ...(boundWedge?[privateHandcraftRecipe('artifice:recipe:bound-wedge')]:[]),
      ...(mining?[flintFlakeRecipe,privateSplitSlate,stoneGritRecipe,frontierWindWindow]:[]),
      ...(hasLichen?[frontierLichenDye]:[]),...(kites||field?[pegRecipe]:[]),...(kites?[frontierKiteVane]:[]),
      ...(field?[privateHandcraftRecipe('artifice:recipe:clay-blank'),frontierFieldVialRecipe]:[]),
      ...(field&&wallrunner?[frontierColdSamplerRecipe]:[]),
      ...(bellfloat?[frontierAshlarBrushRecipe]:[]),
      ...(marker?[lightDustMarkerRecipe]:[]),
      ...(sleetLining?[fiberMatRecipe,frontierSleetLiningRecipe]:[]),...(winterPouch?[frontierWinterHandlingPouchRecipe]:[]),
      ...(canMakeSlat?[slatRecipe]:[]),...(windReader?[frontierWindReaderRecipe]:[]),...(canFitBearing?[frontierSparBearingRecipe]:[])],
  };
}

function originalCell(world, cell) {
  const base = world.base ?? world;
  return !world.edits?.has(worldKey(...cell)) && !hasConstruction(world,cell) &&
    world.get(...cell) === base.naturalAndLandmarkBlock(...cell);
}

function support(cell) { return [cell[0], cell[1] - 1, cell[2]]; }

export function canRenewGleamstepRush(world,cell) {
  if (!naturalRush(world,cell) || world.get(...cell)!==BLOCK.AIR || world.edits?.get(worldKey(...cell))!==BLOCK.AIR ||
      hasConstruction(world,cell)) return false;
  return originalCell(world,support(cell));
}

export function observeFrontierHarvest({world,player,eye,direction,residentAt,creative,revision,tool=null}) {
  if (creative !== false || !player?.onGround || !Number.isSafeInteger(revision) || revision < 0 ||
      !collides(world,player.x,player.feet-.025,player.z)) return null;
  const hit = raycast(world,eye,direction,6);
  const cell = hit?.hit;
  const binding = bindingAt(world,cell);
  if (!binding || world.get(...cell) !== binding.block || binding.tool&&binding.tool!==tool) return null;
  for (const point of [cell,...(binding.witness??[support(cell)])]) {
    if (!residentAt(...point) || !originalCell(world,point)) return null;
  }
  if(binding.preserve&&observeAncientFrontierMaterial({source:frontierAncientSource(world),world,eye,direction,
    mode:'survival',tool,isResident:residentAt,verifyAction:({cell:sample})=>sameCell(sample,cell)})?.id!==binding.resourceId)
    return null;
  return {cell,distance:hit.distance,revision};
}

export function observeGleamstepFiber(options) {
  const observed = observeFrontierHarvest(options);
  return observed && naturalRush(options.world,observed.cell) ? observed : null;
}

export async function openGleamstepHarvest({indexedDB,world,isCurrent,readTarget,projectHarvest,readCraftPose,readRevision,readTime,
  canRenewBotany=()=>false,readEquipped=()=>null,readNearbyMolts=()=>[],readEncounterYield=()=>null,readAtmosphere=()=>null,
  temporalCapture}) {
  const base = world.base ?? world;
  const profileId = base.generationProfile?.generator;
  if ((!isGleamstepHarvestGenerator(profileId) && !base.celestialFrontierBotany && !base.celestialFrontierLanterncaps) || !isCurrent())
    throw Error('Frontier gathering is unavailable');
  const scope = {worldId:'world:'+base.seed,profileId,generation:'frontier-survival-v1'};
  const recipes = new Map(frontierInventoryCatalog(world).recipes.map(recipe=>[recipe.id,recipe]));
  const identify = (binding,cell,cycle) => ({world:scope.worldId,profile:profileId,actor:actorId,
    attempt:claim(binding,cell,cycle),source:binding.source,kind:harvestKind(binding),cell});
  const evidence = (binding,cell,epoch,cycle) => ({version:HARVEST_VERSION,...identify(binding,cell,cycle),expectedRevision:epoch,
    outcome:attemptOutcome[harvestKind(binding)]});
  const outcome = ({binding,cell,readyAt}) => JSON.stringify({kind:'harvest-collected',cell,itemId:binding.item.id,quantity:1,
    ...(readyAt===null?{}:{readyAt})});
  let revision = 0, inventory = readPrivateInventory(initialState,actorId), harvested = new Map();
  const kitePerches=windcutKitePerches(world), needlebeak=needlebeakMoltPerch(world), bellfloat=bellfloatShedPerch(world);
  const wallrunner=wallrunnerEncounterPerch(world),springhare=springhareShedPerch(world);
  const actorPattern=new RegExp('^mob-'+(base.seed>>>0).toString(36)+'-[1-9a-z][0-9a-z]*$');
  const molt=kitePerches.length?{perches:kitePerches,source:'harvest:foraging:windcut-kite-molt',prefix:'kite-molt',
    item:frontierKiteQuill,grant:grantPrivateWindcutQuill,label:'Collect molted quill'}:
    needlebeak?{perches:[needlebeak],source:'harvest:foraging:needlebeak-flight-feather',prefix:'needlebeak-flight-feather',
      item:frontierNeedlebeakFeather,grant:grantPrivateNeedlebeakFeather,label:'Collect Flight Feather',resourceId:needlebeakResource,
      species:NEEDLEBEAK_MOLT_SPECIES,kind:'verified-molt'}:
      bellfloat?{perches:[bellfloat],source:'harvest:foraging:bellfloat-thread',prefix:'bellfloat-thread',
        item:frontierBellfloatThread,grant:grantPrivateBellfloatThread,label:'Collect Bellfloat Thread',resourceId:bellfloatThreadResource,
        species:BELLFLOAT_SPECIES,kind:'verified-shed'}:
        springhare?{perches:[springhare],source:'harvest:foraging:springhare-fleece',prefix:'springhare-fleece',
          item:frontierSpringhareFleece,grant:grantPrivateSpringhareFleece,label:'Collect Springhare Fleece',
          resourceId:springhareFleeceResource,species:SPRINGHARE_SPECIES,kind:'verified-shed',grounded:true}:null;
  let quills=new Map(),pendingMolt=null;
  let settledEncounters=new Set(),pendingEncounter=null;
  let atmosphereSamples=new Map(),pendingAtmosphere=null;
  const hasFieldVial=recipes.has(frontierFieldVialRecipe.id);
  let adventureEvents=Object.freeze([]);
  let sourceEvents=Object.freeze([]);
  let gatheringWitnesses=new Map();
  let pending = null, pendingTime = null, crafting = null, inFlight = false, disposed = false;
  const available = () => !disposed && isCurrent() === true;
  function observation(attempt) {
    const target = available() && readTarget();
    if (!target || !sameCell(target.cell,attempt.cell)) return null;
    const binding = bindingAt(world,target.cell);
    const cycle=nextCycle(harvested.get(worldKey(...target.cell)),readTime());
    if (!binding || cycle===null || claim(binding,target.cell,cycle)!==attempt.attempt ||
        binding.tool&&(readEquipped()!==binding.tool||!(inventory.stock[binding.tool]>0))) return null;
    return {...identify(binding,target.cell,cycle),revision:target.revision,distance:target.distance,durationMs:500,
      resident:true,creative:false,placed:false,allowed:true,protected:false,natural:true,
      eligible:true,toolEligible:true,available:true,obstructed:false,sourceClass:binding.sourceClass,harvestable:true,
      extractionAllowed:true};
  }
  function grant(raw, {binding}) {
    const before = readPrivateInventory(raw,actorId);
    if (!before || (before.stock[binding.item.id] ?? 0) >= binding.item.stackMax ||
        binding.tool&&!(before.stock[binding.tool]>0)) return null;
    const after = binding.plantId ? grantPrivateBotanicalHarvest(before,binding.plantId) :
      binding.tool ? grantPrivateMineralHarvest(before,binding.item.id) :
      applyPrivateInventoryDelta(before,{itemId:binding.item.id,playerItemDelta:1});
    return after && replacePrivateInventory(raw,actorId,after);
  }
  const craftEvidence = (recipe,pose,worldRevision) => JSON.stringify({elapsedTicks:recipe.durationTicks,worldRevision,pose});
  const atCraftPose = (pose,worldRevision) => available() && readRevision() === worldRevision &&
    JSON.stringify(pose) === JSON.stringify(readCraftPose());
  function moltIdentity(origin,bird,landedAt,takenAt,previous,airborneAt){
    const cycle=nextCycle(previous,takenAt);
    if(cycle===null||!validTime(landedAt)||landedAt>takenAt||previous&&landedAt<previous.readyAt||
       !/^mob-[a-z0-9]+-[a-z0-9]+$/.test(bird)||
       !molt.perches.some(point=>Array.isArray(origin)&&origin.length===3&&point.every((value,axis)=>value===origin[axis]))||
       molt.resourceId&&(!validTime(airborneAt)||airborneAt>=landedAt))return null;
    const key=origin.join(':'),coordinates=molt.resourceId?origin.map(Math.floor).join(':'):key;
    const attemptId=molt.prefix+':'+coordinates+':'+cycle;
    return {key,attemptId,cycle,readyAt:takenAt+SKY_DAY_MS,
      evidence:JSON.stringify({origin,bird,landedAt,takenAt,...(molt.resourceId?{airborneAt}:{})})};
  }
  function springhareShedIdentity({origin,creature,walkedAt,shedAt},takenAt,previous){
    const cycle=nextCycle(previous,takenAt);
    if(cycle===null||typeof creature!=='string'||!actorPattern.test(creature)||!validTime(walkedAt)||!validTime(shedAt)||walkedAt>=shedAt||
       shedAt>takenAt||previous&&shedAt<previous.readyAt||
       !molt.perches.some(point=>Array.isArray(origin)&&origin.length===3&&point.every((value,axis)=>value===origin[axis])))return null;
    const key=origin.join(':'),attemptId=molt.prefix+':'+origin.map(Math.floor).join(':')+':'+cycle;
    return {key,attemptId,cycle,readyAt:takenAt+SKY_DAY_MS,
      evidence:JSON.stringify({origin,creature,walkedAt,shedAt,takenAt})};
  }
  function observedMoltIdentity(witness,takenAt,known){
    if(!Array.isArray(witness.origin))return null;
    const previous=known.get(witness.origin.join(':'));
    return molt.grounded?springhareShedIdentity(witness,takenAt,previous):
      moltIdentity(witness.origin,witness.bird,witness.landedAt,takenAt,previous,witness.airborneAt);
  }
  function currentMolt(){
    if(!available()||!molt||(inventory.stock[molt.item.id]??0)>=molt.item.stackMax)return null;
    const takenAt=readTime();
    for(const witness of readNearbyMolts()){
      const {species}=witness;
      if(molt.resourceId){
        const source={profile:base.upperSourceProfile,archipelago:base.celestialFrontierArchipelago};
        const receipt={profile:source.profile,species,kind:molt.kind,mode:'survival'};
        if(observeArchipelagoOrganic({source,receipt,verifyYield:row=>row===receipt&&species===molt.species})
          ?.id!==molt.resourceId)continue;
      }
      const proof=observedMoltIdentity(witness,takenAt,quills);
      if(proof)return proof;
    }
    return null;
  }
  function replayMolt(request,raw,known){
    const witness=JSON.parse(request.evidence),epoch=Number(request.sourceRevision);
    if(request.actorId!==actorId||!Number.isSafeInteger(epoch)||epoch<0||
       request.sourceRevision!==String(epoch))return null;
    const proof=observedMoltIdentity(witness,witness.takenAt,known);
    if(!proof||request.attemptId!==proof.attemptId||request.evidence!==proof.evidence)return null;
    const inventory=molt.grant(readPrivateInventory(raw,actorId));
    const state=inventory&&replacePrivateInventory(raw,actorId,inventory);
    return state&&{proof,claim:proof.attemptId,state,outcome:JSON.stringify({kind:'harvest-collected',
      origin:witness.origin,itemId:molt.item.id,quantity:1,readyAt:proof.readyAt})};
  }
  function atMolt(request){
    if(!available()||!pendingMolt||readRevision()!==Number(request.sourceRevision)||
       JSON.stringify(request)!==JSON.stringify(pendingMolt))return false;
    if(molt.grounded){
      const {takenAt}=JSON.parse(request.evidence);
      return readNearbyMolts(request).some(witness=>witness.species===molt.species&&
        observedMoltIdentity(witness,takenAt,quills)?.evidence===request.evidence);
    }
    const {origin,bird,landedAt,airborneAt}=JSON.parse(request.evidence);
    return readNearbyMolts(request).some(proof=>proof.bird===bird&&proof.landedAt===landedAt&&
      (!molt.resourceId||proof.airborneAt===airborneAt&&proof.species===molt.species)&&
      proof.origin.every((value,axis)=>value===origin[axis]));
  }
  function padScaleProof(witness){
    const {species,actorId:creature,origin,point,healthBefore,revision}=witness??{};
    // The creature host can use the active dungeon's opaque source revision.
    // The Gathering transaction checks its own voxel epoch independently.
    const validRevision=Number.isSafeInteger(revision)&&revision>=0||
      typeof revision==='string'&&revision.length>0&&revision.length<=64;
    if(!wallrunner||species!==WALLRUNNER_SPECIES||typeof creature!=='string'||!actorPattern.test(creature)||
       !Array.isArray(origin)||origin.length!==3||!wallrunner.every((value,axis)=>value===origin[axis])||
       !Array.isArray(point)||point.length!==3||!point.every(Number.isFinite)||
       !Number.isFinite(healthBefore)||healthBefore<=0||healthBefore>4||!validRevision)return null;
    return {species,actorId:creature,origin,point,healthBefore,revision,sourceVersion:base.upperSourceProfile.sourceVersion};
  }
  function readPadScale(request){
    if(!wallrunner||!available()||(inventory.stock[frontierWallrunnerPadScale.id]??0)>=frontierWallrunnerPadScale.stackMax)return null;
    const proof=padScaleProof(readEncounterYield(request));
    if(!proof||settledEncounters.has(proof.actorId))return null;
    const source={profile:base.upperSourceProfile,archipelago:base.celestialFrontierArchipelago};
    const receipt={kind:'verified-encounter-yield',mode:'survival',profile:source.profile,species:proof.species};
    return observeArchipelagoOrganic({source,receipt,verifyYield:row=>row===receipt})?.id===wallrunnerPadScaleResource?proof:null;
  }
  function atEncounter(request){
    return Boolean(pendingEncounter&&request?.source===padScaleSource&&JSON.stringify(request)===JSON.stringify(pendingEncounter)&&
      request.sourceRevision===String(readRevision())&&request.evidence===JSON.stringify(readPadScale(request)));
  }
  function planPadScale(request,raw,known){
    const proof=padScaleProof(JSON.parse(request.evidence)),gatheringEpoch=Number(request.sourceRevision);
    if(!proof||known.has(proof.actorId)||request.actorId!==actorId||request.attemptId!==proof.actorId||
       !Number.isSafeInteger(gatheringEpoch)||gatheringEpoch<0||request.sourceRevision!==String(gatheringEpoch)||
       request.evidence!==JSON.stringify(proof))return null;
    const inventory=grantPrivateWallrunnerPadScale(readPrivateInventory(raw,actorId));
    const state=inventory&&replacePrivateInventory(raw,actorId,inventory);
    return state&&{proof,claim:'wallrunner-pad-scale:'+proof.actorId,state,
      outcome:JSON.stringify({kind:'harvest-collected',creature:proof.actorId,itemId:frontierWallrunnerPadScale.id,quantity:1})};
  }
  function currentAtmosphere(){
    if(!hasFieldVial||!available()||readEquipped()!==frontierFieldVial.id||!inventory.stock[frontierFieldVial.id])return null;
    const observation=readAtmosphere();
    if(!observation)return null;
    const {resourceId,cell,phaseMs,sourceVersion}=observation,binding=atmosphereByResource.get(resourceId);
    if(!binding||(inventory.stock[binding.item.id]??0)>=binding.item.stackMax)return null;
    const takenAt=readTime(),cycle=nextCycle(atmosphereSamples.get(atmosphereKey(binding,cell)),takenAt);
    return cycle===null?null:{binding,evidence:{cell,phaseMs,sourceVersion,takenAt,cycle}};
  }
  function planAtmosphere(request,raw,known,binding){
    const {cell,phaseMs,sourceVersion,takenAt,cycle}=JSON.parse(request.evidence);
    const epoch=Number(request.sourceRevision),before=readPrivateInventory(raw,actorId);
    if(!hasFieldVial||request.actorId!==actorId||!before?.stock[frontierFieldVial.id]||
       !Number.isSafeInteger(epoch)||epoch<0||request.sourceRevision!==String(epoch)||
       !Number.isSafeInteger(phaseMs)||!verifyFrontierAtmosphereEvidence(world,{cell,phaseMs,sourceVersion},binding.resourceId))return null;
    const key=atmosphereKey(binding,cell),expected=nextCycle(known.get(key),takenAt);
    if(expected===null||cycle!==expected||request.attemptId!==atmosphereClaim(binding,cell,cycle)||
       request.evidence!==JSON.stringify({cell,phaseMs,sourceVersion,takenAt,cycle}))return null;
    const readyAt=takenAt+SKY_DAY_MS;
    const inventory=grantPrivateFrontierAtmosphere(before,binding.resourceId),state=inventory&&replacePrivateInventory(raw,actorId,inventory);
    return state&&{key,sample:{cycle,readyAt},claim:request.attemptId,state,
      outcome:JSON.stringify({kind:'harvest-collected',cell,itemId:binding.item.id,quantity:1,readyAt})};
  }
  function atAtmosphere(request){
    if(!pendingAtmosphere||JSON.stringify(request)!==JSON.stringify(pendingAtmosphere)||
       readRevision()!==Number(request.sourceRevision))return false;
    const current=currentAtmosphere();
    if(current?.binding.source!==request.source)return false;
    const expected=JSON.parse(request.evidence);
    return sameCell(current.evidence.cell,expected.cell)&&current.evidence.sourceVersion===expected.sourceVersion&&
      current.evidence.cycle===expected.cycle;
  }
  function planCraft(recipe,request,raw) {
    const before = readPrivateInventory(raw,actorId);
    const {pose,worldRevision} = JSON.parse(request.evidence);
    if (!before || request.actorId !== actorId || request.sourceRevision !== String(before.revision) ||
        !Array.isArray(pose) || pose.length !== 3 || !pose.every(Number.isFinite) ||
        !Number.isSafeInteger(worldRevision) || worldRevision < 0 || request.evidence !== craftEvidence(recipe,pose,worldRevision)) return null;
    const after = craftPrivateHandcraft(before,recipe,request.attemptId,recipe.durationTicks);
    const state = after && replacePrivateInventory(raw,actorId,after);
    return state && {claim:'craft:'+request.attemptId,state,outcome:privateHandcraftOutcome(recipe,after)};
  }
  function recordHarvest(request,known) {
    const parsed=JSON.parse(request.evidence), modern=Object.hasOwn(parsed,'activity');
    const detail=modern?parsed.activity:parsed, {cell}=detail, epoch=Number(request.sourceRevision);
    const binding=bindingAt(world,cell);
    if (!binding || !modern&&binding!==rush || request.source!==binding.source || request.actorId!==actorId ||
        !Number.isSafeInteger(epoch) || epoch<0 || request.sourceRevision!==String(epoch)) return null;
    const previous=known.get(worldKey(...cell));
    const cycle=modern?nextCycle(previous,parsed.time):null;
    if (modern?cycle===null:Boolean(previous)) return null;
    const readyAt=modern&&binding.renewal!==null?parsed.time+binding.renewal:null;
    if(readyAt!==null&&!Number.isSafeInteger(readyAt))return null;
    const exact=evidence(binding,cell,epoch,cycle);
    if (request.attemptId!==exact.attempt || request.evidence!==JSON.stringify(modern?{activity:exact,time:parsed.time}:exact)) return null;
    return {binding,cell,cycle,readyAt,takenAt:modern?parsed.time:null};
  }
  function projectableChanges(renewOnly = false) {
    if (!available()) return null;
    const time=readTime();
    if (!validTime(time)) return null;
    const changes=[];
    for (const {binding,cell,readyAt} of harvested.values()) {
      if(binding.preserve)continue;
      const mature=readyAt!==null&&time>=readyAt;
      if (mature) {
        const admitted = binding === rush ? canRenewGleamstepRush(world,cell) :
          world.get(...cell)===BLOCK.AIR && world.edits?.get(worldKey(...cell))===BLOCK.AIR &&
          !hasConstruction(world,cell) && originalCell(world,support(cell)) && canRenewBotany(cell);
        if (admitted) changes.push([...cell,binding.block]);
      } else if (!renewOnly && world.get(...cell)===binding.block && (binding === rush || originalCell(world,cell))) {
        changes.push([...cell,BLOCK.AIR]);
      }
    }
    return changes;
  }
  const owner = await openGameplayTransactions({indexedDB,scope,
    readContext:()=>({...scope,actorId,mode:'survival',active:available(),writable:available()}),
    canInitialize:available,initialState,
    validateState(raw) {
      const state = JSON.parse(raw);
      return Object.keys(state).every(key => key === 'inventory') && Boolean(readPrivateInventory(raw,actorId));
    },
    commitGuard(_prior,_next,request){
      if(atmosphereBySource.has(request?.source))return atAtmosphere(request);
      if(request?.source===padScaleSource)return atEncounter(request);
      return !molt||request?.source!==molt.source||atMolt(request);
    },
    plan(request,raw) {
      if(request.source===padScaleSource){
        const planned=atEncounter(request)&&planPadScale(request,raw,settledEncounters);
        return planned&&{claim:planned.claim,state:planned.state,outcome:planned.outcome};
      }
      const atmosphere=atmosphereBySource.get(request.source);
      if(atmosphere){
        const planned=atAtmosphere(request)&&planAtmosphere(request,raw,atmosphereSamples,atmosphere);
        return planned&&{claim:planned.claim,state:planned.state,outcome:planned.outcome};
      }
      if(request.source===molt?.source){
        if(!atMolt(request))return null;
        const planned=replayMolt(request,raw,quills);
        return planned&&{claim:planned.claim,state:planned.state,outcome:planned.outcome};
      }
      const recipe=recipes.get(request.source);
      if (recipe) {
        return crafting && JSON.stringify(request) === JSON.stringify(crafting.request) &&
          atCraftPose(crafting.pose,crafting.worldRevision) ? planCraft(recipe,request,raw) : null;
      }
      if (!pending || request.attemptId !== pending.attempt || request.evidence !== JSON.stringify({activity:pending,time:pendingTime}) ||
          observation(pending)?.revision !== pending.expectedRevision) return null;
      const record=recordHarvest(request,harvested);
      if (!record) return null;
      const state = grant(raw,record);
      return state && {claim:pending.attempt,state,outcome:outcome(record)};
    }
  });
  const createActivity = () => createHarvestActivity({observe:observation,submit:request => { pending = request; }});
  const temporalGathering = temporalCapture && {
    owner,
    ledger: 'gi2:frontier-gathering',
    map(accepted, row, ownerState) {
      const savedInventory = readPrivateInventory(ownerState, actorId);
      const recipe = recipes.get(row.request.source);
      if(recipe){
        if(!savedInventory||privateHandcraftOutcome(recipe,savedInventory)!==row.outcome)
          throw Error('Original handcraft receipt could not be projected');
        const items=[...new Set([...recipe.ingredients,...recipe.outputs].map(({itemId})=>itemId))];
        const equipped=temporalCapture.session.actorState(temporalCapture.session.player.id)?.equipment.get('frontier-tool');
        return {domain:'craft',operation:'frontier-handcraft',outcome:accepted,
          inventory:items.map(id=>[id,savedInventory.stock[id]?{count:savedInventory.stock[id]}:null]),
          equipment:equipped&&!savedInventory.stock[equipped.itemId]?[['frontier-tool',null]]:[]};
      }
      const quantity = savedInventory?.stock[accepted.itemId];
      if (accepted.kind !== 'harvest-collected' || accepted.quantity !== 1 || !Number.isSafeInteger(quantity) || quantity < 1)
        throw Error('Original gathering receipt could not be projected');
      const item = atmosphereBySource.get(row.request.source)?.item ??
        (row.request.source === padScaleSource ? frontierWallrunnerPadScale : row.request.source === molt?.source ? molt.item : null);
      const inventory = [[accepted.itemId, { count: quantity }]];
      const binding = item ? null : bindingAt(world, accepted.cell);
      if ((item ?? binding?.item)?.id !== accepted.itemId || (binding && binding.source !== row.request.source))
        throw Error('Original gathering receipt no longer matches its source');
      if (item || binding.preserve)
        return { domain: 'gather', operation: 'frontier-yield', inventory, outcome: accepted };
      return { domain:'gather',operation:'base-voxel',inventory,
        outcome:{cell:accepted.cell,before:binding.block,after:BLOCK.AIR} };
    },
    project({ operation, outcome }) {
      if(operation!=='base-voxel')return;
      const { cell, before, after } = outcome;
      const block = world.get(...cell);
      if (block !== after && (block !== before || !projectHarvest([[...cell, after]])))
        throw Error('Original gathered cell no longer fits its accepted outcome');
    },
  };
  async function commitAttempt(request) {
    if (temporalCapture) return temporalCapture.commitOwner(temporalGathering, request);
    const committed = await owner.commit(request).catch(() => null);
    return committed?.ok ? committed : owner.recover(request);
  }
  let activity = createActivity();
  async function refresh() {
    const snapshot = await owner.snapshot();
    if (!snapshot.ok || !available()) return false;
    const saved = JSON.parse(snapshot.raw), known = new Map(), knownQuills=new Map(), knownAtmosphere=new Map(),
      knownEncounters=new Set(),activities=[],sources=new Map();
    const witnesses=new Map();
    let replayed = initialState;
    for (const receipt of saved.receipts) {
      const {request} = receipt;
      if(request.source===padScaleSource){
        const planned=planPadScale(request,replayed,knownEncounters);
        if(!planned||planned.claim!==receipt.claim||planned.outcome!==receipt.outcome)return false;
        replayed=planned.state;
        knownEncounters.add(planned.proof.actorId);
        activities.push(Object.freeze({revision:receipt.revision,claim:receipt.claim,kind:'gathering-harvested',sourceRef:padScaleSource}));
        if(!sources.has(wallrunnerPadScaleResource))sources.set(wallrunnerPadScaleResource,Object.freeze({
          resourceId:wallrunnerPadScaleResource,revision:receipt.revision,claim:receipt.claim,
        }));
        continue;
      }
      const atmosphere=atmosphereBySource.get(request.source);
      if(atmosphere){
        const planned=planAtmosphere(request,replayed,knownAtmosphere,atmosphere);
        if(!planned||planned.claim!==receipt.claim||planned.outcome!==receipt.outcome)return false;
        replayed=planned.state;
        knownAtmosphere.set(planned.key,planned.sample);
        const {resourceId}=atmosphere;
        activities.push(Object.freeze({revision:receipt.revision,claim:receipt.claim,kind:'gathering-harvested',sourceRef:atmosphere.source}));
        if(!sources.has(resourceId))
          sources.set(resourceId,Object.freeze({resourceId,revision:receipt.revision,claim:receipt.claim}));
        continue;
      }
      if(request.source===molt?.source){
        const planned=replayMolt(request,replayed,knownQuills);
        if(!planned||planned.claim!==receipt.claim||planned.outcome!==receipt.outcome)return false;
        replayed=planned.state;
        knownQuills.set(planned.proof.key,planned.proof);
        activities.push(Object.freeze({revision:receipt.revision,claim:receipt.claim,
          kind:'gathering-harvested',sourceRef:molt.source}));
        if(molt.resourceId&&!sources.has(molt.resourceId))
          sources.set(molt.resourceId,Object.freeze({resourceId:molt.resourceId,revision:receipt.revision,claim:receipt.claim}));
        continue;
      }
      const recipe=recipes.get(request.source);
      if (recipe) {
        const plan = planCraft(recipe,request,replayed);
        if (!plan || plan.claim !== receipt.claim || plan.outcome !== receipt.outcome) return false;
        replayed = plan.state;
        activities.push(Object.freeze({revision:receipt.revision,claim:receipt.claim,
          kind:'artifice-crafted',sourceRef:recipe.id}));
        if(recipe===frontierFieldVialRecipe&&!sources.has(recipe.id))
          sources.set(recipe.id,Object.freeze({resourceId:recipe.id,revision:receipt.revision,claim:receipt.claim}));
        continue;
      }
      const record=recordHarvest(request,known);
      if (!record || receipt.claim!==request.attemptId || receipt.outcome!==outcome(record)) return false;
      known.set(worldKey(...record.cell),record);
      activities.push(Object.freeze({revision:receipt.revision,claim:receipt.claim,
        kind:'gathering-harvested',sourceRef:record.binding.source}));
      const resourceId=record.binding.resourceId??record.binding.plantId;
      if(resourceId){
        const source=Object.freeze({resourceId,revision:receipt.revision,claim:receipt.claim});
        if(!sources.has(resourceId))sources.set(resourceId,source);
        if(record.takenAt!==null)witnesses.set(resourceId,Object.freeze({...source,takenAt:record.takenAt}));
      }
      replayed = grant(replayed,record);
      if (!replayed) return false;
    }
    if (replayed !== saved.state || !available() || (temporalCapture &&
        temporalCapture.session.canonicalRevision(temporalGathering.ledger) !== saved.revision)) return false;
    harvested = known;
    quills=knownQuills;
    settledEncounters=knownEncounters;
    atmosphereSamples=knownAtmosphere;
    revision = saved.revision;
    inventory = readPrivateInventory(saved.state,actorId);
    adventureEvents=Object.freeze(activities);
    sourceEvents=Object.freeze([...sources.values()]);
    gatheringWitnesses=witnesses;
    if (temporalCapture) return true;
    const changes = projectableChanges();
    return Boolean(changes && (!changes.length || projectHarvest(changes) === true));
  }
  try {
    const snapshot = await owner.read();
    if (!snapshot.ok && (snapshot.reason !== 'missing-profile' || !(await owner.initialize()).ok))
      throw Error('Gleamstep harvest receipt recovery failed');
    if (temporalCapture) await temporalCapture.recoverOwner(temporalGathering);
    if (!await refresh())
      throw Error('Gleamstep harvest receipt recovery failed');
  } catch(error) {
    owner.close();
    throw error;
  }
  return Object.freeze({
    inventory:() => inventory,
    adventureEvidence:()=>available()?{revision,events:adventureEvents}:null,
    resourceEvidence:()=>available()?{scope:{...scope,actorId},events:sourceEvents}:null,
    readGatheringWitness:resourceId=>available()?gatheringWitnesses.get(resourceId)??null:null,
    moltActionLabel:molt?.label??null,
    encounterYieldLabel:wallrunner?'Collect '+frontierWallrunnerPadScale.name:null,
    supportsWindReading:kitePerches.length>0,
    supportsFieldVial:hasFieldVial,
    supportsBoundWedge:recipes.has('artifice:recipe:bound-wedge'),
    supportsLightDustMarker:recipes.has(lightDustMarkerRecipe.id),
    supportsAshlarBrush:recipes.has(frontierAshlarBrushRecipe.id),
    readAshlarBrush:()=>{
      if(!available()||readEquipped()!==frontierAshlarBrush.id||inventory.stock[frontierAshlarBrush.id]!==1)return null;
      const craft=adventureEvents.find(row=>row.kind==='artifice-crafted'&&row.sourceRef===frontierAshlarBrushRecipe.id);
      return craft?{scope:{...scope,actorId},revision,craft}:null;
    },
    hasWindReader:()=>Boolean(inventory.stock[frontierWindReader.id]),
    moltAvailable:()=>!temporalCapture?.inputBlocked&&!inFlight&&!crafting&&!activity.snapshot()&&currentMolt()!==null,
    async collectMolt(){
      if(temporalCapture?.inputBlocked||inFlight||crafting||activity.snapshot())return {ok:false};
      const proof=currentMolt();
      if(!proof)return {ok:false};
      const request={actorId,source:molt.source,attemptId:proof.attemptId,sourceRevision:String(readRevision()),
        expectedRevision:revision,evidence:proof.evidence};
      inFlight=true;
      pendingMolt=request;
      try{
        const result=await commitAttempt(request);
        return {ok:await refresh()&&result.ok,item:molt.item.name};
      }finally{
        pendingMolt=null;
        inFlight=false;
      }
    },
    encounterYieldAvailable:()=>!temporalCapture?.inputBlocked&&!inFlight&&!crafting&&!activity.snapshot()&&readPadScale()!==null,
    async collectEncounterYield(){
      if(temporalCapture?.inputBlocked||inFlight||crafting||activity.snapshot())return {ok:false};
      const proof=readPadScale();
      if(!proof)return {ok:false};
      const request={actorId,source:padScaleSource,attemptId:proof.actorId,sourceRevision:String(readRevision()),
        expectedRevision:revision,evidence:JSON.stringify(proof)};
      inFlight=true;
      pendingEncounter=request;
      try{
        const result=await commitAttempt(request);
        return {ok:await refresh()&&result.ok,item:frontierWallrunnerPadScale.name};
      }finally{
        pendingEncounter=null;
        inFlight=false;
      }
    },
    availableAtmosphere:()=>!temporalCapture?.inputBlocked&&!inFlight&&!crafting&&!activity.snapshot()?currentAtmosphere()?.binding??null:null,
    async collectAtmosphere(){
      if(temporalCapture?.inputBlocked||inFlight||crafting||activity.snapshot())return null;
      const observed=currentAtmosphere();
      if(!observed)return null;
      const {binding,evidence}=observed;
      const request={actorId,source:binding.source,attemptId:atmosphereClaim(binding,evidence.cell,evidence.cycle),
        sourceRevision:String(readRevision()),expectedRevision:revision,evidence:JSON.stringify(evidence)};
      inFlight=true;
      pendingAtmosphere=request;
      try{
        const result=await commitAttempt(request);
        return await refresh()&&result.ok?binding.item:null;
      }finally{
        pendingAtmosphere=null;
        inFlight=false;
      }
    },
    dispose() { disposed = true; owner.close(); },
    renew() {
      if (inFlight || crafting || temporalCapture?.inputBlocked) return false;
      const changes = projectableChanges(Boolean(temporalCapture));
      if (!changes) return false;
      if (!changes.length) return true;
      return temporalCapture ? temporalCapture.renewFrontierPlants(changes) : projectHarvest(changes);
    },
    start(now) {
      const observed = available() && readTarget();
      if (crafting || inFlight || temporalCapture?.inputBlocked || !observed) return false;
      const binding=bindingAt(world,observed.cell);
      const cycle=nextCycle(harvested.get(worldKey(...observed.cell)),readTime());
      return binding && cycle!==null && activity.start(identify(binding,observed.cell,cycle),now).ok;
    },
    working:() => !inFlight && activity.snapshot() !== null,
    async advance(now) {
      if (inFlight || temporalCapture?.inputBlocked || !activity.snapshot()) return null;
      const progress = activity.advance(now);
      if (!progress.ok || progress.stage !== 'ready') return progress.ok ? null : progress;
      if (!activity.finish(now).ok || !pending) return {ok:false};
      inFlight = true;
      try {
        pendingTime=readTime();
        const binding=bindingAt(world,pending.cell);
        if(!binding)return {ok:false};
        const request = {actorId,source:binding.source,attemptId:pending.attempt,sourceRevision:String(pending.expectedRevision),
          expectedRevision:revision,evidence:JSON.stringify({activity:pending,time:pendingTime})};
        const result=await commitAttempt(request);
        const ok=await refresh() && result.ok;
        return binding===rush ? {ok} : {ok,item:binding.item.name};
      } finally {
        pending = null;
        pendingTime = null;
        inFlight = false;
        activity = createActivity();
      }
    },
    async craft(recipeId) {
      if (temporalCapture?.inputBlocked) return false;
      const pose = available() && readCraftPose(), worldRevision = readRevision(),recipe=recipes.get(recipeId);
      if (!recipe || !pose || inFlight || crafting || activity.snapshot()) return false;
      crafting = {pose,worldRevision,request:null};
      try {
        for (let tick=0;tick<recipe.durationTicks;tick++) {
          await new Promise(requestAnimationFrame);
          if (!atCraftPose(pose,worldRevision)) return false;
        }
        const request = {actorId,source:recipe.id,attemptId:crypto.randomUUID(),expectedRevision:revision,
          sourceRevision:String(inventory.revision),evidence:craftEvidence(recipe,pose,worldRevision)};
        crafting.request = request;
        const result=await commitAttempt(request);
        return await refresh() && result.ok;
      } finally { crafting = null; }
    },
  });
}
