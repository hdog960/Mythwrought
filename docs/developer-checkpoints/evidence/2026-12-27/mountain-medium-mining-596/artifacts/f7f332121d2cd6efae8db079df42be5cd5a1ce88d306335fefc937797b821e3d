import {model} from '../../mob-preview/models.mjs';
import {BLOCK} from '../voxel.mjs';
import {veilreachSeedRoll} from '../veilreach/generation.mjs';
import {normalizeSpecies} from '../mobs/species.mjs';
import {supplementalFrontierFauna} from './frontier-extra-wildlife.mjs';
import {archipelagoEcosystemFor,archipelagoSiteDistance,readArchipelagoEcosystem} from './frontier-ecosystems.mjs';

function inhabitant(slug,displayName,ecosystem,temperament,body,speed,mode,animation,biomes,social,active,band,
    health,damage,food,yieldSlug,behavior,shape){
  const id='frontier-'+slug;
  const hostile=temperament==='hostile',defensive=temperament==='territorial';
  const [radius,height]=body;
  const species=normalizeSpecies({
    id,displayName,classification:hostile?'hostile':'passive',
    body:{radius,height,collision:'aabb'},
    movement:{capabilities:mode,speed,stepHeight:mode.includes('crawl')?.65:1.01},
    habitat:{biomes,depth:[-230,32],light:active.includes('night')?[0,.67]:[.35,1]},
    combat:{health,damage,reach:Math.max(.55,radius+.38),windup:.35+radius,cooldown:1.15+radius},
    perception:{sight:hostile?12:defensive?9:10,hearing:defensive?12:8,threat:hostile?'hunt':defensive?'defend':'avoid'},
    population:{localLimit:social==='solitary'?1:social==='pair'?2:4,rarity:hostile?.23:.41},
    behavior:{social,territory:defensive?12:hostile?15:9,defensive,grazes:temperament==='passive'},
    bonding:{eligible:false},breeding:{eligible:false},riding:{eligible:false},taming:{eligible:false},
    interactions:mode.includes('climb')?['climb-surface']:[],render:{model:id,animation},
    lifecycle:{replenishes:true,persistence:'transient'},implementation:'preview'
  });
  return Object.freeze({
    species,ecosystem:'veilreach:ecosystem:'+ecosystem,temperament,
    active:Object.freeze(active),band:Object.freeze(band),food:Object.freeze(food),
    resource:'veilreach:resource:'+yieldSlug,behavior,shape
  });
}

