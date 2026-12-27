const material=slug=>'artifice:material:'+slug;
export const frontierMaterial=slug=>material('frontier-'+slug);

const resourceSlugs=Object.freeze([
  'lanterncap-spores','sill-lichen-flakes','fault-fern-curled-fronds','crown-cushion-wax',
  'molted-kite-quill','grazer-shell-scale','fault-raptor-tendon',
  'windcut-banded-slate','gleamstep-rime-quartz','needlewalk-vein-spar'
]);
export const frontierMaterialBindings=Object.freeze(Object.fromEntries(resourceSlugs.map(slug=>
  ['veilreach:resource:'+slug,frontierMaterial(slug)])));

export function defineFrontierRecipe(slug,ingredients,itemId,durationTicks,effect){
  return Object.freeze({
    schemaVersion:1,id:'artifice:recipe:frontier-'+slug,authority:'isolated-candidate',
    stationRef:'artifice:candidate-station:handcraft',durationTicks,
    requirements:Object.freeze({status:'pending-owner-mapping'}),
    unlock:Object.freeze({kind:'candidate-starter'}),
    ingredients:Object.freeze(ingredients.map(([itemId,quantity])=>Object.freeze({itemId,quantity}))),
    outputs:Object.freeze([Object.freeze({itemId,quantity:1})]),
    intendedUse:effect
  });
}

export const frontierSleetLiningRecipe=defineFrontierRecipe('sleet-lining',[
  [frontierMaterial('sleet-tassel'),2],[frontierMaterial('white-lip-lichen'),1],[material('fiber-mat'),1]
],frontierMaterial('sleet-lining'),26,'Add an insulating liner with visible edging for a dark walk back to shelter.');

export const frontierRecipes=Object.freeze([
  defineFrontierRecipe('culture-jar',[
    [frontierMaterial('lanterncap-spores'),2],[material('clay-blank'),1]
  ],frontierMaterial('lamp-culture'),30,'Inoculate a reusable lantern cup with the rooted Hollow fungal culture.'),
  defineFrontierRecipe('lichen-dye',[
    [frontierMaterial('sill-lichen-flakes'),2],[material('stone-grit'),1]
  ],frontierMaterial('lichen-mordant'),18,'Fix a reflective trail color to cloth exposed at the open sill.'),
  defineFrontierRecipe('fern-dressing',[
    [frontierMaterial('fault-fern-curled-fronds'),2],[material('fiber-mat'),1]
  ],'artifice:consumable:frontier-fern-dressing',16,'Use a cooling dressing on minor exposure after an open-air crossing.'),
  defineFrontierRecipe('wax-seal',[
    [frontierMaterial('crown-cushion-wax'),2],[material('plant-fiber'),1]
  ],frontierMaterial('weather-sealant'),16,'Make a roll of waxed fiber for airtight joints and moisture protection.'),
  defineFrontierRecipe('kite-vane',[
    [frontierMaterial('molted-kite-quill'),2],[material('wooden-peg'),1]
  ],frontierMaterial('vane-fletching'),12,'Pair stiff quills to make a visible airflow indicator at the survey station.'),
  defineFrontierRecipe('shell-backing',[
    [frontierMaterial('grazer-shell-scale'),2],[material('fiber-mat'),1]
  ],frontierMaterial('shell-lining'),22,'Overlie small shell scales on a flexible backing for abrasion protection.'),
  defineFrontierRecipe('tendon-line',[
    [frontierMaterial('fault-raptor-tendon'),1],[material('cordage'),1]
  ],frontierMaterial('braided-draw-cord'),20,'Reinforce a hand cord for anchoring small surveying tools.'),
  defineFrontierRecipe('split-slate-marks',[
    [frontierMaterial('windcut-banded-slate'),2],[material('flint-flake'),1]
  ],frontierMaterial('survey-marker-plates'),20,'Cut matching stone plates for finding the way back across the exposed span.'),
  defineFrontierRecipe('cut-wind-window',[
    [frontierMaterial('gleamstep-rime-quartz'),2],[material('stone-grit'),1]
  ],frontierMaterial('rime-sight-window'),24,'Grind a clear quartz window for reading the wind vane from shelter.'),
  defineFrontierRecipe('lap-spar-bearing',[
    [frontierMaterial('needlewalk-vein-spar'),1],[material('stone-grit'),1]
  ],frontierMaterial('spirit-level-bearing'),24,'Prepare the smooth replacement bearing for the recovered Surveyor’s Spirit Level.'),
  defineFrontierRecipe('hollow-lantern',[
    [frontierMaterial('lamp-culture'),1],[material('clay-blank'),1],[frontierMaterial('braided-draw-cord'),1]
  ],'artifice:tool:frontier-hollow-lantern',36,'Carry a short-range light while reading the original cave instrument clues.'),
  defineFrontierRecipe('wind-reader',[
    [frontierMaterial('vane-fletching'),1],[frontierMaterial('lichen-mordant'),1],
    [frontierMaterial('rime-sight-window'),1],[material('splitwood-slat'),1]
  ],'artifice:tool:frontier-wind-reader',23,'Read the local updraft direction from a safe landing or the Needlewatch platform.'),
  defineFrontierRecipe('sealed-gaiters',[
    [frontierMaterial('shell-lining'),1],[frontierMaterial('weather-sealant'),1],[material('cordage'),1]
  ],'artifice:equipment:frontier-sealed-gaiters',32,'Reduce moisture and abrasion during short passages across the exposed aerie.')
]);
