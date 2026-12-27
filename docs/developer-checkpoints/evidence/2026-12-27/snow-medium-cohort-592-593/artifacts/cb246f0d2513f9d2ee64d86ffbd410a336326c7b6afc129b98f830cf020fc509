import {BLOCK,raycast,worldKey} from '../voxel.mjs';
import {SKY_DAY_MS} from '../world-clock.mjs';
import {veilreachSeedRoll} from '../veilreach/generation.mjs';
import {archipelagoEcosystemFor,archipelagoSiteDistance,readArchipelagoEcosystem} from './frontier-ecosystems.mjs';
import {archipelagoWildlife} from './frontier-archipelago-wildlife.mjs';

const wedge='artifice:tool:bound-wedge';
function ancient(slug,name,structure,use){
  return Object.freeze({id:'veilreach:resource:'+slug,name,structure,tool:wedge,classification:'ancient',use});
}
export const ancientFrontierMaterials=Object.freeze([
  ancient('windfold-beam-tenon','Windfold Beam Tenon','fallen-beam-court','Pin a short supported joint in a replacement sighting bar.'),
  ancient('cloudwell-rung-socket','Cloudwell Rung Socket','sheltered-rung-chapel','Measure the original fit of a cup in a sheltered guide.'),
  ancient('skyroot-sight-shim','Skyroot Sight Shim','east-sight-platform','Set a spare scope to the original sight height.'),
  ancient('obsidian-watch-cleat','Obsidian Watch Cleat','lee-rampart','Replace the low tie point in an inspection line.'),
  ancient('harbor-hearth-collar','Harbor Hearth Collar','hearth-overlook','Fit a low fireproof retaining ring to a portable stove.'),
  ancient('cradle-gantry-pin','Cradle Gantry Pin','gantry-yard','Repair a short lifting frame for descending shelves.'),
  ancient('compass-signal-datum','Compass Signal Datum','return-signal-crossover','Reference the paired return markers from a common origin.'),
  ancient('lantern-cairn-washer','Lantern Cairn Washer','halflight-cairns','Protect the face of a memorial impression holder.')
]);

const vial='artifice:tool:frontier-field-vial';
function aerial(slug,name,reliefs,hours,salt,use){
  return Object.freeze({id:'veilreach:resource:'+slug,name,reliefs:Object.freeze(reliefs),hours:Object.freeze(hours),
    salt,tool:vial,classification:'aerial-environment',use});
}
export const aerialFrontierMaterials=Object.freeze([
  aerial('meadow-dawn-dew','Meadow Dawn Dew',['meadow','long-shelf'],[4,8],903,'Thin water-based survey ink without leaving particulate sediment.'),
  aerial('fan-lee-salt','Fan Lee Salt',['scree-fan'],[12,16],904,'Dry a specimen pouch after a damp descent.'),
  aerial('cliff-light-dust','Cliff Light Dust',['cliff','bastion'],[15,20],905,'Give a route stamp a visible edge in the evening.'),
  aerial('rime-needle-cluster','Rime Needle Cluster',['stair'],[3,7],906,'Calibrate a cold-warning vial on its first morning reading.'),
  aerial('seep-condensate','Seep Condensate',['overhang'],[7,12],907,'Wash a blurred sample without dissolving the original pigment.'),
  aerial('basin-nightfall-grit','Basin Nightfall Grit',['caldera','karst-bowl'],[20,24],908,'Charge a low-light marking stick with a contrasting texture.'),
  aerial('ridge-wind-thread','Ridge Wind Thread',['twin-ridge','braided-ridge'],[9,14],909,'Fit a light thread to an unpowered wind indicator.'),
  aerial('hollowstone-cold-bloom','Hollowstone Cold Bloom',['slot-canyon','vaulted-rib'],[18,23],910,'Prepare an opaque insert to distinguish warm and cold instrument samples.')
]);

