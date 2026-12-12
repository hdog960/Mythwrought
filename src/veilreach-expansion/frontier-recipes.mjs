const material=slug=>'artifice:material:'+slug;
const frontierMaterial=slug=>material('frontier-'+slug);

const resourceSlugs=Object.freeze([
  'lanterncap-spores','sill-lichen-flakes','fault-fern-curled-fronds','crown-cushion-wax',
  'molted-kite-quill','grazer-shell-scale','fault-raptor-tendon',
  'windcut-banded-slate','gleamstep-rime-quartz','needlewalk-vein-spar'
]);
export const frontierMaterialBindings=Object.freeze(Object.fromEntries(resourceSlugs.map(slug=>
  ['veilreach:resource:'+slug,frontierMaterial(slug)])));

function recipe(slug,ingredients,itemId,durationTicks,effect){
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

export const frontierRecipes=Object.freeze([
  recipe('culture-jar',[
    [frontierMaterial('lanterncap-spores'),2],[material('clay-blank'),1]
  ],frontierMaterial('lamp-culture'),30,'Inoculate a reusable lantern cup with the rooted Hollow fungal culture.'),
  recipe('lichen-dye',[
    [frontierMaterial('sill-lichen-flakes'),2],[material('stone-grit'),1]
  ],frontierMaterial('lichen-mordant'),18,'Fix a reflective trail color to cloth exposed at the open sill.'),
  recipe('fern-dressing',[
    [frontierMaterial('fault-fern-curled-fronds'),2],[material('fiber-mat'),1]
  ],'artifice:consumable:frontier-fern-dressing',16,'Use a cooling dressing on minor exposure after an open-air crossing.'),
  recipe('wax-seal',[
    [frontierMaterial('crown-cushion-wax'),2],[material('plant-fiber'),1]
  ],frontierMaterial('weather-sealant'),16,'Make a roll of waxed fiber for airtight joints and moisture protection.'),
  recipe('kite-vane',[
    [frontierMaterial('molted-kite-quill'),2],[material('wooden-peg'),1]
  ],frontierMaterial('vane-fletching'),12,'Pair stiff quills to make a visible airflow indicator at the survey station.'),
  recipe('shell-backing',[
    [frontierMaterial('grazer-shell-scale'),2],[material('fiber-mat'),1]
  ],frontierMaterial('shell-lining'),22,'Overlie small shell scales on a flexible backing for abrasion protection.'),
  recipe('tendon-line',[
    [frontierMaterial('fault-raptor-tendon'),1],[material('cordage'),1]
  ],frontierMaterial('braided-draw-cord'),20,'Reinforce a hand cord for anchoring small surveying tools.'),
  recipe('split-slate-marks',[
    [frontierMaterial('windcut-banded-slate'),2],[material('flint-flake'),1]
  ],frontierMaterial('survey-marker-plates'),20,'Cut matching stone plates for finding the way back across the exposed span.'),
  recipe('cut-wind-window',[
    [frontierMaterial('gleamstep-rime-quartz'),2],[material('stone-grit'),1]
  ],frontierMaterial('rime-sight-window'),24,'Grind a clear quartz window for reading the wind vane from shelter.'),
  recipe('lap-spar-bearing',[
    [frontierMaterial('needlewalk-vein-spar'),1],[material('stone-grit'),1]
  ],frontierMaterial('spirit-level-bearing'),24,'Prepare the smooth replacement bearing for the recovered Surveyor’s Spirit Level.'),
  recipe('hollow-lantern',[
    [frontierMaterial('lamp-culture'),1],[material('clay-blank'),1],[frontierMaterial('braided-draw-cord'),1]
  ],'artifice:tool:frontier-hollow-lantern',36,'Carry a short-range light while reading the original cave instrument clues.'),
  recipe('wind-reader',[
    [frontierMaterial('vane-fletching'),1],[frontierMaterial('lichen-mordant'),1],
    [frontierMaterial('rime-sight-window'),1],[material('splitwood-slat'),1]
  ],'artifice:tool:frontier-wind-reader',23,'Read the local updraft direction from a safe landing or the Needlewatch platform.'),
  recipe('sealed-gaiters',[
    [frontierMaterial('shell-lining'),1],[frontierMaterial('weather-sealant'),1],[material('cordage'),1]
  ],'artifice:equipment:frontier-sealed-gaiters',32,'Reduce moisture and abrasion during short passages across the exposed aerie.')
]);
