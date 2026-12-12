import {BLOCK,worldKey} from '../voxel.mjs';

const visit='frontier-site-visited';
const crossed='frontier-route-segment-completed';
const cavern='frontier-cavern-observed';
const dungeon='dungeon-room-visited-verified';

function challenge(id,name,layout,nodes){
  return Object.freeze({id,name,layout,segments:Object.freeze(nodes.slice(1).map((node,slot)=>
    Object.freeze([nodes[slot],node])))});
}

export const frontierChallenges=Object.freeze([
  challenge('windfold-out-and-back','Windfold Return Line','windfold-chain',[
    'windfold-verge','paired-spurs','windfold-headland','paired-spurs','windfold-verge']),
  challenge('cloudwell-complete-ring','Cloudwell Rim Circuit','cloudwell-ring',[
    'cloudwell-shelf','cloudwell-terraces','cloudwell-crown','cloudwell-hook','cloudwell-shelf']),
  challenge('skyroot-two-forks','Both Skyroot Branches','skyroot-fork',[
    'skyroot-verge','skyroot-saddle','skyroot-north-steps','skyroot-saddle','skyroot-crescent']),
  challenge('lattice-outer-round','Lattice Perimeter','lattice-sound',[
    'lattice-entrance','lattice-pillars','lattice-breakwater','sound-bastion','sound-mesa','sound-sill','lattice-entrance']),
  challenge('steps-apex-line','Four Obsidian Risers','obsidian-steps',[
    'steps-apron','steps-first-riser','steps-draw','steps-shoulder','steps-apex']),
  challenge('harbors-far-quay','Through Both Harbors','twin-harbors',[
    'harbors-lee','harbors-west-quay','harbors-inner-wall','harbors-east-quay','harbors-open-road',
    'harbors-east-quay','harbors-south-wall','harbors-west-quay']),
  challenge('cradle-rim-to-outwash','Cradle Rim and Outwash','cradle-run',[
    'cradle-north-rim','cradle-basin','cradle-south-draw','cradle-outwash']),
  challenge('lantern-basin-round','Lantern Basin Circuit','lantern-confluence',[
    'lantern-approach','lantern-high-saddle','lantern-east-shield','lantern-basin','lantern-west-spill','lantern-high-saddle']),
  challenge('compass-four-points','Four Compass Points','broken-compass',[
    'compass-west-tooth','compass-table','compass-north-needle','compass-table','compass-east-wall',
    'compass-table','compass-south-saddle']),
  challenge('pilgrim-upper-flight','Pilgrim’s Last Rise','terrace-pilgrimage',[
    'pilgrim-lower-landing','pilgrim-rough-rise','pilgrim-court','pilgrim-high-turn','pilgrim-overlook']),
  challenge('lockwater-two-courts','Two Lockwater Courts','lockwater-courts',[
    'locks-first-sill','locks-first-court','locks-upper-divider','locks-lower-divider','locks-buttress',
    'locks-second-court','locks-tailrace','locks-lower-divider']),
  challenge('oldstone-high-call','Oldstone High Call','oldstone-signal',[
    'signal-low-call','signal-stone-rib','signal-low-shelf','signal-court','signal-high-shoulder','signal-open-flame'])
]);

function hazard(id,layout,from,to,exposure,description){
  return Object.freeze({id,layout,from,to,exposure,description});
}

export const frontierHazards=Object.freeze([
  hazard('open-windfold-joint','windfold-chain','paired-spurs','windfold-headland','exposed-saddle','The saddle drops away beside the old headland approach.'),
  hazard('cloudwell-outer-rim','cloudwell-ring','cloudwell-crown','cloudwell-hook','descending-span','The crossing falls toward the hook outside the high rim.'),
  hazard('skyroot-north-climb','skyroot-fork','skyroot-saddle','skyroot-north-steps','rising-span','The north span climbs toward the stair islands.'),
  hazard('sound-bastion-joint','lattice-sound','lattice-breakwater','sound-bastion','steep-join','The exposed breakwater spur rises toward the bastion.'),
  hazard('obsidian-high-draw','obsidian-steps','steps-draw','steps-shoulder','rising-span','The upper draw rises between an open fault and the shoulder.'),
  hazard('harbor-open-road','twin-harbors','harbors-east-quay','harbors-open-road','descending-span','The lower road leaves the enclosed quay behind.'),
  hazard('cradle-basin-drop','cradle-run','cradle-basin','cradle-south-draw','descending-span','The south draw runs downhill from a narrow basin crossing.'),
  hazard('lantern-tall-approach','lantern-confluence','lantern-approach','lantern-high-saddle','steep-join','The approach leaves a high perch for the lower saddle.'),
  hazard('compass-north-lip','broken-compass','compass-table','compass-north-needle','steep-join','The center table meets an open uphill spur to the needle.'),
  hazard('pilgrim-exposed-rise','terrace-pilgrimage','pilgrim-lower-landing','pilgrim-rough-rise','rising-span','The second passage gains eleven blocks before the next shelter.'),
  hazard('lockwater-tailrace-edge','lockwater-courts','locks-second-court','locks-tailrace','descending-span','The last court drains toward an exposed lower turn.'),
  hazard('oldstone-flame-span','oldstone-signal','signal-high-shoulder','signal-open-flame','exposed-saddle','The high shoulder faces the open final stretch.')
]);

