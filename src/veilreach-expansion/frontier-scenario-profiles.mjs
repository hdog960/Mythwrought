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
const originalVisitRoutes=new Map([
  ['paired-spurs-dawn',['paired-spurs','windfold-headland']],
  ['pilgrim-high-turn',['pilgrim-court','pilgrim-high-turn','pilgrim-overlook']],
  ['lockwater-closed-loop',['locks-first-court','locks-upper-divider','locks-lower-divider','locks-buttress','locks-second-court']],
  ['haregate-blind-tail',['haregate-east-lower','haregate-blind-end']],
]);
for(const slug of originalVisitRoutes.keys())
  sourceProfiles.push([slug,'mythwrought-world-ascension-v116-'+slug,null]);
const resourceKinds=new Set(['frontier-plant-harvest-verified','frontier-mineral-acquired']);
for(const {id,complete} of frontierScenarios){
  if(!resourceKinds.has(complete.kind))continue;
  const slug=id.slice('veilreach:event:'.length);
  sourceProfiles.push([slug,'mythwrought-world-ascension-v117-'+slug,null]);
}
const remainingLayouts=new Map([
  ['springhare-dusk',{}],
  ['harbor-shadow-circuit',{cavern:'harbors-underquay'}],
  ['runnel-gauge-check',{dungeon:'cradle-refuge'}],
  ['keeper-last-lamp',{dungeon:'lantern-basin-archive'}],
  ['keel-shift-tally',{dungeon:'keel-ballast-vault'}],
]);
for(const slug of remainingLayouts.keys())
  sourceProfiles.push([slug,'mythwrought-world-ascension-v118-'+slug,null]);
export const frontierScenarioProfiles=Object.freeze(sourceProfiles.map(([slug,generator,structure])=>{
  const scenario=frontierScenarios.find(({id})=>id==='veilreach:event:'+slug);
  const route=originalVisitRoutes.get(slug);
  return Object.freeze({slug,generator,structure,scenario,layout:scenario.layout,
    ...(route?{route:Object.freeze(route)}:{}),gathering:resourceKinds.has(scenario.complete.kind),...remainingLayouts.get(slug)});
}));
const scenarioBySlug=new Map(frontierScenarioProfiles.map(row=>[row.slug,row]));
const scenarioByGenerator=new Map(frontierScenarioProfiles.map(row=>[row.generator,row]));
export const worldGeneratorForFrontierScenario=slug=>scenarioBySlug.get(slug)?.generator??null;
export const frontierScenarioForGenerator=generator=>scenarioByGenerator.get(generator)??null;
