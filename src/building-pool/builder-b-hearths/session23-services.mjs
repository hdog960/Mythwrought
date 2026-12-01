// HB3 S23 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'stable',biome:'temperate',size:'medium',index:1,title:'Briarbridle Longcourt Stables',w:59,h:19,d:40,program:'west tack and feed rooms, long transverse grooming aisle, three south stall wings separated by open paddock recesses; inert fittings without animals',
wings:[{r:[2,9,55,22],y:11},{r:[2,1,19,8],y:9},{r:[2,23,15,37],y:8},{r:[23,23,36,37],y:12},{r:[43,23,55,37],y:9}],
walls:[['x',11,2,7,[5]],['z',9,3,18,[7,15]],['x',20,10,21,[15]],['x',39,10,21,[16]],['z',22,3,54,[9,29,49]]],
rooms:[R('tack',3,2,10,8),R('feed',12,2,18,8),R('west-aisle',3,10,19,21),R('grooming',21,10,38,21),R('east-aisle',40,10,54,21),R('west-stalls',3,23,14,36),R('middle-stalls',24,23,35,36),R('east-stalls',44,23,54,36)],
portals:[Q('outside','west-aisle',2,15),Q('tack','feed',11,5),Q('tack','west-aisle',7,9),Q('feed','west-aisle',15,9),Q('west-aisle','grooming',20,15),Q('grooming','east-aisle',39,16),Q('west-aisle','west-stalls',9,22),Q('grooming','middle-stalls',29,22),Q('east-aisle','east-stalls',49,22)],
windows:[[6,1,'north'],[16,1,'north'],[2,5,'west'],[19,5,'east'],[25,9,'north'],[34,9,'north'],[46,9,'north'],[2,19,'west'],[55,14,'east'],[55,20,'east'],[2,27,'west'],[15,28,'east'],[23,28,'west'],[36,28,'east'],[43,28,'west'],[55,28,'east'],[7,37,'south'],[12,37,'south'],[27,37,'south'],[33,37,'south'],[47,37,'south'],[52,37,'south']],
posts:[[5,4],[17,4],[7,13],[15,18],[25,13],[34,18],[44,13],[51,18],[6,27],[12,34],[27,27],[33,34],[47,27],[52,34]],
fixtures:[[7,6,'tack-rack','pack4:057'],[15,6,'feed-rack','pack4:057'],[7,18,'aisle-bench','pack4:059'],[26,17,'grooming-table','pack4:058'],[46,18,'tool-rack','pack4:057'],[10,29,'empty-stall-trough','live:wood'],[29,29,'empty-stall-trough','live:wood'],[49,29,'empty-stall-trough','live:wood']]},
{category:'fishing-lodge',biome:'snow',size:'medium',index:3,title:'Icewillow Switchback Net House',w:43,h:20,d:57,program:'staggered cold-weather arrival and gear store, middle net repair rooms, offset southern landing and drying annex around a side snow recess; no ice water or fishing simulation',
wings:[{r:[3,1,25,15],y:10},{r:[3,16,38,30],y:13},{r:[16,31,38,44],y:11},{r:[27,45,38,54],y:9}],
walls:[['x',15,2,14,[7]],['z',15,4,24,[9,21]],['x',19,16,29,[23]],['z',30,17,37,[26]],['x',28,31,43,[38]],['z',44,27,37,[33]]],
rooms:[R('arrival',4,2,14,14),R('gear',16,2,24,14),R('repair',4,16,18,29),R('sorting',20,16,37,29),R('drying',17,31,27,43),R('landing',29,31,37,43),R('rear-store',28,45,37,53)],
portals:[Q('outside','arrival',9,1),Q('arrival','gear',15,7),Q('arrival','repair',9,15),Q('gear','sorting',21,15),Q('repair','sorting',19,23),Q('sorting','drying',26,30),Q('drying','landing',28,38),Q('landing','rear-store',33,44)],
windows:[[6,1,'north'],[21,1,'north'],[3,5,'west'],[25,5,'east'],[3,20,'west'],[3,26,'west'],[31,16,'north'],[35,16,'north'],[38,20,'east'],[38,26,'east'],[16,34,'west'],[16,40,'west'],[38,34,'east'],[38,41,'east'],[21,44,'south'],[27,48,'west'],[38,49,'east'],[32,54,'south']],
posts:[[7,5],[21,5],[7,19],[14,27],[24,20],[34,26],[20,34],[25,40],[32,34],[35,40],[31,48],[35,51]],
fixtures:[[9,10,'arrival-bench','pack4:059'],[21,10,'gear-rack','pack4:057'],[8,24,'repair-table','pack4:058'],[26,25,'sorting-table','pack4:058'],[23,35,'net-drying-rack','pack4:057'],[33,36,'landing-bench','pack4:059'],[34,49,'spare-rack','pack4:057']]}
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
export function getHearthsSession23Services(){return specs.map(build);}
