// HB1 S12 independent original snow residences; isolated candidate source.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
import {buildHearthsDoorSuccessor} from './session08-door-successors.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
const specs=[
{category:'house',biome:'snow',size:'large',index:10,title:'Snowlark Twin-Hearth Lodge',w:76,d:58,plan:'separate northern pavilions around a deep snow garden, transverse living hall, central hearth gallery and recessed rear private wing',roof:'steep',skin:'live:wood',roofAsset:'pack3:025',
exteriorNotches:[[25,0,47,16],[0,38,18,57],[59,42,75,57]],
segments:[[2,17,73,17],[24,18,24,36],[51,18,51,36],[2,37,73,37],[39,38,39,55]],
entry:[12,1,'arrival'],doors:[D(12,17,'arrival','living'),D(62,17,'kitchen','studio'),D(24,26,'living','hearth'),D(51,29,'hearth','studio'),D(33,37,'hearth','bedroom'),D(39,46,'bedroom','guest'),D(53,37,'studio','guest')],
rooms:[R('arrival',2,2,23,16),R('kitchen',49,2,73,16),R('living',2,18,23,36),R('hearth',25,18,50,36),R('studio',52,18,73,36),R('bedroom',20,38,38,55),R('guest',40,38,57,55)],
windows:[[5,1,'north'],[19,1,'north'],[1,8,'west'],[24,8,'east'],[49,1,'north'],[67,1,'north'],[48,8,'west'],[74,8,'east'],[30,17,'north'],[42,17,'north'],[1,25,'west'],[1,33,'west'],[74,25,'east'],[74,33,'east'],[8,37,'south'],[15,37,'south'],[19,45,'west'],[19,52,'west'],[58,47,'east'],[58,53,'east'],[25,56,'south'],[35,56,'south'],[45,56,'south'],[54,56,'south']],
fixtures:[F(8,7,'arrival','pack4:059'),F(18,11,'arrival','pack4:058'),F(58,9,'kitchen','pack4:057'),F(63,16,'kitchen','pack4:064'),F(12,25,'living','pack5:084','scholar-oak-stack'),F(18,32,'living','pack4:059'),F(33,24,'hearth','pack4:058'),F(43,31,'hearth','pack4:059'),F(62,27,'studio','pack5:084','starbound-scrollcase'),F(27,45,'bedroom','pack5:082','moonwatch-canopy'),F(34,51,'bedroom','pack4:059'),F(48,46,'guest','pack5:082','wanderer-quilt'),F(52,52,'guest','pack5:084','scholar-oak-stack')],
roofWings:[W('west pavilion',[0,0,24,17],'long-gable',2),W('east pavilion',[48,0,75,17],'double-hill',1),W('living',[0,18,24,37],'edge-rise',1),W('hearth gallery',[25,17,51,37],'step-front',2),W('studio',[52,18,75,41],'long-gable',0),W('west private',[19,38,39,57],'double-hill',2),W('east private',[40,38,58,57],'edge-rise',1)],posts:[6,65],detail:'Twin winter pavilions and central hearth gallery taper to a deeply recessed rear wing.'},
{category:'house',biome:'snow',size:'large',index:14,title:'Icefern Zigzag Lantern Residence',w:38,d:100,plan:'north arrival tower, transverse pantry bridge, long paired winter galleries, rear family crosshall and stepped private rooms',roof:'steep',skin:'live:wood',roofAsset:'pack3:025',
exteriorNotches:[[0,0,12,24],[25,35,37,63],[0,76,9,99]],
segments:[[13,25,35,25],[2,34,35,34],[15,35,15,63],[2,64,35,64],[2,75,35,75],[22,76,22,97]],
entry:[19,1,'arrival'],doors:[D(19,25,'arrival','pantry'),D(10,34,'pantry','library'),D(20,34,'pantry','gallery'),D(15,49,'library','gallery'),D(10,64,'library','family'),D(20,64,'gallery','family'),D(16,75,'family','bedroom'),D(29,75,'family','guest'),D(22,86,'bedroom','guest')],
rooms:[R('arrival',14,2,35,24),R('pantry',2,26,35,33),R('library',2,35,14,63),R('gallery',16,35,23,63),R('family',2,65,35,74),R('bedroom',11,76,21,97),R('guest',23,76,35,97)],
windows:[[17,1,'north'],[28,1,'north'],[13,9,'west'],[13,18,'west'],[36,10,'east'],[36,20,'east'],[4,25,'north'],[9,25,'north'],[1,29,'west'],[36,29,'east'],[1,42,'west'],[1,55,'west'],[24,42,'east'],[24,56,'east'],[29,64,'north'],[34,64,'north'],[1,69,'west'],[36,69,'east'],[4,75,'south'],[10,83,'west'],[10,93,'west'],[36,84,'east'],[36,94,'east'],[14,98,'south'],[19,98,'south'],[27,98,'south'],[33,98,'south']],
fixtures:[F(20,8,'arrival','pack4:059'),F(29,16,'arrival','pack4:058'),F(28,24,'arrival','pack4:064'),F(6,29,'pantry','pack4:057'),F(6,42,'library','pack5:084','scholar-oak-stack'),F(11,57,'library','pack4:059'),F(19,40,'gallery','pack5:084','starbound-scrollcase'),F(19,56,'gallery','pack4:058'),F(8,69,'family','pack4:059'),F(30,69,'family','pack4:057'),F(16,81,'bedroom','pack5:082','moonwatch-canopy'),F(17,93,'bedroom','pack5:084','scholar-oak-stack'),F(28,82,'guest','pack5:082','wanderer-quilt'),F(30,93,'guest','pack4:059')],
roofWings:[W('arrival tower',[13,0,37,25],'long-gable',2),W('pantry bridge',[0,25,37,34],'step-front',1),W('library',[0,35,15,64],'double-hill',2),W('gallery',[16,35,24,64],'edge-rise',0),W('family',[0,64,37,75],'long-gable',1),W('west private',[10,76,22,99],'double-hill',0),W('east private',[23,76,37,99],'long-gable',2)],posts:[16,30],detail:'Long alternating snowbreak recesses, narrow winter galleries, and a high north arrival roof.'}
];
export function getHearthsSession12Houses(){return specs.map(compileM2ArchitecturalSpec);}
export function getHearthsSession12DoorSuccessors(){return getHearthsSession12Houses().map(buildHearthsDoorSuccessor);}
