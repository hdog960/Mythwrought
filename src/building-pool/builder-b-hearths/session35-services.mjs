// HB3 S35 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'farm-barn',biome:'mountain',size:'small',index:2,title:'Stonebarley Switchback Barn',w:39,h:20,d:38,program:'compact north-south threshing spine, low western tool court, eastern grain store and offset southern feed room; dry inert storage',
wings:[{r:[13,3,25,29],y:11},{r:[3,9,12,23],y:8},{r:[26,15,35,28],y:12},{r:[17,30,29,34],y:8}],
walls:[['z',12,14,24,[19]],['z',22,14,24,[19]],['x',13,10,22,[17]],['x',25,16,27,[19]],['z',29,18,24,[21]]],
rooms:[R('receiving',14,4,24,11),R('threshing',14,13,24,21),R('dispatch',14,23,24,28),R('tools',4,10,12,22),R('grain',26,16,34,27),R('feed',18,30,28,33)],
portals:[Q('outside','receiving',19,3),Q('receiving','threshing',19,12),Q('threshing','dispatch',19,22),Q('threshing','tools',13,17),Q('threshing','grain',25,19),Q('dispatch','feed',21,29)],
windows:[[16,3,'north'],[22,3,'north'],[13,6,'west'],[25,8,'east'],[3,13,'west'],[3,20,'west'],[7,9,'north'],[9,23,'south'],[13,26,'west'],[30,15,'north'],[35,19,'east'],[35,25,'east'],[33,28,'south'],[17,32,'west'],[29,32,'east'],[22,34,'south'],[28,34,'south']],
posts:[[16,7],[22,9],[16,16],[22,18],[16,25],[22,26],[6,13],[10,20],[29,18],[32,25],[20,32],[26,32]],
fixtures:[[19,8,'receiving-bench','pack4:059'],[19,17,'threshing-table','pack4:058'],[19,25,'dispatch-table','pack4:058'],[8,17,'tool-rack','pack4:057'],[30,22,'grain-rack','pack4:057'],[24,32,'feed-rack','pack4:057']]},
{category:'bathhouse',biome:'enchanted-forest',size:'small',index:3,title:'Moonmoss Sheltered Basin House',w:41,h:20,d:38,program:'east-west reception gallery, north dry basin and south changing wing, east resting annex; inert basins and fixtures without water simulation',
wings:[{r:[4,15,30,26],y:10},{r:[7,4,19,14],y:12},{r:[19,27,31,34],y:9},{r:[31,17,36,24],y:8}],
walls:[['x',16,16,25,[20]],['x',25,16,25,[20]],['z',15,8,15,[12]],['z',26,20,24,[22]],['x',30,18,23,[21]]],
rooms:[R('arrival',5,16,15,25),R('changing',17,16,24,25),R('rest',26,16,29,25),R('basin',8,5,18,14),R('linen',20,27,30,33),R('service',31,18,35,23)],
portals:[Q('outside','arrival',4,20),Q('arrival','changing',16,20),Q('changing','rest',25,20),Q('arrival','basin',12,15),Q('changing','linen',22,26),Q('rest','service',30,21)],
windows:[[4,17,'west'],[4,24,'west'],[5,15,'north'],[9,26,'south'],[15,26,'south'],[22,15,'north'],[28,15,'north'],[7,8,'west'],[11,4,'north'],[16,4,'north'],[19,8,'east'],[19,12,'east'],[19,30,'west'],[24,34,'south'],[29,34,'south'],[31,31,'east'],[36,20,'east'],[34,17,'north'],[34,24,'south']],
posts:[[7,18],[13,23],[19,18],[22,23],[27,18],[28,24],[10,8],[16,11],[22,30],[28,32],[33,19]],
fixtures:[[10,20,'arrival-bench','pack4:059'],[20,20,'changing-bench','pack4:059'],[27,21,'rest-bench','pack4:059'],[13,9,'basin-table','pack4:058'],[25,30,'linen-rack','pack4:057'],[33,22,'service-table','pack4:058']]}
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
export function getHearthsSession35Services(){return specs.map(build);}
