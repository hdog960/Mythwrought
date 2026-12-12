import {frontierAchievements} from './frontier-achievements.mjs';

function badge(slug,name,description,entries){
  return Object.freeze({id:'veilreach:achievement:'+slug,name,description,
    requires:Object.freeze(entries.map(([kind,source])=>Object.freeze({kind,source})))});
}
const chapter=slug=>['quest-settled','discovery:quest:frontier-expedition-'+slug];
const island=slug=>['frontier-site-visited','veilreach:island:'+slug];
const span=(a,b)=>['frontier-route-segment-completed',a+':'+b];
const plant=slug=>['frontier-plant-harvest-verified','veilreach:flora:'+slug];
const mineral=slug=>['frontier-mineral-acquired','veilreach:resource:'+slug];
const creature=slug=>['frontier-wildlife-observed','frontier-'+slug];
const defeat=slug=>['frontier-encounter-defeated','frontier-'+slug];
const cavern=slug=>['frontier-cavern-observed',slug];
const ruin=slug=>['frontier-structure-observed',slug];
const puzzle=slug=>['dungeon-puzzle-inspected-verified','puzzle:'+slug];
const relic=slug=>['dungeon-reward-inspected-verified','veilreach:artifact:'+slug];
const event=slug=>['frontier-scenario-completed','veilreach:event:'+slug];

