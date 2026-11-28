// Master Builder session 4 original provisional houses, no runtime registration.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,4,z1+1]});
const D=(x,z,from,to)=>({at:[x,1,z],from,to});
const F=(x,z,room,asset,variant)=>({x,z,room,asset,...(variant?{variant}:{})});
const W=(name,rect,style,raise)=>({name,rect,style,raise});
const specs=[{category:"house",biome:"desert",size:"small",index:19,title:"Sunspindle Bent Arcade House",w:48,d:23,plan:"front arrival and east studio, narrow central arcade, west kitchen, twin rear bedrooms",roof:"terrace",skin:"pack5:080",roofAsset:"pack3:024",exteriorNotches:[[0,0,14,8],[30,14,47,22],[0,18,7,22]],
segments:[[30,2,30,13],[15,9,29,9],[9,10,9,17],[10,14,29,14],[2,17,9,17],[19,15,19,20]],entry:[24,1,"arrival"],
doors:[D(30,5,"arrival","studio"),D(22,9,"arrival","hall"),D(30,11,"studio","hall"),D(9,12,"kitchen","hall"),D(14,14,"hall","bedroom"),D(24,14,"hall","guest"),D(19,18,"bedroom","guest")],
rooms:[R("arrival",16,2,29,8),R("studio",31,2,45,12),R("hall",10,10,29,13),R("kitchen",2,10,8,16),R("bedroom",10,15,18,20),R("guest",20,15,28,20)],
windows:[[18,1,"north"],[35,1,"north"],[15,5,"west"],[46,5,"east"],[5,9,"north"],[1,13,"west"],[45,13,"south"],[29,18,"east"],[8,19,"west"],[12,21,"south"],[24,21,"south"]],
fixtures:[F(25,5,"arrival","pack4:064"),F(37,7,"studio","pack5:084"),F(16,11,"hall","pack4:059"),F(4,14,"kitchen","pack4:057"),F(12,17,"bedroom","pack5:082","wanderer-quilt"),F(23,17,"guest","pack5:082","wanderer-quilt")],courtyard:[23,11,25,12],
roofWings:[W("arrival",[15,0,30,9],"edge-rise",1),W("studio",[31,0,47,13],"step-front",0),W("kitchen",[0,9,9,17],"double-hill",1),W("arcade",[10,10,30,14],"long-gable",2),W("west-bed",[8,15,19,22],"edge-rise",0),W("east-bed",[20,15,29,22],"step-front",1)],posts:[20,42],detail:"Bent masonry arcade and three distinct exterior recesses."},
{category:"house",biome:"snow",size:"small",index:19,title:"Pinebraid Longridge Retreat",w:24,d:50,plan:"paired entry rooms and successive alternating wings with southern sleeping chambers",roof:"steep",skin:"live:wood",roofAsset:"pack3:025",exteriorNotches:[[0,12,8,24],[15,27,23,38],[0,42,7,49]],
segments:[[11,2,11,11],[9,11,22,11],[1,25,22,25],[1,39,22,39],[8,42,22,42],[15,43,15,47]],entry:[17,1,"arrival"],
doors:[D(11,6,"parlor","arrival"),D(16,11,"arrival","gallery"),D(12,25,"gallery","kitchen"),D(11,39,"kitchen","south-hall"),D(12,42,"south-hall","bedroom"),D(15,45,"bedroom","guest")],
rooms:[R("parlor",2,2,10,10),R("arrival",12,2,21,10),R("gallery",10,12,21,24),R("kitchen",2,26,13,38),R("south-hall",2,40,21,41),R("bedroom",9,43,14,47),R("guest",16,43,21,47)],
windows:[[4,1,"north"],[20,1,"north"],[1,6,"west"],[22,6,"east"],[9,18,"west"],[22,18,"east"],[1,30,"west"],[14,32,"east"],[1,40,"west"],[8,45,"west"],[22,45,"east"],[11,48,"south"],[19,48,"south"],[5,41,"south"]],
fixtures:[F(5,5,"parlor","pack4:059"),F(18,5,"arrival","pack4:064"),F(12,18,"gallery","pack5:084"),F(6,31,"kitchen","pack4:057"),F(10,44,"bedroom","pack5:082","wanderer-quilt"),F(19,44,"guest","pack5:082","wanderer-quilt")],courtyard:[16,16,18,18],
roofWings:[W("parlor",[0,0,11,11],"long-gable",1),W("arrival",[12,0,23,11],"double-hill",2),W("gallery",[9,12,23,25],"long-gable",1),W("kitchen",[0,26,14,39],"edge-rise",2),W("south-hall",[0,40,23,42],"step-front",0),W("west-bedroom",[8,43,15,49],"double-hill",1),W("east-bedroom",[16,43,23,49],"long-gable",2)],posts:[6,19],detail:"Long narrow winter architecture with alternating setbacks and staggered ridge roofs."}];
export function getMasterBuilderSession4Houses(){return specs.map(compileM2ArchitecturalSpec);}
