// Builder 1 S10 independently coordinate-authored source candidates; scoped reservation 7330442289. Exact S09 compiler retained; no registration.
const SPECS=[
  {
    "category": "fishing-lodge",
    "biome": "temperate",
    "size": "medium",
    "index": 4,
    "title": "Willowtide Forked Net Exchange",
    "width": 60,
    "height": 14,
    "depth": 50,
    "program": "Long northern landing and sorting nave, off-axis western dry net court, narrow south gear spine, broad southeast mending gallery; static shelter and gear storage only, no fishing logic or shoreline registration.",
    "parts": [
      [
        6,
        8,
        48,
        19
      ],
      [
        19,
        19,
        33,
        43
      ],
      [
        33,
        28,
        54,
        42
      ],
      [
        3,
        20,
        19,
        29
      ]
    ],
    "walls": [
      [
        "x",
        30,
        8,
        18,
        [
          12,
          13
        ]
      ],
      [
        "z",
        19,
        19,
        33,
        [
          25,
          26
        ]
      ],
      [
        "x",
        19,
        20,
        29,
        [
          23,
          24
        ]
      ],
      [
        "x",
        33,
        28,
        42,
        [
          34,
          35
        ]
      ]
    ],
    "entry": [
      10,
      8
    ],
    "rooms": [
      [
        "landing",
        7,
        9,
        29,
        18
      ],
      [
        "sorting",
        31,
        9,
        47,
        18
      ],
      [
        "gear-spine",
        20,
        20,
        32,
        42
      ],
      [
        "net-court",
        4,
        21,
        18,
        28
      ],
      [
        "mending-gallery",
        34,
        29,
        53,
        41
      ]
    ],
    "portals": [
      [
        "outside",
        "landing",
        10,
        8
      ],
      [
        "landing",
        "sorting",
        30,
        12
      ],
      [
        "landing",
        "gear-spine",
        25,
        19
      ],
      [
        "gear-spine",
        "net-court",
        19,
        23
      ],
      [
        "gear-spine",
        "mending-gallery",
        33,
        34
      ]
    ],
    "posts": [
      [
        9,
        11
      ],
      [
        25,
        16
      ],
      [
        35,
        12
      ],
      [
        45,
        16
      ],
      [
        22,
        22
      ],
      [
        29,
        40
      ],
      [
        7,
        25
      ],
      [
        48,
        32
      ],
      [
        50,
        39
      ]
    ],
    "fixtures": [
      [
        8,
        17,
        "pack4:058",
        "landing-bench"
      ],
      [
        46,
        11,
        "pack4:057",
        "sorting-storage"
      ],
      [
        21,
        39,
        "pack4:057",
        "gear-storage"
      ],
      [
        5,
        27,
        "pack4:059",
        "net-table"
      ],
      [
        52,
        40,
        "pack4:059",
        "mending-table"
      ]
    ],
    "basins": []
  },
  {
    "category": "lighthouse",
    "biome": "desert",
    "size": "medium",
    "index": 3,
    "title": "Sunspire Offset Windwatch",
    "width": 60,
    "height": 24,
    "depth": 54,
    "program": "Staggered northern arrival hall, diagonal signal spine, southwestern shelter wing, southern records room and eastern watch porch surrounding a solid tapered unlit signal marker. Source-only ground-level circulation; upper access, lamp operation, terrain seating and structural acceptance remain unresolved.",
    "parts": [
      [
        8,
        7,
        37,
        21
      ],
      [
        25,
        21,
        45,
        37
      ],
      [
        8,
        31,
        25,
        48
      ],
      [
        45,
        27,
        53,
        35
      ],
      [
        25,
        37,
        38,
        48
      ]
    ],
    "walls": [
      [
        "z",
        21,
        25,
        37,
        [
          30,
          31
        ]
      ],
      [
        "x",
        25,
        31,
        48,
        [
          33,
          34
        ]
      ],
      [
        "x",
        45,
        27,
        35,
        [
          30,
          31
        ]
      ],
      [
        "z",
        37,
        26,
        38,
        [
          29,
          30
        ]
      ]
    ],
    "entry": [
      16,
      7
    ],
    "rooms": [
      [
        "arrival",
        9,
        8,
        36,
        20
      ],
      [
        "signal-spine",
        26,
        22,
        44,
        36
      ],
      [
        "shelter",
        9,
        32,
        24,
        47
      ],
      [
        "watch-porch",
        46,
        28,
        52,
        34
      ],
      [
        "records",
        26,
        38,
        37,
        47
      ]
    ],
    "portals": [
      [
        "outside",
        "arrival",
        16,
        7
      ],
      [
        "arrival",
        "signal-spine",
        30,
        21
      ],
      [
        "signal-spine",
        "shelter",
        25,
        33
      ],
      [
        "signal-spine",
        "watch-porch",
        45,
        30
      ],
      [
        "signal-spine",
        "records",
        29,
        37
      ]
    ],
    "posts": [
      [
        12,
        10
      ],
      [
        32,
        17
      ],
      [
        28,
        25
      ],
      [
        42,
        34
      ],
      [
        12,
        35
      ],
      [
        20,
        44
      ],
      [
        49,
        29
      ],
      [
        35,
        45
      ]
    ],
    "fixtures": [
      [
        10,
        19,
        "pack4:058",
        "arrival-bench"
      ],
      [
        43,
        23,
        "pack4:059",
        "signal-table"
      ],
      [
        10,
        46,
        "pack4:058",
        "shelter-bench"
      ],
      [
        51,
        33,
        "pack4:059",
        "watch-table"
      ],
      [
        36,
        46,
        "pack4:057",
        "records-storage"
      ]
    ],
    "basins": [],
    "tower": {
      "x": 36,
      "z": 28
    }
  }
];
const dirs=[[0,-1],[1,0],[0,1],[-1,0]],names=['north','east','south','west'],k=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>[x,z].join(',');
function build(s){
 const mask=new Set(),cells=new Map(),gates=new Set();for(const [a,b,c,d] of s.parts)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)mask.add(xz(x,z));const has=(x,z)=>mask.has(xz(x,z));
 const put=(x,y,z,role,asset,orientation='none',extra={})=>{const at=[x,y,z],id=k(...at);if(cells.has(id)||at.some((n,i)=>!Number.isInteger(n)||n<0||n>=[s.width,s.height,s.depth][i]))throw Error('invalid '+id);cells.set(id,{at,role,asset,orientation,occupancy:asset.startsWith('live:')?{kind:'full-cell',bounds:[0,0,0,1,1,1]}:{kind:'unresolved',bounds:null,reason:'Exact physical producer integration and load approval pending'},...extra});};
 for(const a of mask){const [x,z]=a.split(',').map(Number);put(x,0,z,'foundation','live:stone');if(dirs.some(([dx,dz])=>!has(x+dx,z+dz)))for(let y=1;y<=5;y++)put(x,y,z,'wall','pack2:013');put(x,6,z,'support','pack2:013','none',{roofBacking:true});put(x,7,z,'roof',['mountain','snow'].includes(s.biome)?'pack3:025':s.biome==='enchanted-forest'?'pack3:026':'pack3:023');}
 for(const [axis,n,a,b,pass] of s.walls){for(let p=a;p<=b;p++){let x=axis==='x'?n:p,z=axis==='x'?p:n;if(!has(x,z))continue;for(let y=1;y<=5;y++)if(!cells.has(k(x,y,z)))put(x,y,z,'partition','pack2:013');}for(const p of pass){let x=axis==='x'?n:p,z=axis==='x'?p:n;gates.add(xz(x,z));for(let y=1;y<=3;y++)if(!cells.delete(k(x,y,z)))throw Error('portal not partition');}}
 for(const x of [s.entry[0],s.entry[0]+1]){let z=s.entry[1];gates.add(xz(x,z));for(let y=1;y<=3;y++)if(!cells.delete(k(x,y,z)))throw Error('entry not wall');}
 for(const a of mask){const [x,z]=a.split(',').map(Number),outside=dirs.map(([dx,dz],i)=>({dx,dz,i})).filter(({dx,dz})=>!has(x+dx,z+dz));if(outside.length!==1||gates.has(a)||(x+2*z)%7!==0||!has(x-outside[0].dx,z-outside[0].dz))continue;if(cells.get(k(x,3,z))?.role!=='wall')continue;cells.delete(k(x,3,z));put(x,3,z,'window','pack4:030',names[outside[0].i]);}
 for(const [x,z] of s.posts){if(!has(x,z)||gates.has(xz(x,z)))throw Error('invalid post');for(let y=1;y<=5;y++)put(x,y,z,'support','pack2:013','none',{groundedPost:true});}
 for(const [x,z,asset,label] of s.fixtures){if(!has(x,z)||gates.has(xz(x,z)))throw Error('invalid fixture');put(x,1,z,'furnishing',asset,'north',{label});}
 for(const [x,z] of s.basins){if(!has(x,z))throw Error('basin absent');put(x,1,z,'furnishing','live:stone','none',{label:s.category==='bathhouse'?'inert dry basin':'inert raised growing bed'});}
 if(s.tower){const {x,z}=s.tower;for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){for(let y=1;y<=19;y++){const radius=y<=9?2:y<=15?1:0;if(Math.max(Math.abs(dx),Math.abs(dz))>radius)continue;const id=k(x+dx,y,z+dz);if(cells.has(id))cells.delete(id);put(x+dx,y,z+dz,'support','live:stone');}}put(x,20,z,'decoration','live:crystal');}
 const walkable=[...mask].map(a=>a.split(',').map(Number)).filter(([x,z])=>[1,2,3].every(y=>!cells.has(k(x,y,z)))).map(([x,z])=>[x,1,z]),walk=new Set(walkable.map(a=>a.join(','))),start=[s.entry[0],1,s.entry[1]],queue=[start],seen=new Set([start.join(',')]);if(!walk.has(start.join(',')))throw Error('blocked start');for(let i=0;i<queue.length;i++)for(const [dx,dz] of dirs){const p=[queue[i][0]+dx,1,queue[i][2]+dz],id=p.join(',');if(walk.has(id)&&!seen.has(id)){seen.add(id);queue.push(p);}}if(seen.size!==walk.size)throw Error('disconnected '+s.title+' '+seen.size+'/'+walk.size);
 const rooms=s.rooms.map(([id,a,b,c,d])=>({id,min:[a,1,b],max:[c+1,5,d+1]})),portals=s.portals.map(([from,to,x,z])=>({from,to,at:[x,1,z],passable:true,opening:'three-high paired aperture'}));if(!rooms.every(r=>walkable.some(p=>p.every((v,i)=>v>=r.min[i]&&v<r.max[i])))||!portals.every(p=>walk.has(p.at.join(','))))throw Error('room/portal inaccessible');const dependencies=[...new Set([...cells.values()].filter(v=>!v.asset.startsWith('live:')).map(v=>v.asset))].sort().map(asset=>({asset,status:'unresolved',requires:['exact producer bounds and mount','native collision, load, weather and creator acceptance']}));
 return {schema:'mythwrought.building-pool.roadmap-1.v1',id:['r1',s.category,s.biome,s.size,String(s.index).padStart(3,'0')].join(':'),category:s.category,biome:s.biome,size:s.size,index:s.index,title:s.title,status:'candidate',frame:'local-x-east-y-up-z-south',footprint:{width:s.width,height:s.height,depth:s.depth},placements:[...cells.values()],walkable,rooms,portals,dependencies,footprintReservations:[],architecturalIdentity:{program:s.program,sourceParts:s.parts,sourceOnly:true,creatorApproval:false,structuralApproval:false,weatherproofApproval:false},worldPlacement:false,liveIntegration:false};
}
export function getBuilder1Session10Services(){return SPECS.map(build);}
