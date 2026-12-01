// Builder B Session02: two original standalone domestic plans; no runtime mount.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
const specs=[
{category:'house',biome:'desert',size:'small',index:17,title:'Dateveil Sunken Garden House',w:44,d:32,plan:'offset arrival and shaded kitchen beside a broad garden living room and two rear sleeping chambers',roof:'terrace',skin:'pack5:080',roofAsset:'pack3:024',exteriorNotches:[[0,0,10,10],[32,20,43,31]],
segments:[[24,2,24,18],[12,11,23,11],[25,10,41,10],[2,19,41,19],[15,20,15,29]],
entry:[17,1,'arrival'],doors:[D(17,11,'arrival','living'),D(24,6,'arrival','kitchen'),D(33,10,'kitchen','store'),D(24,15,'living','store'),D(8,19,'living','bedroom'),D(20,19,'living','guest'),D(15,25,'bedroom','guest')],
rooms:[R('arrival',12,2,23,10),R('kitchen',25,2,41,9),R('living',2,12,23,18),R('store',25,11,41,18),R('bedroom',2,20,14,29),R('guest',16,20,30,29)],
windows:[[13,1,'north'],[20,1,'north'],[30,1,'north'],[39,1,'north'],[11,5,'west'],[42,6,'east'],[5,11,'north'],[1,15,'west'],[42,15,'east'],[37,19,'south'],[1,25,'west'],[31,26,'east'],[7,30,'south'],[25,30,'south']],
fixtures:[F(20,5,'arrival','pack4:059'),F(29,5,'kitchen','pack4:057'),F(35,6,'kitchen','pack4:064'),F(11,15,'living','pack4:059'),F(18,15,'living','pack4:058'),F(30,14,'store','pack4:057'),F(5,23,'bedroom','pack5:082','wanderer-quilt'),F(22,23,'guest','pack5:082','wanderer-quilt'),F(27,27,'guest','pack5:084')],
courtyard:[5,14,8,15],roofWings:[W('arrival shade',[11,0,24,11],'step-front',1),W('kitchen terrace',[25,0,43,10],'edge-rise',0),W('garden arcade',[0,11,24,19],'double-hill',1),W('store canopy',[25,11,43,19],'long-gable',0),W('west sleeping terrace',[0,20,15,31],'edge-rise',2),W('east sleeping terrace',[16,20,31,31],'step-front',0)],posts:[15,37],detail:'Sandstone-toned stepped terraces, genuine diagonal opposing exterior recesses and a roof-open garden.'},
{category:'house',biome:'snow',size:'small',index:16,title:'Hollybraid Three-Peak Hearthhouse',w:36,d:36,plan:'central insulated hearth hall flanked by split service wings and separate rear sleeping arms',roof:'steep',skin:'live:wood',roofAsset:'pack3:025',exteriorNotches:[[0,0,7,8],[27,0,35,8],[13,26,21,35]],
segments:[[8,9,26,9],[12,10,12,33],[22,10,22,33],[2,18,11,18],[23,18,33,18],[2,25,12,25],[22,25,33,25]],
entry:[17,1,'vestibule'],doors:[D(17,9,'vestibule','hearth'),D(12,13,'hearth','kitchen'),D(12,21,'hearth','pantry'),D(22,13,'hearth','sitting'),D(22,21,'hearth','study'),D(7,18,'kitchen','pantry'),D(28,18,'sitting','study'),D(7,25,'pantry','bedroom'),D(28,25,'study','guest')],
rooms:[R('vestibule',9,2,25,8),R('hearth',13,10,21,24),R('kitchen',2,10,11,17),R('pantry',2,19,11,24),R('sitting',23,10,33,17),R('study',23,19,33,24),R('bedroom',2,26,11,33),R('guest',23,26,33,33)],
windows:[[10,1,'north'],[25,1,'north'],[8,5,'west'],[26,5,'east'],[1,12,'west'],[1,22,'west'],[34,12,'east'],[34,22,'east'],[1,29,'west'],[12,30,'east'],[22,30,'west'],[34,29,'east'],[6,34,'south'],[29,34,'south'],[4,9,'north'],[31,9,'north']],
fixtures:[F(14,5,'vestibule','pack4:059'),F(16,14,'hearth','pack4:064'),F(18,20,'hearth','pack4:059'),F(5,13,'kitchen','pack4:057'),F(5,21,'pantry','pack4:057'),F(28,14,'sitting','pack4:058'),F(28,21,'study','pack5:084'),F(5,29,'bedroom','pack5:082','wanderer-quilt'),F(27,29,'guest','pack5:082','wanderer-quilt')],
roofWings:[W('raised vestibule',[8,0,26,9],'double-hill',2),W('central hearth ridge',[13,10,21,25],'long-gable',2),W('west service wing',[0,9,12,25],'edge-rise',1),W('east sitting wing',[22,9,35,25],'step-front',1),W('west sleeping arm',[0,26,12,35],'long-gable',2),W('east sleeping arm',[22,26,35,35],'double-hill',1)],posts:[12,23],detail:'Sheltered entry projection, two protected sleeping arms and independent steep supported roof masses; no open winter courtyard.'}
];
export function getHearthsSession02Houses(){return specs.map(compileM2ArchitecturalSpec);}
