import {supplementalFrontierCaverns} from './frontier-extra-caverns.mjs';
import {steppedFrontierCaverns} from './frontier-stepped-caverns.mjs';
import {frontierScenarioProfiles} from './frontier-scenario-profiles.mjs';

const cavern=(id,layout,island,depth,mouths,bounds,piers,discoveryIndex,walk)=>Object.freeze({
  id,layout,island,depth,discoveryIndex,mouths:Object.freeze(mouths.map(Object.freeze)),
  bounds:Object.freeze(bounds.map(Object.freeze)),piers:Object.freeze(piers.map(Object.freeze)),
  walk:Object.freeze(walk.map(Object.freeze))
});

export const frontierCaverns=Object.freeze([
  // The lava-shaped tube now drains into two separate collapse mouths.
  cavern('cloudwell-tube','cloudwell-ring','cloudwell-crown',8,
    [[18,0],[0,17]],[[8,-1,11,10,3],[0,8,9,10,3],[7,1,13,8,4]],[[12,5]],1,
    [[10,0],[10,9],[0,9],[0,18]]),
  // A tapering fault opens in two blind galleries with separate inspection faces.
  cavern('steps-fault','obsidian-steps','steps-first-riser',7,
    [[13,0]],[[4,-1,8,1,3],[4,0,6,7,4],[0,5,10,7,3],[0,4,3,8,3]],[],2,
    [[6,0],[5,0],[5,6],[0,6],[10,6],[5,6],[5,0],[14,0]]),
  // A broad stone pier splits the lower weathering chamber into a circuit.
  cavern('harbors-underquay','twin-harbors','harbors-open-road',8,
    [[16,0]],[[7,-1,9,6,3],[5,5,13,12,4]],[[8,8],[8,9],[9,8],[9,9]],4,
    [[8,0],[8,6],[5,6],[5,12],[13,12],[13,6],[8,6],[8,0],[17,0]]),
  cavern('lee-root-gallery','windfold-chain','windfold-headland',8,
    [[17,0]],[[1,-1,10,1,3],[0,-8,2,0,3],[-5,-9,2,-6,4],[6,0,8,5,3]],[[7,3]],3,
    [[9,0],[1,0],[1,-7],[-4,-7],[1,-7],[1,0],[9,0],[18,0]]),
  cavern('skyroot-throat','skyroot-fork','skyroot-north-steps',7,
    [[13,0]],[[0,-1,6,1,3],[-1,-6,2,6,3],[-4,-7,3,-5,4],[-4,5,2,7,4]],[[1,3]],3,
    [[6,0],[0,0],[0,-6],[-3,-6],[0,-6],[0,6],[-3,6],[0,6],[0,0],[14,0]]),
  cavern('breakwater-pyrite-niche','lattice-sound','lattice-breakwater',7,
    [[16,0]],[[8,-5,10,1,3],[3,-6,9,-4,3],[3,-9,5,-5,3],[-1,-9,4,-7,4]],[],4,
    [[9,0],[9,-5],[4,-5],[4,-8],[0,-8],[4,-8],[4,-5],[9,-5],[9,0],[17,0]]),
  cavern('outwash-fork','cradle-run','cradle-outwash',8,
    [[17,0]],[[2,-1,9,1,3],[1,-7,3,8,3],[-5,-8,2,-6,4],[-6,6,2,9,4],[-7,-7,-4,7,3]],[[2,4]],6,
    [[9,0],[2,0],[2,-7],[-5,-7],[-5,7],[0,7],[0,6],[0,7],[-5,7],[-5,-7],[2,-7],[2,0],[9,0],[18,0]]),
  cavern('lantern-three-piers','lantern-confluence','lantern-basin',8,
    [[22,0],[0,20]],[[12,-1,14,8,3],[0,5,13,12,4],[-1,10,2,13,3]],[[8,7],[8,8],[5,9],[2,7],[3,7]],3,
    [[14,0],[14,7],[12,7],[12,11],[0,11],[0,21]]),
  cavern('compass-east-cellars','broken-compass','compass-east-wall',7,
    [[15,0]],[[0,-1,8,1,3],[-1,-7,2,6,3],[0,-8,6,-6,4],[-5,5,1,7,4],[-6,-1,-4,6,3]],[[1,-4]],4,
    [[8,0],[0,0],[0,-7],[5,-7],[0,-7],[0,6],[-5,6],[-5,0],[-5,6],[0,6],[0,0],[16,0]]),
  cavern('pilgrim-shade-vent','terrace-pilgrimage','pilgrim-overlook',8,
    [[18,0],[0,18]],[[6,-1,10,1,3],[5,-6,7,8,3],[0,7,7,10,3],[3,-8,9,-5,4],[-1,9,2,11,3]],[[7,-6]],3,
    [[10,0],[6,0],[6,-7],[3,-7],[6,-7],[6,8],[0,8],[0,19]]),
  cavern('four-gates-cloister','four-gates','gates-south-wall',8,
    [[18,0]],[[8,-1,10,3,3],[0,2,10,4,3],[-1,3,1,11,3],[0,10,11,12,4],[10,3,12,11,3]],[],4,
    [[10,0],[10,3],[0,3],[0,11],[11,11],[11,3],[10,3],[10,0],[19,0]]),
  cavern('keel-bowl-tube','keel-channel','keel-sheltered-stern',8,
    [[18,0]],[[3,-1,10,1,3],[2,0,4,9,3],[3,8,12,10,4],[11,5,13,9,3]],[[8,10]],4,
    [[10,0],[3,0],[3,9],[12,9],[12,5],[12,9],[3,9],[3,0],[19,0]]),
  cavern('sundial-morning-cleft','sundial-reach','sundial-morning-wall',9,
    [[19,0]],[[9,-1,11,1,3],[7,-9,11,9,4],[-3,-9,8,-7,3],[-4,7,8,9,3],[-3,-9,0,-5,4],[-4,4,-2,7,3]],[[8,-4],[9,5]],3,
    [[10,0],[10,-8],[-1,-8],[-1,-6],[-1,-8],[10,-8],[10,8],[-3,8],[-3,5],[-3,8],[10,8],[10,0],[20,0]]),
  cavern('lockwater-interchange','lockwater-courts','locks-second-court',8,
    [[17,0],[0,17]],[[3,-1,9,1,3],[2,0,4,10,3],[0,8,9,10,4],[5,3,9,5,3],[8,-1,10,10,3],[-1,8,1,10,3]],[],4,
    [[9,0],[3,0],[3,9],[9,9],[9,4],[9,9],[0,9],[0,18]]),
  cavern('whiteglass-needle','whiteglass-loom','loom-east-eye',7,
    [[13,0]],[[2,-1,6,1,3],[1,0,3,5,3],[-4,4,2,6,4],[-5,0,-3,5,3]],[[1,4]],4,
    [[6,0],[2,0],[2,5],[-4,5],[-4,0],[-4,5],[2,5],[2,0],[14,0]]),
  ...supplementalFrontierCaverns(cavern),
  ...steppedFrontierCaverns(cavern)
]);

const prefix='mythwrought-world-ascension-v91-';
const caveByGenerator=new Map(frontierCaverns.map(spec=>[prefix+spec.id,spec]));
const caveById=new Map(frontierCaverns.map(spec=>[spec.id,spec]));
for(const {generator,cavern} of frontierScenarioProfiles)
  if(cavern)caveByGenerator.set(generator,caveById.get(cavern));
export const frontierCavernGenerators=Object.freeze([...caveByGenerator.keys()]);

export function frontierCavernForGenerator(generator){return caveByGenerator.get(generator)??null;}
export function worldGeneratorForFrontierCavern(id){return caveById.has(id)?prefix+id:null;}
export function frontierCavernName(id){
  return caveById.has(id)?id[0].toUpperCase()+id.slice(1).replaceAll('-',' '):undefined;
}
