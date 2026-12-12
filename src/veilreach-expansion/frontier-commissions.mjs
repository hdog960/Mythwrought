import {archipelagoLayouts} from './frontier-archipelago.mjs';
import {archipelagoDungeons} from './frontier-archipelago-dungeons.mjs';
import {archipelagoStructures} from './frontier-archipelago-structures.mjs';
import {archipelagoWildlife} from './frontier-archipelago-wildlife.mjs';
import {archipelagoFlora} from './frontier-archipelago-flora.mjs';
import {archipelagoMinerals} from './frontier-archipelago-minerals.mjs';
import {archipelagoEcosystemFor} from './frontier-ecosystems.mjs';
import {frontierScenarios} from './frontier-events.mjs';

const goal=(kind,sourceRef,description,target=1)=>({kind,sourceRef,description,target,optional:false});
const visit=(id,note)=>goal('frontier-site-visited','veilreach:island:'+id,note);
const segment=(from,to,note)=>goal('frontier-route-segment-completed',from+':'+to,note);
const ruin=(id,note)=>goal('frontier-structure-observed',id,note);
const ore=(id,note,target=1)=>goal('frontier-mineral-acquired','veilreach:resource:'+id,note,target);
const plant=(id,note)=>goal('frontier-plant-harvest-verified','veilreach:flora:'+id,note);
const animal=(id,note)=>goal('frontier-wildlife-observed','frontier-'+id,note);
const escape=(id,note)=>goal('frontier-wildlife-evaded','frontier-'+id,note);
const defense=(id,note)=>goal('frontier-defense-survived','frontier-'+id,note);
const room=(dungeon,id,note)=>goal('dungeon-room-visited-verified','veilreach:'+dungeon+':'+id,note);
const trap=(id,note)=>goal('dungeon-trap-observed-verified','trap:'+id,note);
const puzzle=(id,note)=>goal('dungeon-puzzle-inspected-verified','puzzle:'+id,note);
const event=(id,note)=>goal('frontier-scenario-completed','veilreach:event:'+id,note);

function commission(slug,category,scope,name,description,...stages){
  return Object.freeze({
    id:'discovery:quest:frontier-commission-'+slug,version:1,repeatable:false,category,scope,name,description,
    prerequisites:Object.freeze([]),stages:Object.freeze(stages.map((stage,a)=>Object.freeze(
      stage.map((step,b)=>Object.freeze({...step,id:'discovery:objective:commission-'+slug+'-'+(a+1)+'-'+(b+1)})))))
  });
}

const discovery=(...args)=>commission(args[0],'discovery',...args.slice(1));
const history=(...args)=>commission(args[0],'historical-mystery',...args.slice(1));
const gather=(...args)=>commission(args[0],'gathering',...args.slice(1));
const wildlife=(...args)=>commission(args[0],'wildlife-combat',...args.slice(1));
const dungeon=(...args)=>commission(args[0],'dungeon',...args.slice(1));
const progress=(...args)=>commission(args[0],'progression',...args.slice(1));

