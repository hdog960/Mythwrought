// S15 independent owned lighthouse coordinate plans. No runtime or shared placement.
const specs=[
 {biome:'desert',size:'small',index:4,title:'Amberstar Forked Dune Beacon',w:44,d:38,h:24,parts:[[5,3,19,13],[13,14,35,25],[4,20,12,31],[13,26,23,32]],entry:[10,3],stair:{x:19,z:19,n:8},gallery:[27,16,34,24],posts:[[29,17],[32,17],[29,23],[32,23]],rooms:[['arrival',6,4,18,12],['west-chart',14,15,18,24],['signal-prep',28,15,34,18],['archive',5,21,11,30],['rest',14,27,22,31]],program:'Forked arrival, chart court, west archive and grounded east ascending signal gallery.'},
 {biome:'snow',size:'medium',index:2,title:'Frostquill Bent-Ridge Beacon',w:61,d:59,h:29,parts:[[8,3,26,18],[19,19,50,34],[9,28,18,44],[19,35,31,51],[39,35,50,44],[32,8,43,18],[27,13,31,18]],entry:[16,3],stair:{x:27,z:26,n:10},gallery:[37,22,49,33],posts:[[39,23],[47,23],[39,32],[47,32]],rooms:[['arrival',9,4,25,17],['west-chart',20,20,26,25],['east-signal-prep',38,20,49,25],['west-supply',10,29,17,43],['south-rest',20,36,30,50],['east-reserve',40,36,49,43],['north-records',33,9,42,17]],program:'Bent ridge arrival, west supply return, southern rest wing, east covered signal platform and north record room.'}
];
const K=(x,y,z)=>[x,y,z].join(','),F=(x,z)=>[x,z].join(','),dirs=[[1,0],[-1,0],[0,1],[0,-1]],full=[0,0,0,1,1,1];
function build(s){
 const mask=new Set(),m=new Map();for(const [a,b,c,d] of s.parts)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)mask.add(F(x,z));
 const has=(x,z)=>mask.has(F(x,z));
 const put=(x,y,z,role,asset='live:stone',orientation='none',extra={})=>{if([x,y,z].some((v,i)=>v<0||v>=[s.w,s.h,s.d][i]))throw Error('bounds');m.set(K(x,y,z),{at:[x,y,z],role,asset,orientation,occupancy:asset.startsWith('live:')?{kind:'full-cell',bounds:full}:{kind:'unresolved',bounds:null,reason:'Exact physical producer and controller integration pending'},...extra});};
 const roof=s.biome==='snow'?'pack3:025':'pack3:023';
 for(const k of mask){const [x,z]=k.split(',').map(Number);put(x,0,z,'foundation');if(dirs.some(([a,b])=>!has(x+a,z+b)))for(let y=1;y<=5;y++)put(x,y,z,'wall','pack2:013');put(x,6,z,'support','pack2:013','none',{roofBacking:true});put(x,7,z,'roof',roof);}
 for(const x of [s.entry[0],s.entry[0]+1])for(let y=1;y<=3;y++)m.delete(K(x,y,s.entry[1]));
 for(const k of mask){const [x,z]=k.split(',').map(Number),edge=dirs.filter(([a,b])=>!has(x+a,z+b));if(edge.length===1&&(x+3*z)%11===0&&m.get(K(x,3,z))?.role==='wall'&&Math.abs(z-s.stair.z)>2){const [a,b]=edge[0];put(x,3,z,'window','pack4:030',a===1?'east':a===-1?'west':b===1?'south':'north');}}
 const {x:rx,z:rz,n}=s.stair,gy=n+1,[a,b,c,d]=s.gallery;
 for(let i=0;i<n;i++)for(const z of [rz,rz+1]){const x=rx+i,y=1+i;if(!has(x,z))throw Error('stair outside ground');for(let h=1;h<s.h;h++)m.delete(K(x,h,z));for(let h=1;h<y;h++)put(x,h,z,'support');put(x,y,z,'stair','pack2:017','west',{joineryRotation:3,variant:'lower'});}
 for(let i=0;i<n;i++)for(const z of [rz-1,rz+2]){const x=rx+i,y=1+i;for(let h=1;h<=y+1;h++)put(x,h,z,'support');}
 for(const [x,z] of s.posts)for(let y=1;y<gy;y++)put(x,y,z,'support');
 for(let x=a;x<=c;x++)for(let z=b;z<=d;z++){put(x,gy-1,z,'floor');if(x===a||x===c||z===b||z===d)for(let y=gy;y<=gy+4;y++)if(!(x===a&&[rz,rz+1].includes(z)&&y<=gy+2))put(x,y,z,'wall','pack2:013');put(x,gy+5,z,'support','pack2:013','none',{roofBacking:true});put(x,gy+6,z,'roof',roof);}
 for(let y=gy+7;y<gy+11;y++)put(c,y,d,'support');put(c,gy+11,d,'decoration','live:crystal');
 const walkable=[...mask].map(k=>k.split(',').map(Number)).filter(([x,z])=>[1,2,3].every(y=>!m.has(K(x,y,z)))).map(([x,z])=>[x,1,z]);
 const set=new Set(walkable.map(v=>v.join(','))),start=[s.entry[0],1,s.entry[1]],q=[start],seen=new Set([start.join(',')]);for(let i=0;i<q.length;i++)for(const [dx,dz] of dirs){const t=[q[i][0]+dx,1,q[i][2]+dz],k=t.join(',');if(set.has(k)&&!seen.has(k)){seen.add(k);q.push(t);}}if(seen.size!==set.size)throw Error('ground disconnected '+seen.size+'/'+set.size);
 const rooms=s.rooms.map(([id,x0,z0,x1,z1])=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]})),portals=[{from:'outside',to:rooms[0].id,at:start,passable:true,opening:'two-wide three-high entry'}];
 for(const room of rooms.slice(1)){const at=walkable.find(v=>v.every((n,i)=>n>=room.min[i]&&n<room.max[i]));if(!at)throw Error('room unreachable');portals.push({from:rooms[0].id,to:room.id,at,passable:true,opening:'open connected interior zone'});}
 const approach=[rx-1,1,rz];if(!set.has(approach.join(',')))throw Error('approach blocked');
 const path=[[rx-.3,1,rz+.5]];for(let i=0;i<n;i++)path.push([rx+i+.2,i+1.5,rz+.5],[rx+i+.7,i+2,rz+.5]);path.push([a+.5,gy,rz+.5],[a+1.5,gy,rz+.5],[a+1.5,gy,d-1.5]);
 const dependencies=[...new Set([...m.values()].filter(x=>!x.asset.startsWith('live:')).map(x=>x.asset))].sort().map(asset=>({asset,status:'unresolved',requires:['actual physical producer, controller, structural load and creator acceptance']}));
 return {schema:'mythwrought.building-pool.roadmap-1.v1',id:['r1','lighthouse',s.biome,s.size,String(s.index).padStart(3,'0')].join(':'),category:'lighthouse',biome:s.biome,size:s.size,index:s.index,title:s.title,status:'candidate',frame:'local-x-east-y-up-z-south',footprint:{width:s.w,height:s.h,depth:s.d},placements:[...m.values()],walkable,rooms,portals,dependencies,footprintReservations:[],architecturalIdentity:{program:s.program,sourceParts:s.parts,sourceOnly:true,creatorApproval:false,structuralApproval:false,weatherproofApproval:false},upperNavigation:{room:{id:'signal-gallery',min:[a+1,gy,b+1],max:[c,gy+5,d]},approach,path,stairTreads:n*2,controllerQualified:false},worldPlacement:false,liveIntegration:false};
}
export function getBuilder2Session15Lighthouses(){return specs.map(build);}
