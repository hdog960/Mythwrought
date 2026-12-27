import {defineFrontierRecipe,frontierMaterial} from './frontier-recipes.mjs';
import {aerialFrontierMaterials,ancientFrontierMaterials,archipelagoOrganicMaterials} from './frontier-rare-materials.mjs';

const materials=[...ancientFrontierMaterials,...aerialFrontierMaterials,...archipelagoOrganicMaterials];
export const frontierFieldBindings=Object.freeze(Object.fromEntries(materials.map(({id})=>
  [id,frontierMaterial(id.slice('veilreach:resource:'.length))])));

const local=(slug,quantity=1)=>[frontierMaterial(slug),quantity];
const shared=(slug,quantity=1)=>['artifice:material:'+slug,quantity];
function tool(slug,inputs,ticks,effect){
  return defineFrontierRecipe(slug,inputs,'artifice:tool:frontier-'+slug,ticks,effect);
}
function equipment(slug,inputs,ticks,effect){
  return defineFrontierRecipe(slug,inputs,'artifice:equipment:frontier-'+slug,ticks,effect);
}

export const frontierFieldRecipes=Object.freeze([
  tool('field-vial',[shared('clay-blank'),shared('cordage'),shared('wooden-peg')],23,
    'Carry a stoppered vessel that verifies a native timed atmospheric sample.'),
  tool('lee-spur-lamp',[local('harbor-hearth-collar'),local('meadow-dawn-dew'),local('damp-wick')],36,
    'Use the narrow warm lamp to light only the lower reading plane of a protected shelter.'),
  tool('sight-brace',[local('skyroot-sight-shim'),local('windfold-beam-tenon'),local('sunspire-copper-flake')],32,
    'Brace a sight against a native support so repeat readings use the same height.'),
  tool('ashlar-brush',[local('bellfloat-thread'),local('lantern-cairn-washer'),shared('splitwood-slat')],25,
    'Free trace dust from a recorded inscription without an ordinary mining stroke.'),
  equipment('padded-sleeve',[local('springhare-fleece'),local('hollowstone-cold-bloom'),shared('fiber-mat')],28,
    'Keep an isolated fragile survey sample from bumping against a hard container.'),
  tool('edge-vane',[local('needlebeak-flight-feather'),local('ridge-wind-thread'),local('compass-signal-datum')],31,
    'Read gust direction from inside a native safe approach strip.'),
  tool('cold-sampler',[local('rime-needle-cluster'),local('wallrunner-pad-scale'),shared('clay-blank')],29,
    'Separate a temperature-reference fragment from an ordinary atmospheric reading.'),
  tool('dry-clamp',[local('fan-lee-salt'),local('obsidian-watch-cleat'),local('platecrawler-outer-scute')],32,
    'Keep a loaded sample tray from sliding at a stationary wind-sheltered footing.'),
  tool('inlet-washer',[local('cloudwell-rung-socket'),local('seep-condensate'),shared('plant-fiber')],27,
    'Rinse a restricted part of a port without disturbing its measuring lip.'),
  tool('plummet-yoke',[local('cradle-gantry-pin'),local('basin-nightfall-grit'),shared('cordage')],35,
    'Hold a plummet steady during a single reading at a protected edge.'),
  tool('light-dust-marker',[local('cliff-light-dust'),shared('stone-grit'),local('lichen-mordant')],24,
    'Leave a high-contrast, reversible trail mark at an admitted survey point.'),
  equipment('seep-case',[local('seep-condensate'),local('springhare-fleece'),local('sight-caddy')],30,
    'Protect a small optical sample during a sheltered descent.'),
  equipment('watch-line-harness',[local('obsidian-watch-cleat'),local('wind-lashing'),shared('fiber-mat')],34,
    'Keep a carried line in position while taking alternate return paths.'),
  equipment('winter-handling-pouch',[local('rime-needle-cluster'),local('wallrunner-pad-scale'),local('sleet-lining')],29,
    'Keep cold-weather reference stones grouped where they can be found quickly.'),
  tool('hearth-tongs',[local('harbor-hearth-collar'),local('ember-ironstone'),shared('splitwood-slat')],33,
    'Lift an admitted hot lamp shade without taking a loose grip on it.'),
  tool('quiet-surface-probe',[local('compass-signal-datum'),local('hollowstone-cold-bloom'),local('etching-polish')],39,
    'Take a second quiet reading without overwriting the original wind measurement.')
]);
