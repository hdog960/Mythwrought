// HB1 S13 independent original medium residences; isolated candidate source.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
import {buildHearthsDoorSuccessor} from './session08-door-successors.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
const specs=[
{category:'house',biome:'snow',size:'medium',index:15,title:'Silverhearth Twin-Shelter Residence',w:64,d:40,plan:'central arrival and pantry above a transverse hearth gallery, west and east family shelters separated by a deep rear snowbreak',roof:'steep',skin:'live:wood',roofAsset:'pack3:025',
exteriorNotches:[[0,0,14,10],[50,0,63,14],[22,28,42,39]],
segments:[[32,2,32,14],[2,15,61,15],[22,16,22,26],[42,16,42,26],[2,27,61,27]],
entry:[25,1,'arrival'],doors:[D(32,8,'arrival','pantry'),D(20,15,'arrival','west'),D(38,15,'pantry','hearth'),D(22,21,'west','hearth'),D(42,21,'hearth','east'),D(12,27,'west','bedroom'),D(53,27,'east','guest')],
rooms:[R('arrival',16,2,31,14),R('pantry',33,2,48,14),R('west',2,16,21,26),R('hearth',23,16,41,26),R('east',43,16,61,26),R('bedroom',2,28,20,37),R('guest',44,28,61,37)],
windows:[[19,1,'north'],[29,1,'north'],[36,1,'north'],[45,1,'north'],[15,5,'west'],[49,8,'east'],[6,11,'north'],[57,15,'north'],[1,19,'west'],[1,24,'west'],[62,20,'east'],[62,24,'east'],[1,31,'west'],[1,35,'west'],[21,32,'east'],[21,36,'east'],[43,32,'west'],[43,36,'west'],[62,31,'east'],[62,35,'east'],[9,38,'south'],[17,38,'south'],[48,38,'south'],[57,38,'south'],[30,27,'south'],[37,27,'south']],
fixtures:[F(24,6,'arrival','pack4:059'),F(39,8,'pantry','pack4:057'),F(44,14,'pantry','pack4:064'),F(10,20,'west','pack4:058'),F(16,24,'west','pack5:084','scholar-oak-stack'),F(31,20,'hearth','pack4:058'),F(36,24,'hearth','pack4:059'),F(49,20,'east','pack4:057'),F(57,24,'east','pack4:059'),F(8,31,'bedroom','pack5:082','moonwatch-canopy'),F(16,35,'bedroom','pack5:084','starbound-scrollcase'),F(49,31,'guest','pack5:082','wanderer-quilt'),F(57,35,'guest','pack5:084','scholar-oak-stack')],
roofWings:[W('arrival',[15,0,32,15],'long-gable',2),W('pantry',[33,0,49,15],'double-hill',1),W('west shelter',[0,11,22,27],'edge-rise',0),W('hearth bridge',[23,16,42,27],'step-front',2),W('east shelter',[43,15,63,27],'long-gable',1),W('west private',[0,28,21,39],'double-hill',2),W('east private',[43,28,63,39],'edge-rise',1)],posts:[18,46],detail:'Twin private shelters divided by a deep open rear snowbreak, linked by a warm cross gallery.'},
{category:'house',biome:'enchanted-forest',size:'medium',index:14,title:'Mosslantern Open-Grove Residence',w:44,d:58,plan:'northern study pavilion and arrival, central open grove flanked by workshop and lantern gallery, stepped rear sleeping rooms',roof:'courtyard',skin:'pack5:080',roofAsset:'pack3:024',
exteriorNotches:[[0,0,15,17],[31,40,43,57]],
segments:[[29,2,29,18],[16,19,41,19],[14,20,14,38],[29,20,29,38],[2,39,41,39],[17,40,17,55]],
entry:[25,1,'arrival'],doors:[D(29,9,'arrival','study'),D(24,19,'arrival','hall'),D(35,19,'study','gallery'),D(14,30,'workshop','hall'),D(29,31,'hall','gallery'),D(12,39,'workshop','bedroom'),D(24,39,'hall','guest'),D(17,47,'bedroom','guest')],
rooms:[R('arrival',17,2,28,18),R('study',30,2,41,18),R('workshop',2,20,13,38),R('hall',15,20,28,38),R('gallery',30,20,41,38),R('bedroom',2,40,16,55),R('guest',18,40,29,55)],
windows:[[20,1,'north'],[26,1,'north'],[34,1,'north'],[39,1,'north'],[16,7,'west'],[16,14,'west'],[42,8,'east'],[42,15,'east'],[5,18,'north'],[11,18,'north'],[1,25,'west'],[1,34,'west'],[42,25,'east'],[42,34,'east'],[35,39,'south'],[39,39,'south'],[1,45,'west'],[1,52,'west'],[30,45,'east'],[30,52,'east'],[7,56,'south'],[13,56,'south'],[21,56,'south'],[26,56,'south']],
fixtures:[F(21,7,'arrival','pack4:059'),F(35,8,'study','pack4:057'),F(36,18,'study','pack4:064'),F(8,25,'workshop','pack4:057'),F(10,34,'workshop','pack5:084','scholar-oak-stack'),F(25,32,'hall','pack4:058'),F(34,25,'gallery','pack5:084','starbound-scrollcase'),F(37,34,'gallery','pack4:059'),F(7,45,'bedroom','pack5:082','wanderer-quilt'),F(12,53,'bedroom','pack5:084','scholar-oak-stack'),F(23,46,'guest','pack5:082','moonwatch-canopy'),F(26,53,'guest','pack4:059')],
courtyard:[16,23,23,28],roofWings:[W('arrival',[16,0,29,19],'long-gable',2),W('study',[30,0,43,19],'double-hill',1),W('workshop',[0,18,14,39],'edge-rise',0),W('grove',[15,20,29,39],'step-front',2),W('gallery',[30,20,43,39],'long-gable',1),W('rear west',[0,40,17,57],'double-hill',2),W('rear east',[18,40,30,57],'edge-rise',1)],posts:[18,40],detail:'A roofless interior grove between two wings, with a deep northwest recess and offset rear private rooms.'}
];
export function getHearthsSession13Houses(){return specs.map(compileM2ArchitecturalSpec);}
export function getHearthsSession13DoorSuccessors(){return getHearthsSession13Houses().map(buildHearthsDoorSuccessor);}
