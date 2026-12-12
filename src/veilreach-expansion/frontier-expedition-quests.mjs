import {BLOCK,worldKey} from '../voxel.mjs';
import {archipelagoLayouts} from './frontier-archipelago.mjs';
import {archipelagoDungeons} from './frontier-archipelago-dungeons.mjs';
import {archipelagoEcosystemFor} from './frontier-ecosystems.mjs';
import {archipelagoFlora} from './frontier-archipelago-flora.mjs';
import {archipelagoMinerals} from './frontier-archipelago-minerals.mjs';

const questId=slug=>'discovery:quest:frontier-expedition-'+slug;
const objective=(kind,sourceRef,description,target=1)=>({kind,sourceRef,description,target,optional:false});
const island=(id,hint)=>objective('frontier-site-visited','veilreach:island:'+id,hint);
const site=(id,hint)=>objective('frontier-site-visited',id,hint);
const room=(dungeon,id,hint)=>objective('dungeon-room-visited-verified',dungeon+':'+id,hint);
const puzzle=(id,hint)=>objective('dungeon-puzzle-inspected-verified','puzzle:'+id,hint);
const relic=(id,hint)=>objective('dungeon-reward-inspected-verified','veilreach:artifact:'+id,hint);
const mineral=(id,hint)=>objective('frontier-mineral-acquired','veilreach:resource:'+id,hint);
const herb=(id,hint)=>objective('frontier-plant-harvest-verified','veilreach:flora:'+id,hint);
const crossing=(id,hint)=>objective('frontier-crossing-completed',id,hint);

function chain(id,profile,layout,dungeonId,chapters){
  const quests=chapters.map(([slug,category,name,description,stages],index)=>Object.freeze({
    id:questId(slug),category,version:1,name,description,repeatable:false,
    prerequisites:Object.freeze(index?[questId(chapters[index-1][0])]:[]),
    stages:Object.freeze(stages.map((stage,a)=>Object.freeze(stage.map((target,b)=>
      Object.freeze({...target,id:'discovery:objective:frontier-'+slug+'-'+(a+1)+'-'+(b+1)})))))
  }));
  return Object.freeze({id,profile,layout,dungeonId,quests:Object.freeze(quests)});
}

const cloudwell='veilreach:cloudwell-sounding-vault';
const lantern='veilreach:lantern-basin-archive';
const cradle='veilreach:cradle-refuge';
const keel='veilreach:keel-ballast-vault';

