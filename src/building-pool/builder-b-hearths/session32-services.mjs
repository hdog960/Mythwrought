// HB3 S32 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
{category:'farm-barn',biome:'snow',size:'large',index:2,title:'Winterthresh Three-Ridge Granary',w:68,h:25,d:57,program:'long sheltered cross hall with offset north seed and south grain wings, west repair shed and east receiving annex; dry inert winter storage',
wings:[{r:[8,20,57,34],y:13},{r:[15,3,32,19],y:11},{r:[35,35,54,51],y:14},{r:[3,23,7,32],y:8},{r:[58,22,63,32],y:9}],
walls:[['x',23,21,33,[27]],['x',40,21,33,[27]],['z',20,16,22,[19]],['z',11,16,31,[24]],['z',34,41,53,[47]],['z',43,36,53,[47]],['x',8,24,31,[27]],['x',57,23,31,[27]]],
rooms:[R('repair',4,24,7,31),R('west-hall',9,21,22,33),R('threshing',24,21,39,33),R('east-hall',41,21,56,33),R('receiving',58,23,62,31),R('seed-sort',16,12,31,19),R('seed-store',16,4,31,10),R('grain-sort',36,35,53,42),R('grain-store',36,44,53,50)],
portals:[Q('outside','repair',3,27),Q('repair','west-hall',8,27),Q('west-hall','threshing',23,27),Q('threshing','east-hall',40,27),Q('east-hall','receiving',57,27),Q('west-hall','seed-sort',19,20),Q('seed-sort','seed-store',24,11),Q('east-hall','grain-sort',47,34),Q('grain-sort','grain-store',47,43)],
windows:[[3,25,'west'],[5,23,'north'],[5,32,'south'],[10,20,'north'],[10,34,'south'],[18,34,'south'],[28,34,'south'],[35,20,'north'],[45,20,'north'],[53,20,'north'],[57,21,'east'],[63,25,'east'],[63,30,'east'],[60,22,'north'],[60,32,'south'],[20,3,'north'],[28,3,'north'],[15,8,'west'],[32,8,'east'],[15,16,'west'],[32,16,'east'],[35,39,'west'],[54,39,'east'],[35,47,'west'],[54,47,'east'],[40,51,'south'],[50,51,'south']],
posts:[[6,29],[12,23],[19,31],[27,23],[35,31],[44,23],[53,31],[61,29],[19,7],[28,9],[19,15],[28,17],[39,38],[51,40],[39,46],[51,48]],
fixtures:[[5,26,'repair-rack','pack4:057'],[15,27,'west-bench','pack4:059'],[31,27,'threshing-table','pack4:058'],[49,27,'east-table','pack4:058'],[60,26,'receiving-rack','pack4:057'],[24,16,'seed-sort-table','pack4:058'],[24,7,'seed-store-rack','pack4:057'],[47,39,'grain-sort-table','pack4:058'],[47,47,'grain-store-rack','pack4:057']]},
{category:'lighthouse',biome:'desert',size:'large',index:3,title:'Sunspoke Terraced Beacon Court',w:64,h:32,d:58,program:'three offset dry courtyard wings around a tall eastern beacon core, western landing gallery and separate south signal stores; unpowered non-traversable upper core',
wings:[{r:[4,19,23,39],y:9},{r:[24,10,40,44],y:13},{r:[41,4,57,24],y:24},{r:[41,31,60,44],y:10},{r:[24,45,39,53],y:8}],
walls:[['x',23,20,38,[28]],['z',25,25,39,[32]],['x',40,11,24,[17]],['x',40,32,43,[37]],['z',44,25,38,[32]],['z',34,5,22,[14]],['z',15,42,56,[49]]],
rooms:[R('landing',5,20,22,33),R('west-store',5,35,22,38),R('charts',24,11,39,24),R('keepers',24,26,39,43),R('beacon-tools',41,5,56,14),R('beacon-base',41,16,56,23),R('signal-store',41,32,59,43),R('south-store',25,45,38,52)],
portals:[Q('outside','landing',4,28),Q('landing','keepers',23,28),Q('landing','west-store',14,34),Q('keepers','charts',32,25),Q('charts','beacon-base',40,17),Q('beacon-base','beacon-tools',49,15),Q('keepers','signal-store',40,37),Q('keepers','south-store',32,44)],
windows:[[4,23,'west'],[4,35,'west'],[10,19,'north'],[19,19,'north'],[10,39,'south'],[19,39,'south'],[24,14,'west'],[28,10,'north'],[36,10,'north'],[41,7,'west'],[46,4,'north'],[53,4,'north'],[57,9,'east'],[57,19,'east'],[48,24,'south'],[55,24,'south'],[40,27,'east'],[24,41,'west'],[45,31,'north'],[53,31,'north'],[60,35,'east'],[60,41,'east'],[47,44,'south'],[55,44,'south'],[24,48,'west'],[39,48,'east'],[28,53,'south'],[35,53,'south']],
posts:[[8,23],[19,25],[8,31],[19,36],[27,14],[36,20],[27,29],[36,39],[45,8],[54,11],[45,19],[54,21],[45,35],[56,40],[28,48],[36,50]],
fixtures:[[14,25,'landing-bench','pack4:059'],[14,36,'west-store-rack','pack4:057'],[32,18,'chart-table','pack4:058'],[32,34,'keeper-bench','pack4:059'],[49,10,'beacon-tools-rack','pack4:057'],[49,20,'beacon-base-table','pack4:058'],[51,37,'signal-table','pack4:058'],[32,49,'south-store-rack','pack4:057']]}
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
export function getHearthsSession32Services(){return specs.map(build);}