export const frontierProgressAchievements=Object.freeze([
  badge('carry-the-sounding','Carry the Sounding','Bring the fifth sounding back to the original Cloudwell landing.',
    [chapter('carry-the-sounding')]),
  badge('late-ledger','The Late Ledger','Complete the keeper’s ledger route from the basin to the high saddle.',
    [chapter('ledger-by-basin')]),
  badge('quiet-reference','A Quiet Reference','Return after the native refuge survey and identify the quiet reference.',
    [chapter('trace-on-surface')]),
  badge('last-berth','The Last Berth','Carry the measured ballast route from stern to upper bow.',
    [chapter('last-sill')]),
  badge('paired-gleamstep-record','A Paired Gleamstep Record','Complete both of the last field readings from the original dry landings.',
    [chapter('pair-of-readings')]),

  badge('two-shoulders','Two Shoulders','Verify both grades on the same Windfold route.',
    [span('windfold-verge','paired-spurs'),span('paired-spurs','windfold-headland')]),
  badge('sound-end-rung','The End Rung','Follow the lower Sound rail and take the east rung back.',
    [span('sound-sill','sound-mesa'),span('sound-mesa','sound-bastion'),span('sound-bastion','lattice-breakwater')]),
  badge('table-two-spokes','The Table’s Two Spokes','Use both surveyed north and south spokes from the original Compass table.',
    [span('compass-table','compass-north-needle'),span('compass-table','compass-south-saddle')]),
  badge('haregate-long-arc','The Haregate Long Arc','Walk both directions of the long lower crossing.',
    [span('haregate-west-lower','haregate-east-lower'),span('haregate-east-lower','haregate-west-lower')]),
  badge('pilgrim-high-turn','Pilgrim’s High Turn','Walk up the original grades into the outer overlook.',
    [span('pilgrim-high-turn','pilgrim-overlook'),span('pilgrim-court','pilgrim-high-turn')]),
  badge('lockwater-pair','The Lockwater Pair','Read the sheltered floor in both courts after using the divider.',
    [island('locks-first-court'),span('locks-upper-divider','locks-lower-divider'),island('locks-second-court')]),

  badge('rack-and-sill','Rack and Sill','Find the original survey rack after the lower bastion crossing.',
    [span('sound-mesa','sound-bastion'),ruin('dry-survey-rack')]),
  badge('shade-and-probe','Shade and Probe','Confirm the early-glow island and its raised instrument recess.',
    [island('sundial-last-glow'),ruin('sundial-probe-recess')]),
  badge('return-cairn','Return Cairn','Identify the basin cairns with their original high approach still in the route.',
    [island('lantern-high-saddle'),ruin('halflight-cairns')]),
  badge('under-the-open-road','Under the Open Road','Reach the native harbor pier after visiting the open-road island.',
    [island('harbors-open-road'),cavern('harbors-underquay')]),
  badge('beneath-the-east-eye','Beneath the East Eye','Follow the return rail and find the narrow native Whiteglass chamber.',
    [span('loom-lower-pin','loom-east-eye'),cavern('whiteglass-needle')]),
  badge('lockwater-interior','Lockwater Interior','Inspect the original terminal chamber after visiting the second basin.',
    [island('locks-second-court'),cavern('lockwater-interchange')]),

  badge('frost-and-white','Frost and White','Recover a rooted cold-side tassel and original tin from stepped rock.',
    [plant('sleet-tassel'),mineral('frost-line-tin')]),
  badge('two-basin-blooms','Two Basin Blooms','Record one rooted Basin Star and a separate nightwell threadcup.',
    [plant('basin-star'),plant('nightwell-threadcup')]),
  badge('hemp-and-poppy','Hemp and Poppy','Harvest both rooted forms within the Sunspire fan habitat.',
    [plant('sill-hemp'),plant('sun-drum-poppy')]),
  badge('root-and-vault','Root and Vault','Find original Arch Runner and Echo Filigree in the native sheltered zone.',
    [plant('arch-runner'),plant('echo-filigree')]),

  badge('two-dawn-perches','Two Dawn Perches','Observe both of the cloud shelf’s original airborne residents.',
    [creature('cloudveil-needlebeak'),creature('cloudveil-split-jay')]),
  badge('outworks-neighbors','Outworks Neighbors','Record the Gale Glider and the territorial Bristleclamp at supported Peaks sites.',
    [creature('storm-gale-glider'),creature('storm-bristleclamp')]),
  badge('floor-of-two-watches','The Floor of Two Watches','Resolve both original threats on the Lattice Sound approach.',
    [defeat('sunspire-dune-furnace'),defeat('lattice-gate-whelp')]),
  badge('storm-retreat','Storm Retreat','Resolve the Stormhorn and East Clamp on the admitted Outworks profile.',
    [defeat('outworks-stormhorn'),defeat('storm-east-clamp')]),
  badge('cradle-held-ends','Cradle’s Held Ends','Clear the outwash arena and the neighboring north-rim Golem.',
    [defeat('runnel-stoneback'),defeat('highridge-loom-heart')]),

  badge('sounding-recovered','The Fifth Sounding Recovered','Verify the authored table order and the recovered Cloudwell resonator.',
    [puzzle('resonance-table'),relic('cloudwell-resonator')]),
  badge('two-loaded-pans','Two Loaded Pans','Solve the native ballast test and inspect the recovered measure.',
    [puzzle('balance-room'),relic('keel-ballast-measure')]),
  badge('quiet-sill-and-warning','Quiet Sill and Warning','Confirm the native trap warning and the original runnel dial setting.',
    [['dungeon-trap-observed-verified','trap:outwash-bridge'],puzzle('runnel-register')]),
  badge('after-the-keeper','After the Keeper','Complete the paired-light setting and recover the keeper’s original seal.',
    [puzzle('lamp-tally'),relic('lantern-basin-keeper-seal')]),

  badge('wall-in-the-sun','The Wall in the Sun','Complete the South Wall line during its owner-confirmed watch interval.',
    [event('four-gates-south')]),
  badge('bell-ravine-at-dusk','Bell Ravine at Dusk','Complete the original timed Ringbat scenario at the sheltered ledge.',
    [event('bell-ravine-ringbat')]),
  badge('oldstone-call-sheet','The Oldstone Call Sheet','Record the two signal-yard sockets during their original reading interval.',
    [event('oldstone-two-calls')]),
  badge('from-the-original-frame','From the Original Frame','Recover the original Windfold beam tenon at its resident cutstone block.',
    [['frontier-ancient-recovered','veilreach:resource:windfold-beam-tenon']]),
  badge('filled-at-dawn','Filled at Dawn','Make the common-material field vial and collect original meadow dawn dew.',
    [['artifice-crafted','artifice:recipe:frontier-field-vial'],['frontier-atmosphere-collected','veilreach:resource:meadow-dawn-dew']]),
  badge('a-natural-feather','A Natural Feather','Collect an owner-confirmed Flight Feather from an original needlebeak molt.',
    [['frontier-organic-recovered','veilreach:resource:needlebeak-flight-feather']])
]);

const definitions=new Map([...frontierAchievements,...frontierProgressAchievements].map(row=>[row.id,row]));
const keys=Object.freeze(['worldId','profileId','generation','actorId']);
const token=value=>typeof value==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(value);

export function proposeFrontierAchievement({id,scope,receipts,alreadyClaimed,verifyReceipt}){
  const definition=definitions.get(id);
  if(!definition||!keys.every(key=>token(scope?.[key]))||!Array.isArray(receipts)||receipts.length>256||
     typeof alreadyClaimed!=='function'||alreadyClaimed(id,scope)!==false||typeof verifyReceipt!=='function')return null;
  const selected=new Set();
  for(const need of definition.requires){
    const match=receipts.find(row=>token(row?.id)&&!selected.has(row.id)&&row.kind===need.kind&&
      row.sourceRef===need.source&&keys.every(key=>row.scope?.[key]===scope[key])&&verifyReceipt(row,scope)===true);
    if(!match)return null;
    selected.add(match.id);
  }
  return Object.freeze({id,scope:Object.freeze(Object.fromEntries(keys.map(key=>[key,scope[key]]))),
    requirements:Object.freeze([...selected])});
}
