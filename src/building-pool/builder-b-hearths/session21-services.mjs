// HB3 S21 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No farming, livestock, bathing or heat simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'farm-barn',biome:'desert',size:'medium',index:4,title:'Dunewheat Twin-Yard Granary',w:51,h:20,d:49,program:'offset caravan receiving and tool store, crosswise grain processing hall, separate west winnowing and east cart bays, rear drying and unloading courts around an open sand recess; inert agricultural fittings',
wings:[{r:[14,1,34,14],y:10},{r:[2,12,48,30],y:14},{r:[2,31,20,46],y:9},{r:[28,31,48,46],y:12}],
walls:[['x',24,2,13,[7]],['z',14,3,47,[16,30]],['x',18,15,29,[22]],['x',34,15,29,[22]],['z',30,3,47,[12,40]]],
rooms:[R('receiving',15,2,23,13),R('tools',25,2,33,13),R('winnowing',3,15,17,29),R('grain-hall',19,15,33,29),R('cart-bay',35,15,47,29),R('drying',3,31,19,45),R('unloading',29,31,47,45)],
portals:[Q('outside','receiving',19,1),Q('receiving','tools',24,7),Q('receiving','winnowing',16,14),Q('tools','grain-hall',30,14),Q('winnowing','grain-hall',18,22),Q('grain-hall','cart-bay',34,22),Q('winnowing','drying',12,30),Q('cart-bay','unloading',40,30)],
windows:[[16,1,'north'],[29,1,'north'],[14,5,'west'],[34,5,'east'],[2,17,'west'],[2,26,'west'],[48,18,'east'],[48,25,'east'],[2,36,'west'],[20,36,'east'],[28,37,'west'],[48,38,'east'],[9,46,'south'],[16,46,'south'],[35,46,'south'],[44,46,'south']],
posts:[[17,5],[31,5],[7,19],[12,27],[23,20],[29,25],[40,18],[44,27],[7,34],[16,42],[33,35],[44,42]],
fixtures:[[20,9,'seed-scale','pack4:059'],[28,10,'tool-rack','pack4:057'],[7,24,'winnowing-bench','pack4:058'],[23,25,'grain-table','pack4:058'],[39,26,'cart-tool-rack','pack4:057'],[9,39,'dry-sack-rack','pack4:057'],[37,39,'unloading-bench','pack4:059']]},
{category:'bathhouse',biome:'snow',size:'medium',index:3,title:'Frostmere Lantern Basin Baths',w:45,h:18,d:53,program:'windbreak arrival and towel store, three connected dry warming and wash chambers, twin rear empty stone basins separated by an outdoor snow court; no water, heat or bathing mechanics',
wings:[{r:[9,1,31,15],y:10},{r:[2,13,42,31],y:13},{r:[3,32,16,50],y:8},{r:[26,32,41,50],y:11}],
walls:[['x',20,2,14,[8]],['z',15,3,41,[17,25]],['x',14,16,30,[23]],['x',29,16,30,[23]],['z',31,3,41,[10,35]]],
rooms:[R('arrival',10,2,19,14),R('towels',21,2,30,14),R('west-warming',3,16,13,30),R('central-dry',15,16,28,30),R('east-washing',30,16,41,30),R('west-basin',4,32,15,49),R('east-basin',27,32,40,49)],
portals:[Q('outside','arrival',15,1),Q('arrival','towels',20,8),Q('arrival','central-dry',17,15),Q('towels','central-dry',25,15),Q('west-warming','central-dry',14,23),Q('central-dry','east-washing',29,23),Q('west-warming','west-basin',10,31),Q('east-washing','east-basin',35,31)],
windows:[[11,1,'north'],[28,1,'north'],[9,6,'west'],[31,6,'east'],[2,18,'west'],[2,27,'west'],[42,18,'east'],[42,27,'east'],[3,36,'west'],[16,36,'east'],[26,37,'west'],[41,37,'east'],[7,50,'south'],[13,50,'south'],[30,50,'south'],[38,50,'south']],
posts:[[12,5],[27,5],[6,20],[10,28],[18,20],[26,27],[34,20],[38,28],[6,34],[13,46],[29,34],[38,46]],
fixtures:[[14,10,'changing-bench','pack4:059'],[25,11,'towel-rack','pack4:057'],[7,25,'warming-bench','pack4:058'],[20,20,'dry-service-table','pack4:058'],[35,25,'wash-bench','pack4:059'],[8,38,'empty-basin-rim','live:stone'],[9,38,'empty-basin-rim','live:stone'],[10,38,'empty-basin-rim','live:stone'],[8,39,'empty-basin-rim','live:stone'],[10,39,'empty-basin-rim','live:stone'],[8,40,'empty-basin-rim','live:stone'],[10,40,'empty-basin-rim','live:stone'],[31,38,'empty-basin-rim','live:stone'],[32,38,'empty-basin-rim','live:stone'],[33,38,'empty-basin-rim','live:stone'],[31,39,'empty-basin-rim','live:stone'],[33,39,'empty-basin-rim','live:stone'],[31,40,'empty-basin-rim','live:stone'],[33,40,'empty-basin-rim','live:stone']]}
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
export function getHearthsSession21Services(){return specs.map(build);}
