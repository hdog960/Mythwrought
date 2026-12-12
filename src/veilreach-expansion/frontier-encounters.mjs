import {model} from '../../mob-preview/models.mjs';
import {creatureHazard} from '../forgotten-depths/creature-content.mjs';
import {BLOCK,worldKey} from '../voxel.mjs';
import {supplementalFrontierEncounters} from './frontier-extra-encounters.mjs';
import {observeExpeditionIsland} from './frontier-expedition-quests.mjs';

const move=(ability,warningTicks,recoveryTicks,cue,counter)=>
  Object.freeze({ability,warningTicks,recoveryTicks,cue,counter});
function encounter(slug,name,archetype,layout,island,body,radius,activation,relic,moves,core,paired){
  return Object.freeze({
    id:'frontier-'+slug,name,archetype,layout,island,radius,height:body[1],
    body:Object.freeze({radius:body[0],height:body[1]}),activation:'veilreach:island:'+activation,
    reward:'veilreach:artifact:'+relic,moves:Object.freeze(moves),core:Object.freeze(core.map(Object.freeze)),
    paired:Object.freeze(paired.map(Object.freeze))
  });
}

export const frontierEncounters=Object.freeze([
  encounter('cloudwell-rim-resonator','Cloudwell Rim Resonator','boss','cloudwell-ring','cloudwell-crown',
    [.76,2.16],7,'cloudwell-crown','resonance-clapper',[
      move('vault-stomp',56,62,'The resonant frame plants both feet and the outer ring glows.',
        'Wait inside the ring beside its edge before crossing outward.'),
      move('rune-bolt',49,51,'One face of the clapper brightens toward the far groove.',
        'Step to either side of the narrow groove before it discharges.'),
      move('heavy-sweep',50,53,'The clapper tilts across the front third of the pad.',
        'Move behind the arm or beyond its short sweep.')
    ],[[0,1.26,-.16,1.18,.54,.36,'797b77'],[0,1.70,-.15,.94,.24,.35,'a39e83'],
      [0,1.29,.12,.27,.70,.26,'b39775',6],[0,.81,.17,.38,.32,.32,'8e755d',6],
      [0,1.769,.21,.60,.08,.07,'e2c48b']],
    [[.45,.57,-.12,.29,1.10,.37,'656b63',1],[.49,1.26,.08,.32,.37,.47,'8b8777',2]]),
  encounter('outworks-stormhorn','Outworks Stormhorn','boss','storm-outworks','storm-eyewall',
    [.88,2.1],8,'storm-eyewall','stormhorn-front-ring',[
      move('straight-charge',68,61,'The forefeet set and the horns align with the safe-looking center line.',
        'Step laterally into the sheltered lane before the long rush begins.'),
      move('chain-ring',54,62,'The tail draws inward and the shoulder links flash outward.',
        'Retreat past the flashing ring or stay outside it until the charge settles.'),
      move('dragging-swipe',43,46,'The lower horn scratches the floor from one side to the other.',
        'Move around the rear side of the head before the low swipe arrives.')
    ],[[0,1.02,-.21,1.0,.78,1.20,'536b6d'],[0,1.35,.34,.76,.70,.42,'718887'],
      [0,1.14,.67,.49,.31,.40,'5a7271'],[0,.76,-.91,.19,.24,.77,'607779',2],
      [0,1.55,.61,.53,.16,.24,'6d7f82']],
    [[.39,.44,-.55,.29,.83,.28,'455d5f',1],[.37,.43,.35,.30,.83,.28,'617777',2],
      [.36,1.78,.58,.18,.53,.24,'afb6a2'],[.54,1.91,.51,.15,.36,.21,'ced4b8']]),
  encounter('keeper-of-lost-lamps','Keeper of Lost Lamps','boss','lantern-confluence','lantern-basin',
    [.59,2.4],8,'lantern-basin','keeper-triple-lamp',[
      move('lantern-flare',50,57,'The keeper lifts the foremost lamp and opens its slotted shade.',
        'Step out of the marked row before both levels flare.'),
      move('arcane-orbit',59,64,'The two side lamps rise and cast a loose ring of bright points.',
        'Wait in the unmarked central lane until the lamps settle.'),
      move('aimed-volley',62,59,'All three shades turn toward the same distant point.',
        'Move behind cover or exit the wide lit lanes before the volley.')
    ],[[0,1.38,.02,.48,1.0,.42,'585264'],[0,2.05,.04,.41,.40,.34,'77708a'],
      [0,2.28,.08,.57,.15,.44,'bcaa83'],[0,1.72,.39,.22,.32,.31,'b89d62',6],
      [0,1.67,.59,.17,.21,.07,'ebca76'],[0,.34,-.03,.43,.56,.36,'504b5d']],
    [[.47,1.25,.05,.19,.67,.21,'767083',2],[.65,1.19,.13,.33,.46,.36,'988267',4],
      [.65,1.18,.33,.29,.29,.07,'dabb73',6]]),
  encounter('rimeglass-hound','Rimeglass Hound','boss','obsidian-steps','steps-apex',
    [.67,1.58],7,'steps-apex','rimeglass-hound-facet',[
      move('crystal-fan',56,61,'The crest opens into a pointed fan above the landing.',
        'Leave the fan early and shelter behind either shoulder.'),
      move('low-pounce',42,51,'Its forelegs fold and the long back drops toward the step.',
        'Move beyond the short line while the shoulders remain folded.'),
      move('bone-slam',48,55,'The glass-heavy paws lift together over the near ring.',
        'Step out beyond the near row during the rise.')
    ],[[0,.83,-.15,.80,.45,.88,'8599a4'],[0,.955,.35,.45,.38,.37,'a0b6be'],
      [0,.83,.61,.31,.18,.25,'5f7886'],[0,1.21,-.22,.17,.68,.35,'bbd2d1'],
      [0,.78,-.81,.16,.20,.52,'7c8d9d',2]],
    [[.31,.315,-.37,.23,.57,.24,'647c88',1],[.29,.31,.34,.21,.58,.22,'798f99',2],
      [.19,1.22,.29,.14,.40,.21,'b6c8cc']]),
  encounter('runnel-stoneback','Runnel Stoneback','boss','cradle-run','cradle-outwash',
    [.86,1.55],8,'cradle-outwash','stoneback-runnel-shield',[
      move('piston-strike',58,64,'The front lip lifts while the rear shell braces on two ledges.',
        'Leave the straight channel before the four-cell strike.'),
      move('ward-pulse',53,61,'The shield channels fill from both sides and flash the middle ring.',
        'Use the marked safe rest until the ring drains.'),
      move('silk-field',61,58,'Three fine strands spread over the lower ground ahead.',
        'Cross behind the broad shell instead of entering its low field.')
    ],[[0,.56,-.07,1.24,.62,1.21,'6e7560'],[0,1.08,-.21,1.02,.61,.78,'a39574'],
      [0,1.40,-.19,.46,.21,.51,'b2a688'],[0,.76,.61,.68,.36,.47,'859077'],
      [0,.48,.87,.39,.17,.33,'737e6b']],
    [[.61,.29,-.39,.34,.49,.24,'646758',1],[.69,.27,.02,.31,.47,.25,'757763',2],
      [.55,.31,.41,.33,.52,.21,'767e66',1],[.45,1.12,-.02,.19,.26,.51,'b5a98a']]),
  encounter('keel-balance-colossus','Keel Balance Colossus','boss','keel-channel','keel-sheltered-stern',
    [.80,2.62],8,'keel-sheltered-stern','colossus-balance-pin',[
      move('overhead-cleave',64,68,'The central beam tips forward and the upper brace rises.',
        'Move sideways before the two-level cleave drops into the near lane.'),
      move('chain-sweep',59,63,'Both pans swing out together ahead of the pivot.',
        'Give the front arc room and move to the side of the pivot.'),
      move('vault-stomp',70,71,'The colossus braces both blocks and calls out three floor rows.',
        'Stand clear of the far ring and return after the second impact cue.')
    ],[[0,1.26,-.05,.85,.93,.74,'6f7b79'],[0,1.98,.02,.58,.62,.47,'85918c'],
      [0,2.33,.02,1.79,.24,.24,'b2a282',2],[0,1.17,.42,.34,.37,.13,'b9a77d',6],
      [0,.71,-.36,.72,.29,.44,'62716b']],
    [[.29,.36,-.03,.38,.68,.39,'666e69',1],[.72,1.84,.02,.047,.78,.047,'aa9476',4],
      [.71,1.44,.03,.42,.13,.38,'b3a283',4]]),
  encounter('headland-spurkeeper','Headland Spurkeeper','miniboss','windfold-chain','windfold-headland',
    [.56,1.72],6,'windfold-headland','spurkeeper-iron-leaf',[
      move('guarded-lunge',47,51,'The headland plate folds down and points along the spur.',
        'Step aside from the guarded line and stay above the root break.'),
      move('bone-slam',45,49,'The outer toes spread and the front roots lift.',
        'Stay beyond the close square until the root tips lower.')
    ],[[0,.91,-.10,.65,.50,.63,'6f7d6c'],[0,1.31,.19,.43,.49,.38,'9a9d7c'],
      [0,1.49,-.17,.57,.33,.34,'b4a67e'],[0,1.07,.47,.39,.16,.27,'6d735b']],
    [[.30,.35,-.26,.20,.62,.25,'596655',1],[.29,.35,.25,.19,.68,.18,'79836b',2],
      [.27,1.38,.26,.13,.31,.19,'aaa785']]),
  encounter('skyroot-saddle-strider','Skyroot Saddle Strider','miniboss','skyroot-fork','skyroot-saddle',
    [.40,1.85],6,'skyroot-saddle','strider-split-talon',[
      move('low-pounce',42,52,'The strider compresses both feet against the saddle stone.',
        'Step outside its two forward footholds before it springs.'),
      move('overhead-cleave',56,51,'The double crest leans over the narrow path.',
        'Leave the front lane while both crest tips rise.')
    ],[[0,1.12,-.11,.40,.32,.53,'a18c79'],[0,1.41,.17,.22,.48,.22,'9c825f'],
      [0,1.66,.29,.27,.29,.29,'bda184'],[0,1.62,.53,.13,.086,.27,'875f46'],
      [0,.92,-.48,.13,.12,.38,'8f785d',2]],
    [[.141,.46,-.11,.091,.88,.101,'8a6f54',1],[.145,.068,.083,.14,.099,.32,'a88f69',1],
      [.12,1.73,.23,.137,.21,.064,'c5a379']]),
  encounter('obsidian-stepway-gutter','Obsidian Stepway Gutter','miniboss','obsidian-steps','steps-shoulder',
    [.61,.89],6,'steps-shoulder','gutter-fluted-tooth',[
      move('skitter-bite',39,47,'The lowest jaw clicks before reaching into the next cell.',
        'Back off the nearest cell while the rear hooks stay planted.'),
      move('dragging-swipe',51,54,'Side prongs scrape low as it drags the front weight forward.',
        'Circle to the far side of the head before the swipe catches the front row.')
    ],[[0,.46,-.15,.61,.50,.76,'65534a'],[0,.50,.30,.47,.31,.35,'856c57'],
      [0,.32,.61,.35,.16,.41,'9a7e63'],[0,.706,-.18,.43,.28,.51,'968374'],
      [0,.60,-.59,.18,.17,.32,'79695e',2]],
    [[.361,.22,-.26,.25,.34,.16,'554951',1],[.342,.204,.22,.22,.31,.17,'725b51',2],
      [.24,.39,.55,.11,.15,.24,'a48e78',2]]),
  encounter('harbor-quay-brassback','Quay Brassback','miniboss','twin-harbors','harbors-open-road',
    [.70,1.25],7,'harbors-open-road','brassback-pier-rivet',[
      move('heavy-sweep',50,62,'A heavy left plate turns inward over the forward abutment.',
        'Avoid the side of the raised plate and keep the rear route clear.'),
      move('piston-strike',57,58,'The right claw stops at full extension before a straight push.',
        'Stand outside the narrow pointed channel until the claw retracts.')
    ],[[0,.60,-.14,.96,.49,.64,'7f7963'],[0,.925,-.18,.84,.54,.50,'a3895e'],
      [0,1.125,-.18,.55,.18,.39,'b99a69'],[-.66,.54,.42,.37,.27,.54,'a39372',-4],
      [.61,.47,.42,.27,.19,.65,'88816a',4],[0,.56,.29,.42,.16,.27,'6e6d5c']],
    [[.45,.22,-.38,.28,.38,.18,'696a60',1],[.47,.20,-.02,.29,.34,.17,'737263',2],
      [.39,.20,.26,.28,.34,.17,'8c8472',1]]),
  encounter('compass-pivot-sentinel','Compass Pivot Sentinel','miniboss','broken-compass','compass-table',
    [.55,2.03],7,'compass-table','pivot-sentinel-pointer',[
      move('ward-pulse',51,53,'The face locks to the table and a square of markers turns white.',
        'Keep clear of the marked compass ring while the pointer stops.'),
      move('arcane-orbit',54,56,'The pointer lifts and smaller markers circle above the surface.',
        'Leave the diagonal lights and wait in the center of a clear lane.')
    ],[[0,1.33,.07,.83,.83,.27,'7a7d76'],[0,1.72,.06,.58,.50,.30,'898a79'],
      [0,1.37,.27,.56,.09,.09,'b9a27d',2],[.32,1.43,.29,.21,.20,.08,'dab577',2],
      [0,.89,-.08,.48,.24,.44,'626d69'],[0,1.13,-.23,.31,.58,.21,'68746f']],
    [[.20,.36,-.06,.25,.69,.27,'656d67',1],[.39,1.13,.11,.19,.41,.18,'8a8b7a',2]]),
  encounter('whiteglass-loom-shuttle','Whiteglass Loom Shuttle','miniboss','whiteglass-loom','loom-spindle',
    [.51,1.32],6,'loom-spindle','loom-shuttle-core',[
      move('silk-field',60,59,'Three needles thread small low lights across the rock.',
        'Leave the lower lit rows and cross behind the shuttle.'),
      move('rune-bolt',50,54,'The center needle takes on a bright single tip.',
        'Step outside the thin line before the center needle releases.')
    ],[[0,.72,-.18,.42,.31,.95,'797f8c'],[0,1.02,-.09,.57,.40,.64,'9c9ba8'],
      [0,.80,.43,.24,.17,.47,'b9b0ad',6],[0,.76,.72,.13,.09,.24,'d1cac3'],
      [0,.64,-.82,.16,.16,.34,'737989',2]],
    [[.32,.29,-.27,.20,.52,.21,'767b8d',1],[.31,.301,.27,.17,.56,.18,'797888',2],
      [.217,1.12,.075,.14,.35,.26,'b3a8ab']]),
  ...supplementalFrontierEncounters(encounter,move)
]);

