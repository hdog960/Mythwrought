import {supplementalArchipelagoStructures} from './frontier-extra-structures.mjs';
import {expandedArchipelagoStructures} from './frontier-expanded-structures.mjs';
import {upperArchipelagoStructures} from './frontier-upper-structures.mjs';
import {finalArchipelagoStructures} from './frontier-final-structures.mjs';
import {frontierScenarioProfiles} from './frontier-scenario-profiles.mjs';

function blueprint(id,classification,family,layout,island,rows,walk,inscription,side='east'){
  return Object.freeze({
    id,classification,family,layout,island,side,rows:Object.freeze(rows),
    walk:Object.freeze(walk.map(Object.freeze)),inscription
  });
}

export const archipelagoStructures=Object.freeze([
  blueprint('fallen-beam-court','ancient-ruin','Windfold Cutstone','windfold-chain','windfold-headland',
    ['##P..##','..b#.P.','E.W....','....##.','P###..P'],[[2,2],[2,3],[0,3],[0,2]],
    'A low lintel remembers the line of a longer hall. Follow the surface marks through the open court.'),
  blueprint('sheltered-rung-chapel','temple-sanctuary','Cloudwell Rungwork','cloudwell-ring','cloudwell-crown',
    ['.P...P.','.b.!...','Ebb.W.P','.b.!...','.P...P.'],[[4,2],[4,1],[2,1],[2,2],[0,2]],
    'Set the small wind cup on the middle rung. A quiet cup marked the hour for crossing.'),
  blueprint('east-sight-platform','tower-observatory','Skyroot Lens Stone','skyroot-fork','skyroot-north-steps',
    ['P..U.U.','...b.b.','E.1221W','....!..','.P.#..P'],[[6,2],[0,2]],
    'Read the eastern notch from the raised tread. The lower bench is a rest for the storage cover.'),
  blueprint('lee-rampart','defensive-military','Obsidian Border Work','obsidian-steps','steps-apex',
    ['P####..','#..P...','E..W...','..#..P.','..P####'],[[3,2],[3,3],[4,3],[4,2],[0,2]],
    'The opposing walls leave a leeward way around the guard pin.'),
  blueprint('hearth-overlook','abandoned-habitation','Twin Harbors Hearth Stone','twin-harbors','harbors-open-road',
    ['##P.###','..b#..P','E.....W','#1..#!.','P##.##P'],[[6,2],[1,2],[1,3],[1,2],[0,2]],
    'Two sleeping bays share the hearth recess. The vessel seat faces away from the exposed edge.'),
  blueprint('gantry-yard','industrial-processing','Cradle Pin Joints','cradle-run','cradle-outwash',
    ['U...U.P','b...b..','E11.W..','.!##.!.','P#..P#P'],[[4,2],[4,3],[4,2],[0,2]],
    'The low stones held separable bins. Hoist loads over the tread and keep the return lane clear.'),
  blueprint('return-signal-crossover','bridge-infrastructure','Compass Signal Stone','broken-compass','compass-east-wall',
    ['P..P..P','b..b..b','E11221W','b..b..b','P..P..P'],[[6,2],[0,2]],
    'Cross the supported tread to read the last return mark. The pins mark the same signal in both directions.'),
  blueprint('halflight-cairns','monument-ceremonial','Lantern Basin Stones','lantern-confluence','lantern-basin',
    ['..U....','.!..!P.','E..W...','.!....!','..P..U.'],[[3,2],[3,3],[4,3],[4,2],[0,2]],
    'Gather between the tall stones when the basin first enters shadow. The lowest stones mark the gathering edge.'),
  blueprint('dry-survey-rack','specialized-exploration','Sound Storage Piers','lattice-sound','sound-bastion',
    ['PP..P..','bb..b!.','E..W...','bb..b!.','PP..P..'],[[3,2],[3,1],[2,1],[2,2],[0,2]],
    'Hang damp cloth over the low rails. Leave one space open so following surveyors can inspect the marks.'),
  blueprint('long-call-yard','ancient-ruin','Oldstone Signal Ashlar','oldstone-signal','signal-wind-tail',
    ['##...##','P..!..P','E..W...','...#...','##P.P##'],[[3,2],[5,2],[5,3],[4,3],[4,2],[0,2]],
    'Both signal lines end at this low court. The disused sockets carried separate cords.'),
  blueprint('whiteglass-loomhouse','ancient-ruin','Sound Storage Piers','whiteglass-loom','loom-east-eye',
    ['P#.#..P','b..#.bP','E.1.W..','..##...','P.##..P'],[[4,2],[4,3],[6,3],[6,2],[0,2]],
    'A gap in the wall held the counterweight. Thread still marks the smoother of the two sill beds.'),
  blueprint('broken-shutter-house','ancient-ruin','Windfold Cutstone','lattice-sound','lattice-breakwater',
    ['..P.##.','..bb.P.','E..W...','##..##.','P.....P'],[[3,2],[3,3],[2,3],[2,2],[0,2]],
    'A beam once supported a shutter across both reaches. The shorter panel was removed first.'),
  blueprint('double-court-refuge','temple-sanctuary','Lockwater Masonry','lockwater-courts','locks-second-court',
    ['.P...P.','.b!....','E..W...','...!.b.','.P...P.'],[[3,2],[3,1],[4,1],[4,2],[4,3],[2,3],[2,2],[0,2]],
    'A cup in each court marked the two safe ways down. Leave the lower one facing the mouth.'),
  blueprint('keel-shadow-stand','tower-observatory','Keel Observatory Blocks','keel-channel','keel-eastern-tip',
    ['..U.U..','..b.b..','E11W11.','..#....','P..P..P'],[[3,2],[5,2],[5,3],[4,3],[4,2],[0,2]],
    'Mark the shadow with the two raised sills. The rear pins record the difference.'),
  blueprint('outer-watch-works','defensive-military','Obsidian Border Work','storm-outworks','storm-east-face',
    ['P#....P','.#.##..','E...W..','.P.###.','...####'],[[4,2],[6,2],[6,1],[5,1],[5,2],[0,2]],
    'The inner wall hides the watch lane. Move behind the gap before reading the signal.'),
  blueprint('bendlow-lodgings','abandoned-habitation','Twin Harbors Hearth Stone','highwater-bend','highwater-shelter',
    ['##P.##P','..b....','E..W...','#.11..#','P#...##'],[[3,2],[3,3],[2,3],[2,2],[0,2]],
    'The raised seats kept boots dry while water drained into the outer bowl.'),
  blueprint('tidebreak-sorting-floor','industrial-processing','Cradle Pin Joints','tidebreak','tidebreak-outer-bowl',
    ['..U..U.','..b..b.','E..W...','.1##.1.','P.....P'],[[3,2],[5,2],[5,3],[5,2],[0,2]],
    'The stones divide coarse and fine loads. Haul filled trays out through the lane between the braces.'),
  blueprint('haregate-rest-tread','bridge-infrastructure','Compass Signal Stone','haregate-circuit','haregate-east-shoulder',
    ['P....P.','b.....!','E11W11.','....b..','....P.P'],[[3,2],[5,2],[5,3],[5,2],[0,2]],
    'Rest off the marked line before taking the return crossing. Leave the lamp shelf clear.'),
  blueprint('three-vanes-marker','monument-ceremonial','Lantern Basin Stones','weather-vane-field','vane-east-tail',
    ['P..U..P','...b...','E...W..','..!..!.','..UP...'],[[4,2],[4,3],[3,3],[3,2],[0,2]],
    'The taller vane remembers the surveyors who still face the open side at dawn.'),
  blueprint('sundial-probe-recess','specialized-exploration','Skyroot Lens Stone','sundial-reach','sundial-last-glow',
    ['.PP...P','.bb##..','E..W...','..1..!.','P.....P'],[[3,2],[2,2],[2,3],[2,2],[0,2]],
    'Store the probe against the notch. Its tip should clear the raised stone when the cover is closed.'),
  blueprint('open-crown-storm-rest','specialized-exploration','Cloudwell Rungwork','three-sills','sills-open-crown',
    ['....P.P','...!!..','E..1W..','..b..!.','..PP...'],[[4,2],[4,3],[3,3],[3,2],[0,2]],
    'Wait under the short brace when the high signal disappears. The lower tread remains open.'),
  ...supplementalArchipelagoStructures(blueprint),
  ...expandedArchipelagoStructures(blueprint),
  ...upperArchipelagoStructures(blueprint),
  ...finalArchipelagoStructures(blueprint)
]);

const prefix='mythwrought-world-ascension-v87-';
export const WINDFOLD_FRAME_GENERATOR='mythwrought-world-ascension-v110-windfold-frame';
const byId=new Map(archipelagoStructures.map(row=>[row.id,row]));
const byGenerator=new Map([...archipelagoStructures.map(row=>[prefix+row.id,row]),
  [WINDFOLD_FRAME_GENERATOR,byId.get('fallen-beam-court')],
  ...frontierScenarioProfiles.filter(row=>row.structure).map(({generator,structure})=>[generator,byId.get(structure)])]);
export const structureWorldGenerators=Object.freeze([...byGenerator.keys()]);
export const structureForWorldGenerator=generator=>byGenerator.get(generator)??null;
export const worldGeneratorForStructure=id=>byId.has(id)?prefix+id:null;
