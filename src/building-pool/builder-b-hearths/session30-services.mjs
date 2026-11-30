// HB3 S30 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'lighthouse',biome:'temperate',size:'small',index:2,title:'Reedwatch Offset Beacon House',w:40,h:30,d:38,program:'shore landing in low west keeper wing, crossing into central chart hall and tall offset unlit beacon core, separate south stores; raised beacon not traversable or powered',
wings:[{r:[3,13,14,27],y:8},{r:[15,7,27,32],y:13},{r:[28,4,36,17],y:22},{r:[28,23,36,32],y:9}],
walls:[['x',14,14,26,[23]],['z',19,16,26,[21]],['x',27,8,17,[12]],['x',27,23,31,[27]]],
rooms:[R('landing',4,14,13,26),R('charts',15,8,26,18),R('keeper',15,20,26,31),R('beacon-base',28,5,35,16),R('stores',28,24,35,31)],
portals:[Q('outside','landing',3,20),Q('landing','keeper',14,23),Q('keeper','charts',21,19),Q('charts','beacon-base',27,12),Q('keeper','stores',27,27)],
windows:[[3,16,'west'],[3,24,'west'],[8,13,'north'],[8,27,'south'],[17,7,'north'],[24,7,'north'],[15,10,'west'],[28,4,'north'],[33,4,'north'],[36,8,'east'],[36,14,'east'],[33,17,'south'],[27,20,'east'],[18,32,'south'],[24,32,'south'],[32,23,'north'],[36,26,'east'],[32,32,'south']],
posts:[[6,17],[10,24],[18,11],[24,15],[18,23],[24,28],[30,8],[34,13],[30,26],[34,29]],
fixtures:[[8,20,'landing-bench','pack4:059'],[21,12,'chart-table','pack4:058'],[21,26,'keeper-bench','pack4:059'],[32,11,'beacon-tools','pack4:057'],[32,28,'store-rack','pack4:057']]},
{category:'fishing-lodge',biome:'desert',size:'large',index:3,title:'Dunetide Split-Basin Fishing Lodge',w:66,h:24,d:58,program:'long east-west sheltered sorting spine, two staggered north shore wings for equipment and dry storage, south net-repair annex and separate receiving gallery; dry inert fishery without water or production simulation',
wings:[{r:[3,23,61,38],y:12},{r:[8,3,24,22],y:10},{r:[42,9,58,22],y:14},{r:[24,39,43,54],y:9}],
walls:[['x',19,24,37,[30]],['x',38,24,37,[30]],['z',23,9,23,[15]],['z',13,9,23,[15]],['z',23,43,57,[50]],['z',16,43,57,[50]],['z',38,25,42,[33]],['z',46,25,42,[33]]],
rooms:[R('arrival',4,24,18,37),R('sorting',20,24,37,37),R('dispatch',39,24,60,37),R('west-tackle',9,14,23,22),R('west-dry',9,4,23,12),R('east-tackle',43,17,57,22),R('east-dry',43,10,57,15),R('net-repair',25,39,42,45),R('net-store',25,47,42,53)],
portals:[Q('outside','arrival',3,30),Q('arrival','sorting',19,30),Q('sorting','dispatch',38,30),Q('arrival','west-tackle',15,23),Q('west-tackle','west-dry',15,13),Q('dispatch','east-tackle',50,23),Q('east-tackle','east-dry',50,16),Q('sorting','net-repair',33,38),Q('net-repair','net-store',33,46)],
windows:[[3,26,'west'],[3,35,'west'],[5,23,'north'],[5,38,'south'],[14,38,'south'],[46,38,'south'],[55,38,'south'],[61,27,'east'],[61,35,'east'],[32,23,'north'],[12,3,'north'],[20,3,'north'],[8,8,'west'],[24,8,'east'],[8,18,'west'],[24,18,'east'],[46,9,'north'],[54,9,'north'],[42,12,'west'],[58,12,'east'],[42,19,'west'],[58,19,'east'],[24,42,'west'],[43,42,'east'],[24,50,'west'],[43,50,'east'],[29,54,'south'],[38,54,'south']],
posts:[[7,27],[14,34],[23,27],[34,34],[43,27],[57,34],[12,7],[21,10],[12,17],[21,20],[46,12],[55,14],[46,19],[55,20],[28,42],[39,43],[28,50],[39,51]],
fixtures:[[10,30,'landing-bench','pack4:059'],[28,30,'sorting-table','pack4:058'],[50,30,'dispatch-table','pack4:058'],[15,18,'west-tackle-rack','pack4:057'],[15,8,'west-dry-rack','pack4:057'],[50,19,'east-tackle-rack','pack4:057'],[50,12,'east-dry-rack','pack4:057'],[33,42,'net-work-table','pack4:058'],[33,50,'net-rack','pack4:057']]}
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
export function getHearthsSession30Services(){return specs.map(build);}