function needlebeak(box){
  box(0,.28,-.06,.18,.20,.40,'738f96');
  box(0,.33,.17,.16,.16,.13,'a6c8ba');
  box(0,.295,.32,.055,.047,.23,'77604b');
  box(0,.24,-.34,.096,.08,.20,'445e68',2);
  for(const side of [-1,1]){
    box(side*.26,.29,-.07,.36,.045,.21,'72938d',side*4);
    box(side*.49,.27,-.02,.17,.036,.12,'9ebbaa',side*4);
    box(side*.068,.09,.04,.042,.12,.071,'67554b',side);
  }
}
function springhare(box){
  box(0,.31,-.08,.34,.26,.48,'8a7967');
  box(0,.32,.23,.22,.18,.24,'a99578');
  box(0,.44,.26,.14,.14,.13,'b09c7f');
  for(const side of [-1,1]){
    box(side*.082,.55,.22,.055,.16,.064,'937d66');
    box(side*.17,.21,-.18,.18,.26,.22,'796855',side);
    box(side*.12,.098,.17,.074,.17,.086,'9d8b6f',-side*2);
    box(side*.08,.19,-.35,.069,.057,.17,'6a5346',side*2);
  }
}
function spindleRoamer(box){
  box(0,.24,.01,.20,.15,.31,'75604c');
  box(0,.235,-.25,.13,.13,.26,'93805b');
  box(0,.265,.20,.15,.11,.135,'483f3d');
  for(const side of [-1,1]){
    box(side*.24,.267,.11,.35,.023,.12,'adad78',side*4);
    box(side*.21,.253,-.04,.31,.023,.14,'90925c',side*4);
    box(side*.16,.246,-.20,.23,.023,.12,'746d55',side*4);
    box(side*.06,.305,.275,.025,.024,.11,'524a3d',side*2);
  }
}
function lanceback(box){
  box(0,.63,-.10,.41,.43,.57,'b88155');
  box(0,.72,.19,.27,.30,.27,'a96445');
  box(0,.67,.38,.46,.29,.18,'c99862');
  box(0,.54,.52,.16,.09,.21,'9b6b46');
  for(let plate=0;plate<4;plate++)
    box(0,.87+plate*.05,-.33+plate*.13,.11,.19,.071,'75483d');
  for(const side of [-1,1]){
    box(side*.16,.28,-.13,.16,.52,.17,'925e43',side);
    box(side*.16,.066,-.03,.19,.11,.28,'695441',side);
    box(side*.27,.63,.20,.13,.085,.36,'ab714b',side*2);
  }
}
function bowltoad(box){
  box(0,.20,-.02,.49,.21,.37,'486653');
  box(0,.18,.18,.37,.15,.20,'7d8566');
  box(0,.085,.17,.19,.11,.19,'9f9d78');
  for(const side of [-1,1]){
    box(side*.17,.334,.11,.13,.14,.14,'677f53');
    box(side*.19,.367,.17,.055,.057,.048,'dbb875');
    box(side*.25,.10,-.15,.19,.15,.22,'3d5946',side);
    box(side*.22,.053,.19,.13,.075,.20,'71826b',side*2);
  }
}
function threadmoth(box){
  box(0,.25,.0,.13,.13,.25,'69556e');
  box(0,.274,.15,.11,.10,.13,'af9aab');
  for(const side of [-1,1]){
    box(side*.21,.27,.065,.31,.026,.20,'bda2c1',side*4);
    box(side*.38,.265,.115,.14,.025,.105,'e3c9d6',side*4);
    box(side*.17,.25,-.12,.24,.023,.17,'937eaa',side*4);
    box(side*.22,.225,-.30,.038,.024,.29,'c5b0c8',side*4);
    box(side*.044,.30,.26,.025,.024,.17,'76607d',side*2);
  }
}
function platecrawler(box){
  box(0,.165,-.03,.44,.21,.60,'634744');
  for(let plate=0;plate<4;plate++)
    box(0,.28+.019*plate,-.30+.16*plate,.40-.036*plate,.17,.17,'97614b');
  box(0,.16,.32,.23,.14,.20,'b17959');
  for(const side of [-1,1]){
    box(side*.10,.15,.47,.094,.071,.18,'624641',side*2);
    for(const z of [-.25,-.07,.10,.24])box(side*.24,.093,z,.19,.16,.063,'845343',side);
  }
}
function wallrunner(box){
  box(0,.26,-.04,.31,.20,.45,'758992');
  box(0,.29,.219,.25,.19,.20,'a4adb1');
  box(0,.32,-.38,.14,.23,.27,'778c93',2);
  box(0,.44,-.39,.048,.11,.25,'bac7c6',2);
  for(const side of [-1,1]){
    box(side*.195,.13,.13,.18,.16,.10,'819099',side);
    box(side*.24,.062,.18,.17,.065,.14,'647987',side);
    box(side*.207,.12,-.20,.21,.16,.10,'93a1aa',side*2);
    box(side*.28,.05,-.18,.14,.061,.15,'aebfbd',side*2);
  }
}
function ringbat(box){
  box(0,.21,-.06,.20,.17,.36,'5f5663');
  box(0,.28,.17,.20,.19,.14,'958295');
  box(0,.25,.27,.21,.085,.064,'665671');
  for(const side of [-1,1]){
    box(side*.09,.43,.17,.062,.19,.084,'806379');
    box(side*.23,.23,.045,.31,.042,.17,'987995',side*4);
    box(side*.42,.22,.14,.152,.034,.13,'776083',side*4);
    box(side*.24,.20,-.15,.31,.028,.19,'554c65',side*4);
    box(side*.11,.16,-.31,.08,.041,.21,'8b6f89',side*2);
  }
}
function pierWatcher(box){
  box(0,.62,-.10,.37,.35,.49,'7c7772');
  box(0,.89,.03,.15,.52,.18,'9d9083');
  box(0,1.17,.15,.29,.12,.19,'a59d89');
  box(0,1.12,.30,.32,.078,.17,'635b52');
  for(const side of [-1,1]){
    box(side*.106,1.28,.14,.066,.17,.071,'786356');
    box(side*.123,.29,-.104,.081,.57,.091,'4f4c4c',side);
    box(side*.125,.059,.0,.114,.085,.23,'736861',side);
  }
}
function driftstilt(box){
  box(0,.78,-.04,.30,.27,.49,'708b83');
  box(0,.93,.15,.13,.32,.17,'a2b2a1');
  box(0,1.10,.27,.19,.16,.17,'a6bba9');
  box(0,1.04,.44,.18,.048,.28,'8e7a5e');
  box(0,.78,-.36,.11,.094,.26,'598181',2);
  for(const side of [-1,1]){
    box(side*.109,.379,-.07,.060,.68,.071,'7b7568',side);
    box(side*.11,.06,-.026,.094,.08,.21,'a18d70',side);
    box(side*.146,.75,-.10,.132,.14,.38,'536e69',side*2);
  }
}
function bellfloat(box){
  box(0,.42,.0,.36,.18,.34,'7a749f');
  box(0,.510,.0,.26,.10,.24,'a39ebc');
  box(0,.32,.0,.29,.057,.30,'bfb4c8');
  box(0,.23,.0,.082,.17,.083,'977fa7',2);
  for(const side of [-1,1]){
    box(side*.119,.184,.13,.037,.25,.038,'bba4c2',side*2);
    box(side*.108,.155,-.117,.041,.25,.038,'947b9f',side*2);
    box(side*.145,.355,.0,.095,.064,.26,'9b92b6',side*4);
  }
}

