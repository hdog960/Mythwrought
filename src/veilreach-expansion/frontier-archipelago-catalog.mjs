import {frontierScenarioProfiles} from './frontier-scenario-profiles.mjs';
import {frontierEncounterProfiles} from './frontier-encounter-profiles.mjs';

export const island=(id,x,z,floor,radius,radiusZ,relief,size)=>Object.freeze({id,x,z,floor,radius,radiusZ,relief,size});
export const layout=(id,nodes,links)=>Object.freeze({id,nodes:Object.freeze(nodes),links:Object.freeze(links.map(Object.freeze))});

export const extendedArchipelagos=Object.freeze([
  layout('terrace-pilgrimage',[
    island('pilgrim-landing',0,0,136,12,11,'long-shelf','small'),
    island('pilgrim-lower-landing',47,0,142,17,16,'talus-ramp','medium'),
    island('pilgrim-rough-rise',47,50,153,15,17,'cloven-spire','medium'),
    island('pilgrim-court',47,101,160,21,18,'karst-bowl','medium'),
    island('pilgrim-high-turn',109,101,167,18,19,'vaulted-rib','medium'),
    island('pilgrim-overlook',109,164,172,26,25,'braided-ridge','large')
  ],[[0,1],[1,2],[2,3],[3,4],[4,5]]),
  layout('four-gates',[
    island('gates-west-step',0,0,146,12,11,'long-shelf','small'),
    island('gates-northwest-pier',49,0,151,15,14,'vaulted-rib','medium'),
    island('gates-north-rise',101,0,155,17,13,'cloven-spire','medium'),
    island('gates-east-lip',158,0,147,16,16,'scree-fan','medium'),
    island('gates-lower-west',49,59,142,18,17,'karst-bowl','medium'),
    island('gates-junction',101,59,148,21,19,'split-plateau','medium'),
    island('gates-lower-east',158,59,143,17,15,'twin-ridge','medium'),
    island('gates-south-wall',101,120,155,27,23,'bastion','large')
  ],[[0,1],[1,2],[2,3],[1,4],[4,5],[2,5],[5,6],[3,6],[5,7]]),
  layout('keel-channel',[
    island('keel-entry',0,0,147,11,10,'long-shelf','small'),
    island('keel-west-bow',44,0,143,15,14,'braided-ridge','medium'),
    island('keel-midship',97,0,155,17,18,'overhang','medium'),
    island('keel-eastern-tip',155,0,149,15,13,'cloven-spire','medium'),
    island('keel-lower-bow',0,62,148,17,15,'scree-fan','medium'),
    island('keel-lower-funnel',44,62,144,14,14,'vaulted-rib','medium'),
    island('keel-channel-bank',97,62,151,17,17,'slot-canyon','medium'),
    island('keel-sheltered-stern',155,62,146,27,22,'karst-bowl','large')
  ],[[0,1],[1,2],[2,3],[4,5],[5,6],[6,7],[0,4],[1,5],[3,7]]),
  layout('sundial-reach',[
    island('sundial-first-light',0,0,156,12,11,'cloven-spire','small'),
    island('sundial-hand',46,0,160,16,13,'long-shelf','medium'),
    island('sundial-noon',100,0,153,22,17,'bastion','medium'),
    island('sundial-sunset',163,0,143,17,16,'talus-ramp','medium'),
    island('sundial-last-glow',163,60,147,19,19,'hook','medium'),
    island('sundial-gnomon',100,60,158,19,20,'pinnacle','medium'),
    island('sundial-morning-wall',100,121,151,30,26,'braided-ridge','large'),
    island('sundial-zenith',100,-59,165,15,17,'vaulted-rib','medium')
  ],[[0,1],[1,2],[2,3],[3,4],[4,5],[5,2],[5,6],[2,7]]),
  layout('lockwater-courts',[
    island('locks-first-sill',0,0,145,12,11,'meadow','small'),
    island('locks-first-court',49,0,152,16,15,'karst-bowl','medium'),
    island('locks-shelf',0,53,143,14,15,'long-shelf','medium'),
    island('locks-upper-divider',49,53,150,19,16,'bastion','medium'),
    island('locks-lower-divider',109,53,148,17,18,'vaulted-rib','medium'),
    island('locks-buttress',169,53,153,21,17,'cliff','medium'),
    island('locks-second-court',169,117,147,24,21,'karst-bowl','large'),
    island('locks-tailrace',109,117,139,19,17,'scree-fan','medium')
  ],[[0,1],[1,3],[3,2],[2,0],[3,4],[4,5],[5,6],[6,7],[7,4]]),
  layout('whiteglass-loom',[
    island('loom-west-eye',0,0,150,12,11,'cloven-spire','small'),
    island('loom-upper-eye',0,-51,157,16,15,'vaulted-rib','medium'),
    island('loom-upper-pin',56,-51,153,17,17,'pinnacle','medium'),
    island('loom-spindle',56,0,145,22,20,'braided-ridge','medium'),
    island('loom-lower-eye',56,62,150,18,18,'slot-canyon','medium'),
    island('loom-lower-pin',122,62,153,24,20,'talus-ramp','large'),
    island('loom-east-eye',122,0,148,18,17,'long-shelf','medium')
  ],[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6],[6,3]]),
  layout('highwater-bend',[
    island('highwater-sill',0,0,137,12,10,'talus-ramp','small'),
    island('highwater-shelf',46,0,145,17,15,'long-shelf','medium'),
    island('highwater-brace',102,0,154,21,18,'braided-ridge','medium'),
    island('highwater-north-gap',102,-60,151,17,17,'slot-canyon','medium'),
    island('highwater-high-bowl',102,-123,164,29,24,'karst-bowl','large'),
    island('highwater-bend',102,62,149,18,19,'hook','medium'),
    island('highwater-shelter',163,62,144,21,18,'overhang','medium')
  ],[[0,1],[1,2],[2,3],[3,4],[2,5],[5,6]]),
  layout('blackecho-passage',[
    island('echo-entry',0,0,143,12,11,'cliff','small'),
    island('echo-spine',51,0,150,17,17,'braided-ridge','medium'),
    island('echo-lower-path',51,57,142,18,16,'vaulted-rib','medium'),
    island('echo-soundbox',110,57,147,24,20,'karst-bowl','large'),
    island('echo-lintel',110,0,157,20,17,'long-shelf','medium'),
    island('echo-culvert',110,-61,151,17,16,'slot-canyon','medium'),
    island('echo-back-wall',171,-61,152,23,18,'cloven-spire','medium')
  ],[[0,1],[1,2],[2,3],[3,4],[4,1],[4,5],[5,6]]),
  layout('storm-outworks',[
    island('storm-approach',0,0,144,12,11,'long-shelf','small'),
    island('storm-west-face',52,0,151,16,17,'bastion','medium'),
    island('storm-northwest-turn',52,-58,156,17,17,'cliff','medium'),
    island('storm-north-rim',111,-58,161,18,17,'braided-ridge','medium'),
    island('storm-northeast-turn',170,-58,154,19,17,'talus-ramp','medium'),
    island('storm-east-face',170,0,147,22,20,'bastion','medium'),
    island('storm-eyewall',111,0,153,23,21,'caldera','large'),
    island('storm-south-face',111,62,145,22,21,'vaulted-rib','medium')
  ],[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,1],[3,6],[6,7]]),
  layout('weather-vane-field',[
    island('vane-west-perch',0,0,146,12,10,'cloven-spire','small'),
    island('vane-upper-joint',50,0,155,20,18,'split-plateau','medium'),
    island('vane-high-north',50,-60,162,18,18,'vaulted-rib','medium'),
    island('vane-upper-south',50,58,144,18,17,'scree-fan','medium'),
    island('vane-lower-joint',112,0,145,23,18,'braided-ridge','medium'),
    island('vane-lower-south',112,66,151,19,19,'karst-bowl','medium'),
    island('vane-east-tail',170,0,140,21,18,'long-shelf','medium')
  ],[[0,1],[1,2],[1,3],[1,4],[4,5],[4,6]]),
  layout('bell-ravine',[
    island('bell-mouth',0,0,152,12,11,'vaulted-rib','small'),
    island('bell-ridge',47,0,158,16,15,'braided-ridge','medium'),
    island('bell-rim',101,0,155,20,17,'cloven-spire','medium'),
    island('bell-floor',0,59,142,16,16,'karst-bowl','medium'),
    island('bell-saddle',47,59,147,18,16,'split-plateau','medium'),
    island('bell-ledge',101,59,151,20,18,'slot-canyon','medium'),
    island('bell-tail',101,119,144,24,21,'long-shelf','large')
  ],[[0,1],[1,2],[0,3],[1,4],[2,5],[3,4],[4,5],[5,6]]),
  layout('three-sills',[
    island('sills-outer-shelf',0,0,141,12,12,'long-shelf','small'),
    island('sills-crossing',49,0,148,18,16,'vaulted-rib','medium'),
    island('sills-north-top',49,-59,157,20,17,'pinnacle','medium'),
    island('sills-eastern-rib',116,-59,149,23,18,'braided-ridge','medium'),
    island('sills-cold-bank',116,0,143,22,16,'karst-bowl','medium'),
    island('sills-open-crown',116,62,153,30,24,'split-plateau','large')
  ],[[0,1],[1,2],[2,3],[3,4],[4,1],[4,5]]),
  layout('tidebreak',[
    island('tidebreak-wash',0,0,140,13,12,'talus-ramp','small'),
    island('tidebreak-first-pier',46,0,145,15,14,'vaulted-rib','medium'),
    island('tidebreak-mid-pier',98,0,152,18,16,'long-shelf','medium'),
    island('tidebreak-last-pier',160,0,155,18,17,'cloven-spire','medium'),
    island('tidebreak-drain',46,61,142,17,17,'slot-canyon','medium'),
    island('tidebreak-crown',98,61,152,22,18,'bastion','medium'),
    island('tidebreak-outer-bowl',160,61,146,24,22,'karst-bowl','large'),
    island('tidebreak-outfall',98,122,138,21,18,'scree-fan','medium')
  ],[[0,1],[1,2],[2,3],[1,4],[2,5],[3,6],[4,5],[5,6],[5,7]]),
  layout('haregate-circuit',[
    island('haregate-entry',0,0,150,12,11,'long-shelf','small'),
    island('haregate-west-shoulder',54,0,153,18,18,'overhang','medium'),
    island('haregate-west-turn',54,-63,161,18,19,'talus-ramp','medium'),
    island('haregate-north-cut',120,-63,155,20,17,'slot-canyon','medium'),
    island('haregate-east-turn',185,-63,145,20,18,'hook','medium'),
    island('haregate-east-shoulder',185,0,150,20,21,'bastion','medium'),
    island('haregate-east-lower',185,68,155,20,20,'braided-ridge','medium'),
    island('haregate-west-lower',54,68,147,28,22,'karst-bowl','large'),
    island('haregate-blind-end',185,130,148,17,17,'cloven-spire','medium')
  ],[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,1],[6,8]]),
  layout('oldstone-signal',[
    island('signal-low-call',0,0,138,12,10,'talus-ramp','small'),
    island('signal-stone-rib',48,0,145,18,16,'vaulted-rib','medium'),
    island('signal-low-shelf',48,57,152,17,17,'long-shelf','medium'),
    island('signal-court',107,57,159,25,21,'split-plateau','large'),
    island('signal-hinge',107,119,150,20,19,'hook','medium'),
    island('signal-wind-tail',172,119,143,24,21,'scree-fan','large'),
    island('signal-high-shoulder',107,0,165,20,18,'braided-ridge','medium'),
    island('signal-open-flame',107,-61,170,19,17,'cloven-spire','medium')
  ],[[0,1],[1,2],[2,3],[3,4],[4,5],[3,6],[6,7]])
]);