export const frontierCommissions=Object.freeze([
  discovery('windfold-shoulders','windfold-chain','Across the Two Shoulders','Follow the two different grades of the Windfold line.',
    [visit('windfold-verge','Stand on the landing verge.')],
    [segment('windfold-verge','paired-spurs','Walk the first ascent from the verge.')],
    [segment('paired-spurs','windfold-headland','Follow the exposed declining span to the headland.')]),
  discovery('sound-side-rail','lattice-sound','The Sound Side Rail','Trace the lower rail and return by the eastern rung.',
    [visit('sound-sill','Find the entry onto the lower rail.')],
    [segment('sound-sill','sound-mesa','Continue east along the lower rail.')],
    [segment('sound-mesa','sound-bastion','Follow the rail to the eastern abutment.')],
    [segment('sound-bastion','lattice-breakwater','Return north by the end rung.')]),
  discovery('compass-spokes','broken-compass','North and South from the Table','Distinguish the high needle from the sheltered saddle.',
    [segment('compass-table','compass-north-needle','Follow the northern spoke uphill.')],
    [segment('compass-north-needle','compass-table','Return to the shared table.')],
    [segment('compass-table','compass-south-saddle','Take the southern spoke to the lower saddle.')]),
  discovery('skyroot-shelter','skyroot-fork','A Shelter at the Fork','Compare the crescent lee with the stair on the opposing branch.',
    [visit('skyroot-crescent','Find the protected crescent.')],
    [visit('skyroot-saddle','Return to the branching saddle.')],
    [visit('skyroot-north-steps','Climb the north branch to the raised rock.')]),
  discovery('open-road-hearth','twin-harbors','Hearth on the Open Road','Find which harbor route led to the sheltered sleeping bays.',
    [visit('harbors-east-quay','Follow the eastern quay.')],
    [segment('harbors-east-quay','harbors-open-road','Walk from the quay to the end island.')],
    [ruin('hearth-overlook','Find the supported hearth and its two bays.')]),
  discovery('obsidian-risers','obsidian-steps','The Obsidian Risers','Read the sequence of the staggered steps by walking their original turns.',
    [visit('steps-apron','Find the first low terrace.')],
    [segment('steps-first-riser','steps-draw','Cross from the first riser to the draw.')],
    [segment('steps-shoulder','steps-apex','Finish on the highest step.')]),
  discovery('lockwater-divider','lockwater-courts','The Divider Between Courts','Locate the foot of each court on either side of the dividing span.',
    [visit('locks-first-court','Start in the first basin.')],
    [segment('locks-upper-divider','locks-lower-divider','Cross the original stone divider.')],
    [visit('locks-second-court','Identify the further basin from its natural sill.')]),
  discovery('loom-low-eye','whiteglass-loom','An Eye in the Lower Loom','Follow the lower return around the shared spindle.',
    [segment('loom-spindle','loom-lower-eye','Take the lower sheltered branch.')],
    [segment('loom-lower-eye','loom-lower-pin','Find the pin across the lower edge.')],
    [segment('loom-lower-pin','loom-east-eye','Ascend to the east eye without retracing the spindle.')]),
  discovery('outworks-eye','storm-outworks','The Outworks Eye','Compare the high northern rim and the sheltered south face.',
    [visit('storm-north-rim','Establish the high survey mark.')],
    [segment('storm-north-rim','storm-eyewall','Cross directly through the interior spur.')],
    [segment('storm-eyewall','storm-south-face','Follow the exit to the southern shelter.')]),
  discovery('vane-joints','weather-vane-field','The Two Windward Joints','Distinguish the upper star from the lower branching joint.',
    [visit('vane-upper-joint','Mark the upper joint.')],
    [segment('vane-upper-joint','vane-lower-joint','Walk the joining span.')],
    [visit('vane-east-tail','Locate the east tail beyond the lower junction.')]),
  discovery('three-sills-order','three-sills','The Three Sills in Order','Find the outer shelf, cold bank and open crown in increasing exposure.',
    [visit('sills-outer-shelf','Start on the protected outer shelf.')],
    [visit('sills-cold-bank','Identify the lower bank below the north curve.')],
    [segment('sills-cold-bank','sills-open-crown','Climb the last crossing to the exposed crown.')]),
  discovery('haregate-lower-arc','haregate-circuit','The Lower Haregate Arc','Take the long, exposed span that links the two lower shoulders.',
    [visit('haregate-west-lower','Find the broad western landing.')],
    [segment('haregate-west-lower','haregate-east-lower','Verify the long lower arc in Survival.')],
    [visit('haregate-east-shoulder','Find the return branch above it.')]),
  discovery('oldstone-high-call','oldstone-signal','The High Oldstone Call','Follow the quiet branch to the signal stones above the court.',
    [visit('signal-court','Identify the junction between the two signal lines.')],
    [segment('signal-court','signal-high-shoulder','Climb the original high shoulder ramp.')],
    [visit('signal-open-flame','Reach the upper signal landmark.')]),

  history('middle-shutter','lattice-sound','The Middle Shutter','Identify the ruined shutter after tracing the original upper rail.',
    [visit('lattice-pillars','Observe the surviving natural columns.')],
    [ruin('broken-shutter-house','Read the beam alignment next to the older cut wall.')]),
  history('oldstone-two-sockets','oldstone-signal','Two Sockets at Oldstone','Compare the low terminal placement with the original signal hinge.',
    [visit('signal-hinge','Locate the turning stone above the yard.')],
    [ruin('long-call-yard','Examine the two sockets in the grounded court.')]),
  history('which-watch-lane','storm-outworks','Which Watch Lane','Locate the wall that protects the inner return route.',
    [visit('storm-east-face','Approach from the sheltered east rock.')],
    [ruin('outer-watch-works','Observe the original gap and sheltered watch lane.')]),

  gather('mica-and-sedge','skyroot-fork','Mica and Sedge','Prepare a light brace and record its original sources.',
    [ore('lift-mica','Recover a native mica leaf from the saddle.')],
    [plant('ridge-hook-sedge','Harvest one original ridge-hook sedge from the saddle band.')]),
  gather('sleet-and-tin','obsidian-steps','Sleet and Tin','Compare windproof edging and a surface metal from the steps.',
    [plant('sleet-tassel','Harvest one rooted sleet tassel.')],
    [ore('frost-line-tin','Collect two original tin flakes across separate eligible faces.',2)]),
  gather('outfall-materials','tidebreak','Materials from the Outfall','Recover the separate marking materials from the weathered approach and tail.',
    [plant('rust-lantern-rosette','Harvest the original orange rosette on the talus wash.')],
    [ore('sunspire-copper-flake','Collect copper from the exposed outfall.')]),
  gather('whiteglass-rib-specimens','whiteglass-loom','Whiteglass Rib Specimens','Record the rock and moss involved in engraving a wet-weather label.',
    [ore('cleft-fluorspar','Collect original soft spar on the vaulted rib.')],
    [plant('echo-filigree','Gather an original Echo Filigree from the vaulted rib band.')]),
  gather('quay-polish','twin-harbors','Quay Polish','Document the abrasive sample and the varnish plant from the same harbor course.',
    [ore('garnet-chert','Take original red chert from one overhanging quay.')],
    [plant('dripglass-orchid','Gather an original pendant orchid from the protected rock.')]),

  wildlife('quiet-rill','windfold-chain','Quiet Above the Rill','Wait on the original verge for a needlebeak feeding flight.',
    [visit('windfold-verge','Observe the meadow footing.')],
    [animal('cloudveil-needlebeak','Observe an original needlebeak with a verified native habitat.')]),
  wildlife('stand-by-the-brace','skyroot-fork','Stand by the Brace','Watch the braceboar without pressing against its defended feeding line.',
    [visit('skyroot-saddle','Find the original ridge shelf.')],
    [animal('skyroot-braceboar','Record a naturally admitted braceboar at the saddle.')]),
  wildlife('gales-long-tail','cloudwell-ring','The Gale Glider’s Long Tail','Follow an original glider above the wind-facing Shelf.',
    [visit('cloudwell-shelf','Locate the upper lee below the open cliff.')],
    [animal('storm-gale-glider','Observe a glider in its own active range.')]),
  wildlife('retreat-from-lance','tidebreak','Clear the Lanceback Run','Read the warning and retreat from the outfall without breaking the path.',
    [visit('tidebreak-outfall','Reach the native feeding fan.')],
    [escape('sunspire-lanceback','Let a verified Lanceback abandon its approach after a safe withdrawal.')]),
  wildlife('spore-weaver-detour','twin-harbors','The Spore Weaver Detour','Leave the sheltered feeding ledge by the clear end of the harbor.',
    [visit('harbors-east-quay','Enter the hooked native quay.')],
    [escape('moonmist-spore-weaver','Return safely from an original Weaving patrol.')]),
  wildlife('respect-the-scrabbler','obsidian-steps','Respect the Scrabbler','Hold to the outer stair and survive the territorial challenge.',
    [visit('steps-apex','Reach the original pinnacled summit.')],
    [defense('crystalwind-scrabbler','Survive a verified challenge near an original Scrabbler outcrop.')]),
  wildlife('scoria-short-landings','oldstone-signal','Scoria Short Landings','Observe how the hopper lands on the lowest dry stones.',
    [visit('signal-low-call','Find the lower talus route.')],
    [animal('emberdrift-scoria-hopper','Observe a naturally admitted Scoria Hopper.')]),
  wildlife('owls-first-pass','skyroot-fork','The Owl’s First Pass','Keep the original stair between you and the owl during its early flight.',
    [visit('skyroot-north-steps','Find the snowline stair habitat.')],
    [escape('frostcrown-notch-owl','Reach the clear retreat after a verified approach by the Notch Owl.')]),
  wildlife('listen-at-bell-ledge','bell-ravine','Listen at Bell Ledge','Observe a native ringbat from the sheltered side of the fault.',
    [visit('bell-ledge','Find the native ledge.')],
    [animal('hollowstone-ringbat','Record a ringbat admitted for the same original world and habitat.')]),
  wildlife('stay-off-the-rim','broken-compass','Stay Off the Rim','Cross the inner table before the watcher presses the approach.',
    [visit('compass-table','Locate the plateau’s original center.')],
    [defense('crownland-pier-watcher','Deal with a verified challenge without entering an exposed fall lane.')]),
  wildlife('driftstilt-pair','twin-harbors','Track a Driftstilt Pair','Observe a driftstilt visiting the leeward quay.',
    [visit('harbors-west-quay','Find the native overhang habitat.')],
    [animal('verdant-driftstilt','Record an original Driftstilt within its own feeding patch.')]),
  wildlife('let-bellfloat-settle','lantern-confluence','Let the Bellfloat Settle','Read the Bellfloat’s defensive behavior and then leave the inner bowl.',
    [visit('lantern-basin','Approach by the basin surface.')],
    [defense('astral-bellfloat','Survive an authenticated territorial encounter and return safely.')]),

  dungeon('cloudwell-rib-loop','cloudwell-ring','The Rib Workshop Loop','Follow the loop through the instrument room and back to the bench.',
    [room('cloudwell-sounding-vault','rib-workshop','Find the rib workshop.')],
    [room('cloudwell-sounding-vault','resonance-table','Continue into the sounding room.')],
    [room('cloudwell-sounding-vault','return-bench','Reach the bench on the alternate return.')]),
  dungeon('cloudwell-warn-lane','cloudwell-ring','A Warning in the Echo Lane','Observe the original timed floor pattern before withdrawing.',
    [room('cloudwell-sounding-vault','echo-lane','Approach the hazard lane in Survival.')],
    [trap('echo-lane','Observe a real warning cue from the original trap.')],
    [room('cloudwell-sounding-vault','return-bench','Return to the protected bench.')]),
  dungeon('archive-silt-refuge','lantern-confluence','Refuge Beyond the Silt','Separate the frozen spur from the usable sanctuary.',
    [room('lantern-basin-archive','silt-lock','Reach the frozen branch.')],
    [trap('silt-lock','Observe the original freezing-vent warning.')],
    [room('lantern-basin-archive','keeper-bench','Reach the shelter beyond the stock desk.')]),
  dungeon('switches-in-situ','lantern-confluence','Switches in Place','Confirm the paired-switch clue from the preserved archive room.',
    [room('lantern-basin-archive','lamp-tally','Stand in the original lamp room.')],
    [puzzle('lamp-tally','Inspect the solved paired-switch mechanism.')]),
  dungeon('refuge-side-bench','cradle-run','The Refuge Side Bench','Find the branch that stays outside the central warning lane.',
    [room('cradle-refuge','outwash-bridge','Check the native crossing.')],
    [room('cradle-refuge','refuge-bench','Take the sheltered return spur.')],
    [room('cradle-refuge','runnel-register','Reach the register by the other corridor.')]),
  dungeon('ballast-stone-load','keel-channel','The Ballast Stone Load','Verify the loaded marks and walk the alternative way back.',
    [puzzle('balance-room','Complete a verified weighted-pedestal reading.')],
    [room('keel-ballast-vault','trim-turn','Use the alternate turn after the passage.')],
    [room('keel-ballast-vault','ballast-entry','End at the original stairs.')]),
  dungeon('needlework-refuge','needlewatch','Where the Survey Crew Waited','Check the return bench under the original Needlewatch route.',
    [room('needlewalk-survey-vault','survey-vestibule','Enter the original Needlewalk Vault.')],
    [room('needlewalk-survey-vault','wind-refuge','Reach the supported shelter room.')],
    [room('needlewalk-survey-vault','lamp-workshop','Return to the workshop by the loop.')]),

  progress('lantern-night-report','lantern-confluence','Report by the Last Lamp','Complete an authentic late-crew archive visit and return to a surface station.',
    [event('keeper-last-lamp','Complete the timed keeper-seal scenario in the admitted archive.')],
    [visit('lantern-high-saddle','Carry the finding to the original high saddle.')]),
  progress('harbor-circuit-record','twin-harbors','Record the Harbor Circuit','Use both a timed native cave witness and a supported return crossing.',
    [event('harbor-shadow-circuit','Finish the underquay pier survey before the interval closes.')],
    [segment('harbors-open-road','harbors-east-quay','Walk the original span back to the sheltered quay.')])
]);

