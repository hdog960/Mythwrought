import {SKY_DAY_MS} from '../world-clock.mjs';

const island=id=>'veilreach:island:'+id;
const resource=id=>'veilreach:resource:'+id;
const flora=id=>'veilreach:flora:'+id;
const visit='frontier-site-visited';
const seen='frontier-wildlife-observed';
const mined='frontier-mineral-acquired';
const harvested='frontier-plant-harvest-verified';
const ruin='frontier-structure-observed';
const cave='frontier-cavern-observed';
const room='dungeon-room-visited-verified';
const puzzle='dungeon-puzzle-inspected-verified';
const relic='dungeon-reward-inspected-verified';

function event(slug,name,layout,anchor,opensAt,closesAt,durationSeconds,kind,sourceRef,briefing,recognition){
  return Object.freeze({
    id:'veilreach:event:'+slug,name,layout,anchor:island(anchor),opensAt,closesAt,durationMs:durationSeconds*1000,
    complete:Object.freeze({kind,sourceRef}),briefing,recognition
  });
}

export const frontierScenarios=Object.freeze([
  event('paired-spurs-dawn','Before the Paired Spurs Cast Shadow','windfold-chain','paired-spurs',5,8,140,
    visit,island('windfold-headland'),'Walk the old survey line while the two spurs are separately visible.',
    'Recorded the headland from the eastern foot of the paired spurs.'),
  event('basin-star-opening','Cloudwell’s Open Star','cloudwell-ring','cloudwell-crown',5,9,210,
    harvested,flora('basin-star'),'Gather a reference flower while the upper rim is in morning light.',
    'Collected a Basin Star within the rim crew’s morning window.'),
  event('springhare-dusk','Springhares at the Fork','skyroot-fork','skyroot-saddle',17,21,180,
    seen,'frontier-skyroot-springhare','Wait quietly at the divide for a springhare entering the saddle habitat.',
    'Observed an original Springhare on its evening route.'),
  event('dry-rack-inspection','The Rack Before Noon','lattice-sound','sound-bastion',8,12,150,
    ruin,'dry-survey-rack','Find the sheltered rack before the sun clears the northern brace.',
    'Inspected the sill that kept survey sheets dry.'),
  event('obsidian-frost-line','White Tin on the Steps','obsidian-steps','steps-first-riser',5,10,210,
    mined,resource('frost-line-tin'),'Recover an original visible tin specimen while the stepped rim is cool.',
    'Verified an unedited tin exposure on the first Obsidian riser.'),
  event('harbor-shadow-circuit','Shadows Under the Quay','twin-harbors','harbors-open-road',15,20,215,
    cave,'harbors-underquay','Follow the sheltered native passage as the dusk light reaches the open road.',
    'Reached the pier and supported floor under the harbor road.'),
  event('runnel-gauge-check','The Quiet Runnel Reading','cradle-run','cradle-outwash',8,17,230,
    puzzle,'puzzle:runnel-register','Descend and verify the preserved reference setting before dusk.',
    'Recorded all four runnel dials with the quiet reference intact.'),
  event('keeper-last-lamp','The Keeper’s Last Lamp','lantern-confluence','lantern-basin',17,22,240,
    relic,'veilreach:artifact:lantern-basin-keeper-seal','Find why the keeper left two lamps burning after the late arrival.',
    'Inspected the late-crew seal in the released archive niche.'),
  event('compass-strike-grains','A Dry Pyrite Face','broken-compass','compass-table',10,16,190,
    mined,resource('crown-pyrite'),'Locate an angular surface grain before the table passes into shade.',
    'Verified original pyrite on the central plateau.'),
  event('pilgrim-high-turn','The Morning High Turn','terrace-pilgrimage','pilgrim-court',5,11,180,
    visit,island('pilgrim-overlook'),'Follow the two upper turns and inspect the original overlook before midday.',
    'Reached the overlook by the uphill pilgrimage route.'),
  event('four-gates-south','The South Wall Line','four-gates','gates-junction',12,17,160,
    visit,island('gates-south-wall'),'Use the south link while the lower gates remain visible.',
    'Observed the South Wall from the lattice junction.'),
  event('keel-shift-tally','The Shipping Table Shift','keel-channel','keel-sheltered-stern',6,13,210,
    room,'veilreach:keel-ballast-vault:shipping-table','Take the stern stair to the first loading mark.',
    'Read the preserved shipping table under the sheltered stern.'),
  event('sundial-early-probe','Probe at First Glow','sundial-reach','sundial-last-glow',5,9,150,
    ruin,'sundial-probe-recess','Locate the raised probe seat on the end island.',
    'Found the original probe recess and its protected notch.'),
  event('lockwater-closed-loop','The Second Lockwater Court','lockwater-courts','locks-first-court',11,19,230,
    visit,island('locks-second-court'),'Cross the divider and find the second court before the shadows join.',
    'Reported the far court from the shared sill route.'),
  event('loom-counterweight','Trace the Loom Counterweight','whiteglass-loom','loom-east-eye',7,14,175,
    ruin,'whiteglass-loomhouse','Inspect the original mounting slot at the end of the shorter loop.',
    'Witnessed the counterweight gap in the supported Loomhouse.'),
  event('highwater-clover','Clover on the Highwater Shelf','highwater-bend','highwater-shelf',5,10,185,
    harvested,flora('milkcup-clover'),'Find an original pale cup before the shelf grows bright.',
    'Collected rare Milkcup Clover from the shelf band.'),
  event('echo-bowl-light','Honey Light in the Soundbox','blackecho-passage','echo-soundbox',12,17,195,
    mined,resource('honey-opal'),'Recover an original translucent specimen from the recessed bowl.',
    'Verified a honey opal exposure in the Soundbox.'),
  event('storm-east-watch','The East Watch Interval','storm-outworks','storm-east-face',14,19,140,
    ruin,'outer-watch-works','Follow the protected lane to the outer watch marks.',
    'Reached the east sheltered watch line through its clear opening.'),
  event('three-vanes-dawn','Vanes at the First Breeze','weather-vane-field','vane-east-tail',5,8,170,
    ruin,'three-vanes-marker','Record the three original stones while the small marker casts a separate shadow.',
    'Observed the memorial’s original marker and supported center.'),
  event('bell-ravine-ringbat','Ringing Wings at Dusk','bell-ravine','bell-ledge',17,22,160,
    seen,'frontier-hollowstone-ringbat','Wait on the sheltered ledge for its resident Ringbat.',
    'Observed the Ringbat in its native ravine habitat.'),
  event('three-sills-storm-rest','The Crown’s Last Brace','three-sills','sills-open-crown',15,21,180,
    ruin,'open-crown-storm-rest','Trace the old approach to the brace while the upper notch is still visible.',
    'Recorded the original sheltered rest on the Open Crown.'),
  event('tidebreak-copper','Copper at the Outfall','tidebreak','tidebreak-outfall',6,12,200,
    mined,resource('sunspire-copper-flake'),'Follow the outer fan to the weathered band and recover an original flake.',
    'Recorded a native copper exposure on the outfall fan.'),
  event('haregate-blind-tail','The Stopped Haregate Line','haregate-circuit','haregate-east-lower',14,20,170,
    visit,island('haregate-blind-end'),'Follow the branch that ends away from the outer crossing.',
    'Reached the blind endpoint and distinguished it from the return circuit.'),
  event('oldstone-two-calls','Two Calls from the Yard','oldstone-signal','signal-wind-tail',6,14,180,
    ruin,'long-call-yard','Reach the two terminal sockets before heading back up the main stretch.',
    'Recorded both route sockets at the anchored signal yard.')
]);

