import {supplementalArchipelagoDungeons} from './frontier-extra-dungeons.mjs';
import {lateArchipelagoDungeons} from './frontier-late-dungeons.mjs';
import {GLEAMSTEP_EXPEDITION_GENERATOR} from './frontier-botany-catalog.mjs';
import {frontierScenarioProfiles} from './frontier-scenario-profiles.mjs';

const room=(id,role,x,z,halfX=2,halfZ=2,height=3,level=0)=>Object.freeze({id,role,x,z,halfX,halfZ,height,level});
function dungeon(slug,layout,island,mouth,depth,rooms,edges,secretRoute,kind,target,solution,relic,clue,extraSecretRoutes=[]){
  return Object.freeze({
    id:'veilreach:'+slug,layout,island,mouth,depth,rooms:Object.freeze(rooms),
    edges:Object.freeze(edges.map(Object.freeze)),
    secretRoutes:Object.freeze([secretRoute,...extraSecretRoutes].map(Object.freeze)),
    kind,target:Object.freeze(target),solution:Object.freeze(solution),
    reward:'veilreach:artifact:'+relic,clue
  });
}

export const archipelagoDungeons=Object.freeze([
  dungeon('cloudwell-sounding-vault','cloudwell-ring','cloudwell-crown',23,8,[
    room('rim-entry','entrance',15,0,2,2,4),
    room('return-bench','gallery',6,0,2,3),
    room('rib-workshop','workshop',6,8,2,2,4),
    room('resonance-table','puzzle',-3,8,3,3,4),
    room('echo-lane','trap',-3,0,3,3,4),
    room('fifth-sounding','secret',-12,0,2,2,3)
  ],[[0,1],[1,2],[2,3],[3,4],[4,1,'loop'],[4,5,'hidden']],[1,4],
  'rune-sequence',[2,0,3,1],[2,0,3,1],'cloudwell-resonator',
  'Follow the rib marks in the order ridge, lower rim, basin, sheltered mouth.'),
  dungeon('lantern-basin-archive','lantern-confluence','lantern-basin',21,9,[
    room('archive-entry','entrance',12,0,2,2,4),
    room('lamp-tally','puzzle',5,0,3,3,4),
    room('stock-ledger','gallery',-3,0,2,2,4),
    room('silt-lock','trap',-3,9,3,3,4),
    room('keeper-bench','sanctuary',-11,0,2,3),
    room('second-ledger-niche','secret',-11,-8,2,2,4)
  ],[[0,1],[1,2],[2,3],[2,4],[4,5,'hidden']],[1,2,4],
  'paired-switches',[1,0,1,0],[0,1],'lantern-basin-keeper-seal',
  'Keep a lit mark on the opposing storage doors. Adjacent lamps share a lever.'),
  dungeon('cradle-refuge','cradle-run','cradle-outwash',19,7,[
    room('outwash-entry','entrance',12,0,2,2,3),
    room('outwash-bridge','trap',4,0,3,3,4),
    room('refuge-bench','sanctuary',4,-8,2,3,3),
    room('runnel-register','puzzle',4,8,3,3,4),
    room('safe-line-storage','workshop',-4,8,2,3,4),
    room('spare-rung-cell','secret',-4,0,2,2,3)
  ],[[0,1],[1,2],[1,3],[3,4],[4,5,'hidden']],[1,3,4],
  'dial-alignment',[3,1,0,2],[0,0,0,1,3,3],'cradle-runnel-plummet',
  'The chalk marks keep the high end at three, the inlet at one, the quiet sill at zero, and the outlet at two.'),
  dungeon('keel-ballast-vault','keel-channel','keel-sheltered-stern',20,8,[
    room('ballast-entry','entrance',12,0,2,2,4),
    room('shipping-table','gallery',12,-8,2,2,3),
    room('trim-turn','junction',4,-8,2,2,4),
    room('ballast-passage','trap',4,0,3,3,4),
    room('balance-room','puzzle',-4,0,3,3,4),
    room('sunken-measure','secret',-4,8,2,3,4)
  ],[[0,1],[1,2],[2,3],[3,0,'loop'],[3,4],[4,5,'hidden']],[3,4],
  'weighted-pedestals',[1,3,0,2],[],'keel-ballast-measure',
  'Set weights on the two long-axis seals. The crosswise marks indicate empty pans.'),
  ...supplementalArchipelagoDungeons(dungeon,room),
  ...lateArchipelagoDungeons(dungeon,room)
]);

const prefix='mythwrought-world-ascension-v90-';
const byGenerator=new Map(archipelagoDungeons.map(spec=>[prefix+spec.id.slice('veilreach:'.length),spec]));
export const CLOUDWELL_EXPEDITION_GENERATOR='mythwrought-world-ascension-v99-cloudwell-expedition';
export const FRONTIER_EXPEDITION_SEED=27206;
const expeditions=new Map([
  ['cloudwell',[CLOUDWELL_EXPEDITION_GENERATOR,'cloudwell-sounding-vault']],
  ['lantern',['mythwrought-world-ascension-v100-lantern-expedition','lantern-basin-archive']],
  ['cradle',['mythwrought-world-ascension-v101-cradle-expedition','cradle-refuge']],
  ['keel',['mythwrought-world-ascension-v102-keel-expedition','keel-ballast-vault']],
]);
const expeditionByGenerator=new Map([...expeditions.values()].map(([generator,id])=>[generator,byGenerator.get(prefix+id)]));
for(const [generator,spec] of expeditionByGenerator)byGenerator.set(generator,spec);
for(const {generator,dungeon} of frontierScenarioProfiles)
  if(dungeon)byGenerator.set(generator,byGenerator.get(prefix+dungeon));
export const frontierDungeonGenerators=Object.freeze([...byGenerator.keys()]);

export const worldGeneratorForFrontierExpedition=id=>id==='gleamstep'?GLEAMSTEP_EXPEDITION_GENERATOR:expeditions.get(id)?.[0]??null;
export const expeditionForGenerator=generator=>expeditionByGenerator.get(generator)??null;
export const isFrontierExpeditionGenerator=generator=>generator===GLEAMSTEP_EXPEDITION_GENERATOR||expeditionByGenerator.has(generator);

const dungeonNames=new Map(archipelagoDungeons.map(spec=>{
  const id=spec.id.slice('veilreach:'.length);
  return [id,id.split('-').map(part=>part[0].toUpperCase()+part.slice(1)).join(' ')];
}));

export function frontierDungeonMapName(id){return dungeonNames.get(id)??null;}

export function frontierDungeonForGenerator(generator){return byGenerator.get(generator)??null;}

export function worldGeneratorForFrontierDungeon(id){
  if(typeof id!=='string')return null;
  const generator=prefix+id.replace(/^veilreach:/,'');
  return byGenerator.has(generator)?generator:null;
}
