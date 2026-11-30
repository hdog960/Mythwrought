// HB3 S22 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'fishing-lodge',biome:'desert',size:'medium',index:4,title:'Saltreed Oasis Net Lodge',w:54,h:19,d:45,program:'long east-west oasis landing hall with an offset northern net loft, south drying gallery, separate southern bait and equipment rooms surrounding an open bank recess; no water or fishing simulation',
wings:[{r:[2,14,51,28],y:12},{r:[12,1,29,13],y:9},{r:[2,29,15,42],y:8},{r:[31,29,51,42],y:11}],
walls:[['z',14,12,29,[20]],['x',17,15,27,[21]],['x',34,15,27,[22]],['z',28,3,50,[9,40]],['x',41,29,41,[35]]],
rooms:[R('net-store',13,2,28,13),R('west-landing',3,15,16,27),R('sorting',18,15,33,27),R('east-landing',35,15,50,27),R('drying',3,29,14,41),R('gear',32,29,40,41),R('bait',42,29,50,41)],
portals:[Q('outside','west-landing',2,21),Q('west-landing','sorting',17,21),Q('net-store','sorting',20,14),Q('sorting','east-landing',34,22),Q('west-landing','drying',9,28),Q('east-landing','gear',40,28),Q('gear','bait',41,35)],
windows:[[14,1,'north'],[25,1,'north'],[12,6,'west'],[29,6,'east'],[5,14,'north'],[46,14,'north'],[2,17,'west'],[2,25,'west'],[51,18,'east'],[51,25,'east'],[2,34,'west'],[15,34,'east'],[31,35,'west'],[51,36,'east'],[7,42,'south'],[12,42,'south'],[35,42,'south'],[47,42,'south']],
posts:[[15,5],[26,8],[6,17],[12,24],[23,19],[30,25],[38,18],[47,25],[6,33],[12,39],[35,33],[46,39]],
fixtures:[[16,9,'net-repair-rack','pack4:057'],[7,19,'landing-bench','pack4:059'],[23,24,'sorting-table','pack4:058'],[45,20,'equipment-rack','pack4:057'],[8,36,'drying-rack','pack4:057'],[35,38,'gear-bench','pack4:059'],[46,33,'bait-table','pack4:058']]},
{category:'harbor-office',biome:'desert',size:'large',index:3,title:'Miragequay Crescent Customs Hall',w:72,h:21,d:57,program:'long north arrival wing, west records wing, east cargo inspection wing and south survey gallery surrounding a genuinely absent central courtyard; side passages connect public and archive wings; no trade or harbor simulation',
wings:[{r:[17,2,55,15],y:12},{r:[3,12,24,47],y:10},{r:[48,12,68,47],y:14},{r:[18,43,55,54],y:11}],
walls:[['x',36,3,14,[8]],['z',15,18,24,[21]],['z',15,48,54,[51]],['z',30,4,23,[12]],['z',31,49,67,[59]],['z',43,18,24,[21]],['z',43,48,55,[52]],['x',37,44,53,[48]]],
rooms:[R('arrival',18,3,35,14),R('dispatch',37,3,54,14),R('west-records',4,16,23,29),R('west-archive',4,31,23,42),R('east-cargo',49,16,67,30),R('east-inspection',49,32,67,42),R('survey',19,44,36,53),R('reports',38,44,54,53)],
portals:[Q('outside','arrival',28,2),Q('arrival','dispatch',36,8),Q('arrival','west-records',21,15),Q('dispatch','east-cargo',51,15),Q('west-records','west-archive',12,30),Q('east-cargo','east-inspection',59,31),Q('west-archive','survey',21,43),Q('east-inspection','reports',52,43),Q('survey','reports',37,48)],
windows:[[21,2,'north'],[32,2,'north'],[40,2,'north'],[51,2,'north'],[3,19,'west'],[3,26,'west'],[3,36,'west'],[3,42,'west'],[24,20,'east'],[24,25,'east'],[24,35,'east'],[24,40,'east'],[48,20,'west'],[48,27,'west'],[48,36,'west'],[48,40,'west'],[68,19,'east'],[68,26,'east'],[68,36,'east'],[68,42,'east'],[24,54,'south'],[32,54,'south'],[43,54,'south'],[51,54,'south']],
posts:[[22,6],[32,10],[42,6],[52,10],[8,19],[20,24],[8,34],[17,39],[53,19],[63,25],[53,35],[63,40],[25,47],[33,50],[43,47],[50,51]],
fixtures:[[25,10,'arrival-bench','pack4:059'],[43,10,'dispatch-table','pack4:058'],[10,23,'records-shelf','pack4:057'],[18,25,'records-table','pack4:058'],[10,36,'archive-shelf','pack4:057'],[16,37,'archive-bench','pack4:059'],[55,23,'cargo-table','pack4:058'],[63,28,'cargo-rack','pack4:057'],[55,39,'inspection-table','pack4:058'],[28,50,'survey-table','pack4:058'],[45,50,'report-rack','pack4:057']]}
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
export function getHearthsSession22Services(){return specs.map(build);}
