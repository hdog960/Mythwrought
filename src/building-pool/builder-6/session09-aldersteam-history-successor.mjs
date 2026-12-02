// Builder 6 S09 same-ID Aldersteam historical-differentiation candidate; frozen S06 original retained. Independently authored staggered physical footprint.
const SPECS=[
  {
    "category": "bathhouse",
    "biome": "temperate",
    "size": "small",
    "index": 3,
    "title": "Aldersteam Three-Court Bath House",
    "width": 58,
    "height": 12,
    "depth": 52,
    "program": "Long staggered warming spine between western reception, offset eastern linen annex and rear dry stone bathing chamber; open air recesses between wings; no active fluids.",
    "parts": [
      [
        22,
        3,
        31,
        46
      ],
      [
        5,
        7,
        22,
        19
      ],
      [
        31,
        19,
        49,
        31
      ],
      [
        10,
        33,
        22,
        46
      ]
    ],
    "walls": [
      [
        "x",
        22,
        7,
        19,
        [
          12,
          13
        ]
      ],
      [
        "x",
        31,
        19,
        31,
        [
          24,
          25
        ]
      ],
      [
        "x",
        22,
        33,
        46,
        [
          39,
          40
        ]
      ],
      [
        "z",
        28,
        22,
        31,
        [
          26,
          27
        ]
      ]
    ],
    "entry": [
      26,
      3
    ],
    "rooms": [
      [
        "arrival-spine",
        23,
        4,
        30,
        27
      ],
      [
        "warming",
        23,
        29,
        30,
        45
      ],
      [
        "reception",
        6,
        8,
        21,
        18
      ],
      [
        "linen",
        32,
        20,
        48,
        30
      ],
      [
        "dry-bath",
        11,
        34,
        21,
        45
      ]
    ],
    "portals": [
      [
        "outside",
        "arrival-spine",
        26,
        3
      ],
      [
        "arrival-spine",
        "reception",
        22,
        12
      ],
      [
        "arrival-spine",
        "linen",
        31,
        24
      ],
      [
        "arrival-spine",
        "warming",
        26,
        28
      ],
      [
        "warming",
        "dry-bath",
        22,
        39
      ]
    ],
    "posts": [
      [
        24,
        8
      ],
      [
        29,
        18
      ],
      [
        24,
        23
      ],
      [
        29,
        35
      ],
      [
        24,
        43
      ],
      [
        8,
        10
      ],
      [
        19,
        17
      ],
      [
        34,
        22
      ],
      [
        46,
        28
      ],
      [
        13,
        36
      ],
      [
        19,
        44
      ]
    ],
    "fixtures": [
      [
        24,
        5,
        "pack4:058",
        "arrival-seat"
      ],
      [
        8,
        17,
        "pack4:059",
        "reception-table"
      ],
      [
        46,
        22,
        "pack4:057",
        "linen-crate"
      ],
      [
        29,
        39,
        "pack4:058",
        "warming-bench"
      ],
      [
        13,
        44,
        "pack4:058",
        "dry-bath-seat"
      ]
    ],
    "basins": [
      [
        15,
        38
      ],
      [
        16,
        38
      ],
      [
        17,
        38
      ],
      [
        15,
        39
      ],
      [
        16,
        39
      ],
      [
        17,
        39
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
 for(const [x,z] of s.basins){if(!has(x,z))throw Error('basin absent');put(x,1,z,'furnishing','live:stone','none',{label:'inert dry stone basin'});}
 const walkable=[...mask].map(a=>a.split(',').map(Number)).filter(([x,z])=>[1,2,3].every(y=>!cells.has(k(x,y,z)))).map(([x,z])=>[x,1,z]),walk=new Set(walkable.map(a=>a.join(','))),start=[s.entry[0],1,s.entry[1]],queue=[start],seen=new Set([start.join(',')]);if(!walk.has(start.join(',')))throw Error('blocked start');for(let i=0;i<queue.length;i++)for(const [dx,dz] of dirs){const p=[queue[i][0]+dx,1,queue[i][2]+dz],id=p.join(',');if(walk.has(id)&&!seen.has(id)){seen.add(id);queue.push(p);}}if(seen.size!==walk.size)throw Error('disconnected '+s.title+' '+seen.size+'/'+walk.size);
 const rooms=s.rooms.map(([id,a,b,c,d])=>({id,min:[a,1,b],max:[c+1,5,d+1]})),portals=s.portals.map(([from,to,x,z])=>({from,to,at:[x,1,z],passable:true,opening:'three-high paired aperture'}));if(!rooms.every(r=>walkable.some(p=>p.every((v,i)=>v>=r.min[i]&&v<r.max[i])))||!portals.every(p=>walk.has(p.at.join(','))))throw Error('room/portal inaccessible');const dependencies=[...new Set([...cells.values()].filter(v=>!v.asset.startsWith('live:')).map(v=>v.asset))].sort().map(asset=>({asset,status:'unresolved',requires:['exact producer bounds and mount','native collision, load, weather and creator acceptance']}));
 return {schema:'mythwrought.building-pool.roadmap-1.v1',id:['r1',s.category,s.biome,s.size,String(s.index).padStart(3,'0')].join(':'),category:s.category,biome:s.biome,size:s.size,index:s.index,title:s.title,status:'candidate',frame:'local-x-east-y-up-z-south',footprint:{width:s.width,height:s.height,depth:s.depth},placements:[...cells.values()],walkable,rooms,portals,dependencies,footprintReservations:[],architecturalIdentity:{program:s.program,sourceParts:s.parts,sourceOnly:true,creatorApproval:false,structuralApproval:false,weatherproofApproval:false},worldPlacement:false,liveIntegration:false};
}
export function getBuilder6AldersteamHistorySuccessor(){return build(SPECS[0]);}
