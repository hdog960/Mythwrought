// HB3 S34 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'stable',biome:'snow',size:'medium',index:3,title:'Rimebridle Offset Winter Stables',w:53,h:22,d:47,program:'long central sheltered passage with offset east and west unoccupied stall wings, south feed store and northern tack room; inert stalls, no animals or production',
wings:[{r:[19,3,33,40],y:12},{r:[4,10,18,25],y:9},{r:[34,18,48,36],y:13},{r:[9,31,18,40],y:8}],
walls:[['z',15,20,32,[26]],['z',28,20,32,[26]],['x',19,11,24,[20]],['z',17,5,18,[11]],['x',33,19,35,[24]],['z',27,34,47,[41]],['x',19,32,39,[35]]],
rooms:[R('tack',20,4,32,14),R('passage',20,16,32,27),R('feed',20,29,32,39),R('west-stall',5,18,18,24),R('west-rest',5,11,18,16),R('east-stall',34,19,47,26),R('east-rest',34,28,47,35),R('supply',10,32,18,39)],
portals:[Q('outside','tack',26,3),Q('tack','passage',26,15),Q('passage','feed',26,28),Q('passage','west-stall',19,20),Q('west-stall','west-rest',11,17),Q('passage','east-stall',33,24),Q('east-stall','east-rest',41,27),Q('feed','supply',19,35)],
windows:[[22,3,'north'],[30,3,'north'],[19,7,'west'],[33,9,'east'],[4,13,'west'],[4,21,'west'],[9,10,'north'],[15,10,'north'],[9,25,'south'],[15,25,'south'],[19,28,'west'],[38,18,'north'],[45,18,'north'],[48,23,'east'],[48,32,'east'],[38,36,'south'],[45,36,'south'],[9,34,'west'],[13,31,'north'],[13,40,'south'],[23,40,'south'],[30,40,'south']],
posts:[[22,7],[30,11],[22,20],[30,24],[22,32],[30,37],[7,14],[15,15],[7,21],[15,23],[37,22],[45,24],[37,31],[45,33],[12,34],[15,37]],
fixtures:[[26,9,'tack-rack','pack4:057'],[26,22,'passage-bench','pack4:059'],[26,34,'feed-rack','pack4:057'],[11,21,'west-feed-rack','pack4:057'],[11,13,'west-tack-rack','pack4:057'],[41,22,'east-feed-rack','pack4:057'],[41,31,'east-tack-rack','pack4:057'],[14,36,'supply-table','pack4:058']]},
{category:'harbor-office',biome:'enchanted-forest',size:'medium',index:2,title:'Willowquay Tidal Ledger House',w:50,h:23,d:45,program:'low transverse receiving hall, north chart and south archive wings separated by open exterior recesses, offset eastern inspection chamber; no live shipping or water simulation',
wings:[{r:[4,18,40,30],y:11},{r:[9,4,24,17],y:9},{r:[25,31,40,40],y:13},{r:[41,19,46,27],y:8}],
walls:[['x',17,19,29,[24]],['x',30,19,29,[24]],['z',18,10,16,[13]],['z',10,10,23,[16]],['z',30,31,39,[35]],['x',40,20,26,[23]]],
rooms:[R('receiving',5,19,16,29),R('ledger',18,19,29,29),R('dispatch',31,19,39,29),R('chart',10,11,23,17),R('chart-store',10,5,23,9),R('archive',26,31,39,39),R('inspection',41,20,45,26)],
portals:[Q('outside','receiving',4,24),Q('receiving','ledger',17,24),Q('ledger','dispatch',30,24),Q('receiving','chart',13,18),Q('chart','chart-store',16,10),Q('dispatch','archive',35,30),Q('dispatch','inspection',40,23)],
windows:[[4,21,'west'],[4,28,'west'],[7,18,'north'],[7,30,'south'],[14,30,'south'],[21,30,'south'],[27,18,'north'],[35,18,'north'],[9,8,'west'],[13,4,'north'],[20,4,'north'],[24,8,'east'],[9,14,'west'],[24,14,'east'],[25,34,'west'],[40,35,'east'],[29,40,'south'],[37,40,'south'],[46,22,'east'],[46,26,'east'],[43,19,'north'],[43,27,'south']],
posts:[[7,21],[14,27],[20,21],[27,27],[33,21],[37,27],[12,7],[21,8],[12,14],[21,15],[29,34],[37,37],[43,24]],
fixtures:[[11,24,'receiving-bench','pack4:059'],[24,24,'ledger-table','pack4:058'],[35,24,'dispatch-table','pack4:058'],[16,14,'chart-table','pack4:058'],[16,7,'chart-rack','pack4:057'],[35,35,'archive-rack','pack4:057'],[43,22,'inspection-table','pack4:058']]}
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
export function getHearthsSession34Services(){return specs.map(build);}
