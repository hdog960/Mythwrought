import {frontierScenarios} from './frontier-events.mjs';

export const FRONTIER_SCENARIO_SEED=27206;
const sourceProfiles=[
  ['four-gates-south','mythwrought-world-ascension-v107-south-wall',null],
  ['oldstone-two-calls','mythwrought-world-ascension-v108-oldstone-calls','long-call-yard'],
  ['bell-ravine-ringbat','mythwrought-world-ascension-v109-bell-ravine',null],
];
for(const {id,complete} of frontierScenarios){
  const slug=id.slice('veilreach:event:'.length);
  if(complete.kind!=='frontier-structure-observed'||sourceProfiles.some(([existing])=>existing===slug))continue;
  sourceProfiles.push([slug,'mythwrought-world-ascension-v115-'+slug,complete.sourceRef]);
}
export const frontierScenarioProfiles=Object.freeze(sourceProfiles.map(([slug,generator,structure])=>{
  const scenario=frontierScenarios.find(({id})=>id==='veilreach:event:'+slug);
  return Object.freeze({slug,generator,structure,scenario,layout:scenario.layout});
}));
const scenarioBySlug=new Map(frontierScenarioProfiles.map(row=>[row.slug,row]));
const scenarioByGenerator=new Map(frontierScenarioProfiles.map(row=>[row.generator,row]));
export const worldGeneratorForFrontierScenario=slug=>scenarioBySlug.get(slug)?.generator??null;
export const frontierScenarioForGenerator=generator=>scenarioByGenerator.get(generator)??null;
