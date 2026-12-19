import {frontierMinerals} from './frontier-minerals.mjs';
import {frontierTrees} from './frontier-trees.mjs';

function achievement(slug,name,description,entries){
  return Object.freeze({
    id:'veilreach:achievement:'+slug,name,description,
    requires:Object.freeze(entries.map(([kind,source])=>Object.freeze({kind,source})))
  });
}

export const frontierAchievements=Object.freeze([
  achievement('both-directions','Both Directions',
    'Complete the surveyors’ return route from each dry landing.',
    [['quest-settled','discovery:quest:frontier-survey-return-route']]),
  achievement('weathered-seams','Weathered Seams',
    'Take a verified sample from each of the three Frontier mineral seams.',
    frontierMinerals.map(({id})=>['native-mineral-recovered',id])),
  achievement('green-return','Green Return',
    'Witness the rooted tree species return through their original renewal cycles.',
    frontierTrees.map(({id})=>['native-tree-renewed',id])),
  achievement('a-steady-reading','A Steady Reading',
    'Recover the original Spirit Level and confirm the surveyors’ Needlewatch sighting line.',
    [['quest-settled','discovery:quest:frontier-survey-needlewatch-level']])
]);
