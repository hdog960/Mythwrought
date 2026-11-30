// HB1 S07: independently authored medium houses; isolated source only.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
const specs=[
{category:'house',biome:'mountain',size:'medium',index:17,title:'Ironfern Split-Terrace Residence',w:58,d:44,plan:'long central arrival gallery with opposing north and south side wings, sheltered stone court and secluded rear bedrooms',roof:'steep',skin:'pack1:006',roofAsset:'pack3:025',exteriorNotches:[[0,0,16,12],[45,0,57,21],[0,31,11,43]],
segments:[[29,2,29,13],[17,14,43,14],[20,15,20,29],[37,15,37,29],[2,30,55,30],[34,31,34,41]],
entry:[23,1,'arrival'],doors:[D(29,8,'arrival','pantry'),D(23,14,'arrival','gallery'),D(33,14,'pantry','gallery'),D(20,22,'study','gallery'),D(37,24,'gallery','workroom'),D(26,30,'gallery','bedroom'),D(43,30,'workroom','guest'),D(34,36,'bedroom','guest')],
rooms:[R('arrival',18,2,28,13),R('pantry',30,2,43,13),R('study',2,15,19,29),R('gallery',21,15,36,29),R('workroom',38,22,55,29),R('bedroom',13,31,33,41),R('guest',35,31,55,41)],
windows:[[21,1,'north'],[26,1,'north'],[33,1,'north'],[41,1,'north'],[17,6,'west'],[44,7,'east'],[1,19,'west'],[1,26,'west'],[50,22,'north'],[56,25,'east'],[5,30,'south'],[12,36,'west'],[22,42,'south'],[31,42,'south'],[42,42,'south'],[52,42,'south'],[56,36,'east']],
fixtures:[F(22,6,'arrival','pack4:059'),F(35,7,'pantry','pack4:057'),F(7,21,'study','pack5:084','scholar-oak-stack'),F(15,25,'study','pack4:059'),F(29,29,'gallery','pack4:064'),F(45,25,'workroom','pack4:058'),F(18,35,'bedroom','pack5:082','moonwatch-canopy'),F(28,38,'bedroom','pack5:084','starbound-scrollcase'),F(44,35,'guest','pack5:082','wanderer-quilt'),F(50,39,'guest','pack4:057')],
courtyard:[23,18,26,22],roofWings:[W('arrival',[17,0,29,14],'long-gable',2),W('pantry',[30,0,44,14],'edge-rise',0),W('study',[0,13,20,30],'double-hill',1),W('gallery',[21,15,37,30],'step-front',2),W('workroom',[38,22,57,30],'long-gable',1),W('west sleeping',[12,31,34,43],'double-hill',2),W('east sleeping',[35,31,57,43],'edge-rise',0)],posts:[20,39],detail:'High stone entrance ridge and asymmetric terraces around a sheltered open court.'},
{category:'house',biome:'snow',size:'medium',index:19,title:'Snowbriar Offset Hearth Lodge',w:36,d:65,plan:'front hearth wing, narrow offset service passage and elongated rear family wing with two private sleeping rooms',roof:'steep',skin:'live:wood',roofAsset:'pack3:025',exteriorNotches:[[0,0,8,18],[26,17,35,39],[0,47,12,64]],
segments:[[20,2,20,16],[9,17,25,17],[14,18,14,38],[2,39,25,39],[2,46,33,46],[24,47,24,62]],
entry:[15,1,'arrival'],doors:[D(20,8,'arrival','kitchen'),D(15,17,'arrival','hall'),D(23,17,'kitchen','hall'),D(14,27,'study','hall'),D(20,39,'hall','family'),D(18,46,'family','bedroom'),D(29,46,'family','guest'),D(24,54,'bedroom','guest')],
rooms:[R('arrival',10,2,19,16),R('kitchen',21,2,33,16),R('study',2,20,13,38),R('hall',15,18,24,38),R('family',2,40,33,45),R('bedroom',14,47,23,62),R('guest',25,47,33,62)],
windows:[[11,1,'north'],[18,1,'north'],[24,1,'north'],[31,1,'north'],[9,10,'west'],[34,10,'east'],[4,19,'north'],[1,25,'west'],[1,35,'west'],[25,26,'east'],[30,40,'north'],[1,43,'west'],[34,43,'east'],[6,46,'south'],[13,54,'west'],[34,56,'east'],[18,63,'south'],[30,63,'south']],
fixtures:[F(13,7,'arrival','pack4:059'),F(25,7,'kitchen','pack4:057'),F(27,15,'kitchen','pack4:064'),F(6,27,'study','pack5:084','scholar-oak-stack'),F(10,34,'study','pack4:059'),F(20,25,'hall','pack4:058'),F(17,43,'family','pack4:059'),F(17,51,'bedroom','pack5:082','wanderer-quilt'),F(21,58,'bedroom','pack5:084','starbound-scrollcase'),F(29,52,'guest','pack5:082','moonwatch-canopy')],
roofWings:[W('front hearth',[9,0,20,17],'long-gable',2),W('kitchen',[21,0,35,16],'double-hill',1),W('study',[0,19,14,39],'edge-rise',1),W('hall',[15,18,25,39],'long-gable',2),W('family crosswing',[0,40,35,46],'step-front',0),W('private west',[13,47,24,64],'double-hill',2),W('private east',[25,47,35,64],'long-gable',1)],posts:[12,30],detail:'Long winter shelter with a deep side recess and sheltered transverse family wing.'}
];
export function getHearthsSession07Houses(){return specs.map(compileM2ArchitecturalSpec);}
