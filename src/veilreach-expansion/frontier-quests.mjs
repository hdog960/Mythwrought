const namespace='frontier-survey-';
const questId=slug=>'discovery:quest:'+namespace+slug;

function objective(slug,kind,sourceRef,target,description){
  return Object.freeze({
    id:'discovery:objective:'+namespace+slug,kind,sourceRef,target,description,optional:false
  });
}

function quest(slug,name,description,prerequisite,stages){
  return Object.freeze({
    id:questId(slug),version:1,name,description,repeatable:false,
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

function lore(slug,name,unlockedBy,text){
  return Object.freeze({id:'veilreach:lore:windcut:'+slug,name,unlockedBy:questId(unlockedBy),text});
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