function sillHummer(box){
  box(0,.29,.04,.20,.19,.31,'997253');
  box(0,.38,.16,.13,.13,.12,'ad8c66');
  box(0,.33,.29,.032,.036,.20,'795b4a');
  box(0,.22,-.21,.092,.074,.19,'6f5b51',2);
  for(const side of [-1,1]){
    box(side*.19,.32,-.03,.26,.023,.15,'d1b273',side*4);
    box(side*.18,.28,-.18,.22,.028,.13,'a18460',side*4);
    box(side*.075,.195,.04,.04,.10,.057,'6d574e',side);
  }
}
function braceboar(box){
  box(0,.42,-.08,.51,.32,.58,'665748');
  box(0,.469,.21,.28,.32,.30,'8f795a');
  box(0,.36,.43,.37,.15,.19,'967c5a');
  box(0,.55,-.36,.19,.14,.18,'584d43');
  for(const side of [-1,1]){
    box(side*.19,.17,-.21,.14,.31,.17,'594939',side);
    box(side*.18,.15,.20,.12,.27,.14,'7c674e',side*2);
    box(side*.188,.43,.46,.071,.14,.087,'c7b488');
  }
}
function galeGlider(box){
  box(0,.26,-.07,.21,.15,.39,'80959e');
  box(0,.33,.16,.18,.12,.16,'d9d7bf');
  box(0,.29,-.41,.082,.063,.30,'647d91',2);
  for(const side of [-1,1]){
    box(side*.27,.30,-.08,.41,.037,.32,'a4b7be',side*4);
    box(side*.55,.34,-.13,.15,.035,.25,'698697',side*4);
    box(side*.66,.36,-.19,.091,.034,.13,'627781',side*4);
    box(side*.11,.28,-.53,.063,.051,.25,'8798ad',side*2);
  }
}
function pouchRunner(box){
  box(0,.45,-.03,.35,.32,.58,'ba9861');
  box(0,.62,.22,.20,.37,.19,'c7aa77');
  box(0,.78,.34,.23,.15,.18,'ab815a');
  box(0,.43,.23,.22,.20,.23,'826c55');
  box(0,.32,-.44,.12,.13,.29,'947552',2);
  for(const side of [-1,1]){
    box(side*.145,.22,.19,.09,.42,.10,'a3815c',side);
    box(side*.17,.17,-.22,.15,.28,.14,'936a4d',side*2);
    box(side*.09,.91,.27,.038,.16,.061,'d0b181');
  }
}
function sporeWeaver(box){
  box(0,.31,-.21,.39,.22,.38,'6b586e');
  box(0,.24,.09,.31,.15,.28,'7e7480');
  box(0,.24,.30,.17,.14,.16,'866282');
  for(const side of [-1,1]){
    box(side*.24,.23,.13,.17,.052,.057,'5b4d61',side);
    box(side*.33,.12,.17,.06,.22,.057,'544352',side);
    box(side*.25,.07,-.16,.20,.093,.047,'796584',side*2);
    box(side*.085,.162,.43,.05,.076,.16,'a17a9a',side*2);
  }
}
function crystalScrabbler(box){
  box(0,.25,-.05,.31,.25,.38,'597d79');
  box(0,.36,-.14,.31,.27,.10,'8aada5');
  box(0,.46,-.19,.16,.22,.081,'adcbc3');
  box(0,.20,.23,.19,.17,.18,'799590');
  for(const side of [-1,1]){
    box(side*.18,.11,-.14,.13,.19,.12,'627d77',side);
    box(side*.19,.103,.17,.18,.17,.105,'6d827f',side);
    box(side*.10,.27,.32,.09,.09,.11,'b0c3a9',side*2);
  }
}
function scoriaHopper(box){
  box(0,.32,-.09,.29,.29,.34,'986852');
  box(0,.31,.15,.22,.21,.20,'c3895f');
  box(0,.46,.21,.049,.21,.083,'6f5344');
  box(0,.29,-.37,.091,.09,.28,'775146',2);
  for(const side of [-1,1]){
    box(side*.14,.22,-.15,.15,.33,.17,'875b44',side);
    box(side*.12,.056,.03,.098,.073,.20,'ac7654',side);
    box(side*.16,.25,.15,.082,.13,.062,'a37151',side*2);
  }
}
function notchOwl(box){
  box(0,.37,-.01,.29,.42,.31,'a69e96');
  box(0,.58,.12,.35,.24,.19,'d1c8b4');
  box(0,.51,.29,.071,.083,.12,'766667');
  for(const side of [-1,1]){
    box(side*.129,.73,.09,.07,.15,.074,'8d827e');
    box(side*.087,.59,.23,.066,.057,.036,'5a5554');
    box(side*.31,.41,-.063,.39,.069,.24,'968b85',side*4);
    box(side*.52,.37,-.19,.17,.050,.20,'797775',side*4);
    box(side*.113,.16,.05,.051,.17,.061,'83756a',side);
  }
}
function ledgeMole(box){
  box(0,.18,-.03,.36,.24,.51,'726461');
  box(0,.22,.229,.265,.21,.164,'a08773');
  box(0,.164,.36,.109,.095,.159,'be9e89');
  box(0,.14,-.36,.085,.067,.173,'564e50',2);
  for(const side of [-1,1]){
    box(side*.166,.091,.19,.19,.14,.17,'80706a',side);
    box(side*.208,.063,.292,.096,.074,.116,'baa393',side);
    box(side*.148,.10,-.16,.11,.16,.12,'665955',side*2);
  }
}
function pillarRazorwing(box){
  box(0,.35,-.01,.20,.33,.41,'707671');
  box(0,.48,.18,.17,.19,.17,'a2a289');
  box(0,.45,.31,.078,.067,.19,'797e67');
  box(0,.31,-.33,.084,.069,.28,'545f63',2);
  for(const side of [-1,1]){
    box(side*.26,.36,.01,.34,.035,.28,'969d85',side*4);
    box(side*.46,.32,-.09,.15,.040,.29,'595f58',side*4);
    for(let notch=0;notch<3;notch++)
      box(side*(.36+notch*.07),.31,-.28+notch*.071,.06,.030,.16,'828978',side*4);
    box(side*.099,.14,.06,.056,.19,.102,'66695c',side);
  }
}
function drainCrab(box){
  box(0,.23,-.045,.49,.24,.37,'708477');
  box(0,.32,-.05,.35,.17,.31,'9ea78a');
  box(.28,.21,.18,.22,.096,.24,'8da58f',4);
  box(-.24,.165,.14,.13,.071,.20,'637f77',-4);
  box(.34,.19,.34,.122,.081,.138,'a7b296',4);
  for(const side of [-1,1]){
    box(side*.063,.345,.114,.050,.12,.049,'839281');
    for(const z of [-.19,-.03,.12])box(side*.265,.12,z,.15,.19,.069,'627b70',side);
  }
}
function duskBasinCerat(box){
  box(0,.35,-.10,.44,.42,.46,'867a9d');
  box(0,.52,.03,.27,.31,.26,'a798b4');
  box(0,.61,.19,.23,.19,.19,'b2a1bb');
  box(0,.76,.20,.075,.16,.073,'887992');
  box(0,.23,-.39,.098,.15,.26,'7d6e91',2);
  for(const side of [-1,1]){
    box(side*.17,.19,-.19,.11,.34,.136,'716782',side);
    box(side*.149,.165,.154,.11,.29,.12,'9986ab',side*2);
    box(side*.105,.67,.18,.092,.074,.141,'c5aac4');
  }
}

