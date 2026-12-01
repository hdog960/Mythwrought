// HB1 S16: two original, independently coordinate-authored forest cottages.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
import {buildHearthsDoorSuccessor} from './session08-door-successors.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
const specs=[
{category:'house',biome:'enchanted-forest',size:'small',index:11,title:'Fernwhistle Lantern Spine Cottage',w:26,d:42,plan:'north lantern foyer and reading nook, long central weaving gallery around an eastern root recess, two offset southern sleeping rooms',roof:'butterfly',skin:'live:wood',roofAsset:'pack3:023',
exteriorNotches:[[0,0,8,10],[19,17,25,28],[0,34,6,41]],
segments:[[16,2,16,12],[1,12,24,12],[1,30,24,30],[15,31,15,40]],
entry:[13,1,'foyer'],doors:[D(16,6,'foyer','reading'),D(13,12,'foyer','gallery'),D(17,12,'reading','gallery'),D(11,30,'gallery','bedroom'),D(17,30,'gallery','guest'),D(15,36,'bedroom','guest')],
rooms:[R('foyer',10,2,15,11),R('reading',17,2,23,11),R('gallery',2,13,17,29),R('bedroom',8,31,14,39),R('guest',16,31,23,39)],
windows:[[11,1,'north'],[21,1,'north'],[9,5,'west'],[24,7,'east'],[4,11,'north'],[1,18,'west'],[1,25,'west'],[18,21,'east'],[18,26,'east'],[24,32,'east'],[7,37,'west'],[10,40,'south'],[20,40,'south']],
fixtures:[F(12,5,'foyer','pack4:059'),F(20,8,'reading','pack5:084','starbound-scrollcase'),F(5,18,'gallery','pack4:058'),F(11,24,'gallery','pack4:057'),F(10,33,'bedroom','pack5:082','wanderer-quilt'),F(19,34,'guest','pack5:082','moonwatch-canopy'),F(21,38,'guest','pack4:059')],
roofWings:[W('lantern',[9,0,16,12],'long-gable',2),W('reading',[17,0,25,12],'edge-rise',1),W('gallery',[0,13,25,30],'step-front',0),W('rear roots',[0,31,15,41],'double-hill',2),W('guest',[16,31,25,41],'long-gable',1)],posts:[10,23],detail:'A narrow lantern spine follows the root recess into paired sheltered sleeping chambers.'},
{category:'house',biome:'enchanted-forest',size:'small',index:19,title:'Glimmerbough Crescent Hearth Cottage',w:50,d:28,plan:'broad north entrance and herb study, long cross-gallery joining twin southern wings around an open crescent garden',roof:'courtyard',skin:'live:wood',roofAsset:'pack3:024',
exteriorNotches:[[0,0,8,5],[34,0,49,8],[18,18,32,27]],
segments:[[23,2,23,10],[1,10,48,10],[1,17,48,17],[9,18,9,26]],
entry:[16,1,'arrival'],doors:[D(23,5,'arrival','study'),D(16,10,'arrival','gallery'),D(29,10,'study','gallery'),D(12,17,'gallery','bedroom'),D(40,17,'gallery','guest'),D(9,22,'bedroom','pantry')],
rooms:[R('arrival',10,2,22,9),R('study',24,2,32,9),R('gallery',2,11,47,16),R('pantry',2,18,8,25),R('bedroom',10,18,16,25),R('guest',34,18,47,25)],
windows:[[13,1,'north'],[19,1,'north'],[28,1,'north'],[9,3,'west'],[33,5,'east'],[4,6,'north'],[40,9,'north'],[46,9,'north'],[1,14,'west'],[48,14,'east'],[1,22,'west'],[17,22,'east'],[33,22,'west'],[48,22,'east'],[5,26,'south'],[13,26,'south'],[38,26,'south'],[45,26,'south']],
fixtures:[F(16,5,'arrival','pack4:059'),F(27,6,'study','pack5:084','scholar-oak-stack'),F(7,13,'gallery','pack4:058'),F(28,14,'gallery','pack4:057'),F(5,21,'pantry','pack4:059'),F(13,19,'bedroom','pack5:082','moonwatch-canopy'),F(40,21,'guest','pack5:082','wanderer-quilt'),F(45,24,'guest','pack5:084','starbound-scrollcase')],
roofWings:[W('arrival',[9,0,23,10],'edge-rise',1),W('study',[24,0,33,10],'double-hill',2),W('cross gallery',[0,11,49,17],'long-gable',0),W('west hearth',[0,18,17,27],'step-front',1),W('east guest',[33,18,49,27],'long-gable',2)],posts:[12,30],detail:'A long cross-gallery embraces a physically absent southern garden with distinct private wings.'}
];
export function getHearthsSession16Houses(){return specs.map(compileM2ArchitecturalSpec);}
export function getHearthsSession16DoorSuccessors(){return getHearthsSession16Houses().map(buildHearthsDoorSuccessor);}
