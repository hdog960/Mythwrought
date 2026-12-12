import {BLOCK,raycast} from '../voxel.mjs';
import {observeFrontierCavern} from './frontier-caverns.mjs';
import {defineFrontierRecipe,frontierMaterial} from './frontier-recipes.mjs';

const local=(slug,count=1)=>[frontierMaterial(slug),count];
const shared=(slug,count=1)=>['artifice:material:'+slug,count];
function specialist(slug,kind,capability,inputs,ticks,use){
  const id='artifice:'+kind+':frontier-'+slug;
  return Object.freeze({id,capability,recipe:defineFrontierRecipe(slug,inputs,id,ticks,use)});
}
const instrument=(...args)=>specialist(args[0],'tool',...args.slice(1));
const gear=(...args)=>specialist(args[0],'equipment',...args.slice(1));

export const frontierSpecialists=Object.freeze([
  instrument('shadow-stylus','recording',[local('cliff-light-dust'),local('dusk-survey-ink'),shared('wooden-peg')],28,
    'Record the outline of a live shadow mark where an ordinary stone marker is too rough.'),
  instrument('span-sight-rod','wayfinding',[local('spirit-level-bearing'),local('crown-pyrite'),shared('splitwood-slat')],34,
    'Read a repeatable angle from a supported span endpoint.'),
  instrument('insulated-sample-lid','processing',[local('lift-mica'),local('springhare-fleece'),shared('clay-blank')],26,
    'Cover a timed frost specimen while retaining its known origin.'),
  instrument('wick-height-jig','illumination',[local('damp-wick'),local('harbor-hearth-collar'),shared('wooden-peg')],25,
    'Hold an original lamp fitting at one testable height during a sheltered reading.'),
  gear('crosswind-cinch','carry',[local('wind-lashing'),local('obsidian-watch-cleat'),shared('cordage')],29,
    'Secure a light load while crossing a native span in a marked wind lane.'),
  gear('lined-exposure-wrap','exposure',[local('sleet-lining'),local('fan-lee-salt'),shared('fiber-mat')],26,
    'Keep a cold, damp gear surface from interfering with one supported observation.'),
  instrument('soil-depth-fork','ecology',[local('garnet-chert'),local('arch-runner'),shared('splitwood-slat')],28,
    'Check the thickness of original supporting soil beside a live root.'),
  instrument('pollen-sheet-press','ecology',[local('crown-step-thistle'),local('meadow-dawn-dew'),shared('fiber-mat')],31,
    'Hold a botanical specimen flat during a grounded survey.'),
  gear('counterweight-cuff','encounter-recovery',[local('cradle-gantry-pin'),local('platecrawler-outer-scute'),shared('cordage')],37,
    'Protect the hauling arm when moving a replacement part after an encounter settles.'),
  instrument('shell-grit-sieve','processing',[local('cleft-fluorspar'),local('etching-polish'),shared('plant-fiber')],28,
    'Separate smooth instrument-polishing grains from coarse stone dust.'),
  instrument('archive-nib-guide','recording',[local('bellfloat-thread'),local('seep-condensate'),shared('wooden-peg')],27,
    'Hold a narrow ink line along an old scale without wetting the surrounding record.'),
  gear('lee-hook-pouch','carry',[local('storm-clasp'),local('crown-cushion-wax'),shared('fiber-mat')],33,
    'Store a light sheath at a safe return rest with a removable hook for field checks.'),
  instrument('slot-roof-slide','wayfinding',[local('windcut-banded-slate'),local('windfold-beam-tenon'),shared('splitwood-slat')],36,
    'Check usable headroom at an original cave mouth from its grounded approach.'),
  instrument('quick-lamp-shutter','illumination',[local('skyroot-sight-shim'),local('cool-lamp-shade'),shared('wooden-peg')],32,
    'Block glare while reading the marked wall of an original chamber.'),
  gear('hollowstone-trail-mask','exposure',[local('hollowstone-cold-bloom'),local('shell-lining'),shared('fiber-mat')],28,
    'Keep loose cave grit out of a narrow stationary observation.'),
  gear('brace-backed-glove','encounter-recovery',[local('platecrawler-outer-scute'),local('wallrunner-pad-scale'),shared('cordage')],32,
    'Hold a grounded footing while moving a rough instrument casing.'),
  instrument('rim-seal-lifter','processing',[local('lantern-cairn-washer'),local('lanterncap-spores'),shared('splitwood-slat')],30,
    'Support a fragile edge while lifting an already settled historical impression.'),
  instrument('lattice-line-tally','recording',[local('map-hinges'),local('needlewalk-vein-spar'),shared('plant-fiber')],29,
    'Keep two recorded route directions distinct when consulting a folded survey card.'),
  instrument('turf-moisture-gauge','ecology',[local('seep-ladder-moss'),local('frost-line-tin'),shared('clay-blank')],34,
    'Set a comparison mark against original rooted moisture conditions.'),
  gear('grade-strap','carry',[local('wind-lashing'),local('cleft-fluorspar'),shared('cordage')],30,
    'Keep a protected field compass against its original carry line.'),
  instrument('outer-spoke-sight','wayfinding',[local('cliff-lodestone'),local('rime-sight-window'),local('compass-signal-datum')],37,
    'Align a sheltered sight between two distinct compass spokes.'),
  instrument('flame-trim-guide','illumination',[local('ember-tail-reed'),local('rime-needle-cluster'),shared('wooden-peg')],31,
    'Set a short lamp opening for a quiet night observation.'),
  gear('dripproof-map-wrap','exposure',[local('seep-ladder-moss'),local('dripglass-orchid'),local('weather-sealant')],34,
    'Shelter a portable route record during a damp return crossing.'),
  instrument('branch-crown-caliper','ecology',[local('needlebeak-flight-feather'),local('garnet-chert'),shared('splitwood-slat')],26,
    'Compare a native twig width from a supported grove floor.'),
  gear('grounding-rest-sash','encounter-recovery',[local('vane-splint'),local('springhare-fleece'),shared('fiber-mat')],31,
    'Keep a travelling repair bundle close while walking back from a bounded encounter area.'),
  instrument('chart-check-tab','recording',[local('basin-nightfall-grit'),local('lantern-cairn-washer'),shared('clay-blank')],25,
    'Mark a completed chapter and distinguish it from the older partial route record.')
]);

