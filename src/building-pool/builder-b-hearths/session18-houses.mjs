// HB1 S18 independent original residential plans.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
import {buildHearthsDoorSuccessor} from './session08-door-successors.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
const specs=[
{category:'house',biome:'mountain',size:'small',index:18,title:'Rimegate Twin-Ridge Lodge',w:28,d:51,plan:'long north arrival gallery, eastern gear room, stepped western hearth and private chambers linked by narrow central ridge passage',roof:'steep',skin:'live:wood',roofAsset:'pack3:025',
exteriorNotches:[[0,0,6,15],[20,22,27,37],[0,43,8,50]],
segments:[[18,2,18,17],[1,17,26,17],[10,18,10,39],[1,40,26,40],[17,41,17,49]],
entry:[13,1,'arrival'],doors:[D(18,8,'arrival','gear'),D(13,17,'arrival','ridge'),D(21,17,'gear','ridge'),D(10,27,'hearth','ridge'),D(13,40,'ridge','bedroom'),D(20,40,'ridge','guest'),D(17,46,'bedroom','guest')],
rooms:[R('arrival',8,2,17,16),R('gear',19,2,25,16),R('hearth',2,18,9,39),R('ridge',11,18,25,39),R('bedroom',10,41,16,48),R('guest',18,41,25,48)],
windows:[[10,1,'north'],[15,1,'north'],[22,1,'north'],[7,6,'west'],[7,12,'west'],[26,5,'east'],[26,13,'east'],[3,16,'north'],[1,23,'west'],[1,34,'west'],[19,27,'east'],[19,33,'east'],[26,42,'east'],[9,46,'west'],[12,49,'south'],[23,49,'south']],
fixtures:[F(12,5,'arrival','pack4:059'),F(22,9,'gear','pack4:057'),F(5,22,'hearth','pack4:058'),F(5,34,'hearth','pack4:059'),F(14,24,'ridge','pack5:084','scholar-oak-stack'),F(15,35,'ridge','pack4:057'),F(12,43,'bedroom','pack5:082','wanderer-quilt'),F(22,44,'guest','pack5:082','moonwatch-canopy')],
roofWings:[W('arrival',[7,0,18,17],'edge-rise',2),W('gear',[19,0,27,17],'long-gable',0),W('hearth',[0,18,10,40],'long-gable',1),W('ridge',[11,18,27,40],'step-front',2),W('rear',[0,41,17,50],'double-hill',0),W('guest',[18,41,27,50],'edge-rise',1)],posts:[9,24],detail:'A long ridge passage wraps a deep side ravine and links two contrasting roof masses.'},
{category:'house',biome:'temperate',size:'small',index:10,title:'Honeybrook Three-Court Cottage',w:57,d:25,plan:'wide north kitchen and arrival wings, transverse family hall, southern craft and sleeping wings around a broad orchard inlet',roof:'courtyard',skin:'live:wood',roofAsset:'pack3:023',
exteriorNotches:[[0,0,15,6],[43,0,56,5],[24,16,38,24]],
segments:[[30,2,30,8],[1,9,55,9],[1,15,55,15],[11,16,11,23],[47,16,47,23]],
entry:[23,1,'arrival'],doors:[D(30,5,'arrival','kitchen'),D(23,9,'arrival','hall'),D(36,9,'kitchen','hall'),D(7,15,'hall','craft'),D(17,15,'hall','bedroom'),D(42,15,'hall','guest'),D(51,15,'hall','study'),D(11,20,'craft','bedroom'),D(47,20,'guest','study')],
rooms:[R('arrival',17,2,29,8),R('kitchen',31,2,41,8),R('hall',2,10,54,14),R('craft',2,16,10,22),R('bedroom',12,16,22,22),R('guest',40,16,46,22),R('study',48,16,54,22)],
windows:[[19,1,'north'],[27,1,'north'],[34,1,'north'],[40,1,'north'],[16,3,'west'],[42,3,'east'],[6,7,'north'],[12,7,'north'],[47,6,'north'],[53,6,'north'],[1,12,'west'],[55,12,'east'],[1,19,'west'],[23,19,'east'],[39,19,'west'],[55,19,'east'],[6,23,'south'],[17,23,'south'],[43,23,'south'],[51,23,'south']],
fixtures:[F(21,5,'arrival','pack4:059'),F(35,6,'kitchen','pack4:057'),F(39,7,'kitchen','pack4:064'),F(10,12,'hall','pack4:058'),F(31,12,'hall','pack4:059'),F(6,18,'craft','pack4:057'),F(16,18,'bedroom','pack5:082','wanderer-quilt'),F(43,18,'guest','pack5:082','moonwatch-canopy'),F(51,18,'study','pack5:084','starbound-scrollcase')],
roofWings:[W('arrival',[16,0,30,9],'double-hill',0),W('kitchen',[31,0,42,9],'edge-rise',2),W('hall',[0,10,56,15],'step-front',1),W('west rooms',[0,16,23,24],'long-gable',2),W('east rooms',[39,16,56,24],'edge-rise',0)],posts:[18,40],detail:'A broad orchard inlet separates southern wings beneath an uneven low cross-gallery roof.'}
];
export function getHearthsSession18Houses(){return specs.map(compileM2ArchitecturalSpec);}
export function getHearthsSession18DoorSuccessors(){return getHearthsSession18Houses().map(buildHearthsDoorSuccessor);}
