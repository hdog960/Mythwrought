// HB1 S17 two independent small residential coordinate plans.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
import {buildHearthsDoorSuccessor} from './session08-door-successors.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
const specs=[
{category:'house',biome:'mountain',size:'small',index:14,title:'Slatewhistle Three-Ledge Cottage',w:34,d:39,plan:'western windbreak foyer, central stoneworking hearth, stepped east study and separate south sleeping ledges',roof:'steep',skin:'live:wood',roofAsset:'pack3:025',
exteriorNotches:[[0,0,10,7],[25,13,33,26],[0,29,8,38]],
segments:[[20,2,20,9],[1,10,32,10],[12,11,12,27],[1,28,32,28],[21,29,21,37]],
entry:[16,1,'foyer'],doors:[D(20,5,'foyer','lookout'),D(16,10,'foyer','hearth'),D(23,10,'lookout','hearth'),D(12,18,'workshop','hearth'),D(16,28,'hearth','bedroom'),D(23,28,'hearth','guest'),D(21,34,'bedroom','guest')],
rooms:[R('foyer',12,2,19,9),R('lookout',21,2,31,9),R('workshop',2,11,11,27),R('hearth',13,11,24,27),R('bedroom',10,29,20,36),R('guest',22,29,31,36)],
windows:[[14,1,'north'],[24,1,'north'],[29,1,'north'],[11,4,'west'],[32,5,'east'],[4,8,'north'],[1,15,'west'],[1,23,'west'],[24,18,'east'],[24,24,'east'],[32,30,'east'],[32,34,'east'],[9,33,'west'],[14,37,'south'],[26,37,'south']],
fixtures:[F(15,5,'foyer','pack4:059'),F(27,7,'lookout','pack5:084','scholar-oak-stack'),F(6,16,'workshop','pack4:057'),F(7,24,'workshop','pack4:059'),F(17,21,'hearth','pack4:058'),F(20,25,'hearth','pack4:059'),F(14,31,'bedroom','pack5:082','wanderer-quilt'),F(26,31,'guest','pack5:082','moonwatch-canopy'),F(29,35,'guest','pack5:084','starbound-scrollcase')],
roofWings:[W('foyer',[11,0,20,10],'long-gable',2),W('lookout',[21,0,33,10],'double-hill',1),W('workshop',[0,11,12,28],'edge-rise',0),W('hearth',[13,11,33,28],'step-front',1),W('sleeping ledge',[0,29,21,38],'double-hill',2),W('guest',[22,29,33,38],'edge-rise',1)],posts:[12,30],detail:'Three independently backed roof ledges frame an eastern ravine notch.'},
{category:'house',biome:'temperate',size:'small',index:18,title:'Appletwist Orchard Bend Cottage',w:46,d:31,plan:'offset north orchard entrance and pantry, wide central dining room with a western craft nook, narrow south library and private bedchambers',roof:'hip',skin:'live:wood',roofAsset:'pack3:023',
exteriorNotches:[[0,0,13,9],[33,19,45,30],[0,23,8,30]],
segments:[[29,2,29,11],[1,12,44,12],[15,13,15,21],[1,22,32,22],[21,23,21,29]],
entry:[22,1,'arrival'],doors:[D(29,7,'arrival','pantry'),D(22,12,'arrival','dining'),D(37,12,'pantry','dining'),D(15,17,'craft','dining'),D(17,22,'dining','bedroom'),D(27,22,'dining','library'),D(21,26,'bedroom','library')],
rooms:[R('arrival',15,2,28,11),R('pantry',30,2,43,11),R('craft',2,13,14,21),R('dining',16,13,43,21),R('bedroom',10,23,20,28),R('library',22,23,31,28)],
windows:[[17,1,'north'],[25,1,'north'],[34,1,'north'],[41,1,'north'],[14,5,'west'],[44,7,'east'],[5,10,'north'],[10,10,'north'],[1,16,'west'],[1,20,'west'],[44,16,'east'],[32,25,'east'],[9,26,'west'],[14,29,'south'],[27,29,'south']],
fixtures:[F(20,6,'arrival','pack4:059'),F(35,7,'pantry','pack4:057'),F(40,10,'pantry','pack4:064'),F(6,16,'craft','pack4:058'),F(10,19,'craft','pack5:084','scholar-oak-stack'),F(24,16,'dining','pack4:058'),F(30,19,'dining','pack4:059'),F(14,24,'bedroom','pack5:082','moonwatch-canopy'),F(26,24,'library','pack5:084','starbound-scrollcase')],
roofWings:[W('arrival',[14,0,29,12],'double-hill',1),W('pantry',[30,0,45,12],'edge-rise',0),W('craft',[0,13,15,22],'long-gable',1),W('dining',[16,13,45,22],'step-front',2),W('rear bedroom',[0,23,21,30],'edge-rise',0),W('library',[22,23,32,30],'double-hill',2)],posts:[16,42],detail:'A deeply offset orchard frontage and tapered rear wing define a sheltered bend.'}
];
export function getHearthsSession17Houses(){return specs.map(compileM2ArchitecturalSpec);}
export function getHearthsSession17DoorSuccessors(){return getHearthsSession17Houses().map(buildHearthsDoorSuccessor);}