export const archipelagoWildlife=Object.freeze([
  inhabitant('cloudveil-needlebeak','Cloudveil Needlebeak','cloudveil-meadows','passive',[.20,.46],2.1,
    ['fly','walk'],'winged',['meadow'],'pair',['dawn','day'],[.28,.76],8,0,
    ['veilreach:flora:rill-lace','ledge flies'],'needlebeak-flight-feather',
    'Perches at dawn, forages in paired loops and veers toward open air when approached.',needlebeak),
  inhabitant('skyroot-springhare','Skyroot Springhare','skyroot-highlands','passive',[.23,.64],2.25,
    ['walk','jump'],'quadruped',['alpine'],'pair',['dawn','dusk'],[.34,.73],12,0,
    ['veilreach:flora:ridge-hook-sedge'],'springhare-fleece',
    'Browses beside low rises and leaps away from disturbances.',springhare),
  inhabitant('storm-spindle-roamer','Storm Spindle Roamer','stormshard-peaks','territorial',[.22,.35],2.55,
    ['fly'],'winged',['alpine'],'solitary',['day','dusk'],[.42,.79],12,3,
    ['ledge insects'],'spindle-wing-cuticle',
    'Loiters over the windward edge and defends a tight feeding range.',spindleRoamer),
  inhabitant('sunspire-lanceback','Sunspire Lanceback','sunspire-savannah','hostile',[.32,1.16],2.05,
    ['walk','jump'],'biped',['desert'],'pack',['day'],[.39,.74],26,5,
    ['sky locusts','sill nest eggs'],'lanceback-neck-plate',
    'Searches in small packs and raises its front shield during a visible ground approach.',lanceback),
  inhabitant('moonmist-bowltoad','Moonmist Bowltoad','moonmist-forests','passive',[.28,.46],1.55,
    ['walk','jump'],'crawler',['forest'],'pair',['dusk','night'],[.25,.67],14,0,
    ['fern flies'],'bowltoad-sloughed-skin',
    'Rests near low fronds during the day and feeds in shelter after dusk.',bowltoad),
  inhabitant('crystalwind-threadmoth','Crystalwind Threadmoth','crystalwind-gardens','passive',[.16,.39],1.8,
    ['fly'],'winged',['alpine'],'herd',['dawn','dusk'],[.33,.72],7,0,
    ['veilreach:flora:facetwort','veilreach:flora:prism-fringe'],'threadmoth-spinneret',
    'Collects around flowers at low light and disperses from disturbance.',threadmoth),
  inhabitant('emberdrift-platecrawler','Emberdrift Platecrawler','emberdrift-wastes','hostile',[.29,.47],1.85,
    ['crawl','walk'],'crawler',['volcanic'],'pack',['dusk','night'],[.31,.73],23,4,
    ['burrowing insects'],'platecrawler-outer-scute',
    'Hunts from low talus and retreats to cracks after losing sight.',platecrawler),
  inhabitant('frostcrown-wallrunner','Frostcrown Wallrunner','frostcrown-isles','territorial',[.29,.52],2.25,
    ['walk','climb'],'quadruped',['snow'],'solitary',['day'],[.41,.77],24,4,
    ['veilreach:flora:white-lip-lichen'],'wallrunner-pad-scale',
    'Guards a snowline resting site and can retreat onto an admitted climbable face.',wallrunner),
  inhabitant('hollowstone-ringbat','Hollowstone Ringbat','hollowstone-expanse','hostile',[.22,.54],2.3,
    ['fly'],'winged',['cave','alpine'],'pair',['dusk','night'],[.32,.73],18,4,
    ['cave beetles'],'ringbat-ear-membrane',
    'Follows a sheltered edge on early feeding runs and reacts to nearby sound.',ringbat),
  inhabitant('crownland-pier-watcher','Crownland Pier Watcher','ancient-crownlands','territorial',[.32,1.39],1.75,
    ['walk'],'biped',['alpine'],'pair',['day'],[.36,.74],27,4,
    ['seed husks','ledge mice'],'pier-watcher-crest-tip',
    'Surveys the rim of a plateau and defends a small nesting territory.',pierWatcher),
  inhabitant('verdant-driftstilt','Verdant Driftstilt','verdant-cascades','passive',[.25,1.22],1.75,
    ['walk'],'biped',['wetland','forest'],'herd',['dawn','day'],[.31,.70],18,0,
    ['veilreach:flora:seep-ladder-moss','shelf insects'],'driftstilt-shed-quill',
    'Walks in small groups along supported shelves and forages along the sheltered slope.',driftstilt),
  inhabitant('astral-bellfloat','Astral Bellfloat','astral-bloom-sanctuaries','territorial',[.22,.59],1.25,
    ['fly'],'floating',['alpine'],'solitary',['night','dawn'],[.33,.75],12,2,
    ['veilreach:flora:basin-star'],'bellfloat-thread',
    'Remains near the basin flowers and drives intruders away from its feeding patch.',bellfloat),
  inhabitant('cloudveil-sill-hummer','Cloudveil Sill Hummer','cloudveil-meadows','hostile',[.16,.46],2.65,
    ['fly'],'winged',['meadow'],'pair',['day'],[.33,.70],9,2,
    ['rill flies'],'sill-hummer-throat-fiber','Makes short air passes around exposed clover patches.',sillHummer),
  inhabitant('skyroot-braceboar','Skyroot Braceboar','skyroot-highlands','territorial',[.37,.68],1.65,
    ['walk'],'quadruped',['alpine'],'solitary',['day','dusk'],[.34,.76],26,4,
    ['sedge roots'],'braceboar-tusk-chip','Braces on a ridge when crowded and backs into a sound footing.',braceboar),
  inhabitant('storm-gale-glider','Storm Gale Glider','stormshard-peaks','passive',[.22,.44],2.7,
    ['fly'],'winged',['alpine'],'pair',['dawn','day'],[.40,.78],12,0,
    ['drifting insects'],'gale-glider-tail-filament','Glides with its long tail pointed downwind before perching.',galeGlider),
  inhabitant('sunspire-pouch-runner','Sunspire Pouch Runner','sunspire-savannah','passive',[.27,1.02],2.25,
    ['walk','jump'],'quadruped',['desert'],'herd',['day','dusk'],[.35,.72],22,0,
    ['veilreach:flora:sun-drum-poppy','veilreach:flora:sill-hemp'],'pouch-runner-seed-husk',
    'Forages along the edge of low fans and carries seeds downwind.',pouchRunner),
  inhabitant('moonmist-spore-weaver','Moonmist Spore Weaver','moonmist-forests','hostile',[.34,.49],1.7,
    ['walk','crawl'],'crawler',['forest'],'solitary',['dusk','night'],[.29,.70],21,4,
    ['small fliers'],'spore-weaver-thread-spool','Keeps to low ledges where its front feelers reach the path.',sporeWeaver),
  inhabitant('crystalwind-scrabbler','Crystalwind Scrabbler','crystalwind-gardens','territorial',[.27,.60],1.55,
    ['crawl','walk'],'crawler',['alpine'],'pair',['day','dusk'],[.33,.72],22,3,
    ['veilreach:flora:facetwort'],'scrabbler-shell-ridge','Holds a sunlit outcrop and moves between adjacent mineral patches.',crystalScrabbler),
  inhabitant('emberdrift-scoria-hopper','Emberdrift Scoria Hopper','emberdrift-wastes','passive',[.23,.59],2.25,
    ['jump','walk'],'biped',['volcanic'],'pair',['dawn','dusk'],[.37,.73],11,0,
    ['veilreach:flora:ember-tail-reed'],'scoria-hopper-spur','Starts and lands on solid patches of the lower fan.',scoriaHopper),
  inhabitant('frostcrown-notch-owl','Frostcrown Notch Owl','frostcrown-isles','hostile',[.24,.82],2.45,
    ['fly','walk'],'winged',['snow'],'solitary',['night','dawn'],[.34,.75],22,5,
    ['hill voles'],'notch-owl-pinion','Waits beside an exposed notch before flying low over the nearest shelf.',notchOwl),
  inhabitant('hollowstone-ledge-mole','Hollowstone Ledge Mole','hollowstone-expanse','passive',[.23,.37],1.4,
    ['crawl','walk'],'crawler',['cave','alpine'],'pair',['dusk','night'],[.33,.69],9,0,
    ['arch runner roots'],'ledge-mole-pad','Moves with broad front pads while foraging near sheltered grooves.',ledgeMole),
  inhabitant('crownland-pillar-razorwing','Crownland Pillar Razorwing','ancient-crownlands','hostile',[.23,.63],2.6,
    ['fly'],'winged',['alpine'],'pair',['day','dusk'],[.38,.75],18,5,
    ['small plateau birds'],'razorwing-edge-quill','Returns to its warm perch after passing over the plateau edge.',pillarRazorwing),
  inhabitant('verdant-drain-crab','Verdant Drain Crab','verdant-cascades','territorial',[.34,.45],1.45,
    ['crawl','walk'],'crawler',['wetland','forest'],'pair',['dawn','dusk'],[.31,.70],19,3,
    ['seep insects'],'drain-crab-claw-tip','Defends its feeding groove with the larger claw and retreats slowly.',drainCrab),
  inhabitant('astral-dusk-basin-cerat','Astral Dusk Basin Cerat','astral-bloom-sanctuaries','passive',[.32,.86],1.65,
    ['walk'],'quadruped',['alpine'],'herd',['dusk','night'],[.30,.74],18,0,
    ['veilreach:flora:nightwell-threadcup'],'basin-cerat-horn-sheath',
    'Browses around the inner bowl in a loose herd when the center has cooled.',duskBasinCerat),
  ...supplementalFrontierFauna.map(row=>inhabitant(...row))
]);

