// HB3 S29 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'farm-barn',biome:'snow',size:'small',index:4,title:'Frostsheaf Bent-Ridge Granary',w:42,h:19,d:36,program:'east-west sheltered receiving hall and offset south threshing wing, rear stepped seed store; independent cold-weather tool and grain rooms, inert fixtures',
wings:[{r:[2,3,37,15],y:10},{r:[22,16,37,32],y:12},{r:[10,23,21,32],y:8}],
walls:[['x',13,4,14,[9]],['x',25,4,14,[10]],['z',15,23,36,[30]],['z',24,23,36,[30]],['x',22,25,31,[28]]],
rooms:[R('receiving',3,4,12,14),R('sorting',14,4,24,14),R('tools',26,4,36,14),R('threshing',23,16,36,23),R('grain',23,25,36,31),R('seed',11,24,21,31)],
portals:[Q('outside','receiving',7,3),Q('receiving','sorting',13,9),Q('sorting','tools',25,10),Q('tools','threshing',30,15),Q('threshing','grain',30,24),Q('grain','seed',22,28)],
windows:[[5,3,'north'],[17,3,'north'],[31,3,'north'],[2,7,'west'],[2,12,'west'],[37,8,'east'],[8,15,'south'],[17,15,'south'],[22,19,'west'],[37,20,'east'],[10,26,'west'],[15,23,'north'],[14,32,'south'],[19,32,'south'],[37,28,'east'],[28,32,'south'],[34,32,'south']],
posts:[[6,6],[10,12],[17,6],[21,12],[29,6],[34,12],[26,19],[34,21],[26,28],[34,29],[14,26],[18,30]],
fixtures:[[7,11,'receiving-bench','pack4:059'],[19,9,'sorting-table','pack4:058'],[31,9,'tool-rack','pack4:057'],[30,19,'threshing-table','pack4:058'],[30,29,'grain-rack','pack4:057'],[16,28,'seed-rack','pack4:057']]},
{category:'greenhouse',biome:'snow',size:'medium',index:3,title:'Icebloom Stepped Sunhouse',w:52,h:21,d:47,program:'offset northern propagation gallery, middle crosswise work hall and southeast winter specimen wing, west potting annex; two open exterior recesses, inert planting fittings',
wings:[{r:[5,2,27,15],y:12},{r:[5,16,45,28],y:10},{r:[28,29,45,43],y:13},{r:[2,29,14,40],y:8}],
walls:[['x',17,3,14,[8]],['z',15,6,26,[11,23]],['x',20,17,27,[22]],['x',33,17,27,[22]],['z',28,29,44,[39]],['z',28,6,13,[10]],['z',36,29,44,[39]]],
rooms:[R('north-entry',6,3,16,14),R('propagation',18,3,26,14),R('west-hall',6,16,19,27),R('work-hall',21,16,32,27),R('east-hall',34,17,44,27),R('potting',3,29,13,39),R('specimens',29,29,44,35),R('seed-store',29,37,44,42)],
portals:[Q('outside','north-entry',11,2),Q('north-entry','propagation',17,8),Q('north-entry','west-hall',11,15),Q('propagation','work-hall',23,15),Q('west-hall','work-hall',20,22),Q('work-hall','east-hall',33,22),Q('west-hall','potting',10,28),Q('east-hall','specimens',39,28),Q('specimens','seed-store',39,36)],
windows:[[8,2,'north'],[14,2,'north'],[21,2,'north'],[5,7,'west'],[27,7,'east'],[27,12,'east'],[5,21,'west'],[31,16,'north'],[39,16,'north'],[45,20,'east'],[45,25,'east'],[2,32,'west'],[2,37,'west'],[7,40,'south'],[12,40,'south'],[14,34,'east'],[28,32,'west'],[28,39,'west'],[45,32,'east'],[45,40,'east'],[32,43,'south'],[41,43,'south'],[24,28,'south']],
posts:[[8,6],[14,12],[21,6],[24,12],[8,19],[16,25],[24,19],[30,25],[36,19],[42,25],[5,33],[11,37],[32,32],[42,33],[32,39],[42,40]],
fixtures:[[11,10,'entry-bench','pack4:059'],[22,9,'propagation-rack','pack4:057'],[12,22,'west-table','pack4:058'],[26,23,'work-table','pack4:058'],[39,25,'east-bench','pack4:059'],[8,35,'potting-table','pack4:058'],[39,32,'specimen-rack','pack4:057'],[39,40,'seed-rack','pack4:057']]}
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
export function getHearthsSession29Services(){return specs.map(build);}
