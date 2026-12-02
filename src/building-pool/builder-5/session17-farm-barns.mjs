// Builder 5 S17 independent fixed-coordinate farm barns. Reservation 7335061567. Exact S16 source compiler reused; no previous design geometry copied.
const SPECS=[
  {
    "category": "farm-barn",
    "biome": "temperate",
    "size": "small",
    "index": 3,
    "title": "Aldergrain Split-Cart Threshing Barn",
    "width": 53,
    "height": 12,
    "depth": 42,
    "program": "Front cart weighing vestibule, separate eastern tool intake, wide crosswise threshing hall, low western equipment bay and offset rear dry grain store. Exterior recess separates unloading approaches; inert furnishing only.",
    "parts": [
      [
        5,
        3,
        22,
        17
      ],
      [
        22,
        9,
        43,
        17
      ],
      [
        10,
        17,
        43,
        29
      ],
      [
        2,
        22,
        10,
        36
      ],
      [
        28,
        29,
        49,
        38
      ]
    ],
    "walls": [
      [
        "z",
        17,
        10,
        22,
        [
          15,
          16
        ]
      ],
      [
        "x",
        22,
        9,
        16,
        [
          12,
          13
        ]
      ],
      [
        "z",
        17,
        23,
        42,
        [
          33,
          34
        ]
      ],
      [
        "x",
        10,
        22,
        29,
        [
          25,
          26
        ]
      ],
      [
        "z",
        29,
        28,
        43,
        [
          36,
          37
        ]
      ]
    ],
    "entry": [
      12,
      3
    ],
    "rooms": [
      [
        "cart-intake",
        6,
        4,
        21,
        16
      ],
      [
        "tool-intake",
        23,
        10,
        42,
        16
      ],
      [
        "threshing",
        11,
        18,
        42,
        28
      ],
      [
        "equipment-bay",
        3,
        23,
        9,
        35
      ],
      [
        "grain-store",
        29,
        30,
        48,
        37
      ]
    ],
    "portals": [
      [
        "outside",
        "cart-intake",
        12,
        3
      ],
      [
        "cart-intake",
        "tool-intake",
        22,
        12
      ],
      [
        "cart-intake",
        "threshing",
        15,
        17
      ],
      [
        "tool-intake",
        "threshing",
        33,
        17
      ],
      [
        "threshing",
        "equipment-bay",
        10,
        25
      ],
      [
        "threshing",
        "grain-store",
        36,
        29
      ]
    ],
    "posts": [
      [
        8,
        6
      ],
      [
        19,
        8
      ],
      [
        8,
        14
      ],
      [
        27,
        11
      ],
      [
        39,
        14
      ],
      [
        14,
        21
      ],
      [
        25,
        22
      ],
      [
        39,
        25
      ],
      [
        5,
        28
      ],
      [
        7,
        32
      ],
      [
        32,
        33
      ],
      [
        45,
        34
      ]
    ],
    "fixtures": [
      [
        15,
        8,
        "pack4:059",
        "cart ledger"
      ],
      [
        29,
        14,
        "pack4:058",
        "tool bench"
      ],
      [
        20,
        25,
        "pack4:059",
        "threshing table"
      ],
      [
        6,
        25,
        "pack4:057",
        "equipment crate"
      ],
      [
        40,
        33,
        "pack4:057",
        "grain storage"
      ]
    ],
    "basins": []
  },
  {
    "category": "farm-barn",
    "biome": "enchanted-forest",
    "size": "medium",
    "index": 3,
    "title": "Moonfurrow Twin-Grove Granary",
    "width": 70,
    "height": 12,
    "depth": 59,
    "program": "Long sheltered arrival leads to two distinct crosswise work halls, western dry-root store and eastern seed loft at ground level, with separate western tool spur and eastern dispatch gallery around a genuine open forest court. Inert agricultural equipment only.",
    "parts": [
      [
        20,
        3,
        38,
        14
      ],
      [
        8,
        14,
        53,
        30
      ],
      [
        8,
        30,
        24,
        54
      ],
      [
        39,
        30,
        57,
        50
      ],
      [
        2,
        36,
        8,
        49
      ],
      [
        53,
        18,
        65,
        27
      ]
    ],
    "walls": [
      [
        "z",
        14,
        20,
        38,
        [
          27,
          28
        ]
      ],
      [
        "x",
        31,
        15,
        29,
        [
          22,
          23
        ]
      ],
      [
        "z",
        30,
        8,
        24,
        [
          15,
          16
        ]
      ],
      [
        "z",
        30,
        39,
        53,
        [
          46,
          47
        ]
      ],
      [
        "x",
        8,
        36,
        49,
        [
          42,
          43
        ]
      ],
      [
        "x",
        53,
        18,
        27,
        [
          22,
          23
        ]
      ]
    ],
    "entry": [
      27,
      3
    ],
    "rooms": [
      [
        "arrival",
        21,
        4,
        37,
        13
      ],
      [
        "west-workhall",
        9,
        15,
        30,
        29
      ],
      [
        "east-workhall",
        32,
        15,
        52,
        29
      ],
      [
        "root-store",
        9,
        31,
        23,
        53
      ],
      [
        "seed-store",
        40,
        31,
        56,
        49
      ],
      [
        "tool-spur",
        3,
        37,
        7,
        48
      ],
      [
        "dispatch",
        54,
        19,
        64,
        26
      ]
    ],
    "portals": [
      [
        "outside",
        "arrival",
        27,
        3
      ],
      [
        "arrival",
        "west-workhall",
        27,
        14
      ],
      [
        "west-workhall",
        "east-workhall",
        31,
        22
      ],
      [
        "west-workhall",
        "root-store",
        15,
        30
      ],
      [
        "east-workhall",
        "seed-store",
        46,
        30
      ],
      [
        "root-store",
        "tool-spur",
        8,
        42
      ],
      [
        "east-workhall",
        "dispatch",
        53,
        22
      ]
    ],
    "posts": [
      [
        23,
        6
      ],
      [
        35,
        10
      ],
      [
        12,
        18
      ],
      [
        22,
        19
      ],
      [
        28,
        26
      ],
      [
        13,
        26
      ],
      [
        35,
        18
      ],
      [
        47,
        18
      ],
      [
        36,
        26
      ],
      [
        48,
        26
      ],
      [
        12,
        34
      ],
      [
        21,
        36
      ],
      [
        12,
        44
      ],
      [
        21,
        49
      ],
      [
        43,
        35
      ],
      [
        53,
        37
      ],
      [
        42,
        46
      ],
      [
        53,
        47
      ],
      [
        5,
        39
      ],
      [
        5,
        46
      ],
      [
        57,
        20
      ],
      [
        62,
        24
      ]
    ],
    "fixtures": [
      [
        30,
        8,
        "pack4:059",
        "arrival ledger"
      ],
      [
        17,
        22,
        "pack4:058",
        "root sorting bench"
      ],
      [
        39,
        22,
        "pack4:059",
        "seed sorting table"
      ],
      [
        17,
        40,
        "pack4:057",
        "root crates"
      ],
      [
        50,
        42,
        "pack4:057",
        "seed storage"
      ],
      [
        5,
        44,
        "pack4:058",
        "repair bench"
      ],
      [
        59,
        22,
        "pack4:059",
        "dispatch ledger"
      ]
    ],
    "basins": []
  }
];
const dirs=[[0,-1],[1,0],[0,1],[-1,0]],names=['north','east','south','west'],k=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>[x,z].join(',');
function build(s){
 const mask=new Set(),cells=new Map(),gates=new Set();for(const [a,b,c,d] of s.parts)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)mask.add(xz(x,z));const has=(x,z)=>mask.has(xz(x,z));
 const put=(x,y,z,role,asset,orientation='none',extra={})=>{const at=[x,y,z],id=k(...at);if(cells.has(id)||at.some((n,i)=>!Number.isInteger(n)||n<0||n>=[s.width,s.height,s.depth][i]))throw Error('invalid '+id);cells.set(id,{at,role,asset,orientation,occupancy:asset.startsWith('live:')?{kind:'full-cell',bounds:[0,0,0,1,1,1]}:{kind:'unresolved',bounds:null,reason:'Exact physical producer integration and load approval pending'},...extra});};
 for(const a of mask){const [x,z]=a.split(',').map(Number);put(x,0,z,'foundation','live:stone');if(dirs.some(([dx,dz])=>!has(x+dx,z+dz)))for(let y=1;y<=5;y++)put(x,y,z,'wall','pack2:013');put(x,6,z,'support','pack2:013','none',{roofBacking:true});put(x,7,z,'roof',(s.biome==='mountain'||s.biome==='snow')?'pack3:025':'pack3:023');}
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
export function getBuilder5Session17Originals(){return SPECS.map(build);}
