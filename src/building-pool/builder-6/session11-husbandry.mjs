// Builder 6 S11 independently authored regional husbandry coordinate plans; S10 compiler retained.
const SPECS=[
  {
    "category": "farm-barn",
    "biome": "enchanted-forest",
    "size": "small",
    "index": 4,
    "title": "Ferncrown Zigzag Harvest Barn",
    "width": 58,
    "height": 12,
    "depth": 48,
    "program": "Staggered narrow threshing gallery joins two dry grain bays, a northern tool room and rear loading chamber, with recessed outdoor corners. Inert farm architecture only.",
    "parts": [
      [
        7,
        3,
        21,
        20
      ],
      [
        21,
        12,
        34,
        24
      ],
      [
        34,
        9,
        50,
        27
      ],
      [
        24,
        24,
        39,
        42
      ],
      [
        9,
        31,
        24,
        43
      ]
    ],
    "walls": [
      [
        "x",
        21,
        12,
        20,
        [
          15,
          16
        ]
      ],
      [
        "x",
        34,
        12,
        24,
        [
          18,
          19
        ]
      ],
      [
        "z",
        24,
        24,
        34,
        [
          28,
          29
        ]
      ],
      [
        "x",
        24,
        31,
        42,
        [
          36,
          37
        ]
      ]
    ],
    "entry": [
      14,
      3
    ],
    "rooms": [
      [
        "tools",
        8,
        4,
        20,
        19
      ],
      [
        "threshing",
        22,
        13,
        33,
        23
      ],
      [
        "east-grain",
        35,
        10,
        49,
        26
      ],
      [
        "drying",
        25,
        25,
        38,
        41
      ],
      [
        "loading",
        10,
        32,
        23,
        42
      ]
    ],
    "portals": [
      [
        "outside",
        "tools",
        14,
        3
      ],
      [
        "tools",
        "threshing",
        21,
        15
      ],
      [
        "threshing",
        "east-grain",
        34,
        18
      ],
      [
        "threshing",
        "drying",
        28,
        24
      ],
      [
        "drying",
        "loading",
        24,
        36
      ]
    ],
    "posts": [
      [
        10,
        7
      ],
      [
        18,
        17
      ],
      [
        24,
        15
      ],
      [
        31,
        21
      ],
      [
        37,
        12
      ],
      [
        47,
        24
      ],
      [
        28,
        29
      ],
      [
        35,
        39
      ],
      [
        12,
        34
      ],
      [
        20,
        40
      ]
    ],
    "fixtures": [
      [
        11,
        5,
        "pack4:057",
        "tool-crate"
      ],
      [
        19,
        13,
        "pack4:059",
        "tool-bench"
      ],
      [
        27,
        19,
        "pack4:059",
        "threshing-table"
      ],
      [
        46,
        13,
        "pack4:057",
        "dry-grain-crate"
      ],
      [
        29,
        38,
        "pack4:057",
        "drying-stock"
      ],
      [
        14,
        40,
        "pack4:059",
        "loading-bench"
      ]
    ],
    "basins": []
  },
  {
    "category": "stable",
    "biome": "desert",
    "size": "small",
    "index": 2,
    "title": "Dunebridle Bent Shelter Stable",
    "width": 55,
    "height": 12,
    "depth": 50,
    "program": "L-shaped shaded passage connects three differently sized dry animal shelter bays and a separate tack store; recessed exterior court, no live animals or water.",
    "parts": [
      [
        19,
        3,
        34,
        17
      ],
      [
        19,
        17,
        28,
        42
      ],
      [
        4,
        19,
        19,
        31
      ],
      [
        28,
        23,
        47,
        36
      ],
      [
        28,
        36,
        39,
        45
      ]
    ],
    "walls": [
      [
        "z",
        17,
        19,
        28,
        [
          23,
          24
        ]
      ],
      [
        "x",
        19,
        19,
        31,
        [
          24,
          25
        ]
      ],
      [
        "x",
        28,
        23,
        36,
        [
          28,
          29
        ]
      ],
      [
        "x",
        28,
        36,
        42,
        [
          39,
          40
        ]
      ]
    ],
    "entry": [
      25,
      3
    ],
    "rooms": [
      [
        "tack",
        20,
        4,
        33,
        16
      ],
      [
        "aisle",
        20,
        18,
        27,
        41
      ],
      [
        "west-stall",
        5,
        20,
        18,
        30
      ],
      [
        "east-stall",
        29,
        24,
        46,
        35
      ],
      [
        "rear-stall",
        29,
        37,
        38,
        44
      ]
    ],
    "portals": [
      [
        "outside",
        "tack",
        25,
        3
      ],
      [
        "tack",
        "aisle",
        23,
        17
      ],
      [
        "aisle",
        "west-stall",
        19,
        24
      ],
      [
        "aisle",
        "east-stall",
        28,
        28
      ],
      [
        "aisle",
        "rear-stall",
        28,
        39
      ]
    ],
    "posts": [
      [
        22,
        7
      ],
      [
        31,
        13
      ],
      [
        22,
        21
      ],
      [
        25,
        34
      ],
      [
        7,
        22
      ],
      [
        16,
        28
      ],
      [
        31,
        26
      ],
      [
        44,
        33
      ],
      [
        31,
        39
      ],
      [
        36,
        42
      ]
    ],
    "fixtures": [
      [
        21,
        5,
        "pack4:057",
        "tack-store"
      ],
      [
        30,
        7,
        "pack4:059",
        "tack-bench"
      ],
      [
        6,
        27,
        "pack4:057",
        "west-feed-store"
      ],
      [
        43,
        25,
        "pack4:057",
        "east-feed-store"
      ],
      [
        36,
        44,
        "pack4:057",
        "rear-feed-store"
      ]
    ],
    "basins": []
  }
];
const dirs=[[0,-1],[1,0],[0,1],[-1,0]],names=['north','east','south','west'],k=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>[x,z].join(',');
function build(s){
 const mask=new Set(),cells=new Map(),gates=new Set();for(const [a,b,c,d] of s.parts)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)mask.add(xz(x,z));const has=(x,z)=>mask.has(xz(x,z));
 const put=(x,y,z,role,asset,orientation='none',extra={})=>{const at=[x,y,z],id=k(...at);if(cells.has(id)||at.some((n,i)=>!Number.isInteger(n)||n<0||n>=[s.width,s.height,s.depth][i]))throw Error('invalid '+id);cells.set(id,{at,role,asset,orientation,occupancy:asset.startsWith('live:')?{kind:'full-cell',bounds:[0,0,0,1,1,1]}:{kind:'unresolved',bounds:null,reason:'Exact physical producer integration and load approval pending'},...extra});};
 for(const a of mask){const [x,z]=a.split(',').map(Number);put(x,0,z,'foundation','live:stone');if(dirs.some(([dx,dz])=>!has(x+dx,z+dz)))for(let y=1;y<=5;y++)put(x,y,z,'wall','pack2:013');put(x,6,z,'support','pack2:013','none',{roofBacking:true});put(x,7,z,'roof',s.biome==='mountain'?'pack3:025':'pack3:023');}
 for(const [axis,n,a,b,pass] of s.walls){for(let p=a;p<=b;p++){let x=axis==='x'?n:p,z=axis==='x'?p:n;if(!has(x,z))continue;for(let y=1;y<=5;y++)if(!cells.has(k(x,y,z)))put(x,y,z,'partition','pack2:013');}for(const p of pass){let x=axis==='x'?n:p,z=axis==='x'?p:n;gates.add(xz(x,z));for(let y=1;y<=3;y++)if(!cells.delete(k(x,y,z)))throw Error('portal not partition');}}
 for(const x of [s.entry[0],s.entry[0]+1]){let z=s.entry[1];gates.add(xz(x,z));for(let y=1;y<=3;y++)if(!cells.delete(k(x,y,z)))throw Error('entry not wall');}
 for(const a of mask){const [x,z]=a.split(',').map(Number),outside=dirs.map(([dx,dz],i)=>({dx,dz,i})).filter(({dx,dz})=>!has(x+dx,z+dz));if(outside.length!==1||gates.has(a)||(x+2*z)%(s.category==='greenhouse'?2:7)!==0||!has(x-outside[0].dx,z-outside[0].dz))continue;if(cells.get(k(x,3,z))?.role!=='wall')continue;cells.delete(k(x,3,z));put(x,3,z,'window','pack4:030',names[outside[0].i]);}
 for(const [x,z] of s.posts){if(!has(x,z)||gates.has(xz(x,z)))throw Error('invalid post');for(let y=1;y<=5;y++)put(x,y,z,'support','pack2:013','none',{groundedPost:true});}
 for(const [x,z,asset,label] of s.fixtures){if(!has(x,z)||gates.has(xz(x,z)))throw Error('invalid fixture');put(x,1,z,'furnishing',asset,'north',{label});}
 for(const [x,z] of s.basins){if(!has(x,z))throw Error('basin absent');put(x,1,z,'furnishing','live:stone','none',{label:s.category==='bathhouse'?'inert dry stone basin':'inert raised growing bed'});}
 const walkable=[...mask].map(a=>a.split(',').map(Number)).filter(([x,z])=>[1,2,3].every(y=>!cells.has(k(x,y,z)))).map(([x,z])=>[x,1,z]),walk=new Set(walkable.map(a=>a.join(','))),start=[s.entry[0],1,s.entry[1]],queue=[start],seen=new Set([start.join(',')]);if(!walk.has(start.join(',')))throw Error('blocked start');for(let i=0;i<queue.length;i++)for(const [dx,dz] of dirs){const p=[queue[i][0]+dx,1,queue[i][2]+dz],id=p.join(',');if(walk.has(id)&&!seen.has(id)){seen.add(id);queue.push(p);}}if(seen.size!==walk.size)throw Error('disconnected '+s.title+' '+seen.size+'/'+walk.size);
 const rooms=s.rooms.map(([id,a,b,c,d])=>({id,min:[a,1,b],max:[c+1,5,d+1]})),portals=s.portals.map(([from,to,x,z])=>({from,to,at:[x,1,z],passable:true,opening:'three-high paired aperture'}));if(!rooms.every(r=>walkable.some(p=>p.every((v,i)=>v>=r.min[i]&&v<r.max[i])))||!portals.every(p=>walk.has(p.at.join(','))))throw Error('room/portal inaccessible');const dependencies=[...new Set([...cells.values()].filter(v=>!v.asset.startsWith('live:')).map(v=>v.asset))].sort().map(asset=>({asset,status:'unresolved',requires:['exact producer bounds and mount','native collision, load, weather and creator acceptance']}));
 return {schema:'mythwrought.building-pool.roadmap-1.v1',id:['r1',s.category,s.biome,s.size,String(s.index).padStart(3,'0')].join(':'),category:s.category,biome:s.biome,size:s.size,index:s.index,title:s.title,status:'candidate',frame:'local-x-east-y-up-z-south',footprint:{width:s.width,height:s.height,depth:s.depth},placements:[...cells.values()],walkable,rooms,portals,dependencies,footprintReservations:[],architecturalIdentity:{program:s.program,sourceParts:s.parts,sourceOnly:true,creatorApproval:false,structuralApproval:false,weatherproofApproval:false},worldPlacement:false,liveIntegration:false};
}
export function getBuilder6Session11Originals(){return SPECS.map(build);}
