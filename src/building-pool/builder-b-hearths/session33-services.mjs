// HB3 S33 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'farm-barn',biome:'enchanted-forest',size:'medium',index:2,title:'Mosswhorl Staggered Seed Barn',w:49,h:22,d:45,program:'north-south central sorting spine, northeast seed archive and offset southwest repair chamber, separate north and south loading rooms; no live crops or storage mechanics',
wings:[{r:[17,3,32,39],y:12},{r:[33,7,45,21],y:14},{r:[4,23,16,40],y:9},{r:[33,30,41,39],y:8}],
walls:[['z',15,18,31,[25]],['z',28,18,31,[25]],['x',32,8,20,[11]],['z',14,34,44,[39]],['x',17,24,39,[33]],['z',31,5,16,[10]],['x',32,31,38,[35]]],
rooms:[R('receiving',18,4,31,14),R('sorting',18,16,31,27),R('dispatch',18,29,31,38),R('seed-store',33,8,44,13),R('seed-prep',33,15,44,20),R('repair',5,24,16,30),R('repair-store',5,32,16,39),R('tool-annex',33,31,40,38)],
portals:[Q('outside','receiving',25,3),Q('receiving','sorting',25,15),Q('sorting','dispatch',25,28),Q('receiving','seed-store',32,11),Q('seed-store','seed-prep',39,14),Q('dispatch','repair-store',17,33),Q('repair-store','repair',10,31),Q('dispatch','tool-annex',32,35)],
windows:[[20,3,'north'],[29,3,'north'],[17,8,'west'],[17,18,'west'],[32,24,'east'],[37,7,'north'],[42,7,'north'],[45,10,'east'],[45,18,'east'],[37,21,'south'],[42,21,'south'],[4,27,'west'],[4,36,'west'],[8,23,'north'],[13,23,'north'],[8,40,'south'],[13,40,'south'],[21,39,'south'],[29,39,'south'],[36,30,'north'],[41,34,'east'],[37,39,'south']],
posts:[[20,7],[29,11],[20,20],[29,24],[20,32],[29,36],[36,10],[42,12],[36,17],[42,19],[7,27],[13,28],[7,35],[13,37],[36,33],[38,37]],
fixtures:[[25,9,'receiving-bench','pack4:059'],[25,21,'sorting-table','pack4:058'],[25,34,'dispatch-table','pack4:058'],[39,10,'seed-rack','pack4:057'],[39,18,'seed-prep-table','pack4:058'],[10,27,'repair-table','pack4:058'],[10,36,'repair-rack','pack4:057'],[37,35,'tool-rack','pack4:057']]},
{category:'fishing-lodge',biome:'mountain',size:'small',index:2,title:'Cragfin Stepped Landing Lodge',w:42,h:20,d:37,program:'offset west-east landing and sorting halls, north dry-tackle wing and lower southwest net annex; inert upland fishery fittings without water or production simulation',
wings:[{r:[3,13,17,27],y:9},{r:[18,11,34,27],y:12},{r:[23,3,34,10],y:8},{r:[7,28,23,33],y:8}],
walls:[['x',17,14,26,[23]],['z',19,19,33,[27]],['z',11,24,33,[28]],['z',27,8,16,[12]],['x',17,29,32,[30]]],
rooms:[R('landing',4,14,16,26),R('sorting',18,12,33,18),R('dispatch',18,20,33,26),R('tackle',24,4,33,10),R('net-repair',8,28,16,32),R('net-store',18,28,22,32)],
portals:[Q('outside','landing',3,20),Q('landing','dispatch',17,23),Q('dispatch','sorting',27,19),Q('sorting','tackle',28,11),Q('landing','net-repair',12,27),Q('net-repair','net-store',17,30)],
windows:[[3,16,'west'],[3,24,'west'],[8,13,'north'],[14,13,'north'],[18,12,'west'],[20,11,'north'],[27,3,'north'],[32,3,'north'],[23,6,'west'],[34,7,'east'],[34,15,'east'],[34,24,'east'],[29,27,'south'],[7,30,'west'],[11,33,'south'],[20,33,'south'],[23,30,'east']],
posts:[[6,16],[14,18],[6,24],[14,25],[21,14],[31,16],[21,23],[31,25],[26,6],[31,8],[10,30],[20,31]],
fixtures:[[10,20,'landing-bench','pack4:059'],[27,15,'sorting-table','pack4:058'],[27,23,'dispatch-table','pack4:058'],[28,7,'tackle-rack','pack4:057'],[13,30,'net-table','pack4:058'],[19,30,'net-store-rack','pack4:057']]}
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
export function getHearthsSession33Services(){return specs.map(build);}