export const frontierExpeditionChains=Object.freeze([
  chain('cloudwell-soundings','celestial-frontier-dungeon-cloudwell-sounding-vault-v1','cloudwell-ring',cloudwell,[
    ['rim-pair','discovery','Two Rim Marks','Establish which way the rim crew worked around the basin.',[
      [island('cloudwell-shelf','Find the Shelf under the original dry approach.')],
      [island('cloudwell-terraces','Trace the rim to the old terraces.')]]],
    ['clean-sounding','gathering','A Clean Sounding','The rim notes reject the dark flakes shed by chipped tools.',[
      [mineral('honey-opal','Recover original honey opal from an exposed basin surface.')],
      [herb('basin-star','Harvest a rooted Basin Star for its symmetric press mark.')]]],
    ['bench-for-returns','dungeon','A Bench for Returns','The crew kept a separate bench for recording the way back.',[
      [room(cloudwell,'rim-entry','Descend the original east-side stair.')],
      [room(cloudwell,'return-bench','Locate the protected return bench.'),room(cloudwell,'rib-workshop','Read the four cuts in the rib workshop.')]]],
    ['forgotten-rib-order','historical-mystery','The Forgotten Rib Order','The marks run around the basin in a specific order.',[
      [puzzle('resonance-table','Verify the solved rune order at the resonance table.')],
      [room(cloudwell,'echo-lane','Walk into the echo lane with its different floor marks.')]]],
    ['fifth-sounding','historical-mystery','The Fifth Sounding','A fifth entry turns out to be a place, not another sound.',[
      [room(cloudwell,'fifth-sounding','Find the fifth sounding behind the released stone panel.')],
      [relic('cloudwell-resonator','Inspect the original recovered resonator.')]]],
    ['carry-the-sounding','progression','Carry the Sounding Home','Bring the record out by the route the rim crew used.',[
      [room(cloudwell,'return-bench','Confirm the bench on the way back.')],
      [island('cloudwell-crown','Return to the Crown above the underground rooms.')],
      [island('cloudwell-shelf','Report from the landing shelf.')]]]
  ]),
  chain('lantern-ledger','celestial-frontier-dungeon-lantern-basin-archive-v1','lantern-confluence',lantern,[
    ['high-saddle-lamp','discovery','The High Saddle Lamp','Find the high shelter before charting the lower lights.',[
      [island('lantern-approach','Verify the high arrival island.')],
      [island('lantern-high-saddle','Follow its downhill spur to the saddle.')]]],
    ['lamp-shade-leaves','gathering','Leaves for a Lamp Shade','The archive identifies heat-resistant leaves by their mineral cleavage.',[
      [mineral('lift-mica','Recover original lift mica near the sheltered ridge.')],
      [island('lantern-basin','Reach the basin with the drained lamp recess.')]]],
    ['archive-lanes','dungeon','The Two Archive Lanes','The torn entry separates an inventory aisle from an old sluice.',[
      [room(lantern,'archive-entry','Enter the original archive route.')],
      [room(lantern,'stock-ledger','Find the stock ledger desk.'),room(lantern,'silt-lock','Inspect the frozen sluice room.')]]],
    ['opposite-lights','historical-mystery','The Opposite Lights','The shared levers explain why the ledger counts lamps in pairs.',[
      [puzzle('lamp-tally','Set the opposed lamps to the marked states.')],
      [room(lantern,'keeper-bench','Follow the keeper’s shelter passage.')]]],
    ['keepers-second-mark','historical-mystery','The Keeper’s Second Mark','A second seal admitted late arrivals after the main lights went out.',[
      [room(lantern,'second-ledger-niche','Enter the concealed ledger niche.')],
      [relic('lantern-basin-keeper-seal','Inspect the authenticated keeper seal.')]]],
    ['ledger-by-basin','progression','The Ledger by the Basin','Take the safe return line past the east shield and high saddle.',[
      [island('lantern-basin','Return above ground in the basin.')],
      [island('lantern-east-shield','Find the East Shield line.')],
      [island('lantern-high-saddle','Finish on the high saddle.')]]]
  ]),
  chain('cradle-safe-line','celestial-frontier-dungeon-cradle-refuge-v1','cradle-run',cradle,[
    ['outwash-trace','discovery','The Outwash Trace','The outwash marks lead away from the main cairn into sheltered stone.',[
      [island('cradle-basin','Locate the basin at the fork.')],
      [island('cradle-south-draw','Take the southern descent.'),island('cradle-outwash','Reach the outwash terrace.')]]],
    ['calibration-grains','gathering','Calibration Grains','A field note records which grains leave a clean edge on the runnel scale.',[
      [mineral('crown-pyrite','Collect an original angular pyrite specimen from the outwash plateau.')],
      [herb('carved-step-bloom','Recover one original carved-step bloom from the plateau band.')]]],
    ['bridge-and-bench','dungeon','The Bridge and the Bench','Locate both crossing furniture and the bench outside the mechanism.',[
      [room(cradle,'outwash-entry','Enter through the approach stair.')],
      [room(cradle,'outwash-bridge','Locate the original hazards in the crossing.'),room(cradle,'refuge-bench','Reach the sheltered bench.')]]],
    ['runnel-readings','historical-mystery','Four Runnel Readings','The survey scale has a quiet reference point rather than four rising values.',[
      [puzzle('runnel-register','Match the high end, inlet, quiet sill and outlet dials.')],
      [room(cradle,'safe-line-storage','Proceed into the safe-line store.')]]],
    ['spare-rung','historical-mystery','The Spare Rung Cell','The depth weight hung beside a replacement rung.',[
      [room(cradle,'spare-rung-cell','Verify the concealed cell after releasing its panel.')],
      [relic('cradle-runnel-plummet','Inspect the recovered runnel plummet.')]]],
    ['trace-on-surface','progression','Mark the Trace on the Surface','Verify the return landmarks from the safe line.',[
      [island('cradle-outwash','Reach the surface over the refuge.')],
      [island('cradle-south-draw','Return uphill by the south draw.')],
      [island('cradle-bank','Report from the original bank.')]]]
  ]),
  chain('keel-trim-ledger','celestial-frontier-dungeon-keel-ballast-vault-v1','keel-channel',keel,[
    ['bows-and-stern','discovery','Two Bows and a Stern','Follow the lower rail rather than guessing from the high keel.',[
      [island('keel-entry','Reach the original upper entry.')],
      [island('keel-lower-bow','Find the lower bow at the first rung.')],
      [island('keel-sheltered-stern','Locate the sheltered stern before descending.')]]],
    ['channel-sight-glass','gathering','Channel Sight Glass','Inspect materials that let the keel crew read the load down the channel.',[
      [mineral('honey-opal','Recover an exposed original opal near the sheltered stern.')],
      [herb('basin-star','Collect a rooted Basin Star for the sight page.')]]],
    ['turn-at-shipping','dungeon','A Turn at the Shipping Table','The shipping tally records an alternate return beside the old ballast path.',[
      [room(keel,'shipping-table','Reach the first shipping table.')],
      [room(keel,'trim-turn','Walk the short return turn.'),room(keel,'ballast-passage','Verify the exposed ballast passage.')]]],
    ['ballast-pans','historical-mystery','Two Empty Pans','The long-axis seals should bear a weight while the crosswise pans stay empty.',[
      [room(keel,'balance-room','Locate the four pan marks.')],
      [puzzle('balance-room','Verify the correct placement of the two stone weights.')]]],
    ['sunken-measure','historical-mystery','The Sunken Measure','Recover the reference used to compare the berth and the outer channel.',[
      [room(keel,'sunken-measure','Enter the sealed chamber after releasing the panel.')],
      [relic('keel-ballast-measure','Inspect the original ballast measure.')]]],
    ['last-sill','progression','Return by the Last Sill','Read the route in reverse from the rim that sheltered the loading party.',[
      [island('keel-sheltered-stern','Return to the stern surface.')],
      [island('keel-channel-bank','Follow the lower channel bank.')],
      [island('keel-west-bow','End on the upper bow.')]]]
  ]),
  chain('gleamstep-two-readings','celestial-frontier-gleamstep-lens-v1',null,null,[
    ['gleamstep-line-in','discovery','The Line Into Gleamstep','Take the original lower approach and record which shelf it reaches.',[
      [crossing('gleamstep-north-to-south','Complete the native north-to-south route in Survival.')]]],
    ['different-terrace','historical-mystery','A Different Terrace','The east terrace marks a sheltered way around the old fault.',[
      [site('gleamstep-ravine','Observe the original native ravine floor.')],
      [site('gleamstep-lens','Find the ceiling and the pier inside Gleamstep Lens.')]]],
    ['sight-grains','gathering','Grains for a Sight','The lens label distinguishes the rime grains from loose frost.',[
      [mineral('gleamstep-rime-quartz','Recover original rime quartz from the fault shoulder.')]]],
    ['reverse-gleamstep','historical-mystery','The Reverse Gleamstep Reading','A good line has an independent reading from the other side.',[
      [crossing('gleamstep-south-to-north','Complete the south-to-north crossing and land dry.')]]],
    ['lens-pressing','gathering','A Pressing Under the Lens','The shelter protects the record until the rest of the markers are visible.',[
      [herb('gleamstep-fault-fern','Harvest an original fault fern from its native substrate.')],
      [site('gleamstep-lens','Return to the chamber with the retained roof marker.')]]],
    ['pair-of-readings','progression','A Pair of Readings','Confirm both readings in the field before passing them to the next crew.',[
      [crossing('gleamstep-north-to-south','Repeat the complete dry route southward.')],
      [crossing('gleamstep-south-to-north','Finish on the original northern launch.')]]]
  ])
]);