export function commissionObjectiveSources(scope){
  const values=new Set();
  const add=(kind,source)=>values.add(kind+'|'+source);
  if(scope==='needlewatch'){
    for(const id of ['survey-vestibule','wind-refuge','lamp-workshop'])
      add('dungeon-room-visited-verified','veilreach:needlewalk-survey-vault:'+id);
    return values;
  }
  const layout=archipelagoLayouts.find(row=>row.id===scope);
  if(!layout)return values;
  const ecosystems=new Set(layout.nodes.map(row=>archipelagoEcosystemFor(row)?.id));
  for(const row of layout.nodes)add('frontier-site-visited','veilreach:island:'+row.id);
  for(const [a,b] of layout.links){
    add('frontier-route-segment-completed',layout.nodes[a].id+':'+layout.nodes[b].id);
    add('frontier-route-segment-completed',layout.nodes[b].id+':'+layout.nodes[a].id);
  }
  for(const row of archipelagoStructures)if(row.layout===scope)add('frontier-structure-observed',row.id);
  for(const row of archipelagoMinerals)
    if(layout.nodes.some(island=>row.reliefs.includes(island.relief)))add('frontier-mineral-acquired',row.id);
  for(const row of archipelagoFlora)if(ecosystems.has(row.ecosystem))add('frontier-plant-harvest-verified',row.id);
  for(const row of archipelagoWildlife)if(ecosystems.has(row.ecosystem)){
    add('frontier-wildlife-observed',row.species.id);
    if(row.temperament==='hostile')add('frontier-wildlife-evaded',row.species.id);
    if(row.temperament==='territorial')add('frontier-defense-survived',row.species.id);
  }
  for(const row of archipelagoDungeons)if(row.layout===scope)for(const section of row.rooms){
    add('dungeon-room-visited-verified',row.id+':'+section.id);
    if(section.role==='trap')add('dungeon-trap-observed-verified','trap:'+section.id);
    if(section.role==='puzzle')add('dungeon-puzzle-inspected-verified','puzzle:'+section.id);
  }
  for(const scenario of frontierScenarios)if(scenario.layout===scope)add('frontier-scenario-completed',scenario.id);
  return values;
}