function hide(id,layout,anchor,kind,source,clue){
  return Object.freeze({id,layout,opening:Object.freeze([visit,'veilreach:island:'+anchor]),
    completion:Object.freeze([kind,source]),clue});
}

function buried(id,layout,anchor,vault,room,clue){
  return hide(id,layout,anchor,dungeon,'veilreach:'+vault+':'+room,clue);
}

export const frontierHiddenDiscoveries=Object.freeze([
  Object.freeze({id:'below-windcut',opening:Object.freeze([visit,'windcut-gate']),
    completion:Object.freeze([visit,'windcut-hollow']),clue:'On the sheltered face below Windcut, look for a dry ledge and follow it beneath the gate.'}),
  Object.freeze({id:'behind-gleamstep',opening:Object.freeze([visit,'gleamstep-ravine']),
    completion:Object.freeze([visit,'gleamstep-lens']),clue:'Below the ravine rim, a ledge leads inward to a chamber where the stone opens around the lens.'}),
  hide('drain-beneath-the-rim','cloudwell-ring','cloudwell-crown',cavern,'cloudwell-tube','Look for the collapse mouth where the rim bends toward the north ledge.'),
  hide('two-faces-of-a-fault','obsidian-steps','steps-first-riser',cavern,'steps-fault','Inside the first riser, turn across the fault and inspect its blind cross-gallery.'),
  hide('under-the-open-road','twin-harbors','harbors-open-road',cavern,'harbors-underquay','Follow the old floor around the stone pier below the road.'),
  hide('lee-root-descent','windfold-chain','windfold-headland',cavern,'lee-root-gallery','Enter on the exposed lip and take the turn behind the surviving pier.'),
  hide('behind-the-north-stairs','skyroot-fork','skyroot-north-steps',cavern,'skyroot-throat','Both arms lie underneath the northern stair. The side turn hides the observation point.'),
  hide('breakwater-fault-line','lattice-sound','lattice-breakwater',cavern,'breakwater-pyrite-niche','Follow the breakwater’s dogleg beneath the edge to its pyrite niche.'),
  hide('outwash-back-loop','cradle-run','cradle-outwash',cavern,'outwash-fork','Past the inlet, follow the long back branch around to the end of the other arm.'),
  hide('three-pier-passage','lantern-confluence','lantern-basin',cavern,'lantern-three-piers','Round the remaining piers to the gallery between the two mouths.'),
  hide('compass-east-branch','broken-compass','compass-east-wall',cavern,'compass-east-cellars','Go beneath the wall and take the east branch before tracing its return.'),
  hide('shade-under-the-steps','terrace-pilgrimage','pilgrim-overlook',cavern,'pilgrim-shade-vent','The shade vent has a low side chamber before the main passage continues to daylight.'),
  hide('south-wall-cloister','four-gates','gates-south-wall',cavern,'four-gates-cloister','Beneath the south wall, follow the outside of the unbroken stone core.'),
  hide('stern-return-pocket','keel-channel','keel-sheltered-stern',cavern,'keel-bowl-tube','The short return arm of the stern tube turns behind the far chamber.'),
  hide('sundial-twice-cut','sundial-reach','sundial-morning-wall',cavern,'sundial-morning-cleft','The long cleft runs beneath the wall. Check the upper end’s bent side chamber.'),
  hide('lockwater-second-mouth','lockwater-courts','locks-second-court',cavern,'lockwater-interchange','Use the crossing under the second court to reach the side of the long turn.'),
  hide('under-the-east-eye','whiteglass-loom','loom-east-eye',cavern,'whiteglass-needle','The narrow gallery bends back under the east eye. Check behind the stone pier.'),
  buried('fifth-sounding','cloudwell-ring','cloudwell-crown','cloudwell-sounding-vault','fifth-sounding','Four marks lead through the echo lane. The next sounding lies beyond its closed panel.'),
  buried('second-lantern-ledger','lantern-confluence','lantern-basin','lantern-basin-archive','second-ledger-niche','Follow the records from the lamp tally to the panel beside the keeper’s bench.'),
  buried('spare-cradle-rung','cradle-run','cradle-outwash','cradle-refuge','spare-rung-cell','A spare rung is stored beyond the safe-line workshop. Read the levels in the runnel first.'),
  buried('sunken-keel-measure','keel-channel','keel-sheltered-stern','keel-ballast-vault','sunken-measure','The balance room’s long-axis seals conceal the store for a sunken measure.'),
  buried('cistern-rain-pocket','windfold-chain','windfold-headland','headland-filter-cistern','rain-pocket','Take the overflow branch to a second closure after tracing the wash marks.'),
  buried('lattice-account-cell','lattice-sound','sound-bastion','sound-bastion-archive','lattice-account-cell','The staff ledge reaches the closed account cell on the far side of the relay marks.'),
  buried('harbors-balance-spare','twin-harbors','harbors-open-road','harbors-tide-lock','balance-spare','The covered backwater has a second balance socket. Trace its sideways pans.')
]);