function collection(id,name,chainIndex,offset,entries){
  const {quests}=frontierExpeditionChains[chainIndex];
  return Object.freeze({id:'veilreach:lore:'+id,name,entries:Object.freeze(entries.map(([title,text],index)=>
    Object.freeze({id:'veilreach:lore:'+id+':entry-'+(index+1),title,text,unlockedBy:quests[offset+index].id})))});
}

export const frontierExpeditionLore=Object.freeze([
  collection('cloudwell-rim-book','The Cloudwell Rim Book',0,0,[
    ['The Second Rim','The first line climbs to the terraces. The other passes below the crown. Walk over each stone before you copy either one.'],
    ['A Flower and a Float','The pressed star has five arms. A float has no arms. Store both marks on the card so they cannot be mistaken for each other.'],
    ['The Return Bench','The workshop sends its report back uphill. We carved the return bench wider so two tired readers could exchange notebooks.']]),
  collection('cloudwell-rib-order','The Cloudwell Rib Order',0,3,[
    ['The Quiet Rib','Begin with the rib that faces the ridge. The shelter rib comes last and should carry the faintest cut.'],
    ['The Fifth Place','The fifth cut has no corresponding rib. It records the seat where the old resonator was placed at night.'],
    ['A Note for a Later Crew','The Windcut line and our return bench carry the same small double nick. It records one safe way down, not two ways in.']]),
  collection('lantern-oil-roll','The Lantern Oil Roll',1,0,[
    ['Lower Lamp','The high lamp is easy to count. Record the lower one first so returning over the shield never makes the count ambiguous.'],
    ['A Finished Shade','Use the divisions in the mica. Bruised pieces crack when the light is strong and take the evening map with them.'],
    ['The Frozen Lock','The lower sluice belongs to the keeper. Copy the stock totals first and visit the sluice only while the return line is dry.']]),
  collection('lantern-stock-letters','The Lantern Stock Letters',1,3,[
    ['One Lever, Two Lamps','The far lamps run through linked shutters. Try the opposite pair before pulling the nearest lever again.'],
    ['The Second Seal','The late crew used a smaller seal. It was kept behind the tally wall after the high lamp burned low.'],
    ['The Borrowed Rule','Our keeper wrote to Cloudwell for the safe return mark. We copied the double nick on the shelf facing the shield.']]),
  collection('cradle-outwash-notes','Cradle Outwash Notes',2,0,[
    ['The Southern Draw','Go down the draw before trying the bench. The other branch still carries safe stone but does not lead to the refuge.'],
    ['The Fresh Sample','A chipped grain cannot check the groove. Take one from an original plateau band and mark on the paper where it came from.'],
    ['Two Seats','The wide seat is beyond the bridge. We made the small seat face the open passage so alarms could be heard and judged from shelter.']]),
  collection('cradle-runnel-letters','Letters from the Runnel',2,3,[
    ['Quiet at Zero','The quiet sill remains at zero. If it reads one mark, stop and clean the runnel rather than changing the other three.'],
    ['A Spare Rung','The plummet used to hang on the replaced tread. The first spare rung was stored behind the soft register stone.'],
    ['Under the Compass','Send a copy to the archive keeper. Our outwash marks follow the same numbers as the sheltered lamp shutters.']]),
  collection('keel-loading-records','Keel Loading Records',3,0,[
    ['A Sheltered Stern','Use the lower bow to reach the stern. The plank above looks shorter from the entry but leaves no place to turn a carrying pair.'],
    ['An Honest Sight','The polished sight never made a heavier load lighter. Mark the sample on the hanging line and correct the load.'],
    ['The Spare Turn','The shipping table points past the first corner. Keep the spare turn open while the outer ballast lane is busy.']]),
  collection('keel-trim-seals','The Keel Trim Seals',3,3,[
    ['The Empty Marks','Two of the seals were to remain empty. The heavy pans sit directly in line with the long part of the berth.'],
    ['The Measure Below','We hid the reference measure when the south rail ran loose. The marked chamber held it out of the wind.'],
    ['A Pair of Numbers','The cradle crew sent us their inlet and outlet readings. Keep both on the card or you will set the trim by the wrong end.']]),
  collection('gleamstep-field-press','The Gleamstep Field Press',4,0,[
    ['What the Wind Misses','A crossing used from one end only is a guess. Reach the other landing before putting the first check on the card.'],
    ['The Sheltered Pier','The stone pier in the chamber keeps a draft off the work. We slid the smaller press between the two windows.'],
    ['The Glass Grain','Brush off the loose frost and keep the grains within the cut rock. The sheltered sight could be ground from those grains.']]),
  collection('gleamstep-return-readings','The Gleamstep Return Readings',4,3,[
    ['The Other Line','The southern launch looks steeper. The fault is the same depth from either side if both lower feet are properly recorded.'],
    ['A Dry Pressing','We do not write on wet paper. Set the fern between the two driest sheets and close the press under the original roof.'],
    ['The Closed Circuit','The keel crew called this pairing trim. Our two landings play the same part as their opposite measures.']])
]);

