// HB1 S09: independently authored large homes, paired source overlay supplied separately.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
import {buildHearthsDoorSuccessor} from './session08-door-successors.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
const specs=[
{category:'house',biome:'desert',size:'large',index:15,title:'Saffronwell Three-Court Manor',w:78,d:47,plan:'wide cross-gallery with western open garden, central dining hall, eastern craft room and two deeply recessed sleeping wings',roof:'terrace',skin:'pack2:013',roofAsset:'pack3:023',exteriorNotches:[[0,0,14,9],[53,0,77,17],[0,32,21,46]],
segments:[[35,2,35,18],[2,19,75,19],[28,20,28,30],[49,20,49,30],[2,31,75,31],[48,32,48,44]],
entry:[24,1,'arrival'],doors:[D(35,8,'arrival','kitchen'),D(24,19,'arrival','garden'),D(40,19,'kitchen','dining'),D(28,25,'garden','dining'),D(49,25,'dining','craft'),D(25,31,'garden','bedroom'),D(60,31,'craft','guest'),D(48,39,'bedroom','guest')],
rooms:[R('arrival',16,2,34,18),R('kitchen',36,2,51,18),R('garden',2,20,27,30),R('dining',29,20,48,30),R('craft',50,20,75,30),R('bedroom',23,32,47,44),R('guest',49,32,75,44)],
windows:[[18,1,'north'],[30,1,'north'],[39,1,'north'],[48,1,'north'],[15,5,'west'],[52,8,'east'],[5,10,'north'],[1,14,'west'],[1,25,'west'],[76,23,'east'],[76,28,'east'],[7,31,'south'],[22,37,'west'],[30,45,'south'],[42,45,'south'],[56,45,'south'],[68,45,'south'],[76,39,'east']],
fixtures:[F(22,7,'arrival','pack4:059'),F(42,8,'kitchen','pack4:057'),F(44,18,'kitchen','pack4:064'),F(20,24,'garden','pack5:084','scholar-oak-stack'),F(39,25,'dining','pack4:058'),F(60,25,'craft','pack4:057'),F(32,37,'bedroom','pack5:082','wanderer-quilt'),F(42,41,'bedroom','pack5:084','starbound-scrollcase'),F(59,36,'guest','pack5:082','moonwatch-canopy'),F(68,41,'guest','pack4:059')],
courtyard:[8,24,15,27],roofWings:[W('arrival terrace',[15,0,35,19],'edge-rise',0),W('kitchen ridge',[36,0,52,19],'long-gable',2),W('garden shade',[0,10,28,31],'step-front',1),W('dining',[29,20,49,31],'double-hill',0),W('craft',[50,18,77,31],'long-gable',1),W('private west',[22,32,48,46],'double-hill',2),W('private east',[49,32,77,46],'edge-rise',0)],posts:[20,46],detail:'Broad desert cross-gallery and deeply inset private terrace wings, open garden court.'},
{category:'house',biome:'snow',size:'large',index:18,title:'Frostwillow Long Crosswing Hall',w:52,d:76,plan:'tall north reception and kitchen bays, narrow midwinter library hall, transverse family gathering gallery and two rear private suites',roof:'steep',skin:'live:wood',roofAsset:'pack3:025',exteriorNotches:[[0,0,19,19],[37,23,51,48],[0,56,10,75]],
segments:[[34,2,34,19],[20,20,49,20],[17,21,17,48],[2,49,35,49],[2,55,49,55],[29,56,29,73]],
entry:[26,1,'arrival'],doors:[D(34,10,'arrival','kitchen'),D(26,20,'arrival','hall'),D(42,20,'kitchen','hall'),D(17,32,'library','hall'),D(25,49,'hall','family'),D(12,49,'library','family'),D(20,55,'family','bedroom'),D(39,55,'family','guest'),D(29,65,'bedroom','guest')],
rooms:[R('arrival',21,2,33,19),R('kitchen',35,2,49,19),R('library',2,21,16,48),R('hall',18,21,49,48),R('family',2,50,49,54),R('bedroom',12,56,28,73),R('guest',30,56,49,73)],
windows:[[24,1,'north'],[31,1,'north'],[39,1,'north'],[46,1,'north'],[20,8,'west'],[50,12,'east'],[7,20,'north'],[1,28,'west'],[1,40,'west'],[36,31,'east'],[36,43,'east'],[44,49,'north'],[1,52,'west'],[50,52,'east'],[11,63,'west'],[50,67,'east'],[18,74,'south'],[26,74,'south'],[37,74,'south'],[45,74,'south']],
fixtures:[F(25,7,'arrival','pack4:059'),F(43,9,'kitchen','pack4:057'),F(40,19,'kitchen','pack4:064'),F(7,29,'library','pack5:084','scholar-oak-stack'),F(12,40,'library','pack4:059'),F(24,32,'hall','pack4:058'),F(31,43,'hall','pack4:059'),F(24,52,'family','pack4:059'),F(17,62,'bedroom','pack5:082','moonwatch-canopy'),F(24,68,'bedroom','pack5:084','starbound-scrollcase'),F(39,61,'guest','pack5:082','wanderer-quilt'),F(45,69,'guest','pack4:057')],
roofWings:[W('arrival',[20,0,34,20],'double-hill',2),W('kitchen',[35,0,51,22],'long-gable',1),W('library',[0,20,17,49],'edge-rise',0),W('winter hall',[18,21,36,49],'long-gable',2),W('family bridge',[0,49,51,55],'step-front',1),W('bedroom',[11,56,29,75],'double-hill',0),W('guest',[30,56,51,75],'long-gable',2)],posts:[23,47],detail:'Tall north gables, long lateral winter recess and a transverse family gallery bridging the private wings.'}
];
export function getHearthsSession09Houses(){return specs.map(compileM2ArchitecturalSpec);}
export function getHearthsSession09DoorSuccessors(){return getHearthsSession09Houses().map(buildHearthsDoorSuccessor);}