export const createArchipelagoWildlifeModels=()=>new Map(archipelagoWildlife.map(row=>[row.species.id,model(row.shape)]));
const catalog=new Map(archipelagoWildlife.map(row=>[row.species.id,row]));

export function findArchipelagoWildlifeSite(source,id,query,dayPhase,isOriginalSupport){
  const row=catalog.get(id);
  if(!row?.active.includes(dayPhase)||typeof isOriginalSupport!=='function')return null;
  const revision=query.revision();
  const [inner,outer]=row.band;
  for(const island of source.archipelago?.islands??[]){
    if(archipelagoEcosystemFor(island)?.id!==row.ecosystem)continue;
    const anchors=[];
    for(let dx=-Math.floor(island.radius*outer);dx<=island.radius*outer;dx++)
      for(let dz=-Math.floor(island.radiusZ*outer);dz<=island.radiusZ*outer;dz++){
        if(Math.min(Math.abs(dx),Math.abs(dz))<3)continue;
        const x=island.x+dx,z=island.z+dz,distance=archipelagoSiteDistance(island,x,z);
        if(distance>=inner&&distance<=outer)anchors.push([x,z,veilreachSeedRoll(source.profile.seed,x,z,821)]);
      }
    anchors.sort((a,b)=>a[2]-b[2]);
    for(const [x,z] of anchors.slice(0,32)){
      let y=island.floor+34;
      while(y>=island.floor&&source.get(x,y,z)===BLOCK.AIR)y--;
      if(readArchipelagoEcosystem(source,x,y+1,z)?.id!==row.ecosystem)continue;
      const point=Object.freeze([x+.5,y+1,z+.5]);
      if(query.residentAt(point)&&query.grounded(point,row.species.body)&&
         isOriginalSupport(x,y,z)&&query.revision()===revision)
        return Object.freeze({species:id,ecosystem:row.ecosystem,point});
    }
  }
  return null;
}