export const frontierMysteryLinks=Object.freeze([
  Object.freeze({from:'windcut-survey',to:'cloudwell-soundings',clue:'The same double nick identifies the surface return and the original return bench.'}),
  Object.freeze({from:'cloudwell-soundings',to:'lantern-ledger',clue:'The Lantern keeper copied Cloudwell’s return mark onto the lower shelf.'}),
  Object.freeze({from:'lantern-ledger',to:'cradle-safe-line',clue:'The runnel keepers compare their inlet readings with the sheltered lamp shutters.'}),
  Object.freeze({from:'cradle-safe-line',to:'keel-trim-ledger',clue:'The berth keeps the Cradle readings beside the two original ballast seals.'}),
  Object.freeze({from:'keel-trim-ledger',to:'gleamstep-two-readings',clue:'The paired Keel settings reappear as opposite lower landing measurements.'}),
  Object.freeze({from:'gleamstep-two-readings',to:'windcut-survey',clue:'The field press records the return practice recovered by the Windcut surveyors.'})
]);

export function frontierExpeditionSources(chain){
  if(chain.id==='gleamstep-two-readings')return [
    ['frontier-site-visited','gleamstep-ravine'],['frontier-site-visited','gleamstep-lens'],
    ['frontier-mineral-acquired','veilreach:resource:gleamstep-rime-quartz'],
    ['frontier-plant-harvest-verified','veilreach:flora:gleamstep-fault-fern'],
    ['frontier-crossing-completed','gleamstep-north-to-south'],['frontier-crossing-completed','gleamstep-south-to-north']
  ];
  const layout=archipelagoLayouts.find(row=>row.id===chain.layout);
  const plan=archipelagoDungeons.find(row=>row.id===chain.dungeonId);
  if(!layout||!plan)return [];
  const reliefs=new Set(layout.nodes.map(row=>row.relief));
  const ecosystems=new Set(layout.nodes.map(row=>archipelagoEcosystemFor(row)?.id));
  return [
    ...layout.nodes.map(row=>['frontier-site-visited','veilreach:island:'+row.id]),
    ...plan.rooms.map(row=>['dungeon-room-visited-verified',plan.id+':'+row.id]),
    ['dungeon-puzzle-inspected-verified','puzzle:'+plan.rooms.find(row=>row.role==='puzzle').id],
    ['dungeon-reward-inspected-verified',plan.reward],
    ...archipelagoMinerals.filter(row=>row.reliefs.some(relief=>reliefs.has(relief))).map(row=>['frontier-mineral-acquired',row.id]),
    ...archipelagoFlora.filter(row=>ecosystems.has(row.ecosystem)).map(row=>['frontier-plant-harvest-verified',row.id])
  ];
}

