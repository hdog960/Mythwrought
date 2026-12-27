import {worldKey} from '../voxel.mjs';
import {mountedArchipelagoStructure,observeArchipelagoStructure} from './frontier-archipelago-structures.mjs';

const landmark=(structure,name,clue)=>Object.freeze({
  id:'veilreach:landmark:'+structure,structure,name,clue
});

export const frontierMajorLandmarks=Object.freeze([
  landmark('fallen-beam-court','Fallen Beam Court','The broken lintel and tall outer stones enclose the oldest open court on the headland.'),
  landmark('sheltered-rung-chapel','Sheltered Rung Chapel','Follow the low cup seats between the sheltered rungs of the chapel.'),
  landmark('east-sight-platform','East Sight Platform','Above the north steps, raised treads reach a pair of exposed sighting posts.'),
  landmark('lee-rampart','The Lee Rampart','At the apex, look for two offset walls enclosing a narrow protected run.'),
  landmark('hearth-overlook','Hearth Overlook','Find the raised hearth bays above the open road beyond the inner quays.'),
  landmark('gantry-yard','The Outwash Gantry','Two surviving load piers frame the low sorting treads on the outwash.'),
  landmark('return-signal-crossover','Return Signal Crossover','Three signal piers mark the stone tread leading to the east wall.'),
  landmark('halflight-cairns','Halflight Cairns','The outer stones face separate basin routes and meet at the first shadow.'),
  landmark('long-call-yard','Long Call Yard','The open signal yard joins two independent terminal lines above the wind tail.'),
  landmark('whiteglass-loomhouse','Whiteglass Loomhouse','Look for uneven sill beds and the lost counterweight on the east eye.'),
  landmark('double-court-refuge','Double Court Refuge','A pair of courts mark the two protected approaches to the second basin.'),
  landmark('outer-watch-works','Outer Watch Works','The east face hides a narrow sentry lane behind the outer storm wall.'),
  landmark('tidebreak-sorting-floor','Tidebreak Sorting Floor','Two gantry heads stand above the raised sorting treads in the outer bowl.'),
  landmark('south-wall-double-check','South Wall Double Check','Find the pair of checking courts commanding the final south approach.'),
  landmark('soundbox-cover-line','Soundbox Cover Line','Raise your view from the low lane to the watch piers on the back wall.'),
  landmark('keel-loading-cradle','Keel Loading Cradle','The stern retains the old transfer deck between two stone braces.'),
  landmark('four-north-wind-stones','Four North Wind Stones','Four raised stones face the top of the weather vane field.'),
  landmark('bell-tail-sound-key','Bell Tail Sound Key','The lowered sighting tread gives the bell keeper a sheltered speaking point.'),
  landmark('headland-riven-gate','Riven Headland Gate','The gate’s tall western fragments remain above a raised cross-passage.'),
  landmark('crescent-court-drum','Crescent Court Drum','Look for the broad open mouth of the drum on the crescent’s northern face.'),
  landmark('braced-shoulder-gate','Braced Shoulder Gate','Two standing piers hold the last gate braces above the high shoulder.'),
  landmark('sundial-fallen-arc','Sundial Fallen Arc','Trace the shadow from the standing socket toward the broken arm.'),
  landmark('lower-pin-wheelcourt','Lower Pin Wheelcourt','The lost wheel axle faces a broad floor inside the old cord channels.'),
  landmark('rim-borrowed-light','Chapel of Borrowed Light','Two high stones catch the light before it reaches the sheltered rim seats.'),
  landmark('quiet-water-chancel','Quiet Water Chancel','A long sheltered aisle brings visitors to a raised water seat.'),
  landmark('eastern-meridian-turn','Eastern Meridian Turn','Climb the steps on the east wall and turn between the two meridian posts.'),
  landmark('midship-zenith-table','Midship Zenith Table','The three stands shadow the stone sighting bed at different hours.'),
  landmark('north-rim-garrison','North Rim Garrison','Follow the broken flank to the dogleg on the far side of the north wall.'),
  landmark('west-quay-twin-hearth','West Quay Twin Hearth','The smoke-dark shelter and open hearth share one long entry bay.'),
  landmark('oldstone-rafter-hall','Oldstone Rafter Hall','Walk the long beam line from the high court to the disused bedding alcove.'),
  landmark('outwash-long-wash','Outwash Long Wash','The raised washing floor climbs from the gantry to the screening stance.'),
  landmark('bow-knife-yard','Bow Knife Yard','The trimming floor opens across two tall stands at the sheltered stern.'),
  landmark('whiteglass-reeved-deck','Whiteglass Reeved Deck','Climb the three-level deck between the braced rope piers on the lower pin.'),
  landmark('bowl-mouth-memorial','Bowl Mouth Memorial','The three outer stones each face one of the sheltered basin routes.'),
  landmark('weather-stillers-court','Weather Stillers Court','Find the opposing stiller stones just off the upper joint’s main crossing.'),
  landmark('twilight-gathering-rings','Twilight Gathering Rings','Both rings open to one central raised court where the ridge casts its first shade.')
]);

const byStructure=new Map(frontierMajorLandmarks.map(row=>[row.structure,row]));
const mapNames=new Map(frontierMajorLandmarks.map(row=>['major-'+row.structure,row.name]));
export const frontierMajorLandmarkMapName=id=>mapNames.get(id);

export function observeFrontierMajorLandmark(source,world,pose,isResident){
  const structure=source?.structure,site=byStructure.get(structure?.id);
  if(!site||typeof isResident!=='function')return null;
  const visit=observeArchipelagoStructure(source,world,pose,isResident);
  if(!visit)return null;
  const [sx,,sz]=structure.signature;
  let crown=null;
  for(const cell of structure.cells){
    if(Math.abs(cell[0]-sx)+Math.abs(cell[2]-sz)<3||cell[1]<visit.point[1]+1)continue;
    if(!crown||cell[1]>crown[1])crown=cell;
  }
  if(!crown)return null;
  const [x,y,z,block]=crown,point=Object.freeze([x,y,z]);
  if(!isResident(x,y,z)||source.get(x,y,z)!==block||world.get(x,y,z)!==block||
     world.edits?.has(worldKey(x,y,z))||world.getPack2State?.(x,y,z)||world.pack3Runtime?.get?.(point)||
     world.manual14Layer?.get?.(point)||world.pack5Layer?.cell?.(point))return null;
  return Object.freeze({id:site.id,structure:site.structure,point:Object.freeze(visit.point),
    silhouette:Object.freeze([point,structure.signature])});
}

export function observeMountedFrontierMajorLandmark(world,player,isResident){
  const visit=observeFrontierMajorLandmark(mountedArchipelagoStructure(world),world,player,isResident);
  return visit?{id:'major-'+visit.structure,point:visit.point}:null;
}
