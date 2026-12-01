// Builder 2 S03 — original service geometry; EN50 protected coordinate compiler retained, no live placement.
const SPECS=[
  {
    "category": "farm-barn",
    "biome": "enchanted-forest",
    "size": "small",
    "index": 2,
    "title": "Fernbarrow Crooked Harvest Barn",
    "width": 46,
    "height": 14,
    "depth": 40,
    "program": "Offset covered intake, a central threshing bay, west tool store and east hay wing with an open southern loading recess. Inert fixtures only.",
    "parts": [
      [
        5,
        4,
        18,
        15
      ],
      [
        5,
        15,
        38,
        26
      ],
      [
        5,
        27,
        17,
        34
      ],
      [
        26,
        27,
        38,
        34
      ]
    ],
    "walls": [
      [
        "z",
        15,
        5,
        18,
        [
          11,
          12
        ]
      ],
      [
        "x",
        18,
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
        17,
        [
          11,
          12
        ]
      ],
      [
        "z",
        26,
        26,
        38,
        [
          31,
          32
        ]
      ],
      [
        "x",
        28,
        16,
        25,
        [
          20,
          21
        ]
      ]
    ],
    "entry": [
      11,
      4
    ],
    "rooms": [
      [
        "intake",
        6,
        5,
        17,
        14
      ],
      [
        "tool-bay",
        6,
        16,
        17,
        25
      ],
      [
        "threshing",
        19,
        16,
        27,
        25
      ],
      [
        "hay-wing",
        29,
        16,
        37,
        25
      ],
      [
        "west-stock",
        6,
        27,
        16,
        33
      ],
      [
        "east-stock",
        27,
        27,
        37,
        33
      ]
    ],
    "portals": [
      [
        "outside",
        "intake",
        11,
        4
      ],
      [
        "intake",
        "tool-bay",
        11,
        15
      ],
      [
        "tool-bay",
        "threshing",
        18,
        20
      ],
      [
        "threshing",
        "hay-wing",
        28,
        20
      ],
      [
        "tool-bay",
        "west-stock",
        11,
        26
      ],
      [
        "hay-wing",
        "east-stock",
        31,
        26
      ]
    ],
    "posts": [
      [
        8,
        8
      ],
      [
        15,
        11
      ],
      [
        8,
        19
      ],
      [
        15,
        23
      ],
      [
        22,
        18
      ],
      [
        25,
        23
      ],
      [
        31,
        18
      ],
      [
        35,
        23
      ],
      [
        8,
        30
      ],
      [
        15,
        31
      ],
      [
        29,
        30
      ],
      [
        35,
        31
      ]
    ],
    "fixtures": [
      [
        7,
        6,
        "pack4:057",
        "intake crate"
      ],
      [
        16,
        6,
        "pack4:058",
        "sorting bench"
      ],
      [
        7,
        24,
        "pack4:059",
        "tool table"
      ],
      [
        20,
        24,
        "pack4:057",
        "threshed stock"
      ],
      [
        30,
        24,
        "pack4:057",
        "hay storage"
      ],
      [
        7,
        32,
        "pack4:057",
        "seed store"
      ],
      [
        36,
        32,
        "pack4:057",
        "reserve stock"
      ]
    ],
    "basins": []
  },
  {
    "category": "fishing-lodge",
    "biome": "snow",
    "size": "small",
    "index": 3,
    "title": "Icefen Split-Net Fishing Lodge",
    "width": 48,
    "height": 14,
    "depth": 43,
    "program": "Northwest gear intake turns east through a sheltered net repair hall into two staggered fish sorting and insulated storage wings; dry structure only, no water simulation.",
    "parts": [
      [
        4,
        4,
        19,
        16
      ],
      [
        4,
        17,
        37,
        27
      ],
      [
        23,
        28,
        37,
        37
      ],
      [
        38,
        20,
        43,
        31
      ]
    ],
    "walls": [
      [
        "z",
        16,
        4,
        19,
        [
          12,
          13
        ]
      ],
      [
        "x",
        19,
        17,
        27,
        [
          21,
          22
        ]
      ],
      [
        "z",
        27,
        23,
        37,
        [
          29,
          30
        ]
      ],
      [
        "x",
        37,
        20,
        27,
        [
          23,
          24
        ]
      ],
      [
        "z",
        32,
        23,
        37,
        [
          29,
          30
        ]
      ]
    ],
    "entry": [
      12,
      4
    ],
    "rooms": [
      [
        "intake",
        5,
        5,
        18,
        15
      ],
      [
        "gear-repair",
        5,
        17,
        18,
        26
      ],
      [
        "net-hall",
        20,
        18,
        36,
        26
      ],
      [
        "sorting",
        24,
        28,
        36,
        31
      ],
      [
        "cold-store",
        24,
        33,
        36,
        36
      ],
      [
        "east-rest",
        38,
        21,
        42,
        30
      ]
    ],
    "portals": [
      [
        "outside",
        "intake",
        12,
        4
      ],
      [
        "intake",
        "gear-repair",
        12,
        16
      ],
      [
        "gear-repair",
        "net-hall",
        19,
        21
      ],
      [
        "net-hall",
        "sorting",
        29,
        27
      ],
      [
        "sorting",
        "cold-store",
        29,
        32
      ],
      [
        "net-hall",
        "east-rest",
        37,
        23
      ]
    ],
    "posts": [
      [
        7,
        8
      ],
      [
        16,
        12
      ],
      [
        7,
        20
      ],
      [
        16,
        24
      ],
      [
        23,
        20
      ],
      [
        34,
        24
      ],
      [
        26,
        30
      ],
      [
        34,
        30
      ],
      [
        26,
        35
      ],
      [
        34,
        35
      ],
      [
        40,
        26
      ]
    ],
    "fixtures": [
      [
        6,
        6,
        "pack4:057",
        "gear crate"
      ],
      [
        17,
        6,
        "pack4:058",
        "waiting bench"
      ],
      [
        6,
        25,
        "pack4:059",
        "repair table"
      ],
      [
        21,
        25,
        "pack4:059",
        "net table"
      ],
      [
        35,
        18,
        "pack4:057",
        "float storage"
      ],
      [
        25,
        29,
        "pack4:057",
        "sorting crate"
      ],
      [
        35,
        36,
        "pack4:057",
        "cold store"
      ],
      [
        41,
        22,
        "pack4:058",
        "rest seat"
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
 for(const a of mask){const [x,z]=a.split(',').map(Number),outside=dirs.map(([dx,dz],i)=>({dx,dz,i})).filter(({dx,dz})=>!has(x+dx,z+dz));if(outside.length!==1||gates.has(a)||(x+2*z)%7!==0||!has(x-outside[0].dx,z-outside[0].dz))continue;if(cells.get(k(x,3,z))?.role!=='wall')continue;cells.delete(k(x,3,z));put(x,3,z,'window','pack4:030',names[outside[0].i]);}
 for(const [x,z] of s.posts){if(!has(x,z)||gates.has(xz(x,z)))throw Error('invalid post');for(let y=1;y<=5;y++)put(x,y,z,'support','pack2:013','none',{groundedPost:true});}
 for(const [x,z,asset,label] of s.fixtures){if(!has(x,z)||gates.has(xz(x,z)))throw Error('invalid fixture');put(x,1,z,'furnishing',asset,'north',{label});}
 for(const [x,z] of s.basins){if(!has(x,z))throw Error('basin absent');put(x,1,z,'furnishing','live:stone','none',{label:'dry inert basin platform'});}
 const walkable=[...mask].map(a=>a.split(',').map(Number)).filter(([x,z])=>[1,2,3].every(y=>!cells.has(k(x,y,z)))).map(([x,z])=>[x,1,z]),walk=new Set(walkable.map(a=>a.join(','))),start=[s.entry[0],1,s.entry[1]],queue=[start],seen=new Set([start.join(',')]);if(!walk.has(start.join(',')))throw Error('blocked start');for(let i=0;i<queue.length;i++)for(const [dx,dz] of dirs){const p=[queue[i][0]+dx,1,queue[i][2]+dz],id=p.join(',');if(walk.has(id)&&!seen.has(id)){seen.add(id);queue.push(p);}}if(seen.size!==walk.size)throw Error('disconnected '+s.title+' '+seen.size+'/'+walk.size);
 const rooms=s.rooms.map(([id,a,b,c,d])=>({id,min:[a,1,b],max:[c+1,5,d+1]})),portals=s.portals.map(([from,to,x,z])=>({from,to,at:[x,1,z],passable:true,opening:'three-high paired aperture'}));if(!rooms.every(r=>walkable.some(p=>p.every((v,i)=>v>=r.min[i]&&v<r.max[i])))||!portals.every(p=>walk.has(p.at.join(','))))throw Error('room/portal inaccessible');const dependencies=[...new Set([...cells.values()].filter(v=>!v.asset.startsWith('live:')).map(v=>v.asset))].sort().map(asset=>({asset,status:'unresolved',requires:['exact producer bounds and mount','native collision, load, weather and creator acceptance']}));
 return {schema:'mythwrought.building-pool.roadmap-1.v1',id:['r1',s.category,s.biome,s.size,String(s.index).padStart(3,'0')].join(':'),category:s.category,biome:s.biome,size:s.size,index:s.index,title:s.title,status:'candidate',frame:'local-x-east-y-up-z-south',footprint:{width:s.width,height:s.height,depth:s.depth},placements:[...cells.values()],walkable,rooms,portals,dependencies,footprintReservations:[],architecturalIdentity:{program:s.program,sourceParts:s.parts,sourceOnly:true,creatorApproval:false,structuralApproval:false,weatherproofApproval:false},worldPlacement:false,liveIntegration:false};
}
export function getBuilder2Session03Services(){return SPECS.map(build);}
