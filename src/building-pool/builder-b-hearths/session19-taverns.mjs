// HB2 S19 original large tavern; literal room and roof coordinates, no settlement.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
import {buildHearthsDoorSuccessor} from './session08-door-successors.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset)=>({x,z,room,asset});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
const spec={category:'tavern',biome:'enchanted-forest',size:'large',index:1,title:'Starwillow Twin-Court Great Tavern',w:76,d:39,plan:'wide split lantern frontage, transverse great taproom, western kitchen and stage, eastern private dining, and rear booths surrounding a garden inlet',roof:'courtyard',skin:'live:wood',roofAsset:'pack3:024',
exteriorNotches:[[0,0,18,12],[60,0,75,8],[31,25,45,38]],
segments:[[40,2,40,15],[1,16,74,16],[21,17,21,23],[55,17,55,23],[1,24,74,24],[15,25,15,37],[62,25,62,37]],
entry:[30,1,'arrival'],doors:[D(40,7,'arrival','service'),D(30,16,'arrival','taproom'),D(49,16,'service','taproom'),D(21,20,'kitchen','taproom'),D(55,20,'taproom','dining'),D(8,24,'kitchen','stage'),D(26,24,'taproom','west-booths'),D(49,24,'taproom','east-booths'),D(67,24,'dining','quiet'),D(15,31,'stage','west-booths'),D(62,31,'east-booths','quiet')],
rooms:[R('arrival',20,2,39,15),R('service',41,2,58,15),R('kitchen',2,17,20,23),R('taproom',22,17,54,23),R('dining',56,17,73,23),R('stage',2,25,14,36),R('west-booths',16,25,29,36),R('east-booths',47,25,61,36),R('quiet',63,25,73,36)],
windows:[[23,1,'north'],[34,1,'north'],[45,1,'north'],[53,1,'north'],[19,6,'west'],[59,4,'east'],[6,13,'north'],[14,13,'north'],[65,9,'north'],[70,9,'north'],[1,19,'west'],[74,19,'east'],[1,28,'west'],[1,34,'west'],[30,29,'east'],[30,34,'east'],[46,29,'west'],[46,34,'west'],[74,28,'east'],[74,34,'east'],[7,37,'south'],[20,37,'south'],[26,37,'south'],[51,37,'south'],[57,37,'south'],[68,37,'south']],
fixtures:[F(26,7,'arrival','pack4:059'),F(35,10,'arrival','pack4:058'),F(47,7,'service','pack4:057'),F(51,15,'service','pack4:064'),F(7,19,'kitchen','pack4:057'),F(12,22,'kitchen','pack4:059'),F(29,19,'taproom','pack4:058'),F(38,19,'taproom','pack4:058'),F(45,23,'taproom','pack4:064'),F(50,21,'taproom','pack4:059'),F(60,19,'dining','pack4:058'),F(70,21,'dining','pack4:059'),F(7,29,'stage','pack4:058'),F(11,34,'stage','pack4:059'),F(21,29,'west-booths','pack4:058'),F(26,34,'west-booths','pack4:059'),F(51,29,'east-booths','pack4:058'),F(57,34,'east-booths','pack4:059'),F(67,29,'quiet','pack4:058'),F(70,34,'quiet','pack4:059')],
roofWings:[W('arrival',[19,0,40,16],'double-hill',2),W('service',[41,0,59,16],'edge-rise',1),W('great hall',[0,17,75,24],'long-gable',1),W('west booths',[0,25,30,38],'step-front',0),W('east booths',[46,25,75,38],'double-hill',2)],posts:[22,56],detail:'Great cross-hall frames a deep rear garden between independently roofed guest wings.'};
export function getHearthsSession19Taverns(){return [compileM2ArchitecturalSpec(spec)];}
export function getHearthsSession19DoorSuccessors(){return getHearthsSession19Taverns().map(buildHearthsDoorSuccessor);}
