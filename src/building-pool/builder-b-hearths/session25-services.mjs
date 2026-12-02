// HB3 S25 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'farm-barn',biome:'snow',size:'medium',index:3,title:'Snowbarley Stepped Granary',w:46,h:19,d:51,program:'sheltered northern seed receiving, offset transverse threshing hall, two southward drying and tool wings around a snow recess; inert grain and equipment furnishings',
wings:[{r:[3,1,24,14],y:9},{r:[3,15,42,29],y:13},{r:[3,30,17,47],y:10},{r:[26,30,42,42],y:11}],
walls:[['x',13,2,13,[7]],['z',14,4,23,[8,19]],['x',20,15,28,[22]],['z',29,4,41,[10,33]]],
rooms:[R('arrival',4,2,12,13),R('seed-store',14,2,23,13),R('threshing',4,15,19,28),R('sorting',21,16,41,28),R('drying',4,30,16,46),R('tools',27,30,41,41)],
portals:[Q('outside','arrival',8,1),Q('arrival','seed-store',13,7),Q('arrival','threshing',8,14),Q('seed-store','threshing',19,14),Q('threshing','sorting',20,22),Q('threshing','drying',10,29),Q('sorting','tools',33,29)],
windows:[[6,1,'north'],[20,1,'north'],[3,5,'west'],[24,5,'east'],[30,15,'north'],[38,15,'north'],[3,19,'west'],[3,26,'west'],[42,19,'east'],[42,26,'east'],[3,34,'west'],[3,42,'west'],[17,35,'east'],[17,43,'east'],[26,34,'west'],[42,35,'east'],[8,47,'south'],[14,47,'south'],[31,42,'south'],[38,42,'south']],
posts:[[7,4],[19,4],[7,19],[15,25],[25,19],[36,25],[7,34],[13,43],[30,33],[38,39]],
fixtures:[[8,10,'arrival-bench','pack4:059'],[18,10,'seed-rack','pack4:057'],[10,23,'threshing-table','pack4:058'],[31,23,'sorting-table','pack4:058'],[9,39,'drying-rack','pack4:057'],[35,37,'tool-rack','pack4:057']]},
{category:'harbor-office',biome:'desert',size:'medium',index:4,title:'Amberquay Offset Survey Office',w:52,h:19,d:43,program:'long public counter wing joined to two offset archive and cargo survey wings, with open side recesses and a separate rear dispatch chamber; no trade or water simulation',
wings:[{r:[2,12,48,26],y:12},{r:[25,1,48,11],y:9},{r:[2,27,20,40],y:10},{r:[31,27,48,36],y:8}],
walls:[['x',36,2,10,[6]],['z',12,26,47,[30,42]],['x',17,13,25,[19]],['x',33,13,25,[20]],['z',26,3,47,[10,40]]],
rooms:[R('arrival',26,2,35,11),R('archive',37,2,47,11),R('west-survey',3,13,16,25),R('public-counter',18,13,32,25),R('cargo-records',34,13,47,25),R('dispatch',3,27,19,39),R('inspection',32,27,47,35)],
portals:[Q('outside','arrival',30,1),Q('arrival','archive',36,6),Q('arrival','public-counter',30,12),Q('archive','cargo-records',42,12),Q('west-survey','public-counter',17,19),Q('public-counter','cargo-records',33,20),Q('west-survey','dispatch',10,26),Q('cargo-records','inspection',40,26)],
windows:[[28,1,'north'],[43,1,'north'],[25,5,'west'],[48,5,'east'],[5,12,'north'],[13,12,'north'],[21,12,'north'],[2,16,'west'],[2,23,'west'],[48,16,'east'],[48,23,'east'],[2,31,'west'],[2,37,'west'],[20,31,'east'],[20,37,'east'],[31,31,'west'],[48,31,'east'],[7,40,'south'],[16,40,'south'],[36,36,'south'],[44,36,'south']],
posts:[[29,4],[43,4],[6,15],[12,23],[23,15],[28,23],[38,15],[44,23],[6,30],[15,37],[35,30],[44,33]],
fixtures:[[30,8,'arrival-bench','pack4:059'],[43,8,'archive-rack','pack4:057'],[9,20,'survey-table','pack4:058'],[25,20,'counter-table','pack4:058'],[42,20,'cargo-rack','pack4:057'],[11,34,'dispatch-table','pack4:058'],[39,32,'inspection-bench','pack4:059']]}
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
export function getHearthsSession25Services(){return specs.map(build);}