export const archipelagoLayouts=Object.freeze([
  layout('windfold-chain',[
    island('windfold-verge',0,0,141,12,10,'meadow','small'),
    island('paired-spurs',44,0,146,17,15,'twin-ridge','medium'),
    island('windfold-headland',109,0,141,30,23,'cliff','large')
  ],[[0,1],[1,2]]),
  layout('cloudwell-ring',[
    island('cloudwell-shelf',0,0,146,15,11,'cliff','medium'),
    island('cloudwell-terraces',72,0,146,16,15,'stair','medium'),
    island('cloudwell-crown',72,80,151,46,35,'caldera','monumental'),
    island('cloudwell-hook',0,80,143,11,12,'hook','small')
  ],[[0,1],[1,2],[2,3],[3,0]]),
  layout('skyroot-fork',[
    island('skyroot-verge',0,0,147,12,9,'meadow','small'),
    island('skyroot-saddle',46,0,149,20,18,'twin-ridge','medium'),
    island('skyroot-north-steps',46,-56,156,14,17,'stair','medium'),
    island('skyroot-crescent',46,60,143,19,20,'hook','medium')
  ],[[0,1],[1,2],[1,3]]),
  layout('lattice-sound',[
    island('lattice-entrance',0,0,143,12,10,'overhang','small'),
    island('lattice-pillars',51,0,151,16,13,'pinnacle','medium'),
    island('lattice-breakwater',104,0,146,22,15,'scree-fan','medium'),
    island('sound-sill',0,57,148,18,15,'slot-canyon','medium'),
    island('sound-mesa',51,57,153,23,21,'split-plateau','large'),
    island('sound-bastion',104,57,158,19,17,'bastion','medium')
  ],[[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5]]),
  layout('obsidian-steps',[
    island('steps-apron',0,0,137,13,11,'scree-fan','small'),
    island('steps-first-riser',45,0,145,15,17,'stair','medium'),
    island('steps-draw',45,-51,153,15,14,'slot-canyon','medium'),
    island('steps-shoulder',99,-51,161,22,19,'overhang','medium'),
    island('steps-apex',99,-106,169,20,16,'pinnacle','medium')
  ],[[0,1],[1,2],[2,3],[3,4]]),
  layout('twin-harbors',[
    island('harbors-lee',0,0,145,12,14,'hook','small'),
    island('harbors-west-quay',51,0,149,21,15,'overhang','medium'),
    island('harbors-inner-wall',110,0,153,19,16,'bastion','medium'),
    island('harbors-east-quay',110,57,149,22,19,'hook','medium'),
    island('harbors-south-wall',51,57,152,19,16,'cliff','medium'),
    island('harbors-open-road',169,57,143,27,24,'split-plateau','large')
  ],[[0,1],[1,2],[2,3],[3,4],[4,1],[3,5]]),
  layout('cradle-run',[
    island('cradle-bank',0,0,145,14,12,'meadow','small'),
    island('cradle-basin',52,0,151,23,21,'slot-canyon','large'),
    island('cradle-north-rim',52,-56,159,19,16,'cliff','medium'),
    island('cradle-south-draw',52,55,144,16,16,'scree-fan','medium'),
    island('cradle-outwash',52,111,139,26,22,'split-plateau','large')
  ],[[0,1],[1,2],[1,3],[3,4]]),
  layout('lantern-confluence',[
    island('lantern-approach',0,0,163,15,14,'pinnacle','medium'),
    island('lantern-high-saddle',58,0,154,20,18,'twin-ridge','medium'),
    island('lantern-east-shield',127,0,147,28,21,'bastion','large'),
    island('lantern-basin',127,73,141,37,34,'caldera','monumental'),
    island('lantern-west-spill',58,73,147,22,16,'scree-fan','medium')
  ],[[0,1],[1,2],[2,3],[3,4],[4,1]]),
  layout('broken-compass',[
    island('compass-west-tooth',0,0,146,12,10,'overhang','small'),
    island('compass-table',74,0,143,35,32,'split-plateau','monumental'),
    island('compass-north-needle',74,-76,155,17,19,'pinnacle','medium'),
    island('compass-east-wall',150,0,151,21,20,'bastion','medium'),
    island('compass-south-saddle',74,70,148,23,19,'slot-canyon','medium')
  ],[[0,1],[1,2],[1,3],[1,4]]),
  ...extendedArchipelagos
]);

