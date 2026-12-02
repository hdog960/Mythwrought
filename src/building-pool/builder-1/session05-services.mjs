// Builder 1 S05: two distinct regional programs with grounded inert vertical lighthouse marker.
const SPECS=[
  {
    "category": "lighthouse",
    "biome": "snow",
    "size": "small",
    "index": 3,
    "title": "Rimewatch Lantern Headland",
    "width": 45,
    "height": 28,
    "depth": 44,
    "program": "Offset arrival lodge, chart gallery, west oil store and south tower service base. Solid tapered masonry beacon marker with inert crystal lantern, no accessible upper floor or live light.",
    "parts": [
      [
        17,
        3,
        32,
        13
      ],
      [
        8,
        13,
        32,
        24
      ],
      [
        2,
        15,
        8,
        23
      ],
      [
        18,
        24,
        32,
        38
      ]
    ],
    "walls": [
      [
        "z",
        13,
        17,
        32,
        [
          23,
          24
        ]
      ],
      [
        "x",
        8,
        15,
        23,
        [
          19,
          20
        ]
      ],
      [
        "z",
        24,
        18,
        32,
        [
          25,
          26
        ]
      ]
    ],
    "entry": [
      23,
      3
    ],
    "rooms": [
      [
        "arrival",
        18,
        4,
        31,
        12
      ],
      [
        "chart-gallery",
        9,
        14,
        31,
        23
      ],
      [
        "oil-store",
        3,
        16,
        7,
        22
      ],
      [
        "tower-service",
        19,
        25,
        31,
        37
      ]
    ],
    "portals": [
      [
        "outside",
        "arrival",
        23,
        3
      ],
      [
        "arrival",
        "chart-gallery",
        23,
        13
      ],
      [
        "chart-gallery",
        "oil-store",
        8,
        19
      ],
      [
        "chart-gallery",
        "tower-service",
        25,
        24
      ]
    ],
    "posts": [
      [
        20,
        6
      ],
      [
        29,
        9
      ],
      [
        11,
        16
      ],
      [
        29,
        20
      ],
      [
        4,
        17
      ],
      [
        21,
        27
      ],
      [
        30,
        35
      ]
    ],
    "fixtures": [
      [
        20,
        11,
        "pack4:058",
        "arrival-bench"
      ],
      [
        29,
        5,
        "pack4:059",
        "chart-table"
      ],
      [
        10,
        22,
        "pack4:057",
        "chart-storage"
      ],
      [
        4,
        22,
        "pack4:057",
        "oil-storage"
      ],
      [
        30,
        27,
        "pack4:059",
        "service-table"
      ]
    ],
    "basins": [],
    "tower": {
      "x": 23,
      "z": 32
    }
  },
  {
    "category": "harbor-office",
    "biome": "snow",
    "size": "medium",
    "index": 2,
    "title": "Iceledger Offset Customs Hall",
    "width": 68,
    "height": 15,
    "depth": 58,
    "program": "North inspection hall, transverse central ledger hall, western cargo archive, long eastern dispatch gallery and two staggered southern rooms for customs and supplies. Inert maritime administration.",
    "parts": [
      [
        23,
        3,
        43,
        17
      ],
      [
        11,
        17,
        53,
        32
      ],
      [
        3,
        19,
        11,
        30
      ],
      [
        53,
        22,
        64,
        39
      ],
      [
        15,
        32,
        32,
        51
      ],
      [
        37,
        32,
        53,
        47
      ]
    ],
    "walls": [
      [
        "z",
        17,
        23,
        43,
        [
          32,
          33
        ]
      ],
      [
        "x",
        11,
        19,
        30,
        [
          24,
          25
        ]
      ],
      [
        "x",
        53,
        22,
        32,
        [
          27,
          28
        ]
      ],
      [
        "z",
        32,
        15,
        32,
        [
          23,
          24
        ]
      ],
      [
        "z",
        32,
        37,
        53,
        [
          44,
          45
        ]
      ]
    ],
    "entry": [
      32,
      3
    ],
    "rooms": [
      [
        "inspection",
        24,
        4,
        42,
        16
      ],
      [
        "ledger-hall",
        12,
        18,
        52,
        31
      ],
      [
        "cargo-archive",
        4,
        20,
        10,
        29
      ],
      [
        "dispatch",
        54,
        23,
        63,
        38
      ],
      [
        "customs",
        16,
        33,
        31,
        50
      ],
      [
        "supplies",
        38,
        33,
        52,
        46
      ]
    ],
    "portals": [
      [
        "outside",
        "inspection",
        32,
        3
      ],
      [
        "inspection",
        "ledger-hall",
        32,
        17
      ],
      [
        "ledger-hall",
        "cargo-archive",
        11,
        24
      ],
      [
        "ledger-hall",
        "dispatch",
        53,
        27
      ],
      [
        "ledger-hall",
        "customs",
        23,
        32
      ],
      [
        "ledger-hall",
        "supplies",
        44,
        32
      ]
    ],
    "posts": [
      [
        26,
        7
      ],
      [
        40,
        12
      ],
      [
        15,
        21
      ],
      [
        25,
        27
      ],
      [
        38,
        21
      ],
      [
        48,
        29
      ],
      [
        6,
        22
      ],
      [
        58,
        25
      ],
      [
        60,
        35
      ],
      [
        19,
        36
      ],
      [
        28,
        44
      ],
      [
        40,
        37
      ],
      [
        49,
        43
      ]
    ],
    "fixtures": [
      [
        26,
        14,
        "pack4:057",
        "inspection-storage"
      ],
      [
        40,
        5,
        "pack4:059",
        "inspection-table"
      ],
      [
        15,
        29,
        "pack4:059",
        "ledger-table"
      ],
      [
        6,
        28,
        "pack4:057",
        "cargo-storage"
      ],
      [
        62,
        25,
        "pack4:058",
        "dispatch-bench"
      ],
      [
        17,
        48,
        "pack4:059",
        "customs-table"
      ],
      [
        30,
        35,
        "pack4:057",
        "customs-storage"
      ],
      [
        50,
        45,
        "pack4:057",
        "supply-crate"
      ]
    ],
    "basins": []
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
export function getBuilder1Session05Services(){return SPECS.map(build);}