function proposalFor(id){
  const proposal=frontierEncounters.find(row=>row.id===id);
  if(!proposal)throw Error('Unknown Frontier encounter');
  return proposal;
}

export function planFrontierEncounter(source,id){
  const proposal=proposalFor(id);
  const island=source.archipelago?.id===proposal.layout&&source.archipelago.islands.find(row=>row.id===proposal.island);
  if(!island)return null;
  const {x,z,floor}=island,feet=floor+1,r=proposal.radius;
  const flat=(px,pz,height)=>source.get(px,floor,pz)!==BLOCK.AIR&&
    Array.from({length:height},(_,offset)=>source.get(px,feet+offset,pz)).every(n=>n===BLOCK.AIR);
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)
    if(!flat(x+dx,z+dz,Math.ceil(proposal.height)))return null;
  const retreat=[];
  for(let px=x;px>=x-r-3;px--){
    if(!flat(px,z,2))return null;
    if(px<x-r)retreat.push(Object.freeze([px,feet,z]));
  }
  return Object.freeze({
    proposal,anchor:Object.freeze([x,feet,z]),retreatAxis:'x',retreat:Object.freeze(retreat),
    bounds:Object.freeze([x-r,feet,z-r,x+r,feet+3,z+r])
  });
}

export function buildFrontierEncounterModel(id){
  const {core,paired}=proposalFor(id);
  return model(box=>{
    for(const row of core)box(...row);
    for(const side of [-1,1])
      for(const [x,y,z,w,h,d,color,joint=0] of paired)box(side*x,y,z,w,h,d,color,side*joint);
  });
}

