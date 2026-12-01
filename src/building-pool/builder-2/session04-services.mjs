// Builder 2 S04 original service coordinate plans; authenticated EN50 compiler retained. No live placement.
const SPECS=[
  {
    "category": "harbor-office",
    "biome": "snow",
    "size": "small",
    "index": 3,
    "title": "Frostquay Bent Survey Office",
    "width": 46,
    "height": 14,
    "depth": 42,
    "program": "Sheltered north-east reception, west chart archive, long survey hall and offset southern records and watch annex; dry surface office.",
    "parts": [
      [
        23,
        4,
        39,
        15
      ],
      [
        5,
        15,
        39,
        26
      ],
      [
        5,
        27,
        19,
        36
      ],
      [
        30,
        27,
        39,
        32
      ]
    ],
    "walls": [
      [
        "z",
        15,
        23,
        39,
        [
          30,
          31
        ]
      ],
      [
        "x",
        20,
        16,
        25,
        [
          20,
          21
        ]
      ],
      [
        "z",
        26,
        5,
        19,
        [
          12,
          13
        ]
      ],
      [
        "z",
        26,
        30,
        39,
        [
          34,
          35
        ]
      ],
      [
        "x",
        30,
        16,
        25,
        [
          20,
          21
        ]
      ]
    ],
    "entry": [
      30,
      4
    ],
    "rooms": [
      [
        "reception",
        24,
        5,
        38,
        14
      ],
      [
        "archive",
        6,
        16,
        19,
        25
      ],
      [
        "survey",
        21,
        16,
        29,
        25
      ],
      [
        "dispatch",
        31,
        16,
        38,
        25
      ],
      [
        "records",
        6,
        27,
        18,
        35
      ],
      [
        "watch",
        31,
        27,
        38,
        31
      ]
    ],
    "portals": [
      [
        "outside",
        "reception",
        30,
        4
      ],
      [
        "reception",
        "dispatch",
        31,
        15
      ],
      [
        "dispatch",
        "survey",
        30,
        20
      ],
      [
        "survey",
        "archive",
        20,
        20
      ],
      [
        "archive",
        "records",
        12,
        26
      ],
      [
        "dispatch",
        "watch",
        34,
        26
      ]
    ],
    "posts": [
      [
        26,
        8
      ],
      [
        36,
        11
      ],
      [
        8,
        18
      ],
      [
        16,
        23
      ],
      [
        24,
        18
      ],
      [
        27,
        23
      ],
      [
        33,
        18
      ],
      [
        37,
        23
      ],
      [
        8,
        30
      ],
      [
        16,
        33
      ],
      [
        33,
        29
      ]
    ],
    "fixtures": [
      [
        25,
        6,
        "pack4:058",
        "waiting bench"
      ],
      [
        38,
        6,
        "pack4:057",
        "arrival crate"
      ],
      [
        7,
        24,
        "pack4:059",
        "chart table"
      ],
      [
        22,
        24,
        "pack4:059",
        "survey table"
      ],
      [
        32,
        24,
        "pack4:057",
        "dispatch stock"
      ],
      [
        7,
        34,
        "pack4:057",
        "records"
      ],
      [
        37,
        30,
        "pack4:058",
        "watch seat"
      ]
    ],
    "basins": []
  },
  {
    "category": "greenhouse",
    "biome": "enchanted-forest",
    "size": "small",
    "index": 2,
    "title": "Mossglass Forked Nursery",
    "width": 47,
    "height": 14,
    "depth": 44,
    "program": "Offset northern propagation intake, east and west cultivation rooms along an open garden recess, separate seed archive and potting annex. Inert planting beds, no growth simulation.",
    "parts": [
      [
        5,
        4,
        17,
        13
      ],
      [
        5,
        14,
        40,
        24
      ],
      [
        5,
        25,
        17,
        36
      ],
      [
        25,
        25,
        40,
        33
      ],
      [
        18,
        19,
        24,
        30
      ]
    ],
    "walls": [
      [
        "z",
        13,
        5,
        17,
        [
          10,
          11
        ]
      ],
      [
        "x",
        17,
        14,
        24,
        [
          19,
          20
        ]
      ],
      [
        "x",
        25,
        14,
        24,
        [
          19,
          20
        ]
      ],
      [
        "z",
        24,
        5,
        17,
        [
          10,
          11
        ]
      ],
      [
        "z",
        24,
        25,
        40,
        [
          32,
          33
        ]
      ],
      [
        "z",
        24,
        18,
        24,
        [
          21,
          22
        ]
      ]
    ],
    "entry": [
      10,
      4
    ],
    "rooms": [
      [
        "intake",
        6,
        5,
        16,
        12
      ],
      [
        "west-growing",
        6,
        14,
        16,
        23
      ],
      [
        "central",
        18,
        15,
        24,
        23
      ],
      [
        "east-growing",
        26,
        15,
        39,
        23
      ],
      [
        "seed-archive",
        6,
        25,
        16,
        35
      ],
      [
        "potting",
        26,
        25,
        39,
        32
      ],
      [
        "garden-work",
        19,
        25,
        23,
        29
      ]
    ],
    "portals": [
      [
        "outside",
        "intake",
        10,
        4
      ],
      [
        "intake",
        "west-growing",
        10,
        13
      ],
      [
        "west-growing",
        "central",
        17,
        19
      ],
      [
        "central",
        "east-growing",
        25,
        19
      ],
      [
        "west-growing",
        "seed-archive",
        10,
        24
      ],
      [
        "east-growing",
        "potting",
        32,
        24
      ],
      [
        "central",
        "garden-work",
        21,
        24
      ]
    ],
    "posts": [
      [
        8,
        8
      ],
      [
        14,
        10
      ],
      [
        8,
        17
      ],
      [
        14,
        21
      ],
      [
        20,
        17
      ],
      [
        28,
        17
      ],
      [
        37,
        21
      ],
      [
        8,
        28
      ],
      [
        14,
        33
      ],
      [
        28,
        28
      ],
      [
        37,
        30
      ],
      [
        20,
        27
      ]
    ],
    "fixtures": [
      [
        7,
        6,
        "pack4:057",
        "seed intake"
      ],
      [
        15,
        6,
        "pack4:059",
        "propagation table"
      ],
      [
        7,
        22,
        "pack4:057",
        "west pots"
      ],
      [
        23,
        22,
        "pack4:059",
        "work table"
      ],
      [
        38,
        22,
        "pack4:057",
        "east pots"
      ],
      [
        7,
        34,
        "pack4:057",
        "seed reserve"
      ],
      [
        38,
        31,
        "pack4:059",
        "potting table"
      ]
    ],
    "basins": [
      [
        11,
        17
      ],
      [
        11,
        18
      ],
      [
        12,
        17
      ],
      [
        12,
        18
      ],
      [
        32,
        17
      ],
      [
        32,
        18
      ],
      [
        33,
        17
      ],
      [
        33,
        18
      ]
    ]
  }
];
const dirs=[[0,-1],[1,0],[0,1],[-1,0]],names=['north','east','south','west'],k=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>[x,z].join(',');
function build(s){
 const mask=new Set(),cells=new Map(),gates=new Set();for(const [a,b,c,d] of s.parts)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)mask.add(xz(x,z));const has=(x,z)=>mask.has(xz(x,z));
 const put=(x,y,z,role,asset,orientation='none',extra={})=>{const at=[x,y,z],id=k(...at);if(cells.has(id)||at.some((n,i)=>!Number.isInteger(n)||n<0||n>=[s.width,s.height,s.depth][i]))throw Error('invalid '+id);cells.set(id,{at,role,asset,orientation,occupancy:asset.startsWith('live:')?{kind:'full-cell',bounds:[0,0,0,1,1,1]}:{kind:'unresolved',bounds:null,reason:'Exact physical producer integration and load approval pending'},...extra});};
 for(const a of mask){const [x,z]=a.split(',').map(Number);put(x,0,z,'foundation','live:stone');if(dirs.some(([dx,dz])=>!has(x+dx,z+dz)))for(let y=1;y<=5;y++)put(x,y,z,'wall','pack2:013');put(x,6,z,'support','pack2:013','none',{roofBacking:true});put(x,7,z,'roof',s.biome==='mountain'?'pack3:025':'pack3:023');}
 for(const [axis,n,a,b,pass] of s.walls){for(let p=a;p<=b;p++){let x=axis==='x'?n:p,z=axis==='x'?p:n;if(!has(x,z))continue;for(let y=1;y<=5;y++)if(!cells.has(k(x,y,z)))put(x,y,z,'partition','pack2:013');}for(const p of pass){let x=axis==='x'?n:p,z=axis==='x'?p:n;gates.add(xz(x,z));for(let y=1;y<=3;y++)if(!cells.delete(k(x,y,z)))throw Error('portal not partition');}}
 for(const x of [s.entry[0],s.entry[0]+1]){let z=s.entry[1];gates.add(xz(x,z));for(let y=1;y<=3;y++)if(!cells.delete(k(x,y,z)))throw Error('entry not wall');}
 for(const a of mask){const [x,z]=a.split(',').map(Number),outside=dirs.map(([dx,dz],i)=>({dx,dz,i})).filter(({dx,dz})=>!has(x+dx,z+dz));if(outside.length!==1||gates.has(a)||(x+2*z)%7!==0||!has(x-outside[0].dx,z-outside[0].dz))continue;if(cells.get(k(x,3,z))?.role!=='wall')continue;cells.delete(k(x,3,z));put(x,3,z,'window','pack4:030',names[outside[0].i]);}
 for(const [x,z] of s.posts){if(!has(x,z)||gates.has(xz(x,z)))throw Error('invalid post');for(let y=1;y<=5;y++)put(x,y,z,'support','pack2:013','none',{groundedPost:true});}
 for(const [x,z,asset,label] of s.fixtures){if(!has(x,z)||gates.has(xz(x,z)))throw Error('invalid fixture');put(x,1,z,'furnishing',asset,'north',{label});}
 for(const [x,z] of s.basins){if(!has(x,z))throw Error('basin absent');put(x,1,z,'furnishing','live:stone','none',{label:'dry inert basin platform'});}
 const walkable=[...mask].map(a=>a.split(',').map(Number)).filter(([x,z])=>[1,2,3].every(y=>!cells.has(k(x,y,z)))).map(([x,z])=>[x,1,z]),walk=new Set(walkable.map(a=>a.join(','))),start=[s.entry[0],1,s.entry[1]],queue=[start],seen=new Set([start.join(',')]);if(!walk.has(start.join(',')))throw Error('blocked start');for(let i=0;i<queue.length;i++)for(const [dx,dz] of dirs){const p=[queue[i][0]+dx,1,queue[i][2]+dz],id=p.join(',');if(walk.has(id)&&!seen.has(id)){seen.add(id);queue.push(p);}}if(seen.size!==walk.size)throw Error('disconnected '+s.title+' '+seen.size+'/'+walk.size);
 const rooms=s.rooms.map(([id,a,b,c,d])=>({id,min:[a,1,b],max:[c+1,5,d+1]})),portals=s.portals.map(([from,to,x,z])=>({from,to,at:[x,1,z],passable:true,opening:'three-high paired aperture'}));if(!rooms.every(r=>walkable.some(p=>p.every((v,i)=>v>=r.min[i]&&v<r.max[i])))||!portals.every(p=>walk.has(p.at.join(','))))throw Error('room/portal inaccessible');const dependencies=[...new Set([...cells.values()].filter(v=>!v.asset.startsWith('live:')).map(v=>v.asset))].sort().map(asset=>({asset,status:'unresolved',requires:['exact producer bounds and mount','native collision, load, weather and creator acceptance']}));
 return {schema:'mythwrought.building-pool.roadmap-1.v1',id:['r1',s.category,s.biome,s.size,String(s.index).padStart(3,'0')].join(':'),category:s.category,biome:s.biome,size:s.size,index:s.index,title:s.title,status:'candidate',frame:'local-x-east-y-up-z-south',footprint:{width:s.width,height:s.height,depth:s.depth},placements:[...cells.values()],walkable,rooms,portals,dependencies,footprintReservations:[],architecturalIdentity:{program:s.program,sourceParts:s.parts,sourceOnly:true,creatorApproval:false,structuralApproval:false,weatherproofApproval:false},worldPlacement:false,liveIntegration:false};
}
export function getBuilder2Session04Services(){return SPECS.map(build);}
