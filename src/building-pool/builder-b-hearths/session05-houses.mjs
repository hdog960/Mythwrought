// HB1 S05: independent mountain large and enchanted small homes, source-only.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
const specs=[
{category:'house',biome:'mountain',size:'large',index:20,title:'Granitewillow Three-Ridge Manor',w:70,d:58,plan:'broad central entry ridge, separate kitchen, transverse gallery with open rock garden, east dining and craft bays, deep private sleeping ridge',roof:'steep',skin:'pack1:006',roofAsset:'pack3:025',exteriorNotches:[[0,0,15,11],[54,0,69,15],[0,39,17,57]],
segments:[[35,2,35,15],[2,16,67,16],[34,17,34,37],[50,17,50,37],[2,38,67,38],[43,39,43,55]],
entry:[24,1,'arrival'],doors:[D(35,7,'arrival','kitchen'),D(24,16,'arrival','gallery'),D(43,16,'kitchen','dining'),D(34,25,'gallery','dining'),D(50,25,'dining','craft'),D(26,38,'gallery','bedroom'),D(56,38,'craft','guest'),D(43,47,'bedroom','guest')],
rooms:[R('arrival',17,2,34,15),R('kitchen',36,2,52,15),R('gallery',2,17,33,37),R('dining',35,17,49,37),R('craft',51,17,67,37),R('bedroom',19,39,42,55),R('guest',44,39,67,55)],
windows:[[19,1,'north'],[31,1,'north'],[40,1,'north'],[50,1,'north'],[16,5,'west'],[53,5,'east'],[5,12,'north'],[60,16,'north'],[1,22,'west'],[1,33,'west'],[68,24,'east'],[68,34,'east'],[7,38,'south'],[18,45,'west'],[25,56,'south'],[37,56,'south'],[52,56,'south'],[64,56,'south'],[68,47,'east']],
fixtures:[F(20,8,'arrival','pack4:059'),F(40,8,'kitchen','pack4:057'),F(46,15,'kitchen','pack4:064'),F(19,22,'gallery','pack4:059'),F(25,31,'gallery','pack5:084','scholar-oak-stack'),F(43,29,'dining','pack4:058'),F(53,31,'craft','pack4:057'),F(26,44,'bedroom','pack5:082','moonwatch-canopy'),F(36,50,'bedroom','pack5:084','starbound-scrollcase'),F(52,44,'guest','pack5:082','wanderer-quilt'),F(61,51,'guest','pack4:059')],
courtyard:[5,23,11,29],roofWings:[W('arrival stone ridge',[16,0,35,16],'long-gable',2),W('kitchen saddle',[36,0,53,16],'edge-rise',1),W('western gallery',[0,12,34,38],'double-hill',1),W('dining cross ridge',[35,17,50,38],'step-front',2),W('east craft ridge',[51,16,69,38],'long-gable',0),W('private west',[18,39,43,57],'double-hill',2),W('private east',[44,39,69,57],'edge-rise',1)],posts:[20,47],detail:'Three dominant ridge masses, true notches and a rock-garden void with stone source walls.'},
{category:'house',biome:'enchanted-forest',size:'small',index:15,title:'Thimbleglow Split-Lantern Cottage',w:38,d:42,plan:'two separate front lantern bays, offset connected living rooms and a narrow private root wing',roof:'butterfly',skin:'pack2:013',roofAsset:'pack3:023',exteriorNotches:[[13,0,24,9],[0,26,11,41],[29,15,37,25]],
segments:[[2,10,12,10],[25,10,35,10],[19,11,19,24],[2,25,28,25],[20,26,20,39]],
entry:[7,1,'arrival'],doors:[D(7,10,'arrival','living'),D(26,10,'kitchen','studio'),D(19,17,'living','studio'),D(15,25,'living','bedroom'),D(25,25,'studio','guest'),D(20,34,'bedroom','guest')],
rooms:[R('arrival',2,2,11,9),R('kitchen',26,2,35,9),R('living',2,11,18,24),R('studio',20,11,27,24),R('bedroom',13,26,19,39),R('guest',21,26,35,39)],
windows:[[4,1,'north'],[10,1,'north'],[12,5,'east'],[1,5,'west'],[25,5,'west'],[28,1,'north'],[34,1,'north'],[36,5,'east'],[18,10,'north'],[1,18,'west'],[28,19,'east'],[5,25,'south'],[32,26,'north'],[12,33,'west'],[36,33,'east'],[16,40,'south'],[30,40,'south']],
fixtures:[F(5,5,'arrival','pack4:059'),F(33,5,'kitchen','pack4:057'),F(33,9,'kitchen','pack4:064'),F(9,15,'living','pack4:059'),F(15,19,'living','pack5:084','starbound-scrollcase'),F(23,19,'studio','pack4:058'),F(15,30,'bedroom','pack5:082','wanderer-quilt'),F(26,31,'guest','pack5:082','moonwatch-canopy'),F(32,36,'guest','pack5:084','scholar-oak-stack')],
roofWings:[W('west lantern',[0,0,12,10],'double-hill',1),W('east lantern',[25,0,37,10],'long-gable',2),W('living canopy',[0,11,19,25],'step-front',0),W('studio canopy',[20,11,37,25],'edge-rise',1),W('root bedroom',[12,26,20,41],'long-gable',2),W('guest wing',[21,26,37,41],'double-hill',0)],posts:[5,31],detail:'Separated front lantern bays, a long side recess and deeply offset rear sleeping wing.'}
];
export function getHearthsSession05Houses(){return specs.map(compileM2ArchitecturalSpec);}
