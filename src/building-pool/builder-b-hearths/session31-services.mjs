// HB3 S31 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'farm-barn',biome:'desert',size:'large',index:3,title:'Sandbarley Twin-Court Granary',w:66,h:24,d:60,program:'long north-south central receiving and threshing hall, staggered west grain and east seed wings, southern repair annex; shaded dry storage without agricultural simulation',
wings:[{r:[23,3,40,52],y:13},{r:[3,9,22,27],y:10},{r:[41,23,60,45],y:12},{r:[9,36,22,52],y:9}],
walls:[['z',19,24,39,[31]],['z',35,24,39,[31]],['x',23,10,26,[15]],['x',40,24,44,[29]],['x',23,37,51,[48]],['z',18,4,22,[12]],['z',35,41,59,[51]],['z',44,10,22,[16]]],
rooms:[R('receiving',24,4,39,18),R('threshing',24,20,39,34),R('dispatch',24,36,39,51),R('west-seed',4,10,22,17),R('west-grain',4,19,22,26),R('east-tools',41,24,59,34),R('east-grain',41,36,59,44),R('repair',10,37,22,43),R('repair-store',10,45,22,51)],
portals:[Q('outside','receiving',31,3),Q('receiving','threshing',31,19),Q('threshing','dispatch',31,35),Q('receiving','west-seed',23,15),Q('west-seed','west-grain',12,18),Q('threshing','east-tools',40,29),Q('east-tools','east-grain',51,35),Q('dispatch','repair-store',23,48),Q('repair-store','repair',16,44)],
windows:[[26,3,'north'],[36,3,'north'],[23,6,'west'],[40,8,'east'],[3,13,'west'],[3,23,'west'],[10,9,'north'],[18,9,'north'],[10,27,'south'],[18,27,'south'],[40,17,'east'],[23,31,'west'],[46,23,'north'],[55,23,'north'],[60,28,'east'],[60,40,'east'],[46,45,'south'],[55,45,'south'],[9,40,'west'],[9,48,'west'],[14,36,'north'],[18,36,'north'],[14,52,'south'],[18,52,'south'],[28,52,'south'],[36,52,'south'],[40,49,'east']],
posts:[[27,8],[36,14],[27,24],[36,29],[27,39],[36,47],[7,12],[18,13],[7,22],[18,23],[45,28],[56,31],[45,40],[56,42],[12,39],[19,41],[12,48],[19,49]],
fixtures:[[31,11,'arrival-bench','pack4:059'],[31,27,'threshing-table','pack4:058'],[31,44,'dispatch-table','pack4:058'],[12,13,'seed-rack','pack4:057'],[12,23,'grain-rack','pack4:057'],[51,29,'tool-table','pack4:058'],[51,40,'grain-rack','pack4:057'],[16,40,'repair-table','pack4:058'],[16,49,'repair-rack','pack4:057']]},
{category:'bathhouse',biome:'desert',size:'large',index:3,title:'Amberwell Split-Court Baths',w:65,h:23,d:55,program:'low east-west reception hall with two unequal northern dry-basin wings, south service wing and open desert recesses; basins and water service inert',
wings:[{r:[3,25,59,40],y:11},{r:[5,4,24,24],y:13},{r:[39,10,59,24],y:15},{r:[25,41,43,51],y:9}],
walls:[['x',20,26,39,[32]],['x',38,26,39,[32]],['z',25,6,19,[12]],['z',14,6,23,[15]],['z',25,40,58,[48]],['z',18,40,58,[48]],['z',40,26,42,[33]]],
rooms:[R('arrival',4,26,19,39),R('changing',21,26,37,39),R('rest',39,26,58,39),R('west-basin',6,15,23,24),R('west-dry',6,5,23,13),R('east-basin',40,19,58,24),R('east-dry',40,11,58,17),R('service',26,41,42,50)],
portals:[Q('outside','arrival',3,32),Q('arrival','changing',20,32),Q('changing','rest',38,32),Q('arrival','west-basin',12,25),Q('west-basin','west-dry',15,14),Q('rest','east-basin',48,25),Q('east-basin','east-dry',48,18),Q('changing','service',33,40)],
windows:[[3,29,'west'],[3,37,'west'],[9,40,'south'],[17,40,'south'],[30,25,'north'],[34,25,'north'],[10,4,'north'],[20,4,'north'],[5,9,'west'],[24,9,'east'],[5,19,'west'],[24,19,'east'],[44,10,'north'],[54,10,'north'],[39,14,'west'],[59,14,'east'],[39,21,'west'],[59,21,'east'],[59,29,'east'],[59,36,'east'],[48,40,'south'],[54,40,'south'],[25,45,'west'],[43,45,'east'],[30,51,'south'],[38,51,'south']],
posts:[[8,29],[16,36],[24,29],[34,36],[43,29],[55,36],[9,8],[20,11],[9,19],[20,21],[43,13],[55,15],[43,21],[55,22],[28,44],[40,47]],
fixtures:[[12,34,'arrival-bench','pack4:059'],[29,33,'changing-bench','pack4:059'],[48,34,'rest-bench','pack4:059'],[15,19,'west-basin-table','pack4:058'],[15,9,'west-dry-rack','pack4:057'],[48,21,'east-basin-table','pack4:058'],[48,14,'east-dry-rack','pack4:057'],[33,46,'service-table','pack4:058']]}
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
export function getHearthsSession31Services(){return specs.map(build);}
