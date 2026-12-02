// Builder5 S08 independently coordinate-authored housing; #507 reservation7328727614.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
export const SPECS=Object.freeze([
{category:'house',biome:'desert',size:'small',index:14,title:'Dunewillow Twin-Shade Artisan House',w:35,d:28,
plan:'north offset arrival and weaving studio linked to broad crosswise clay workshop with rear private quarters and southern sandbreak',roof:'terrace',skin:'pack5:080',roofAsset:'pack3:024',
exteriorNotches:[[0,0,8,8],[25,18,34,27]],segments:[[22,2,22,10],[2,11,33,11],[14,12,14,16],[2,17,33,17],[12,18,12,26]],entry:[16,1,'arrival'],
doors:[D(22,6,'arrival','weaving'),D(16,11,'arrival','commons'),D(28,11,'weaving','commons'),D(14,14,'clay-shop','commons'),D(8,17,'clay-shop','bedroom'),D(20,17,'commons','pantry'),D(12,22,'bedroom','pantry')],
rooms:[R('arrival',10,2,21,10),R('weaving',23,2,32,10),R('clay-shop',2,12,13,16),R('commons',15,12,32,16),R('bedroom',2,18,11,25),R('pantry',13,18,23,25)],
windows:[[11,1,'north'],[30,1,'north'],[9,4,'west'],[1,14,'west'],[33,13,'east'],[24,23,'east'],[5,26,'south'],[20,26,'south']],
fixtures:[F(17,4,'arrival','pack4:059'),F(26,5,'weaving','pack5:084'),F(5,14,'clay-shop','pack4:057'),F(23,16,'commons','pack4:064'),F(6,20,'bedroom','pack5:082','wanderer-quilt'),F(17,23,'pantry','pack4:057')],
courtyard:[18,13,20,14],roofWings:[W('arrival-sand-shade',[9,0,22,11],'step-front',0),W('loom-terrace',[23,0,34,11],'edge-rise',1),W('clay-bay',[0,9,14,17],'double-hill',0),W('common-high-shade',[15,12,34,17],'long-gable',2),W('west-sleeping',[0,18,12,27],'edge-rise',1),W('rear-pantry',[13,18,24,27],'step-front',0)],
posts:[13,30],detail:'Opposed physical shade recesses, small roof-open commons court and separately pitched clay and sleeping volumes; source only.'},
{category:'house',biome:'temperate',size:'medium',index:14,title:'Alderbrook Three-Glade Survey Residence',w:43,d:36,
plan:'staggered three-void house with north reception and map bay, crosswing workshops, broad south garden commons and independent paired private rooms',roof:'hip',skin:'pack2:013',roofAsset:'pack3:023',
exteriorNotches:[[0,20,11,35],[32,0,42,9],[32,27,42,35]],segments:[[13,2,13,18],[2,10,31,10],[14,19,41,19],[27,11,27,18],[12,26,31,26],[21,27,21,34]],entry:[21,1,'arrival'],
doors:[D(13,5,'map-room','arrival'),D(7,10,'map-room','west-workshop'),D(21,10,'arrival','central-workshop'),D(13,15,'west-workshop','central-workshop'),D(27,15,'central-workshop','east-kitchen'),D(20,19,'central-workshop','garden-commons'),D(34,19,'east-kitchen','garden-commons'),D(17,26,'garden-commons','bedroom'),D(25,26,'garden-commons','study'),D(21,30,'bedroom','study')],
rooms:[R('map-room',2,2,12,9),R('arrival',14,2,30,9),R('west-workshop',2,11,12,18),R('central-workshop',14,11,26,18),R('east-kitchen',28,11,40,18),R('garden-commons',13,20,40,25),R('bedroom',13,27,20,33),R('study',22,27,30,33)],
windows:[[4,1,'north'],[28,1,'north'],[31,5,'east'],[1,7,'west'],[1,15,'west'],[41,14,'east'],[12,23,'west'],[41,23,'east'],[12,30,'west'],[31,30,'east'],[17,34,'south'],[26,34,'south']],
fixtures:[F(5,5,'map-room','pack5:084'),F(22,5,'arrival','pack4:059'),F(6,14,'west-workshop','pack4:057'),F(23,18,'central-workshop','pack4:064'),F(35,14,'east-kitchen','pack4:057'),F(29,23,'garden-commons','pack4:059'),F(15,29,'bedroom','pack5:082','wanderer-quilt'),F(26,31,'study','pack5:084')],
courtyard:[33,21,36,24],roofWings:[W('map-hip',[0,0,13,10],'double-hill',1),W('arrival-crest',[14,0,31,10],'long-gable',2),W('west-craft',[0,11,13,19],'edge-rise',0),W('central-work',[14,11,27,19],'step-front',1),W('east-kitchen',[28,10,42,19],'double-hill',2),W('garden-commons',[12,20,42,26],'edge-rise',0),W('bedroom',[12,27,21,35],'long-gable',1),W('study',[22,27,31,35],'double-hill',2)],
posts:[6,25],detail:'Three genuinely absent glades, isolated roof-open garden commons, three workshop wings and eight connected named rooms; no runtime.'}
]);
export function getBuilder5Session08NewHouses(){return SPECS.map(compileM2ArchitecturalSpec);}
