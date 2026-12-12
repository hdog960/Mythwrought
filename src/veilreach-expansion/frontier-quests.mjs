const namespace='frontier-survey-';
const categories=Object.freeze({
  'first-ascent':'discovery','hollow-record':'historical-mystery','return-route':'progression',
  'crew-cordage':'gathering','needlewatch-mark':'discovery','needlewatch-reading':'historical-mystery',
  'needlewatch-register':'dungeon','needlewatch-level':'historical-mystery'
});
const questId=slug=>'discovery:quest:'+namespace+slug;

function objective(slug,kind,sourceRef,target,description){
  return Object.freeze({
    id:'discovery:objective:'+namespace+slug,kind,sourceRef,target,description,optional:false
  });
}

function quest(slug,name,description,prerequisite,stages){
  return Object.freeze({
    id:questId(slug),category:categories[slug],version:1,name,description,repeatable:false,
    prerequisites:Object.freeze(prerequisite?[questId(prerequisite)]:[]),
    stages:Object.freeze(stages.map(stage=>Object.freeze(stage)))
  });
}

const visit=(slug,site,description)=>objective(slug,'frontier-site-visited',site,1,description);

export const frontierSurveyQuests=Object.freeze([
  quest('first-ascent','The First Ascent','Follow the survey crew’s route from the ground to Windcut Gate.',null,[
    [visit('windcut-launch','windcut-updraft','Stand at the original lower Windcut launch.')],
    [visit('windcut-sill','windcut-gate','Walk beneath the crown of Windcut Gate.')]
  ]),
  quest('hollow-record','Under the Crown','Find out why the surveyors cut their route markers below the arch.','first-ascent',[
    [visit('hollow-chamber','windcut-hollow','Reach the chamber by either passage from the Windcut sill.')],
    [objective('hollow-cap','frontier-plant-examined','veilreach:flora:hollow-lanterncap',1,
      'Examine a rooted Lanterncap in the Hollow to identify the surveyors’ lamp culture.')]
  ]),
  quest('return-route','The Return Route','Reconstruct the two-way ravine crossing before relying on it in a storm.','hollow-record',[
    [objective('north-to-south','frontier-crossing-completed','gleamstep-north-to-south',1,
      'Ascend from the north landing, cross the ravine and descend at the south landing in Survival.')],
    [objective('south-to-north','frontier-crossing-completed','gleamstep-south-to-north',1,
      'Complete the same journey in the opposite direction.')]
  ]),
  quest('crew-cordage','A Line for the Next Crew','Use the rush on the sheltered terraces to make the same cord the surveyors carried.','return-route',[
    [objective('cut-rush','gathering-harvested','harvest:foraging:gleamstep-rush',3,
      'Gather three Plant Fiber from rooted Gleamstep rush.')],
    [objective('craft-line','artifice-crafted','artifice:recipe:cordage',1,
      'Use the original handcraft recipe to make one Cordage.')]
  ])
]);

function lore(slug,name,unlockedBy,text,chapter='windcut'){
  return Object.freeze({id:'veilreach:lore:'+chapter+':'+slug,name,unlockedBy:questId(unlockedBy),text});
}

export const windcutSurveyorLore=Object.freeze({
  id:'veilreach:lore:windcut-surveyors',name:'The Windcut Surveyors',
  entries:Object.freeze([
    lore('first-mark','The First Mark','first-ascent',
      'We cut the first mark at the foot of the wind. A mark at the top is of no use to the crew still on the ground.'),
    lore('steady-light','A Steady Light','hollow-record',
      'Oil splashes when the sill shakes. Keep the amber caps in the dry half of the chamber. Even a weak light is enough to see the north passage.'),
    lore('two-lines','Two Lines Across','return-route',
      'Draw the south route and then walk it backward. A safe crossing has two landings. Write down the one you cannot see from the shelter.')
  ])
});

export const needlewatchMysteryQuests=Object.freeze([
  quest('needlewatch-mark','The Missing Return Mark',
    'Follow the surveyors’ trail out of Windcut and reconstruct the marks missing from the relay.','crew-cordage',[
    [visit('needlewatch-relay','veilreach:needlewatch-relay','Walk the rock span to the supported Needlewatch Relay.')],
    [objective('needlewatch-plates','artifice-crafted','artifice:recipe:frontier-split-slate-marks',1,
      'Cut a matched set of plates from banded Windcut slate.')]
  ]),
  quest('needlewatch-reading','Reading the Needle',
    'The relay’s damaged inscription mentions a second record under the aerie.','needlewatch-mark',[
    [objective('needlewatch-reader','artifice-crafted','artifice:recipe:frontier-wind-reader',1,
      'Assemble a Wind Reader using a quill vane and rime quartz window.')],
    [visit('needlewatch-vault','veilreach:needlewalk-survey-vault','Descend the intact stair to the Vault vestibule.')]
  ]),
  quest('needlewatch-register','The Sealed Register',
    'The instrument room records the launch and return settings for the old survey station.','needlewatch-reading',[
    [objective('register-witness','dungeon-puzzle-inspected-verified','puzzle:wind-register',1,
      'Inspect the wind register after setting all four dials correctly.')],
    [visit('needlewatch-concealed','false-sounding','Walk through the opened panel to the concealed chamber.')]
  ]),
  quest('needlewatch-level','Where the Needle Settles',
    'The recovered level fits the missing bearing on the original relay.','needlewatch-register',[
    [objective('needlewatch-relic','dungeon-reward-inspected-verified','veilreach:artifact:surveyors-spirit-level',1,
      'Inspect the original Spirit Level recovered from the chamber.')],
    [objective('needlewatch-bearing','artifice-crafted','artifice:recipe:frontier-lap-spar-bearing',1,
      'Prepare a replacement spar bearing for the original level.')],
    [visit('needlewatch-confirmation','veilreach:needlewatch-relay','Return to the Relay and locate the original sighting line.')]
  ])
]);

export const needlewatchRegisterLore=Object.freeze({
  id:'veilreach:lore:needlewatch-register',name:'The Needlewatch Register',
  entries:Object.freeze([
    lore('edge-markers','Edge Markers','needlewatch-mark',
      'Keep the matching plates on opposite ends of the span. In a squall you need the near mark to be visible from either side.','needlewatch'),
    lore('fourth-dial','The Fourth Dial','needlewatch-register',
      'The launch, sill and ridge dials each record more motion. Leave the shelter dial at rest. An unsteady shelter reading means the level itself has slipped.','needlewatch'),
    lore('new-bearing','The New Bearing','needlewatch-level',
      'Cut the new bearing from the cream vein on Needlewalk. If the bubble still drifts after the repair, check the deck stones before blaming the wind.','needlewatch')
  ])
});
