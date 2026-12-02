// Builder A S04 coordinate-authored trade buildings; inherited compiler, explicit regional roof symbol.
const SPECS=[
  {
    "category": "market-square",
    "biome": "desert",
    "size": "medium",
    "variation": 3,
    "title": "Saffronwind Twin-Court Bazaar",
    "extents": {
      "x": 61,
      "y": 10,
      "z": 46
    },
    "parts": [
      [
        23,
        2,
        37,
        10
      ],
      [
        5,
        11,
        55,
        24
      ],
      [
        5,
        25,
        17,
        42
      ],
      [
        43,
        25,
        55,
        36
      ],
      [
        18,
        36,
        30,
        42
      ],
      [
        30,
        29,
        42,
        36
      ],
      [
        29,
        24,
        34,
        29
      ],
      [
        30,
        36,
        33,
        39
      ],
      [
        30,
        39,
        33,
        42
      ],
      [
        23,
        10,
        37,
        11
      ]
    ],
    "partitions": [
      [
        "z",
        10,
        23,
        37,
        [
          29,
          30
        ]
      ],
      [
        "z",
        24,
        5,
        55,
        [
          11,
          12,
          31,
          32,
          49,
          50
        ]
      ],
      [
        "x",
        17,
        36,
        42,
        [
          39,
          40
        ]
      ],
      [
        "x",
        43,
        29,
        36,
        [
          32,
          33
        ]
      ]
    ],
    "entry": [
      [
        29,
        2
      ],
      [
        30,
        2
      ]
    ],
    "windows": [
      [
        24,
        2
      ],
      [
        36,
        2
      ],
      [
        23,
        6
      ],
      [
        37,
        7
      ],
      [
        5,
        15
      ],
      [
        55,
        16
      ],
      [
        8,
        11
      ],
      [
        48,
        11
      ],
      [
        5,
        31
      ],
      [
        5,
        39
      ],
      [
        11,
        42
      ],
      [
        24,
        42
      ],
      [
        55,
        31
      ],
      [
        49,
        36
      ]
    ],
    "posts": [
      [
        26,
        6
      ],
      [
        34,
        7
      ],
      [
        9,
        16
      ],
      [
        20,
        17
      ],
      [
        40,
        18
      ],
      [
        52,
        19
      ],
      [
        10,
        30
      ],
      [
        14,
        38
      ],
      [
        47,
        28
      ],
      [
        52,
        32
      ],
      [
        24,
        39
      ],
      [
        36,
        32
      ]
    ],
    "ridge": [
      [
        27,
        4,
        33,
        4
      ],
      [
        8,
        17,
        52,
        17
      ],
      [
        10,
        27,
        10,
        39
      ],
      [
        45,
        30,
        53,
        30
      ],
      [
        20,
        39,
        28,
        39
      ],
      [
        35,
        34,
        40,
        34
      ]
    ],
    "fixtures": [
      [
        9,
        14,
        "vendor-stall",
        "pack5:086"
      ],
      [
        16,
        16,
        "display-stall",
        "pack5:087"
      ],
      [
        44,
        16,
        "vendor-stall",
        "pack5:086"
      ],
      [
        50,
        21,
        "trade-table",
        "pack4:059"
      ],
      [
        8,
        34,
        "supply-crate",
        "pack4:057"
      ],
      [
        22,
        38,
        "rest-bench",
        "pack4:058"
      ],
      [
        49,
        28,
        "spice-table",
        "pack4:059"
      ],
      [
        36,
        33,
        "weighing-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        27,
        7,
        "unlit-lantern"
      ],
      [
        39,
        20,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Caravan entrance",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 24,
          "x1": 36,
          "z0": 3,
          "z1": 9
        },
        "target": [
          30,
          6
        ]
      },
      {
        "name": "Great shaded market square",
        "uses": [
          "square",
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 6,
          "x1": 54,
          "z0": 12,
          "z1": 23
        },
        "target": [
          30,
          18
        ]
      },
      {
        "name": "West provision arcade",
        "uses": [
          "supply"
        ],
        "bounds": {
          "x0": 6,
          "x1": 16,
          "z0": 25,
          "z1": 41
        },
        "target": [
          11,
          28
        ]
      },
      {
        "name": "Rear sheltered seating",
        "uses": [
          "rest"
        ],
        "bounds": {
          "x0": 18,
          "x1": 29,
          "z0": 36,
          "z1": 41
        },
        "target": [
          25,
          40
        ]
      },
      {
        "name": "East spice arcade",
        "uses": [
          "spice"
        ],
        "bounds": {
          "x0": 44,
          "x1": 54,
          "z0": 25,
          "z1": 35
        },
        "target": [
          49,
          30
        ]
      },
      {
        "name": "Cross court gallery",
        "uses": [
          "transfer"
        ],
        "bounds": {
          "x0": 31,
          "x1": 41,
          "z0": 30,
          "z1": 35
        },
        "target": [
          37,
          31
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-circulation",
        "twin front gates"
      ],
      [
        "public-circulation",
        "square",
        "central entrance"
      ],
      [
        "square",
        "supply",
        "west trade doors"
      ],
      [
        "supply",
        "rest",
        "rear passage"
      ],
      [
        "square",
        "spice",
        "east trade doors"
      ],
      [
        "square",
        "transfer",
        "central passage"
      ],
      [
        "transfer",
        "spice",
        "east gallery opening"
      ]
    ],
    "signature": "Broad covered market square with two unequal exterior court recesses, rear sheltered seating loop and separate spice and provision arcades."
  },
  {
    "category": "butcher",
    "biome": "enchanted-forest",
    "size": "medium",
    "variation": 1,
    "title": "Briarshade Crescent Provisioners",
    "extents": {
      "x": 45,
      "y": 10,
      "z": 57
    },
    "parts": [
      [
        3,
        3,
        19,
        12
      ],
      [
        13,
        13,
        29,
        23
      ],
      [
        24,
        24,
        40,
        35
      ],
      [
        13,
        36,
        34,
        45
      ],
      [
        3,
        46,
        23,
        53
      ],
      [
        13,
        12,
        19,
        13
      ],
      [
        24,
        23,
        29,
        24
      ],
      [
        24,
        35,
        34,
        36
      ],
      [
        13,
        45,
        23,
        46
      ]
    ],
    "partitions": [
      [
        "z",
        12,
        13,
        19,
        [
          15,
          16
        ]
      ],
      [
        "z",
        23,
        24,
        29,
        [
          26,
          27
        ]
      ],
      [
        "z",
        35,
        24,
        34,
        [
          28,
          29
        ]
      ],
      [
        "z",
        45,
        13,
        23,
        [
          18,
          19
        ]
      ],
      [
        "x",
        31,
        25,
        34,
        [
          29,
          30
        ]
      ]
    ],
    "entry": [
      [
        9,
        3
      ],
      [
        10,
        3
      ]
    ],
    "windows": [
      [
        4,
        3
      ],
      [
        17,
        3
      ],
      [
        3,
        7
      ],
      [
        19,
        8
      ],
      [
        13,
        17
      ],
      [
        29,
        17
      ],
      [
        24,
        28
      ],
      [
        40,
        28
      ],
      [
        40,
        33
      ],
      [
        13,
        40
      ],
      [
        34,
        41
      ],
      [
        3,
        49
      ],
      [
        10,
        53
      ],
      [
        20,
        53
      ]
    ],
    "posts": [
      [
        7,
        6
      ],
      [
        16,
        9
      ],
      [
        17,
        16
      ],
      [
        26,
        20
      ],
      [
        27,
        26
      ],
      [
        36,
        31
      ],
      [
        18,
        39
      ],
      [
        31,
        42
      ],
      [
        7,
        49
      ],
      [
        20,
        50
      ]
    ],
    "ridge": [
      [
        6,
        5,
        16,
        5
      ],
      [
        16,
        18,
        26,
        18
      ],
      [
        27,
        31,
        37,
        31
      ],
      [
        17,
        41,
        31,
        41
      ],
      [
        6,
        50,
        18,
        50
      ]
    ],
    "fixtures": [
      [
        7,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        14,
        7,
        "provision-display",
        "pack5:087"
      ],
      [
        17,
        19,
        "packing-table",
        "pack4:059"
      ],
      [
        27,
        28,
        "butcher-worktable",
        "pack4:059"
      ],
      [
        36,
        27,
        "separate-cutting-table",
        "pack4:059"
      ],
      [
        17,
        42,
        "stock-crate",
        "pack4:057"
      ],
      [
        9,
        51,
        "cold-store-crate",
        "pack4:057"
      ],
      [
        19,
        48,
        "cold-store-rack",
        "pack5:087"
      ]
    ],
    "decor": [
      [
        12,
        9,
        "unlit-lantern"
      ],
      [
        21,
        40,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Front trade and weighing hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 4,
          "x1": 18,
          "z0": 4,
          "z1": 11
        },
        "target": [
          10,
          7
        ]
      },
      {
        "name": "Offset packaging gallery",
        "uses": [
          "packing"
        ],
        "bounds": {
          "x0": 14,
          "x1": 28,
          "z0": 14,
          "z1": 22
        },
        "target": [
          21,
          18
        ]
      },
      {
        "name": "Main preparation hall",
        "uses": [
          "butcher-workspace"
        ],
        "bounds": {
          "x0": 25,
          "x1": 30,
          "z0": 25,
          "z1": 34
        },
        "target": [
          28,
          31
        ]
      },
      {
        "name": "Screened side workroom",
        "uses": [
          "secondary-workspace"
        ],
        "bounds": {
          "x0": 32,
          "x1": 39,
          "z0": 25,
          "z1": 34
        },
        "target": [
          35,
          29
        ]
      },
      {
        "name": "Rear distribution hall",
        "uses": [
          "distribution"
        ],
        "bounds": {
          "x0": 14,
          "x1": 33,
          "z0": 37,
          "z1": 44
        },
        "target": [
          24,
          40
        ]
      },
      {
        "name": "Separate rear cold store",
        "uses": [
          "cold-storage"
        ],
        "bounds": {
          "x0": 4,
          "x1": 22,
          "z0": 47,
          "z1": 52
        },
        "target": [
          15,
          50
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "front gates"
      ],
      [
        "sales-floor",
        "packing",
        "first bend"
      ],
      [
        "packing",
        "butcher-workspace",
        "second bend"
      ],
      [
        "butcher-workspace",
        "secondary-workspace",
        "screened access"
      ],
      [
        "butcher-workspace",
        "distribution",
        "third bend"
      ],
      [
        "distribution",
        "cold-storage",
        "rear twin doors"
      ]
    ],
    "signature": "Five staggered crescent hall masses joined by narrow sheltered necks, independent side preparation and secluded cold storage."
  }
];
const SCHEMA='mythwrought.building-pool.roadmap-2.v1';
const M={foundation:'pack1:002',floor:'pack2:013',wall:'pack2:015',window:'pack4:030',decor:'pack4:035',door:'pack2:020'};
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const key=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>[x,z].join(',');
function build(s){
 const mask=new Set(),cells=new Map(),openings=[];
 const put=(x,y,z,kind,material,role)=>{const k=key(x,y,z);if(cells.has(k)||![x,y,z].every(Number.isInteger)||x<0||y<0||z<0||x>=s.extents.x||y>=s.extents.y||z>=s.extents.z)throw Error('invalid source cell '+k);cells.set(k,{x,y,z,kind,material,...(role?{role}:{})});};
 for(const [a,b,c,d] of s.parts)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)mask.add(xz(x,z));
 const inside=(x,z)=>mask.has(xz(x,z));
 const roof=s.biome==='snow'?'pack3:025':s.biome==='enchanted-forest'?'pack3:026':'pack3:023';
 for(const k of mask){const [x,z]=k.split(',').map(Number);put(x,0,z,'foundation',M.foundation);put(x,1,z,'floor',M.floor);if(dirs.some(([dx,dz])=>!inside(x+dx,z+dz)))for(let y=2;y<=5;y++)put(x,y,z,'wall',M.wall,'exterior');put(x,6,z,'roof',roof);}
 function door(x,z,type){if(!inside(x,z)||![2,3,4].every(y=>cells.get(key(x,y,z))?.kind==='wall'))throw Error('door not backed by wall '+xz(x,z));for(let y=2;y<=4;y++)cells.delete(key(x,y,z));openings.push({type,x,y:2,z,clearHeightCells:3,...(type==='entrance'?{doorSymbol:M.door,doorOpenState:'unverified'}:{})});}
 for(const [axis,n,a,b,gates] of s.partitions){for(let v=a;v<=b;v++){const x=axis==='x'?n:v,z=axis==='x'?v:n;if(!inside(x,z))continue;for(let y=2;y<=5;y++)if(!cells.has(key(x,y,z)))put(x,y,z,'wall',M.wall,'interior partition');}for(const v of gates)door(axis==='x'?n:v,axis==='x'?v:n,'internal-doorway');}
 for(const [x,z] of s.entry)door(x,z,'entrance');
 for(const [x,z] of s.windows){const k=key(x,3,z);if(cells.get(k)?.role!=='exterior')throw Error('window lacks exterior frame '+k);cells.set(k,{x,y:3,z,kind:'window',material:M.window});openings.push({type:'window',x,y:3,z,material:M.window});}
 for(const [x,z] of s.posts){if(!inside(x,z))throw Error('unsupported pier');for(let y=2;y<=5;y++)put(x,y,z,'wall',M.wall,'roof bearing pier');}
 for(const [a,b,c,d] of s.ridge)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++){if(!inside(x,z))throw Error('ridge outside roof');put(x,7,z,'roof',roof,'supported roof ridge');}
 for(const [x,z,role,material] of s.fixtures)put(x,2,z,'fixture',material,role);
 for(const [x,z,role] of s.decor)put(x,2,z,'decor',M.decor,role);
 const voxels=[...cells.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x);
 const refs=[...new Set([...voxels.map(v=>v.material),M.door])].sort();
 return {schema:SCHEMA,id:['r2',s.category,s.biome,s.size,String(s.variation).padStart(2,'0')].join(':'),category:s.category,biome:s.biome,size:s.size,variation:s.variation,title:s.title,extents:s.extents,status:'authored-candidate',isolated:true,worldPlaced:false,numericIdsAssigned:false,creatorApproval:false,worldRegistration:false,architecturalSignature:s.signature,roof:{form:'covered asymmetric footprint with supported source ridges',biomeSpecific:true},rooms:s.rooms.map(({target,...room})=>room),routeTargets:s.rooms.map(({name,target:[x,z]})=>({name,x,z})),circulation:s.links.map(([from,to,via])=>({from,to,via})),features:s.rooms.flatMap(r=>r.uses),openings,voxels,sourceSupportAudits:s.posts.map(([x,z])=>({x,z,roofElevation:6})),unresolvedDependencies:refs.map(ref=>({ref,issue:'Original physical family variant, orientation, occupied offsets, collision, support, structural span, mounting, WebGL2 and integration are unqualified'}))};
}
export function getBuilderASession04(){return SPECS.map(build);}