const token=value=>typeof value==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(value);
const index=new Map(frontierScenarios.map(row=>[row.id,row]));
const scopeKeys=Object.freeze(['worldId','profileId','generation','actorId']);

function isLiveObservation(observation){
  return observation?.mode==='survival'&&token(observation.id)&&Number.isSafeInteger(observation.revision)&&
    observation.revision>0&&Number.isSafeInteger(observation.committedMs)&&observation.committedMs>=0&&
    Number.isFinite(observation.phaseMs)&&observation.phaseMs>=0&&observation.phaseMs<SKY_DAY_MS&&
    scopeKeys.every(key=>token(observation.scope?.[key]));
}

export function proposeFrontierScenarioOutcome({source,id,open,finish,verifyObservation}){
  const scenario=index.get(id);
  if(!scenario||source?.archipelago?.id!==scenario.layout||!isLiveObservation(open)||!isLiveObservation(finish)||
     open.scope.generation!==source.profile.sourceVersion||!scopeKeys.every(key=>open.scope[key]===finish.scope[key])||
     open.id===finish.id||open.revision>=finish.revision||open.committedMs>=finish.committedMs||
     finish.committedMs-open.committedMs>scenario.durationMs||open.kind!==visit||open.sourceRef!==scenario.anchor||
     finish.kind!==scenario.complete.kind||finish.sourceRef!==scenario.complete.sourceRef)return null;
  const openingHour=open.phaseMs*24/SKY_DAY_MS;
  if(openingHour<scenario.opensAt||openingHour>=scenario.closesAt||
     typeof verifyObservation!=='function'||verifyObservation(open)!==true||verifyObservation(finish)!==true)return null;
  return Object.freeze({id,scope:Object.freeze(Object.fromEntries(scopeKeys.map(key=>[key,open.scope[key]]))),opening:open.id,completion:finish.id,
    recognition:scenario.recognition});
}