function organic(slug,speciesId,yieldKind,use){
  const profile=archipelagoWildlife.find(row=>row.species.id===speciesId);
  const id='veilreach:resource:'+slug;
  if(profile?.resource!==id)throw Error('Organic yield lacks an exact species binding');
  return Object.freeze({id,species:speciesId,ecosystem:profile.ecosystem,yieldKind,classification:'organic',use});
}
export const archipelagoOrganicMaterials=Object.freeze([
  organic('needlebeak-flight-feather','frontier-cloudveil-needlebeak','verified-molt','Balance a light direction vane.'),
  organic('springhare-fleece','frontier-skyroot-springhare','verified-shed','Pad a field instrument between its box and carrying cord.'),
  organic('platecrawler-outer-scute','frontier-emberdrift-platecrawler','verified-encounter-yield','Protect a casing against repeated scrape damage.'),
  organic('wallrunner-pad-scale','frontier-frostcrown-wallrunner','verified-encounter-yield','Add grip to the cold side of a handling strap.'),
  organic('bellfloat-thread','frontier-astral-bellfloat','verified-shed','Carry a thin stream of ink through a protected nib.')
]);

function originalMaterialCell(source,world,cell,isResident){
  return isResident(...cell)&&world.get(...cell)===source.get(...cell)&&!world.edits?.has(worldKey(...cell))&&
    !world.getPack2State?.(...cell)&&!world.pack3Runtime?.get?.(cell)&&
    !world.manual14Layer?.get?.(cell)&&!world.pack5Layer?.cell?.(cell);
}

export function observeAncientFrontierMaterial({source,world,eye,direction,tool,mode,isResident,verifyAction}){
  if(mode!=='survival'||!source.structure||typeof verifyAction!=='function')return null;
  const material=ancientFrontierMaterials.find(row=>row.structure===source.structure.id);
  if(!material||tool!==material.tool)return null;
  const hit=raycast(world,eye,direction,5);
  const cell=hit?.hit;
  if(!cell||!cell.every((value,index)=>value===source.structure.signature[index])||
     source.get(...cell)===BLOCK.AIR||!originalMaterialCell(source,world,cell,isResident)||
     verifyAction({cell,tool,structure:source.structure.id,profile:source.profile})!==true)return null;
  return Object.freeze({id:material.id,cell:Object.freeze([...cell])});
}

export function sampleAerialFrontierMaterial(source,cell,phaseMs){
  if(!Array.isArray(cell)||cell.length!==3||!cell.every(Number.isSafeInteger)||
     !Number.isFinite(phaseMs)||phaseMs<0||phaseMs>=SKY_DAY_MS)return null;
  const [x,y,z]=cell;
  if(!readArchipelagoEcosystem(source,x,y,z))return null;
  const island=source.archipelago.islands.find(row=>archipelagoSiteDistance(row,x,z)<=1);
  const distance=archipelagoSiteDistance(island,x,z),hour=phaseMs*24/SKY_DAY_MS;
  if(distance<.42||distance>.84||Math.min(Math.abs(x-island.x),Math.abs(z-island.z))<3)return null;
  return aerialFrontierMaterials.find(row=>row.reliefs.includes(island.relief)&&hour>=row.hours[0]&&
    hour<row.hours[1]&&veilreachSeedRoll(source.profile.seed,x,z,row.salt)<.16)??null;
}

export function observeAerialFrontierMaterial({source,world,cell,clock,mode,tool,isResident,verifyClock,verifyAction}){
  const material=sampleAerialFrontierMaterial(source,cell,clock?.phaseMs);
  if(mode!=='survival'||!material||material.tool!==tool||typeof verifyClock!=='function'||
     typeof verifyAction!=='function'||verifyClock(clock,source.profile)!==true)return null;
  const [x,y,z]=cell;
  if(!originalMaterialCell(source,world,cell,isResident)||
     !originalMaterialCell(source,world,[x,y-1,z],isResident)||
     verifyAction({cell,tool,resource:material.id,profile:source.profile})!==true)return null;
  return Object.freeze({id:material.id,cell:Object.freeze([...cell])});
}

export function observeArchipelagoOrganic({source,receipt,verifyYield}){
  const material=archipelagoOrganicMaterials.find(row=>row.species===receipt?.species);
  if(!material||receipt.mode!=='survival'||receipt.kind!==material.yieldKind||
     !['seed','generator','sourceVersion'].every(key=>receipt.profile?.[key]===source.profile[key])||
     !source.archipelago?.islands.some(row=>archipelagoEcosystemFor(row)?.id===material.ecosystem)||
     typeof verifyYield!=='function'||verifyYield(receipt,material)!==true)return null;
  return Object.freeze({id:material.id,species:material.species});
}