const worldPrefix='mythwrought-world-ascension-v85-';
const faunaWorldByLayout=new Map([
  ['windfold-chain','mythwrought-world-ascension-v105-cloudveil-fauna'],
  ['storm-outworks','mythwrought-world-ascension-v106-stormshard-fauna'],
]);
export const FRONTIER_FAUNA_SEED=27206;
const faunaLayoutByWorld=new Map([...faunaWorldByLayout].map(([layout,generator])=>[generator,layout]));
const layoutByWorldGenerator=new Map([...archipelagoLayouts.map(({id})=>[worldPrefix+id,id]),...faunaLayoutByWorld,
  ...frontierScenarioProfiles.filter(row=>!row.structure).map(({generator,layout})=>[generator,layout]),
  ...frontierEncounterProfiles.map(({generator,layout})=>[generator,layout])]);
export const archipelagoWorldGenerators=Object.freeze([...layoutByWorldGenerator.keys()]);
export const worldGeneratorForFrontierFauna=layout=>faunaWorldByLayout.get(layout)??null;
export const frontierFaunaLayoutForGenerator=generator=>faunaLayoutByWorld.get(generator)??null;

export function archipelagoForWorldGenerator(generator){
  return layoutByWorldGenerator.get(generator)??null;
}

export function worldGeneratorForArchipelago(layout){
  const generator=worldPrefix+layout;
  return layoutByWorldGenerator.has(generator)?generator:null;
}
