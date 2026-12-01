// Builder5 S09 independent 1A programs, reservation7329452737.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
export const SPECS=Object.freeze([
{category:'house',biome:'temperate',size:'small',index:11,title:'Reedstone Forked Orchard House',w:38,d:31,
plan:'T-shaped north orchard reception, rear lateral craft and kitchen wings, sleeping and seed rooms with a sheltered southwest fork',
roof:'hip',skin:'pack1:002',roofAsset:'pack3:023',
exteriorNotches:[[0,0,9,10],[27,0,37,10],[0,22,7,30]],
segments:[[19,2,19,11],[2,12,36,12],[13,13,13,20],[25,13,25,20],[8,21,36,21],[19,22,19,28]],
entry:[16,1,'reception'],
doors:[D(19,6,'reception','orchard-room'),D(16,12,'reception','commons'),D(23,12,'orchard-room','commons'),D(13,16,'craft-room','commons'),D(25,16,'commons','kitchen'),D(16,21,'commons','bedroom'),D(23,21,'commons','seed-room'),D(19,25,'bedroom','seed-room')],
rooms:[R('reception',11,2,18,11),R('orchard-room',20,2,25,11),R('craft-room',2,13,12,20),R('commons',14,13,24,20),R('kitchen',26,13,35,20),R('bedroom',9,22,18,28),R('seed-room',20,22,35,28)],
windows:[[12,1,'north'],[24,1,'north'],[10,6,'west'],[26,7,'east'],[1,16,'west'],[36,16,'east'],[8,25,'west'],[36,25,'east'],[13,29,'south'],[24,29,'south']],
fixtures:[F(13,4,'reception','pack4:059'),F(23,8,'orchard-room','pack5:084'),F(6,16,'craft-room','pack4:057'),F(21,20,'commons','pack4:064'),F(30,16,'kitchen','pack4:057'),F(12,24,'bedroom','pack5:082','wanderer-quilt'),F(24,26,'seed-room','pack5:084')],
roofWings:[W('north-reception',[10,0,19,12],'long-gable',2),W('orchard-hip',[20,0,26,12],'double-hill',1),W('west-craft',[0,11,13,21],'edge-rise',0),W('central-commons',[14,13,25,21],'step-front',2),W('east-kitchen',[26,11,37,21],'double-hill',0),W('south-rest',[8,22,19,30],'long-gable',1),W('seed-store',[20,22,37,30],'edge-rise',0)],
posts:[12,24],detail:'Three real absent corners create narrow north stem and broad orchard crosswing; seven functional rooms.'},
{category:'house',biome:'enchanted-forest',size:'small',index:16,title:'Moonfern Crescent Lantern House',w:37,d:35,
plan:'offset northern reading and arrival rooms, three central chambers and a long rear lantern hall with open lightwell, ending in paired private alcoves',
roof:'steep',skin:'pack2:013',roofAsset:'pack3:025',
exteriorNotches:[[0,0,10,10],[0,24,8,34],[27,24,36,34]],
segments:[[20,2,20,10],[2,11,35,11],[12,12,12,21],[24,12,24,21],[9,22,26,22],[17,23,17,32]],
entry:[16,1,'arrival'],
doors:[D(20,5,'arrival','reading'),D(16,11,'arrival','lantern-hall'),D(26,11,'reading','kitchen'),D(12,16,'craft','lantern-hall'),D(24,16,'lantern-hall','kitchen'),D(14,22,'lantern-hall','bedroom'),D(22,22,'lantern-hall','herbal-room'),D(17,27,'bedroom','herbal-room')],
rooms:[R('arrival',12,2,19,10),R('reading',21,2,34,10),R('craft',2,12,11,21),R('lantern-hall',13,12,23,21),R('kitchen',25,12,34,21),R('bedroom',10,23,16,32),R('herbal-room',18,23,25,32)],
windows:[[13,1,'north'],[26,1,'north'],[11,5,'west'],[35,4,'east'],[1,15,'west'],[35,16,'east'],[9,27,'west'],[26,28,'east'],[13,33,'south'],[22,33,'south']],
fixtures:[F(15,5,'arrival','pack4:059'),F(25,6,'reading','pack5:084'),F(6,16,'craft','pack4:057'),F(27,15,'kitchen','pack4:057'),F(20,21,'lantern-hall','pack4:064'),F(13,25,'bedroom','pack5:082','wanderer-quilt'),F(22,29,'herbal-room','pack5:084')],
courtyard:[17,14,19,16],
roofWings:[W('arrival-lantern',[11,0,20,11],'double-hill',1),W('north-reading',[21,0,36,11],'long-gable',2),W('west-craft',[0,11,12,22],'step-front',0),W('central-lightwell',[13,12,24,22],'edge-rise',1),W('east-kitchen',[25,12,36,22],'long-gable',2),W('rear-sleeping',[9,23,17,34],'double-hill',0),W('herbal-alcove',[18,23,26,34],'step-front',1)],
posts:[13,27],detail:'Asymmetrical three recesses with roof-open lightwell, broad lantern hall and paired rear alcoves.'}
]);
export function getBuilder5Session09NewHouses(){return SPECS.map(compileM2ArchitecturalSpec);}
