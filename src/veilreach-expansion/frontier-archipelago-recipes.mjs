import {archipelagoFlora} from './frontier-archipelago-flora.mjs';
import {archipelagoMinerals} from './frontier-archipelago-minerals.mjs';
import {defineFrontierRecipe,frontierMaterial} from './frontier-recipes.mjs';

const resourceIds=[...archipelagoFlora.map(plant=>plant.harvest.resource),...archipelagoMinerals.map(ore=>ore.id)];
export const archipelagoMaterialBindings=Object.freeze(Object.fromEntries(resourceIds.map(id=>
  [id,frontierMaterial(id.slice('veilreach:resource:'.length))])));

const local=(slug,quantity=1)=>[frontierMaterial(slug),quantity];
const shared=(slug,quantity=1)=>['artifice:material:'+slug,quantity];

export const archipelagoRecipes=Object.freeze([
  defineFrontierRecipe('damp-wick',[local('rill-lace',2),local('ember-tail-reed'),shared('plant-fiber')],
    frontierMaterial('damp-wick'),21,'Twist a fuel wick that still draws oil after a damp cave passage.'),
  defineFrontierRecipe('map-hinges',[local('milkcup-clover'),local('basin-star',2),shared('fiber-mat')],
    frontierMaterial('map-hinges'),23,'Join trail leaves with fixed alignment marks for folding and unfolding without losing registration.'),
  defineFrontierRecipe('wind-lashing',[local('ridge-hook-sedge',2),local('sill-hemp',2),shared('cordage')],
    frontierMaterial('wind-lashing'),17,'Bind light gear with a sprung knot that can be tightened in exposed wind.'),
  defineFrontierRecipe('etching-polish',[local('ridgeglass-moss'),local('cleft-fluorspar'),shared('stone-grit')],
    frontierMaterial('etching-polish'),26,'Reveal a worn instrument line without widening the etched marks.'),
  defineFrontierRecipe('vane-splint',[local('leeward-needlegrass',2),local('frost-line-tin'),shared('splitwood-slat')],
    frontierMaterial('vane-splint'),19,'Brace a damaged reading vane with a light brace and soldered joint.'),
  defineFrontierRecipe('spring-clasp',[local('storm-clasp'),local('ember-ironstone'),shared('wooden-peg')],
    frontierMaterial('spring-clasp'),25,'Build a detachable climbing-glove grip that catches an exposed handhold.'),
  defineFrontierRecipe('ochre-scriber',[local('sun-drum-poppy'),local('garnet-chert'),shared('wooden-peg')],
    'artifice:tool:frontier-ochre-scriber',29,'Cut bright route marks into an admitted marker block.'),
  defineFrontierRecipe('dusk-survey-ink',[local('crescent-dusk-fern'),local('slitbell-violet'),local('nightwell-threadcup')],
    frontierMaterial('dusk-survey-ink'),27,'Make an archival ink and capillary feed for low-light field records.'),
  defineFrontierRecipe('sight-caddy',[local('facetwort',2),local('dripglass-orchid'),shared('clay-blank')],
    frontierMaterial('sight-caddy'),20,'Build a padded and varnished holder for a replacement sight insert.'),
  defineFrontierRecipe('graded-sight',[local('prism-fringe'),local('honey-opal'),local('sight-caddy')],
    'artifice:tool:frontier-graded-sight',41,'Estimate a sheltered line through a directional sight on the archipelago.'),
  defineFrontierRecipe('cool-lamp-shade',[local('lift-mica',2),local('sunspire-copper-flake'),shared('plant-fiber')],
    frontierMaterial('cool-lamp-shade'),28,'Fold heat-resistant leaves around the existing short-range lamp fitting.'),
  defineFrontierRecipe('sleet-lining',[local('sleet-tassel',2),local('white-lip-lichen'),shared('fiber-mat')],
    frontierMaterial('sleet-lining'),26,'Add an insulating liner with visible edging for a dark walk back to shelter.'),
  defineFrontierRecipe('relay-dial-stencil',[local('echo-filigree'),local('arch-runner',2),local('crown-pyrite')],
    frontierMaterial('relay-dial-stencil'),23,'Transfer original instrument spacing onto a replacement dial with a visible center mark.'),
  defineFrontierRecipe('inscription-wrap',[local('crown-step-thistle'),local('carved-step-bloom'),shared('fiber-mat')],
    frontierMaterial('inscription-wrap'),25,'Cushion a fragile impression and preserve its recorded grooves.'),
  defineFrontierRecipe('drip-filter',[local('seep-ladder-moss',2),local('rust-lantern-rosette'),shared('clay-blank')],
    frontierMaterial('drip-filter'),21,'Make a replaceable marked prefilter for a covered collecting vessel.'),
  defineFrontierRecipe('windward-compass',[local('cliff-lodestone'),local('sunspire-copper-flake'),shared('wooden-peg')],
    'artifice:tool:frontier-windward-compass',38,'Read a repeatable magnetic heading without consuming fuel.')
]);