function originalPose(source,world,player,isResident){
  if(!player?.onGround)return null;
  const x=Math.floor(player.x),z=Math.floor(player.z),feet=Math.round(player.feet);
  if(![x,feet,z].every(Number.isSafeInteger)||Math.abs(player.feet-feet)>.025)return null;
  for(const point of [[x,feet-1,z],[x,feet,z],[x,feet+1,z]]){
    const id=source.get(...point);
    if((id===BLOCK.AIR)!==(point[1]>=feet)||!isResident(...point)||world.get(...point)!==id||
       world.edits?.has(worldKey(...point))||world.getPack2State?.(...point)||
       world.pack3Runtime?.get?.(point)||world.manual14Layer?.get?.(point)||world.pack5Layer?.cell?.(point))return null;
  }
  return [x,feet,z];
}

// Used only after Adventure has verified Survival, world generation and the active objective.
export function observeExpeditionIsland(source,world,player,isResident){
  const pose=originalPose(source,world,player,isResident);
  if(!pose)return null;
  const [x,feet,z]=pose;
  const island=source.archipelago?.islands.find(row=>Math.abs(x-row.x)<=2&&Math.abs(z-row.z)<=2&&feet===row.floor+1);
  return island?{id:'veilreach:island:'+island.id,point:[island.x,feet,island.z]}:null;
}

export function observeExpeditionRoom(source,world,player,isResident){
  const plan=source.dungeon,pose=originalPose(source,world,player,isResident);
  if(!plan||!pose)return null;
  const [x,feet,z]=pose;
  const room=plan.rooms.find(row=>Math.abs(x-row.x)<=1&&Math.abs(z-row.z)<=1&&feet===row.y+1);
  const hidden=plan.secretRooms.find(row=>row.id===room?.id);
  if(!room||hidden?.door.some(cell=>!isResident(...cell)||world.get(...cell)!==BLOCK.AIR))
    return null;
  return {id:plan.id+':'+room.id,point:[...room.point]};
}