export function readFrontierEncounterHazard({plan,source,world,observation,isResident,verifyAction,revision}){
  if(!plan||!Array.isArray(observation?.origin)||observation.origin.length!==3||
     !observation.origin.every(Number.isSafeInteger)||!plan.proposal.moves.some(row=>row.ability===observation.ability)||
     typeof verifyAction!=='function'||verifyAction(observation,plan)!==true)return null;
  const low=plan.bounds.slice(0,3),high=plan.bounds.slice(3);
  const inside=(...point)=>point.every((axis,index)=>axis>=low[index]&&axis<=high[index]);
  const [x,y,z]=observation.origin,support=[x,y-1,z];
  if(!inside(x,y,z)||!isResident(x,y,z)||!isResident(...support)||source.get(...support)===BLOCK.AIR||
     world.get(...support)!==source.get(...support)||world.edits?.has(worldKey(...support)))return null;
  const read=(...point)=>inside(...point)&&isResident(...point)?world.get(...point):BLOCK.STONE;
  return creatureHazard({id:plan.proposal.id,ability:observation.ability},observation,read,revision);
}

export function observeFrontierEncounterActivation({plan,source,world,player,isResident,verifyAttempt}){
  if(!plan||typeof verifyAttempt!=='function')return null;
  const site=observeExpeditionIsland(source,world,player,isResident);
  if(site?.id!==plan.proposal.activation||
     verifyAttempt({encounter:plan.proposal.id,profile:source.profile,site:site.id})!==true)return null;
  return Object.freeze({encounter:plan.proposal.id,point:plan.anchor});
}

export function observeFrontierEncounterDefeat({plan,source,receipt,verifyDefeat}){
  if(!plan||!receipt||receipt.encounter!==plan.proposal.id||receipt.outcome!=='defeated'||
     !['seed','generator','sourceVersion'].every(key=>receipt.profile?.[key]===source.profile[key])||
     typeof verifyDefeat!=='function'||verifyDefeat(receipt,plan)!==true)return null;
  return Object.freeze({encounter:plan.proposal.id,artifact:plan.proposal.reward});
}
