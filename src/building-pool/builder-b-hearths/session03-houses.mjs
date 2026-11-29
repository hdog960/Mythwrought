// HB1 Session03: independently authored residential coordinates; provisional only.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
const specs=[
{category:'house',biome:'desert',size:'small',index:13,title:'Copperdate Twin-Pavilion Courthouse',w:52,d:28,plan:'two front pavilions connected by a transverse family gallery, with shaded rear sleeping and linen chambers',roof:'terrace',skin:'pack5:080',roofAsset:'pack3:024',exteriorNotches:[[20,0,34,8],[0,20,13,27],[42,19,51,27]],
segments:[[2,9,19,9],[35,9,49,9],[25,10,25,18],[14,19,41,19],[27,20,27,25]],
entry:[12,1,'arrival'],doors:[D(12,9,'arrival','gallery'),D(43,9,'east-kitchen','dining'),D(25,14,'gallery','dining'),D(20,19,'gallery','bedroom'),D(35,19,'dining','guest'),D(27,23,'bedroom','guest')],
rooms:[R('arrival',2,2,18,8),R('east-kitchen',36,2,49,8),R('gallery',2,10,24,18),R('dining',26,10,49,18),R('bedroom',15,20,26,25),R('guest',28,20,40,25)],
windows:[[4,1,'north'],[17,1,'north'],[1,5,'west'],[19,5,'east'],[35,5,'west'],[41,1,'north'],[48,1,'north'],[50,5,'east'],[1,14,'west'],[28,9,'north'],[50,13,'east'],[6,19,'south'],[46,18,'south'],[14,23,'west'],[41,23,'east'],[20,26,'south'],[34,26,'south']],
fixtures:[F(7,5,'arrival','pack4:059'),F(40,5,'east-kitchen','pack4:057'),F(46,8,'east-kitchen','pack4:064'),F(11,13,'gallery','pack4:059'),F(20,15,'gallery','pack5:084'),F(34,14,'dining','pack4:058'),F(44,14,'dining','pack4:059'),F(18,22,'bedroom','pack5:082','wanderer-quilt'),F(31,22,'guest','pack5:082','wanderer-quilt'),F(38,24,'guest','pack4:057')],
courtyard:[5,12,8,15],roofWings:[W('west entry pavilion',[0,0,19,9],'edge-rise',1),W('east cooking pavilion',[35,0,51,9],'step-front',2),W('family gallery',[0,10,25,19],'long-gable',1),W('dining gallery',[26,10,51,18],'double-hill',0),W('sleeping west',[14,20,27,27],'step-front',1),W('sleeping east',[28,19,41,27],'edge-rise',0)],posts:[6,43],detail:'Two separately massed entry pavilions, deep transverse family gallery and recessed rear sleeping block.'},
{category:'house',biome:'snow',size:'small',index:12,title:'Juniperwake Long Lantern House',w:27,d:52,plan:'narrow front arrival and kitchen, sequential covered lantern hall and family room, broad rear crossing with two private bedrooms',roof:'steep',skin:'live:wood',roofAsset:'pack3:025',exteriorNotches:[[0,0,6,14],[19,17,26,29],[0,38,9,51]],
segments:[[16,2,16,14],[7,15,25,15],[2,23,18,23],[2,30,25,30],[2,37,25,37],[17,38,17,49]],
entry:[12,1,'vestibule'],doors:[D(16,7,'vestibule','kitchen'),D(12,15,'vestibule','lantern-hall'),D(17,15,'kitchen','lantern-hall'),D(10,23,'lantern-hall','family'),D(12,30,'family','crossing'),D(13,37,'crossing','bedroom'),D(21,37,'crossing','guest'),D(17,44,'bedroom','guest')],
rooms:[R('vestibule',8,2,15,14),R('kitchen',17,2,24,14),R('lantern-hall',2,16,24,22),R('family',2,24,17,29),R('crossing',2,31,24,36),R('bedroom',11,38,16,49),R('guest',18,38,24,49)],
windows:[[10,1,'north'],[23,1,'north'],[7,8,'west'],[25,7,'east'],[3,15,'north'],[1,19,'west'],[18,20,'east'],[1,26,'west'],[18,27,'east'],[22,30,'north'],[1,34,'west'],[25,34,'east'],[5,37,'south'],[10,42,'west'],[25,44,'east'],[13,50,'south'],[22,50,'south']],
fixtures:[F(10,5,'vestibule','pack4:059'),F(21,6,'kitchen','pack4:057'),F(21,14,'kitchen','pack4:064'),F(6,19,'lantern-hall','pack4:059'),F(14,19,'lantern-hall','pack5:084'),F(6,29,'family','pack4:064'),F(15,26,'family','pack4:058'),F(5,33,'crossing','pack4:057'),F(12,43,'bedroom','pack5:082','wanderer-quilt'),F(21,42,'guest','pack5:082','wanderer-quilt'),F(23,47,'guest','pack5:084')],
roofWings:[W('entry ridge',[7,0,26,15],'long-gable',2),W('lantern shelter',[0,16,18,23],'double-hill',1),W('family ridge',[0,24,18,30],'long-gable',2),W('rear crossing',[0,31,26,37],'edge-rise',1),W('private west',[10,38,17,51],'step-front',2),W('private east',[18,38,26,51],'long-gable',1)],posts:[9,22],detail:'Long alternating sheltered wings with a protected transverse rear crossing and differentiated private rooms.'}
];
export function getHearthsSession03Houses(){return specs.map(compileM2ArchitecturalSpec);}
