// Builder 1 S09 independent source-only originals, scoped reservation 7329538750. Exact S08 compiler retained.
const SPECS=[
  {
    "category": "stable",
    "biome": "desert",
    "size": "medium",
    "index": 3,
    "title": "Amberrein Bent Caravan Stable",
    "width": 58,
    "height": 14,
    "depth": 54,
    "program": "Bent covered caravan circulation with north arrival, east feed exchange, long west grooming hall, south stall wing and separately accessed tack store; inert storage and unstaffed animal shelter only.",
    "parts": [
      [
        7,
        8,
        51,
        24
      ],
      [
        7,
        24,
        21,
        47
      ],
      [
        21,
        33,
        48,
        47
      ],
      [
        37,
        24,
        51,
        30
      ]
    ],
    "walls": [
      [
        "x",
        31,
        8,
        24,
        [
          16,
          17
        ]
      ],
      [
        "z",
        24,
        7,
        21,
        [
          14,
          15
        ]
      ],
      [
        "x",
        21,
        33,
        47,
        [
          40,
          41
        ]
      ],
      [
        "z",
        24,
        37,
        51,
        [
          44,
          45
        ]
      ]
    ],
    "entry": [
      16,
      8
    ],
    "rooms": [
      [
        "arrival",
        8,
        9,
        30,
        23
      ],
      [
        "feed-exchange",
        32,
        9,
        50,
        23
      ],
      [
        "grooming",
        8,
        25,
        20,
        46
      ],
      [
        "stalls",
        22,
        34,
        47,
        46
      ],
      [
        "tack-store",
        38,
        25,
        50,
        29
      ]
    ],
    "portals": [
      [
        "outside",
        "arrival",
        16,
        8
      ],
      [
        "arrival",
        "feed-exchange",
        31,
        16
      ],
      [
        "arrival",
        "grooming",
        14,
        24
      ],
      [
        "grooming",
        "stalls",
        21,
        40
      ],
      [
        "feed-exchange",
        "tack-store",
        44,
        24
      ]
    ],
    "posts": [
      [
        10,
        11
      ],
      [
        27,
        21
      ],
      [
        35,
        12
      ],
      [
        48,
        20
      ],
      [
        10,
        29
      ],
      [
        18,
        44
      ],
      [
        25,
        37
      ],
      [
        44,
        44
      ]
    ],
    "fixtures": [
      [
        9,
        21,
        "pack4:058",
        "arrival-bench"
      ],
      [
        49,
        11,
        "pack4:057",
        "feed-storage"
      ],
      [
        11,
        45,
        "pack4:059",
        "grooming-table"
      ],
      [
        46,
        35,
        "pack4:057",
        "stall-storage"
      ],
      [
        39,
        28,
        "pack4:057",
        "tack-storage"
      ]
    ],
    "basins": []
  },
  {
    "category": "harbor-office",
    "biome": "temperate",
    "size": "medium",
    "index": 4,
    "title": "Reedledger Offset Customs Exchange",
    "width": 60,
    "height": 14,
    "depth": 64,
    "program": "Asymmetric port registry arranged around transverse inspection spine, north arrival and detached-offset chart wing, southern sealed records chamber and discrete trade counter; no actual harbor placement or commerce logic.",
    "parts": [
      [
        5,
        26,
        53,
        42
      ],
      [
        8,
        5,
        23,
        26
      ],
      [
        37,
        14,
        53,
        26
      ],
      [
        15,
        42,
        35,
        59
      ]
    ],
    "walls": [
      [
        "z",
        26,
        8,
        23,
        [
          15,
          16
        ]
      ],
      [
        "z",
        26,
        37,
        53,
        [
          44,
          45
        ]
      ],
      [
        "x",
        30,
        26,
        42,
        [
          34,
          35
        ]
      ],
      [
        "z",
        42,
        15,
        35,
        [
          24,
          25
        ]
      ]
    ],
    "entry": [
      15,
      5
    ],
    "rooms": [
      [
        "arrival-registry",
        9,
        6,
        22,
        25
      ],
      [
        "west-inspection",
        6,
        27,
        29,
        41
      ],
      [
        "east-exchange",
        31,
        27,
        52,
        41
      ],
      [
        "chart-wing",
        38,
        15,
        52,
        25
      ],
      [
        "records-vault",
        16,
        43,
        34,
        58
      ]
    ],
    "portals": [
      [
        "outside",
        "arrival-registry",
        15,
        5
      ],
      [
        "arrival-registry",
        "west-inspection",
        15,
        26
      ],
      [
        "west-inspection",
        "east-exchange",
        30,
        34
      ],
      [
        "east-exchange",
        "chart-wing",
        44,
        26
      ],
      [
        "west-inspection",
        "records-vault",
        24,
        42
      ]
    ],
    "posts": [
      [
        11,
        9
      ],
      [
        20,
        22
      ],
      [
        9,
        30
      ],
      [
        26,
        38
      ],
      [
        34,
        30
      ],
      [
        49,
        38
      ],
      [
        40,
        17
      ],
      [
        50,
        22
      ],
      [
        19,
        47
      ],
      [
        31,
        55
      ]
    ],
    "fixtures": [
      [
        10,
        23,
        "pack4:059",
        "registry-table"
      ],
      [
        7,
        39,
        "pack4:058",
        "inspection-bench"
      ],
      [
        51,
        29,
        "pack4:059",
        "exchange-table"
      ],
      [
        39,
        24,
        "pack4:057",
        "chart-storage"
      ],
      [
        32,
        57,
        "pack4:057",
        "record-storage"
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
export function getBuilder1Session09Services(){return SPECS.map(build);}