const scopeKeys=Object.freeze(['worldId','profileId','generation','actorId']);
const token=value=>typeof value==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(value);

function orderedOutcome(id,source,conditions,receipts,verifyReceipt){
  if(!source?.profile||typeof verifyReceipt!=='function'||!Array.isArray(receipts)||
     receipts.length!==conditions.length)return null;
  const scope=receipts[0]?.scope;
  if(!scopeKeys.every(key=>token(scope?.[key]))||scope.generation!==source.profile.sourceVersion||
     scope.profileId!==source.profile.generator)return null;
  const observed=new Set();
  let revision=0;
  for(const [index,[kind,reference]] of conditions.entries()){
    const receipt=receipts[index];
    if(!token(receipt?.id)||observed.has(receipt.id)||!Number.isSafeInteger(receipt.revision)||
       receipt.revision<=revision||receipt.kind!==kind||receipt.sourceRef!==reference||
       !scopeKeys.every(key=>receipt.scope?.[key]===scope[key])||verifyReceipt(receipt)!==true)return null;
    observed.add(receipt.id);
    revision=receipt.revision;
  }
  return Object.freeze({id,scope:Object.freeze(Object.fromEntries(scopeKeys.map(key=>[key,scope[key]]))),
    observations:Object.freeze([...observed])});
}

export function proposeFrontierTraversalOutcome({id,source,receipts,verifyReceipt}){
  const row=frontierChallenges.find(challenge=>challenge.id===id);
  if(!row||source?.archipelago?.id!==row.layout)return null;
  return orderedOutcome(id,source,row.segments.map(([a,b])=>[crossed,a+':'+b]),receipts,verifyReceipt);
}

export function proposeFrontierHiddenDiscovery({id,source,receipts,verifyReceipt}){
  const row=frontierHiddenDiscoveries.find(discovery=>discovery.id===id);
  if(!row||!source)return null;
  const [kind,reference]=row.completion;
  if(row.layout){
    if(source.archipelago?.id!==row.layout)return null;
    if(kind===cavern&&source.cavern?.id!==reference)return null;
    if(kind===dungeon&&!(source.dungeon?.secretRooms.some(secret=>source.dungeon.id+':'+secret.id===reference)))return null;
  }else if(reference==='windcut-hollow'){
    if(!source.gate||source.profile?.sourceVersion!=='celestial-frontier-windcut-hollow-v1')return null;
  }else if(!source.lens){
    return null;
  }
  return orderedOutcome(id,source,[row.opening,row.completion],receipts,verifyReceipt);
}

function nativeCell(source,world,isResident,cell){
  if(!isResident(...cell)||world.edits?.has(worldKey(...cell))||world.getPack2State?.(...cell)||
     world.pack3Runtime?.get?.(cell)||world.manual14Layer?.get?.(cell)||world.pack5Layer?.cell?.(cell))return false;
  return world.get(...cell)===source.get(...cell);
}

export function observeFrontierRouteHazard(source,world,id,isResident){
  const row=frontierHazards.find(hazard=>hazard.id===id);
  if(!row||source?.archipelago?.id!==row.layout||typeof isResident!=='function')return null;
  const span=source.archipelago.spans.find(({from,to})=>row.from===from&&row.to===to||row.from===to&&row.to===from);
  if(!span)return null;
  const grade=Math.max(0,Math.min(1,(span[span.axis]-span.gradeStart)/(span.gradeStop-span.gradeStart)));
  const surface=span.floor+Math.round(grade*(span.endFloor-span.floor));
  const footing=[span.x,surface,span.z];
  if(source.get(...footing)===BLOCK.AIR||!nativeCell(source,world,isResident,footing))return null;
  let edgeDrop=0;
  for(const side of [-2,2]){
    let drop=0;
    for(;drop<12;drop++){
      const cell=[span.x+(span.axis==='z'?side:0),surface-drop,span.z+(span.axis==='x'?side:0)];
      if(source.get(...cell)!==BLOCK.AIR||!nativeCell(source,world,isResident,cell))break;
    }
    edgeDrop=Math.max(edgeDrop,drop);
  }
  if(edgeDrop<3)return null;
  return Object.freeze({id,exposure:row.exposure,footing:Object.freeze(footing),edgeDrop,
    rise:(span.endFloor-span.floor)*(source.archipelago.islands.find(node=>node.id===row.from)[span.axis]<=span.start?1:-1)});
}
