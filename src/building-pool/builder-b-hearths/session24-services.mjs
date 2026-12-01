// HB3 S24 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'greenhouse',biome:'enchanted-forest',size:'small',index:3,title:'Mossglass Crescent Nursery',w:36,h:17,d:39,program:'offset seed vestibule, crosswise propagation and potting rooms, two narrow growing wings separated by an open moss court; inert growing beds',
wings:[{r:[10,1,25,12],y:9},{r:[2,12,33,23],y:12},{r:[2,24,12,36],y:8},{r:[21,24,33,36],y:10}],
walls:[['x',18,2,11,[6]],['z',12,11,24,[14,22]],['x',17,13,22,[18]],['z',23,3,32,[8,28]]],
rooms:[R('arrival',11,2,17,11),R('seed-store',19,2,24,11),R('propagation',3,13,16,22),R('potting',18,13,32,22),R('west-growing',3,24,11,35),R('east-growing',22,24,32,35)],
portals:[Q('outside','arrival',14,1),Q('arrival','seed-store',18,6),Q('arrival','propagation',14,12),Q('seed-store','potting',22,12),Q('propagation','potting',17,18),Q('propagation','west-growing',8,23),Q('potting','east-growing',28,23)],
windows:[[12,1,'north'],[22,1,'north'],[10,5,'west'],[25,5,'east'],[5,12,'north'],[30,12,'north'],[2,15,'west'],[2,20,'west'],[33,15,'east'],[33,20,'east'],[2,27,'west'],[12,28,'east'],[21,28,'west'],[33,28,'east'],[6,36,'south'],[10,36,'south'],[24,36,'south'],[30,36,'south']],
posts:[[13,4],[22,4],[6,15],[12,20],[22,15],[30,20],[5,26],[9,33],[25,26],[30,33]],
fixtures:[[14,8,'arrival-bench','pack4:059'],[22,8,'seed-rack','pack4:057'],[8,19,'propagation-table','pack4:058'],[25,19,'potting-table','pack4:058'],[7,29,'dry-soil','live:dirt'],[7,31,'dry-soil','live:dirt'],[27,29,'dry-soil','live:dirt'],[27,31,'dry-soil','live:dirt']]},
{category:'stable',biome:'desert',size:'small',index:5,title:'Saffronrein Caravan Stables',w:39,h:17,d:38,program:'L-shaped caravan entry, shaded tack and feed chambers, long central passage and offset rear stall wing around an open sand court; no animal simulation',
wings:[{r:[2,1,16,13],y:9},{r:[2,14,36,25],y:12},{r:[2,26,17,35],y:8},{r:[25,26,36,35],y:10}],
walls:[['x',9,2,12,[6]],['z',13,3,15,[6,13]],['x',19,15,24,[20]],['z',25,3,35,[10,30]]],
rooms:[R('arrival',3,2,8,12),R('tack',10,2,15,12),R('west-aisle',3,14,18,24),R('east-aisle',20,15,35,24),R('west-stalls',3,26,16,34),R('east-stalls',26,26,35,34)],
portals:[Q('outside','arrival',6,1),Q('arrival','tack',9,6),Q('arrival','west-aisle',6,13),Q('tack','west-aisle',13,13),Q('west-aisle','east-aisle',19,20),Q('west-aisle','west-stalls',10,25),Q('east-aisle','east-stalls',30,25)],
windows:[[4,1,'north'],[13,1,'north'],[2,5,'west'],[16,5,'east'],[22,14,'north'],[32,14,'north'],[2,18,'west'],[36,18,'east'],[2,28,'west'],[17,28,'east'],[25,28,'west'],[36,28,'east'],[7,35,'south'],[14,35,'south'],[28,35,'south'],[33,35,'south']],
posts:[[5,4],[13,4],[5,17],[15,22],[24,17],[33,22],[6,29],[14,32],[28,28],[33,32]],
fixtures:[[5,9,'arrival-bench','pack4:059'],[13,9,'tack-rack','pack4:057'],[8,21,'feed-rack','pack4:057'],[28,21,'grooming-table','pack4:058'],[8,31,'empty-trough','live:wood'],[30,31,'empty-trough','live:wood']]}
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
export function getHearthsSession24Services(){return specs.map(build);}
