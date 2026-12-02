// Builder 5 exclusive literal 1A originals. Reservation #507/7328372109; no runtime or shared edits.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
export const SPECS=Object.freeze([
{category:'house',biome:'snow',size:'small',index:17,title:'Frostreed Bent-Snowbreak Hearthhouse',w:33,d:29,
 plan:'asymmetric offset northern parlor and reading room, transverse heated craft hall, offset southern sleeping and guest chambers',
 roof:'steep',skin:'live:wood',roofAsset:'pack3:025',exteriorNotches:[[0,0,8,7],[24,20,32,28]],
 segments:[[20,2,20,9],[2,10,31,10],[13,11,13,18],[2,19,31,19],[11,20,11,27]],
 entry:[15,1,'arrival-parlor'],
 doors:[D(20,5,'arrival-parlor','reading-room'),D(15,10,'arrival-parlor','hearth-hall'),D(27,10,'reading-room','hearth-hall'),D(13,14,'craft-room','hearth-hall'),D(7,19,'craft-room','winter-bedroom'),D(19,19,'hearth-hall','guest-room'),D(11,24,'winter-bedroom','guest-room')],
 rooms:[R('arrival-parlor',10,2,19,9),R('reading-room',21,2,30,9),R('craft-room',2,11,12,18),R('hearth-hall',14,11,30,18),R('winter-bedroom',2,20,10,26),R('guest-room',12,20,22,26)],
 windows:[[11,1,'north'],[28,1,'north'],[9,4,'west'],[1,14,'west'],[31,14,'east'],[23,24,'east'],[5,27,'south'],[20,27,'south']],
 fixtures:[F(16,4,'arrival-parlor','pack4:059'),F(25,6,'reading-room','pack5:084'),F(5,14,'craft-room','pack4:057'),F(23,15,'hearth-hall','pack4:064'),F(5,22,'winter-bedroom','pack5:082','wanderer-quilt'),F(17,22,'guest-room','pack5:082','wanderer-quilt')],
 roofWings:[W('arrival-high-snow-gable',[9,0,20,10],'long-gable',2),W('reading-hip',[21,0,32,10],'double-hill',1),W('western-low-craft-wing',[0,8,13,19],'step-front',0),W('hearth-cross-wing',[14,11,32,19],'edge-rise',1),W('sleeping-wing',[0,20,11,28],'long-gable',1),W('guest-wing',[12,20,23,28],'double-hill',0)],
 posts:[14,29],detail:'Two genuinely absent opposing snowbreak corners, six functional rooms, linked hearth and separate sleeping wings; standalone source only.'},
{category:'house',biome:'mountain',size:'small',index:19,title:'Cragwillow Switchback Survey House',w:31,d:34,
 plan:'offset north map room and arrival hall, central cross-spine workshop and kitchen, deep south two-room survey and sleeping wing',
 roof:'hip',skin:'pack1:006',roofAsset:'pack3:025',exteriorNotches:[[0,15,8,33],[22,0,30,9]],
 segments:[[10,2,10,9],[2,10,29,10],[18,11,18,20],[9,21,29,21],[20,22,20,31]],
 entry:[14,1,'arrival-hall'],
 doors:[D(10,6,'arrival-hall','map-room'),D(14,10,'arrival-hall','workshop'),D(5,10,'map-room','workshop'),D(18,13,'workshop','kitchen'),D(15,21,'workshop','sleeping-room'),D(25,21,'kitchen','survey-room'),D(20,26,'sleeping-room','survey-room')],
 rooms:[R('map-room',2,2,9,9),R('arrival-hall',11,2,20,9),R('workshop',10,11,17,20),R('kitchen',19,11,28,20),R('sleeping-room',10,22,19,31),R('survey-room',21,22,28,31)],
 windows:[[3,1,'north'],[18,1,'north'],[21,5,'east'],[1,8,'west'],[1,12,'west'],[29,13,'east'],[9,18,'west'],[29,25,'east'],[13,32,'south'],[25,32,'south']],
 fixtures:[F(5,4,'map-room','pack5:084'),F(15,4,'arrival-hall','pack4:059'),F(13,16,'workshop','pack4:057'),F(24,16,'kitchen','pack4:064'),F(13,24,'sleeping-room','pack5:082','wanderer-quilt'),F(24,28,'survey-room','pack4:059'),F(25,24,'survey-room','pack5:084')],
 roofWings:[W('north-map-hip',[0,0,10,10],'double-hill',1),W('arrival-spine',[11,0,21,10],'long-gable',2),W('middle-craft-spur',[0,11,18,20],'edge-rise',0),W('kitchen-crest',[19,10,30,21],'step-front',1),W('south-resting',[9,21,20,33],'long-gable',0),W('survey-end',[21,22,30,33],'double-hill',2)],
 posts:[4,16],detail:'Offset real cliff voids create a switchback silhouette, independent survey and sleeping chambers and different roof wing pitches; no world placement.'}
]);
export function getBuilder5Session07Houses(){return SPECS.map(compileM2ArchitecturalSpec);}
