// HB3 S28 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'farm-barn',biome:'temperate',size:'large',index:4,title:'Alderwheel Cross-Landing Granary',w:62,h:23,d:58,program:'long central wagon receiving and threshing spine; west seed grading annex and east raised dry-store wing, separate tool and grain chambers; inert agricultural fixtures',
wings:[{r:[20,2,38,54],y:13},{r:[3,12,19,31],y:10},{r:[39,33,57,51],y:12}],
walls:[['z',19,21,37,[29]],['z',34,21,37,[30]],['x',20,12,31,[25]],['x',38,35,51,[46]],['z',22,4,19,[11]],['z',43,39,56,[48]]],
rooms:[R('arrival',21,3,37,18),R('threshing',21,20,37,33),R('dispatch',21,35,37,53),R('seed-grade',4,13,19,21),R('west-store',4,23,19,30),R('east-tools',39,34,56,42),R('east-grain',39,44,56,50)],
portals:[Q('outside','arrival',29,2),Q('arrival','threshing',29,19),Q('threshing','dispatch',30,34),Q('threshing','west-store',20,25),Q('west-store','seed-grade',11,22),Q('dispatch','east-grain',38,46),Q('east-grain','east-tools',48,43)],
windows:[[24,2,'north'],[34,2,'north'],[20,7,'west'],[38,8,'east'],[8,12,'north'],[15,12,'north'],[3,17,'west'],[3,27,'west'],[8,31,'south'],[16,31,'south'],[38,25,'east'],[20,39,'west'],[20,48,'west'],[25,54,'south'],[34,54,'south'],[46,33,'north'],[53,33,'north'],[57,38,'east'],[57,47,'east'],[45,51,'south'],[53,51,'south']],
posts:[[24,7],[34,14],[24,24],[34,29],[24,40],[34,49],[7,16],[15,17],[7,26],[15,27],[43,38],[53,39],[43,47],[53,47]],
fixtures:[[29,11,'arrival-bench','pack4:059'],[29,26,'threshing-table','pack4:058'],[29,47,'dispatch-table','pack4:058'],[11,16,'seed-rack','pack4:057'],[11,28,'grain-rack','pack4:057'],[48,38,'tool-table','pack4:058'],[48,48,'dry-store-rack','pack4:057']]},
{category:'greenhouse',biome:'desert',size:'large',index:3,title:'Sunglass Horseshoe Conservatory',w:64,h:22,d:52,program:'asymmetric horseshoe around open shaded desert court; southern receiving and potting rooms, west propagation and seed annex, east specimen gallery; no plant or irrigation simulation',
wings:[{r:[3,30,59,48],y:11},{r:[3,3,18,29],y:13},{r:[43,7,59,29],y:12},{r:[19,12,31,22],y:9}],
walls:[['z',30,4,17,[10]],['z',30,44,58,[50]],['x',25,31,47,[39]],['x',40,31,47,[39]],['x',18,12,22,[17]],['z',15,4,17,[10]],['z',19,44,58,[50]]],
rooms:[R('arrival',4,31,24,47),R('potting',26,31,39,47),R('dispatch',41,31,58,47),R('west-propagation',4,16,17,29),R('west-seed',4,4,17,14),R('seed-annex',19,13,30,21),R('east-gallery',44,20,58,29),R('east-specimens',44,8,58,18)],
portals:[Q('outside','arrival',12,48),Q('arrival','potting',25,39),Q('potting','dispatch',40,39),Q('arrival','west-propagation',10,30),Q('west-propagation','west-seed',10,15),Q('west-propagation','seed-annex',18,17),Q('dispatch','east-gallery',50,30),Q('east-gallery','east-specimens',50,19)],
windows:[[7,3,'north'],[14,3,'north'],[3,8,'west'],[18,8,'east'],[3,21,'west'],[3,27,'west'],[24,12,'north'],[31,17,'east'],[24,22,'south'],[18,26,'east'],[47,7,'north'],[55,7,'north'],[43,12,'west'],[59,12,'east'],[43,24,'west'],[59,24,'east'],[3,35,'west'],[3,43,'west'],[22,30,'north'],[32,30,'north'],[37,30,'north'],[7,48,'south'],[19,48,'south'],[32,48,'south'],[48,48,'south'],[55,48,'south'],[59,38,'east']],
posts:[[7,8],[14,11],[7,22],[14,26],[23,15],[27,19],[47,12],[55,15],[47,24],[55,26],[7,35],[20,43],[30,35],[36,43],[45,35],[55,43]],
fixtures:[[12,42,'arrival-bench','pack4:059'],[32,42,'potting-table','pack4:058'],[49,43,'dispatch-table','pack4:058'],[10,24,'propagation-rack','pack4:057'],[10,8,'seed-rack','pack4:057'],[25,17,'seed-table','pack4:058'],[50,24,'gallery-bench','pack4:059'],[50,12,'specimen-rack','pack4:057']]}
];
function build(s){
 const foot=new Set(),map=new Map(),roofs=new Map(),k=(x,z)=>x+','+z,has=(x,z)=>foot.has(k(x,z));
 const put=(x,y,z,role,asset='live:wood',orientation='none',extra={})=>{const at=[x,y,z],id=key(at);if(at.some((n,i)=>!Number.isInteger(n)||n<0||n>=[s.w,s.h,s.d][i])||map.has(id))throw Error('Invalid occupied cell '+id);map.set(id,{at,role,asset,orientation,occupancy:asset.startsWith('live:')?full:{kind:'unresolved',bounds:null,reason:'Physical producer, mount, load and live acceptance pending'},...extra});};
 const clear=(x,y,z)=>!map.has(key([x,y,z])),cut=(x,y,z)=>map.delete(key([x,y,z]));
 for(const {r:[a,b,c,d]} of s.wings)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)foot.add(k(x,z));
 for(const q of foot){const [x,z]=q.split(',').map(Number);put(x,0,z,'foundation','live:stone');if(!has(x-1,z)||!has(x+1,z)||!has(x,z-1)||!has(x,z+1))for(let y=1;y<=5;y++)put(x,y,z,'wall','live:wood');}
 for(const [axis,f,a,b,gaps] of s.walls)for(let n=a;n<=b;n++){const x=axis==='x'?f:n,z=axis==='z'?f:n;if(!has(x,z)||gaps.includes(n))continue;for(let y=1;y<=4;y++)if(clear(x,y,z))put(x,y,z,'partition');}
 for(const p of s.portals){const [x,,z]=p.at;if(!has(x,z))throw Error('Portal outside floor');for(const y of [1,2])cut(x,y,z);}
 for(const [x,z,dir] of s.windows){const wall=map.get(key([x,2,z]));if(wall?.role!=='wall')throw Error('Window lacks actual exterior '+k(x,z));cut(x,2,z);put(x,2,z,'window','pack4:030',dir,{verticalOpening:true});}
 for(const {r:[a,b,c,d],y:base} of s.wings)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++){const y=base+Math.floor(Math.min(x-a,c-x,z-b,d-z)/5);roofs.set(k(x,z),Math.max(roofs.get(k(x,z))??0,y));}
 for(const [q,y] of roofs){const [x,z]=q.split(',').map(Number);put(x,y-1,z,'support','live:wood','none',{roofBacking:true});put(x,y,z,'roof','pack3:026','north');}
 for(const [x,z] of s.posts){const y=roofs.get(k(x,z));if(!y)throw Error('Post outside roof');for(let j=1;j<y;j++)if(clear(x,j,z))put(x,j,z,'support','live:wood','none',{groundedPost:true});}
 for(const [x,z,purpose,asset] of s.fixtures){if(!has(x,z)||!clear(x,1,z)||!clear(x,2,z))throw Error('Fixture blocked '+k(x,z));put(x,1,z,'furnishing',asset,'north',{purpose,inert:true});}
 const walkable=[];for(const q of foot){const [x,z]=q.split(',').map(Number);if(clear(x,1,z)&&clear(x,2,z))walkable.push([x,1,z]);}
 const dependencies=[...new Set([...map.values()].filter(p=>!p.asset.startsWith('live:')).map(p=>p.asset))].sort().map(asset=>({asset,status:'unresolved',requires:['exact producer visible/collision bounds and orientation','mount, structural load and schema-1 live acceptance']}));
 return {schema:'mythwrought.building-pool.roadmap-1.v1',id:'r1:'+s.category+':'+s.biome+':'+s.size+':'+String(s.index).padStart(3,'0'),category:s.category,biome:s.biome,size:s.size,index:s.index,title:s.title,status:'candidate',frame:'local-x-east-y-up-z-south',footprint:{width:s.w,height:s.h,depth:s.d},placements:[...map.values()],walkable,rooms:s.rooms,portals:s.portals,dependencies,footprintReservations:[],architecturalIdentity:{program:s.program,designMethod:'fixed coordinate original regional service',structuralApproval:false,weatherproofApproval:false,creatorApproval:false,sourceWings:s.wings},worldPlacement:false,liveIntegration:false};
}
export function getHearthsSession28Services(){return specs.map(build);}
