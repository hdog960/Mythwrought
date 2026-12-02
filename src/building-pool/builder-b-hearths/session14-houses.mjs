// HB1 S14: independent literal architecture, no shared placement registration.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
import {buildHearthsDoorSuccessor} from './session08-door-successors.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
const specs=[
{category:'house',biome:'mountain',size:'medium',index:1,title:'Granitebell Stepped-Ravine Residence',w:30,d:76,plan:'narrow northern arrival tower and study, transverse service hall, twin ravine galleries, southern family hall and separate private rooms',roof:'steep',skin:'live:wood',roofAsset:'pack3:025',
exteriorNotches:[[0,0,12,20],[19,32,29,53],[0,62,7,75]],
segments:[[21,2,21,20],[2,21,27,21],[2,31,27,31],[9,32,9,52],[2,54,27,54],[2,61,27,61],[17,62,17,73]],
entry:[17,1,'arrival'],doors:[D(21,9,'arrival','study'),D(17,21,'arrival','service'),D(24,21,'study','service'),D(6,31,'service','west-gallery'),D(9,42,'west-gallery','east-gallery'),D(6,54,'west-gallery','family'),D(14,54,'east-gallery','family'),D(12,61,'family','bedroom'),D(22,61,'family','guest'),D(17,68,'bedroom','guest')],
rooms:[R('arrival',14,2,20,20),R('study',22,2,27,20),R('service',2,22,27,30),R('west-gallery',2,32,8,53),R('east-gallery',10,32,17,53),R('family',2,55,27,60),R('bedroom',9,62,16,73),R('guest',18,62,27,73)],
windows:[[19,1,'north'],[24,1,'north'],[13,7,'west'],[13,15,'west'],[28,8,'east'],[28,17,'east'],[6,21,'north'],[1,26,'west'],[28,26,'east'],[1,37,'west'],[1,47,'west'],[18,38,'east'],[18,48,'east'],[24,54,'north'],[1,57,'west'],[28,57,'east'],[8,65,'west'],[8,71,'west'],[28,66,'east'],[28,71,'east'],[12,74,'south'],[23,74,'south']],
fixtures:[F(16,6,'arrival','pack4:059'),F(24,14,'study','pack5:084','scholar-oak-stack'),F(11,25,'service','pack4:057'),F(19,30,'service','pack4:064'),F(4,37,'west-gallery','pack4:058'),F(14,46,'east-gallery','pack5:084','starbound-scrollcase'),F(21,57,'family','pack4:059'),F(11,64,'bedroom','pack5:082','moonwatch-canopy'),F(14,71,'bedroom','pack4:059'),F(23,64,'guest','pack5:082','wanderer-quilt'),F(25,71,'guest','pack5:084','scholar-oak-stack')],
roofWings:[W('arrival tower',[13,0,21,21],'long-gable',2),W('study',[22,0,29,21],'edge-rise',1),W('service terrace',[0,22,29,31],'step-front',1),W('west gallery',[0,32,9,54],'double-hill',1),W('east gallery',[10,32,18,54],'long-gable',2),W('family',[0,55,29,61],'edge-rise',0),W('rear shelter',[8,62,29,75],'long-gable',2)],posts:[15,26],detail:'Tall ravine gallery with offset side cutouts and separate southern sleeping chambers.'},
{category:'house',biome:'temperate',size:'medium',index:1,title:'Hedgerill Long Orchard Residence',w:84,d:36,plan:'wide staggered orchard frontage, northern arrival and study, long west gathering gallery, central dining hall and three recessed private chambers',roof:'hip',skin:'live:wood',roofAsset:'pack3:023',
exteriorNotches:[[0,0,31,8],[0,22,19,35],[65,12,83,28]],
segments:[[56,2,56,10],[32,11,81,11],[32,12,32,21],[20,22,63,22],[41,23,41,33],[64,29,64,33]],
entry:[43,1,'arrival'],doors:[D(56,6,'arrival','study'),D(43,11,'arrival','dining'),D(60,11,'study','dining'),D(32,16,'gallery','dining'),D(26,22,'gallery','bedroom'),D(50,22,'dining','guest'),D(41,28,'bedroom','guest'),D(64,31,'guest','orchard')],
rooms:[R('arrival',33,2,55,10),R('study',57,2,81,10),R('gallery',2,10,31,21),R('dining',33,12,63,21),R('bedroom',21,23,40,33),R('guest',42,23,63,33),R('orchard',65,30,81,33)],
windows:[[37,1,'north'],[48,1,'north'],[53,1,'north'],[62,1,'north'],[76,1,'north'],[32,5,'west'],[82,6,'east'],[12,9,'north'],[22,9,'north'],[1,15,'west'],[8,21,'south'],[15,21,'south'],[70,11,'south'],[78,11,'south'],[64,15,'east'],[64,20,'east'],[20,27,'west'],[20,31,'west'],[64,25,'east'],[70,29,'north'],[77,29,'north'],[82,32,'east'],[28,34,'south'],[37,34,'south'],[48,34,'south'],[58,34,'south'],[72,34,'south'],[78,34,'south']],
fixtures:[F(40,6,'arrival','pack4:059'),F(68,7,'study','pack5:084','scholar-oak-stack'),F(74,10,'study','pack4:064'),F(10,14,'gallery','pack4:058'),F(22,17,'gallery','pack5:084','starbound-scrollcase'),F(45,16,'dining','pack4:058'),F(56,18,'dining','pack4:059'),F(29,26,'bedroom','pack5:082','wanderer-quilt'),F(35,31,'bedroom','pack4:059'),F(50,26,'guest','pack5:082','moonwatch-canopy'),F(58,31,'guest','pack5:084','scholar-oak-stack'),F(72,31,'orchard','pack4:059')],
roofWings:[W('arrival ridge',[32,0,56,11],'long-gable',2),W('study pavilion',[57,0,83,11],'double-hill',1),W('orchard gallery',[0,9,31,21],'step-front',0),W('dining',[33,12,64,22],'edge-rise',1),W('west private',[20,23,41,35],'long-gable',2),W('east private',[42,23,64,35],'double-hill',1),W('orchard room',[65,29,83,35],'edge-rise',0)],posts:[35,79],detail:'Long orchard frontage and stepped rear wings with independent asymmetric massing.'}
];
export function getHearthsSession14Houses(){return specs.map(compileM2ArchitecturalSpec);}
export function getHearthsSession14DoorSuccessors(){return getHearthsSession14Houses().map(buildHearthsDoorSuccessor);}
