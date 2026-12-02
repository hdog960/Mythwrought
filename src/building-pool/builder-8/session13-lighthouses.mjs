// Builder 8 S13 two independently authored source plans. Frozen Builder 7 S09 coordinate compiler adapted only for owned variant 003; reservation 7333262567.
const SPECS=[
  {
    "biome": "temperate",
    "size": "medium",
    "title": "Alderquay Three-Terrace River Signal House",
    "width": 47,
    "height": 31,
    "depth": 39,
    "tower": [
      12,
      11,
      30,
      28
    ],
    "parts": [
      [
        12,
        11,
        30,
        28
      ],
      [
        4,
        13,
        11,
        20
      ],
      [
        31,
        20,
        42,
        33
      ],
      [
        17,
        3,
        26,
        10
      ],
      [
        12,
        29,
        22,
        35
      ]
    ],
    "entry": [
      20,
      3
    ],
    "stairsZ": [
      14,
      24,
      17
    ],
    "program": "Three rising source stair flights in a broad river beacon, northern arrival pavilion, west charts wing, east keeper annex and rear dry observation shelter. No navigation, light or water runtime."
  },
  {
    "biome": "desert",
    "size": "small",
    "title": "Duneglass Two-Rise Caravan Beacon",
    "width": 33,
    "height": 24,
    "depth": 32,
    "tower": [
      10,
      10,
      22,
      22
    ],
    "parts": [
      [
        10,
        10,
        22,
        22
      ],
      [
        13,
        3,
        20,
        9
      ],
      [
        4,
        17,
        9,
        25
      ],
      [
        23,
        12,
        29,
        17
      ],
      [
        16,
        23,
        22,
        27
      ]
    ],
    "entry": [
      15,
      3
    ],
    "stairsZ": [
      13,
      19
    ],
    "program": "Two rising galleries in a compact desert signal shaft with offset chart alcove, northern vestibule, rear dry lookout and narrow east sheltered niche. No live light or caravan simulation."
  }
];
function build(s){const k=(x,y,z)=>[x,y,z].join(","),cells=new Map(),mask=new Set(),[a,b,c,d]=s.tower,L=s.stairsZ.length,top=L*7,dirs=[[1,0],[-1,0],[0,1],[0,-1]],tower=(x,z)=>x>=a&&x<=c&&z>=b&&z<=d,has=(x,y,z)=>cells.has(k(x,y,z));function put(x,y,z,role,asset="live:stone",orientation="none",extra={}){const id=k(x,y,z);if(cells.has(id)||[x,y,z].some((n,i)=>n<0||n>=[s.width,s.height,s.depth][i]))throw Error("duplicate/bounds "+id);cells.set(id,{at:[x,y,z],role,asset,orientation,occupancy:asset.startsWith("live:")?{kind:"full-cell",bounds:[0,0,0,1,1,1]}:{kind:"unresolved",bounds:null,reason:"Exact producer and native installation remain pending"},...extra})}
for(const [x0,z0,x1,z1] of s.parts)for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)mask.add(k(x,0,z));const border=(x,z)=>dirs.some(([dx,dz])=>!mask.has(k(x+dx,0,z+dz)));for(const q of mask){const [x,,z]=q.split(",").map(Number);put(x,0,z,"foundation");if(border(x,z))for(let y=1;y<=5;y++)if(!(z===s.entry[1]&&[s.entry[0],s.entry[0]+1].includes(x)&&y<=3))put(x,y,z,"wall");}
const flights=s.stairsZ.map((z,n)=>Array.from({length:8},(_,i)=>[a+(n%2?9-i:2+i),7*n+i,z]));const holes=new Set();for(const f of flights)for(const [x,y,z] of f.slice(3,7))holes.add(k(x,Math.ceil(y/7)*7,z));for(let n=1;n<=L;n++)for(let x=a+1;x<c;x++)for(let z=b+1;z<d;z++)if(!holes.has(k(x,n*7,z)))put(x,n*7,z,"floor","live:wood","none",{deck:n});
for(let y=1;y<=top+4;y++)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++){if(x!==a&&x!==c&&z!==b&&z!==d||has(x,y,z))continue;if(y<=5&&!border(x,z))continue;const face=x===a?"west":x===c?"east":z===b?"north":"south",window=y>7&&y%7===3&&((x===a||x===c)?z>b&&z<d&&z%4===0:x>a&&x<c&&x%4===0);put(x,y,z,window?"window":"wall",window?"pack4:030":"live:stone",window?face:"none");}
for(let n=0;n<L;n++)for(let i=1;i<7;i++){const [x,y,z]=flights[n][i];for(let h=n*7+1;h<=y;h++)put(x,h,z,h===y?"stair":"support","live:stone","none",{flight:n});}
for(const q of mask){const [x,,z]=q.split(",").map(Number);if(!tower(x,z)){put(x,6,z,"support","pack2:013");put(x,7,z,"roof","pack3:023");}}
for(let x=a;x<=c;x++)for(let z=b;z<=d;z++){put(x,top+5,z,"support","pack2:013","none",{roofBacking:true});put(x,top+6,z,"roof","pack3:023","none",{beaconCap:true});}
const clear=(x,y,z)=>[0,1,2].every(dy=>!has(x,y+dy,z)),walk=new Map(),w=p=>walk.set(p.join(","),p),surface=new Set();const addSurface=p=>{w(p);surface.add(p.join(","))};for(const q of mask){const [x,,z]=q.split(",").map(Number);if(clear(x,1,z))addSurface([x,1,z]);}for(let n=1;n<=L;n++)for(let x=a+1;x<c;x++)for(let z=b+1;z<d;z++)if(has(x,n*7,z)&&clear(x,n*7+1,z))addSurface([x,n*7+1,z]);
const witnesses=[];for(let n=0;n<L;n++){const route=[],transitions=[];for(let i=0;i<8;i++){const [x,y,z]=flights[n][i];if(!has(x,y,z)||!clear(x,y+1,z))throw Error("blocked flight "+n+"/"+i);const p=[x,y+1,z];addSurface(p);route.push(p);if(i){const prev=route[i-1],transit=[prev[0],prev[1]+1,prev[2]];if(!clear(...transit))throw Error("transition headspace "+transit);w(transit);transitions.push(transit);}}witnesses.push({flight:n,route,transitions,rise:7,run:7,stepHeight:1,nativeLocomotionCertified:false});}
const start=[s.entry[0],1,s.entry[1]],seen=new Set([start.join(",")]),queue=[start];for(let i=0;i<queue.length;i++)for(let a=0;a<3;a++)for(const sign of [-1,1]){const p=[...queue[i]];p[a]+=sign;const q=p.join(",");if(walk.has(q)&&!seen.has(q)){seen.add(q);queue.push(p)}}if(seen.size!==walk.size)throw Error("disconnected "+s.title+" "+seen.size+"/"+walk.size);
const rooms=[{id:"ground",min:[0,1,0],max:[s.width,6,s.depth]}],portals=[{from:"outside",to:"ground",at:start,passable:true}];for(let n=1;n<=L;n++){rooms.push({id:"deck"+n,min:[a+1,n*7+1,b+1],max:[c,n*7+5,d]});portals.push({from:n===1?"ground":"deck"+(n-1),to:"deck"+n,at:witnesses[n-1].route.at(-1),passable:true,opening:"ascending source stair route"});}
const dependencies=[...new Set([...cells.values()].filter(v=>!v.asset.startsWith("live:")).map(v=>v.asset))].sort().map(asset=>({asset,status:"unresolved",requires:["exact producer bounds and native collision, load, weather and creator acceptance"]}));return {schema:"mythwrought.building-pool.roadmap-1.v1",id:["r1","lighthouse",s.biome,s.size,"003"].join(":"),category:"lighthouse",biome:s.biome,size:s.size,index:3,title:s.title,status:"candidate",frame:"local-x-east-y-up-z-south",footprint:{width:s.width,height:s.height,depth:s.depth},placements:[...cells.values()],walkable:[...walk.values()],rooms,portals,dependencies,footprintReservations:[],architecturalIdentity:{program:s.program,sourceParts:s.parts,sourceOnly:true,creatorApproval:false,structuralApproval:false,weatherproofApproval:false,upperTowerAccess:"source-only step and clearance witnesses",signalLightEnabled:false,routeWitnesses:witnesses,supportedSurfaceCount:surface.size,transitionOnlyCount:walk.size-surface.size},worldPlacement:false,liveIntegration:false}}
export function getBuilder8Session13Lighthouses(){return SPECS.map(build)}
