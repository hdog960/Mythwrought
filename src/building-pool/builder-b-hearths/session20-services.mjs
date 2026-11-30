// HB3 S20 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No farming, livestock, greenhouse simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'farm-barn',biome:'temperate',size:'small',index:2,title:'Oatcross Forked Granary Barn',w:37,h:16,d:40,program:'wide grain receiving, paired threshing and dry stores, sheltered east cart bay and southern seed sorting around an open unloading recess',
wings:[{r:[11,1,28,13],y:9},{r:[2,11,34,25],y:11},{r:[2,26,15,38],y:8},{r:[23,26,34,38],y:10}],
walls:[['x',20,2,12,[7]],['z',13,3,33,[15,24]],['x',12,14,24,[18]],['x',25,14,24,[20]],['z',25,3,33,[8,29]]],
rooms:[R('receiving',12,2,19,12),R('dry-store',21,2,27,12),R('threshing',3,14,11,24),R('sorting',13,14,24,24),R('cart-bay',26,14,33,24),R('west-seed',3,26,14,37),R('east-unload',24,26,33,37)],
portals:[Q('outside','receiving',16,1),Q('receiving','dry-store',20,7),Q('receiving','sorting',15,13),Q('dry-store','sorting',24,13),Q('threshing','sorting',12,18),Q('sorting','cart-bay',25,20),Q('threshing','west-seed',8,25),Q('cart-bay','east-unload',29,25)],
windows:[[13,1,'north'],[25,1,'north'],[2,16,'west'],[2,22,'west'],[34,16,'east'],[34,22,'east'],[2,31,'west'],[34,32,'east'],[8,38,'south'],[28,38,'south']],
posts:[[14,5],[25,5],[6,16],[17,21],[30,17],[6,30],[30,30]],
fixtures:[[14,9,'seed-scale','pack4:059'],[25,9,'dry-sack-rack','pack4:057'],[5,21,'threshing-bench','pack4:058'],[19,17,'sorting-bench','pack4:058'],[30,22,'cart-tool-rack','pack4:057'],[10,32,'empty-seed-shelf','pack4:057'],[27,35,'unloading-bench','pack4:059']]},
{category:'greenhouse',biome:'temperate',size:'large',index:4,title:'Sunfen Trident Glass Conservatory',w:73,h:20,d:55,program:'three growing galleries around a long south-facing open garden, central propagation room, east potting room, west seed archive, separate north arrival and storage bays; inert dry soil beds only',
wings:[{r:[22,1,51,15],y:10},{r:[2,13,69,28],y:12},{r:[2,29,20,52],y:11},{r:[25,29,45,47],y:14},{r:[50,29,69,52],y:9}],
walls:[['x',37,2,14,[7]],['z',15,3,68,[29,44]],['x',23,16,27,[22]],['x',48,16,27,[22]],['z',28,3,68,[12,35,60]],['x',34,29,46,[35]]],
rooms:[R('arrival',23,2,36,14),R('store',38,2,50,14),R('west-seed',3,16,22,27),R('propagation',24,16,47,27),R('east-potting',49,16,68,27),R('west-growing',3,29,19,51),R('central-west',26,29,33,46),R('central-east',35,29,44,46),R('east-growing',51,29,68,51)],
portals:[Q('outside','arrival',30,1),Q('arrival','store',37,7),Q('arrival','propagation',29,15),Q('store','propagation',44,15),Q('west-seed','propagation',23,22),Q('propagation','east-potting',48,22),Q('west-seed','west-growing',12,28),Q('propagation','central-east',35,28),Q('central-west','central-east',34,35),Q('east-potting','east-growing',60,28)],
windows:[[25,1,'north'],[35,1,'north'],[42,1,'north'],[48,1,'north'],[2,17,'west'],[2,24,'west'],[69,17,'east'],[69,24,'east'],[2,33,'west'],[2,39,'west'],[2,45,'west'],[20,34,'east'],[20,42,'east'],[20,48,'east'],[25,34,'west'],[25,42,'west'],[45,34,'east'],[45,42,'east'],[50,34,'west'],[50,42,'west'],[50,48,'west'],[69,33,'east'],[69,39,'east'],[69,45,'east'],[8,52,'south'],[15,52,'south'],[29,47,'south'],[40,47,'south'],[55,52,'south'],[64,52,'south']],
posts:[[26,5],[45,5],[8,20],[30,20],[43,24],[62,20],[7,34],[15,47],[28,34],[40,42],[55,34],[65,47]],
fixtures:[[26,10,'arrival-bench','pack4:059'],[45,11,'seed-store','pack4:057'],[13,21,'dry-seed-shelf','pack4:057'],[30,24,'propagation-table','pack4:058'],[58,23,'potting-table','pack4:058'],[11,37,'soil-bed','live:dirt'],[11,42,'soil-bed','live:dirt'],[11,47,'soil-bed','live:dirt'],[29,39,'soil-bed','live:dirt'],[40,37,'soil-bed','live:dirt'],[60,36,'soil-bed','live:dirt'],[60,41,'soil-bed','live:dirt'],[60,46,'soil-bed','live:dirt']]}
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
export function getHearthsSession20Services(){return specs.map(build);}