export const frontierSpecialistRecipes=Object.freeze(frontierSpecialists.map(row=>row.recipe));

function caveRelic(slug,name,cavern,placement,use){
  return Object.freeze({id:'veilreach:artifact:'+slug,name,cavern,placement,use});
}
export const frontierCaveRelics=Object.freeze([
  caveRelic('cloudwell-tube-gauge','Cloudwell Tube Gauge','cloudwell-tube','Covered ceiling beside the converging tube',
    'Compares the rise of either mouth against the protected reference in the tube.'),
  caveRelic('steps-fault-marker-pin','Steps Fault Marker Pin','steps-fault','Upper lip of the first blind gallery',
    'Distinguishes the inspection end from the much shorter original descent.'),
  caveRelic('underquay-pier-sounding','Underquay Pier Sounding','harbors-underquay','Stone above the retained pier lane',
    'Reports the sheltered route as a loop with an original pier rather than a through cave.'),
  caveRelic('lee-root-drain-tab','Lee-root Drain Tab','lee-root-gallery','Roof joint above the original return turn',
    'Establishes the roof-to-turn reference for the surviving low gallery plan.'),
  caveRelic('keel-tube-bend-rule','Keel Tube Bend Rule','keel-bowl-tube','Retained rib at the blind tube bend',
    'Marks the water-worn returning bend on a field sketch.'),
  caveRelic('lockwater-spur-stop','Lockwater Spur Stop','lockwater-interchange','Ceiling notch of the connected secondary channel',
    'Identifies which of the two channel openings lines up with the basin landmark.')
]);

export function planFrontierCaveRelic(source){
  const landmark=source.cavern?.landmark;
  const relic=frontierCaveRelics.find(row=>row.cavern===landmark?.id);
  if(!relic)return null;
  const [x,feet,z]=landmark.point;
  const target=[x,landmark.roof,z];
  const hit=raycast(source,[x+.5,feet+1.4,z+.5],[0,1,0],5);
  if(!hit?.hit?.every((value,axis)=>value===target[axis])||source.get(...target)===BLOCK.AIR)return null;
  return Object.freeze({...relic,cell:Object.freeze(target)});
}

export function observeFrontierCaveRelic({source,world,player,isResident,mode,verifyInspection}){
  if(mode!=='survival'||typeof verifyInspection!=='function')return null;
  const plan=planFrontierCaveRelic(source);
  if(!plan||observeFrontierCavern(source,world,player,isResident)?.id!==plan.cavern||
     verifyInspection({id:plan.id,profile:source.profile,cell:plan.cell})!==true)return null;
  return Object.freeze({id:plan.id,cavern:plan.cavern,cell:plan.cell});
}
