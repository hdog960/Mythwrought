// HB3 S26 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'farm-barn',biome:'enchanted-forest',size:'small',index:3,title:'Fernbarrow Lantern Threshing Barn',w:33,h:17,d:45,program:'staggered longitudinal receiving, seed loft store, central threshing room and offset east drying annex, rear tool chamber; inert agricultural fixtures',
wings:[{r:[3,1,20,13],y:8},{r:[3,14,20,29],y:11},{r:[21,18,29,29],y:9},{r:[10,30,29,41],y:10}],
walls:[['x',12,2,12,[7]],['z',13,4,19,[8,16]],['x',20,19,28,[24]],['z',29,11,28,[15,25]],['x',20,30,40,[35]]],
rooms:[R('arrival',4,2,11,12),R('seed-store',13,2,19,12),R('threshing',4,14,19,28),R('drying',21,19,28,28),R('grain-store',11,30,19,40),R('tools',21,30,28,40)],
portals:[Q('outside','arrival',8,1),Q('arrival','seed-store',12,7),Q('arrival','threshing',8,13),Q('seed-store','threshing',16,13),Q('threshing','drying',20,24),Q('threshing','grain-store',15,29),Q('drying','tools',25,29),Q('grain-store','tools',20,35)],
windows:[[6,1,'north'],[16,1,'north'],[3,5,'west'],[20,5,'east'],[3,17,'west'],[3,25,'west'],[20,16,'east'],[24,18,'north'],[29,21,'east'],[29,27,'east'],[10,33,'west'],[10,38,'west'],[29,33,'east'],[29,38,'east'],[14,41,'south'],[25,41,'south']],
posts:[[7,4],[16,4],[7,17],[15,22],[7,26],[25,21],[13,33],[16,38],[24,33],[25,38]],
fixtures:[[8,9,'arrival-bench','pack4:059'],[16,9,'seed-rack','pack4:057'],[11,24,'threshing-table','pack4:058'],[25,26,'drying-rack','pack4:057'],[15,36,'grain-rack','pack4:057'],[25,37,'tool-table','pack4:058']]},
{category:'bathhouse',biome:'snow',size:'small',index:4,title:'Rimewell Three-Basin Baths',w:43,h:17,d:34,program:'wide northern reception and towel room, west warming wing, east dry washing wing, central open snow courtyard with separate inert basin rooms; no water or heat simulation',
wings:[{r:[2,2,39,13],y:11},{r:[2,14,13,30],y:9},{r:[28,14,39,30],y:10},{r:[14,2,27,7],y:8}],
walls:[['x',15,3,12,[7]],['x',27,3,12,[8]],['z',13,3,12,[8]],['z',13,29,38,[34]],['z',22,3,12,[8]],['z',22,29,38,[34]]],
rooms:[R('arrival',3,3,14,12),R('towels',16,3,26,12),R('east-service',28,3,38,12),R('warming',3,14,12,21),R('west-basin',3,23,12,29),R('washing',29,14,38,21),R('east-basin',29,23,38,29)],
portals:[Q('outside','arrival',8,2),Q('arrival','towels',15,7),Q('towels','east-service',27,8),Q('arrival','warming',8,13),Q('east-service','washing',34,13),Q('warming','west-basin',8,22),Q('washing','east-basin',34,22)],
windows:[[5,2,'north'],[12,2,'north'],[20,2,'north'],[32,2,'north'],[37,2,'north'],[2,6,'west'],[39,6,'east'],[2,17,'west'],[13,17,'east'],[2,26,'west'],[13,26,'east'],[28,17,'west'],[39,17,'east'],[28,26,'west'],[39,26,'east'],[6,30,'south'],[10,30,'south'],[32,30,'south'],[37,30,'south']],
posts:[[6,5],[12,10],[20,5],[24,10],[32,5],[36,10],[5,17],[10,19],[5,25],[10,28],[31,17],[36,19],[31,25],[36,28]],
fixtures:[[8,10,'arrival-bench','pack4:059'],[21,9,'towel-rack','pack4:057'],[33,9,'service-table','pack4:058'],[6,19,'warming-bench','pack4:059'],[32,19,'washing-bench','pack4:059'],[6,27,'empty-basin-rim','live:stone'],[7,27,'empty-basin-rim','live:stone'],[32,27,'empty-basin-rim','live:stone'],[33,27,'empty-basin-rim','live:stone'],[22,11,'empty-foot-basin','live:stone']]}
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
export function getHearthsSession26Services(){return specs.map(build);}
