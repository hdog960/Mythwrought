// EN37 original coordinate-authored commerce candidates; no world placement.
const SPECS=[
  {
    "category": "general-store",
    "biome": "enchanted-forest",
    "size": "medium",
    "variation": 4,
    "title": "Willowglade Stepped Grove Exchange",
    "extents": {
      "x": 73,
      "y": 10,
      "z": 75
    },
    "parts": [
      [
        5,
        5,
        26,
        22
      ],
      [
        14,
        22,
        26,
        37
      ],
      [
        26,
        29,
        48,
        46
      ],
      [
        36,
        46,
        48,
        61
      ],
      [
        48,
        53,
        65,
        68
      ]
    ],
    "partitions": [
      [
        "z",
        22,
        14,
        26,
        [
          19,
          20
        ]
      ],
      [
        "x",
        26,
        29,
        37,
        [
          32,
          33
        ]
      ],
      [
        "z",
        46,
        36,
        48,
        [
          41,
          42
        ]
      ],
      [
        "x",
        48,
        53,
        61,
        [
          56,
          57
        ]
      ]
    ],
    "entry": [
      [
        13,
        5
      ],
      [
        14,
        5
      ]
    ],
    "posts": [
      [
        9,
        10
      ],
      [
        22,
        10
      ],
      [
        10,
        18
      ],
      [
        22,
        18
      ],
      [
        18,
        27
      ],
      [
        23,
        34
      ],
      [
        31,
        34
      ],
      [
        43,
        34
      ],
      [
        31,
        42
      ],
      [
        43,
        42
      ],
      [
        39,
        51
      ],
      [
        45,
        57
      ],
      [
        53,
        57
      ],
      [
        61,
        57
      ],
      [
        54,
        64
      ],
      [
        61,
        65
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        7,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        24,
        7,
        "goods-display",
        "pack5:087"
      ],
      [
        7,
        20,
        "goods-display",
        "pack5:087"
      ],
      [
        24,
        20,
        "goods-display",
        "pack5:087"
      ],
      [
        16,
        24,
        "storage",
        "pack4:057"
      ],
      [
        24,
        35,
        "storage",
        "pack4:057"
      ],
      [
        28,
        31,
        "goods-display",
        "pack5:087"
      ],
      [
        46,
        31,
        "goods-display",
        "pack5:087"
      ],
      [
        29,
        44,
        "storage",
        "pack4:057"
      ],
      [
        46,
        44,
        "storage",
        "pack4:057"
      ],
      [
        38,
        48,
        "storage",
        "pack4:057"
      ],
      [
        46,
        59,
        "storage",
        "pack4:057"
      ],
      [
        50,
        55,
        "storage",
        "pack4:057"
      ],
      [
        63,
        66,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        16,
        14,
        "unlit-lantern"
      ],
      [
        20,
        30,
        "unlit-lantern"
      ],
      [
        37,
        38,
        "unlit-lantern"
      ],
      [
        42,
        54,
        "unlit-lantern"
      ],
      [
        58,
        61,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Northwest receiving exchange",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 25,
          "z1": 21
        },
        "target": [
          16,
          15
        ]
      },
      {
        "name": "Narrow receiving passage",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 15,
          "z0": 23,
          "x1": 25,
          "z1": 36
        },
        "target": [
          20,
          28
        ]
      },
      {
        "name": "Central canopy display gallery",
        "uses": [
          "display-shelves"
        ],
        "bounds": {
          "x0": 27,
          "z0": 30,
          "x1": 47,
          "z1": 45
        },
        "target": [
          38,
          39
        ]
      },
      {
        "name": "South transition reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 37,
          "z0": 47,
          "x1": 47,
          "z1": 60
        },
        "target": [
          42,
          55
        ]
      },
      {
        "name": "Southeast stock hall",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 49,
          "z0": 54,
          "x1": 64,
          "z1": 67
        },
        "target": [
          58,
          63
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north pair"
      ],
      [
        "sales-floor",
        "storage",
        "receiving pair"
      ],
      [
        "storage",
        "display-shelves",
        "middle pair"
      ],
      [
        "display-shelves",
        "storage",
        "two southeastern pairs"
      ]
    ],
    "signature": "Two offset trade halls and a southeastern stock hall are joined by long perpendicular narrow stems, making a diagonal stepped grove silhouette.",
    "windows": [
      [
        5,
        9
      ],
      [
        5,
        15
      ],
      [
        5,
        20
      ],
      [
        8,
        5
      ],
      [
        20,
        5
      ],
      [
        24,
        5
      ],
      [
        26,
        9
      ],
      [
        26,
        15
      ],
      [
        26,
        20
      ],
      [
        8,
        22
      ],
      [
        12,
        22
      ],
      [
        14,
        26
      ],
      [
        14,
        32
      ],
      [
        14,
        35
      ],
      [
        26,
        25
      ],
      [
        26,
        27
      ],
      [
        18,
        37
      ],
      [
        22,
        37
      ],
      [
        29,
        29
      ],
      [
        35,
        29
      ],
      [
        41,
        29
      ],
      [
        46,
        29
      ],
      [
        26,
        40
      ],
      [
        26,
        44
      ],
      [
        29,
        46
      ],
      [
        33,
        46
      ],
      [
        48,
        32
      ],
      [
        48,
        38
      ],
      [
        48,
        43
      ],
      [
        36,
        50
      ],
      [
        36,
        55
      ],
      [
        36,
        59
      ],
      [
        48,
        49
      ],
      [
        48,
        51
      ],
      [
        40,
        61
      ],
      [
        44,
        61
      ],
      [
        51,
        53
      ],
      [
        57,
        53
      ],
      [
        63,
        53
      ],
      [
        65,
        56
      ],
      [
        65,
        61
      ],
      [
        65,
        65
      ],
      [
        48,
        64
      ],
      [
        52,
        68
      ],
      [
        58,
        68
      ],
      [
        63,
        68
      ]
    ]
  },
  {
    "category": "pet-shop",
    "biome": "mountain",
    "size": "medium",
    "variation": 3,
    "title": "Cragwhistle Twin-Bay Companion Hall",
    "extents": {
      "x": 79,
      "y": 10,
      "z": 65
    },
    "parts": [
      [
        29,
        4,
        45,
        17
      ],
      [
        5,
        17,
        69,
        28
      ],
      [
        5,
        28,
        17,
        52
      ],
      [
        28,
        28,
        45,
        43
      ],
      [
        56,
        28,
        69,
        58
      ]
    ],
    "partitions": [
      [
        "z",
        17,
        29,
        45,
        [
          36,
          37
        ]
      ],
      [
        "z",
        28,
        5,
        17,
        [
          11,
          12
        ]
      ],
      [
        "z",
        28,
        28,
        45,
        [
          36,
          37
        ]
      ],
      [
        "z",
        28,
        56,
        69,
        [
          62,
          63
        ]
      ]
    ],
    "entry": [
      [
        36,
        4
      ],
      [
        37,
        4
      ]
    ],
    "posts": [
      [
        33,
        9
      ],
      [
        41,
        12
      ],
      [
        9,
        21
      ],
      [
        15,
        24
      ],
      [
        24,
        21
      ],
      [
        34,
        23
      ],
      [
        43,
        22
      ],
      [
        51,
        24
      ],
      [
        60,
        21
      ],
      [
        65,
        24
      ],
      [
        9,
        34
      ],
      [
        13,
        44
      ],
      [
        32,
        34
      ],
      [
        41,
        38
      ],
      [
        60,
        36
      ],
      [
        65,
        44
      ],
      [
        60,
        52
      ],
      [
        65,
        55
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        31,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        43,
        6,
        "supply-display",
        "pack5:087"
      ],
      [
        7,
        19,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        20,
        19,
        "supply-display",
        "pack5:087"
      ],
      [
        54,
        19,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        67,
        19,
        "supply-display",
        "pack5:087"
      ],
      [
        7,
        31,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        15,
        50,
        "storage",
        "pack4:057"
      ],
      [
        30,
        31,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        43,
        41,
        "storage",
        "pack4:057"
      ],
      [
        58,
        31,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        67,
        56,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        38,
        10,
        "unlit-lantern"
      ],
      [
        28,
        23,
        "unlit-lantern"
      ],
      [
        47,
        23,
        "unlit-lantern"
      ],
      [
        11,
        40,
        "unlit-lantern"
      ],
      [
        37,
        37,
        "unlit-lantern"
      ],
      [
        62,
        48,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North service lodge",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 30,
          "z0": 5,
          "x1": 44,
          "z1": 16
        },
        "target": [
          37,
          11
        ]
      },
      {
        "name": "Long alpine companion arcade",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 6,
          "z0": 18,
          "x1": 68,
          "z1": 27
        },
        "target": [
          37,
          24
        ]
      },
      {
        "name": "West empty display bay",
        "uses": [
          "empty-animal-display",
          "storage"
        ],
        "bounds": {
          "x0": 6,
          "z0": 29,
          "x1": 16,
          "z1": 51
        },
        "target": [
          11,
          42
        ]
      },
      {
        "name": "Central reserve display",
        "uses": [
          "empty-animal-display",
          "storage"
        ],
        "bounds": {
          "x0": 29,
          "z0": 29,
          "x1": 44,
          "z1": 42
        },
        "target": [
          37,
          36
        ]
      },
      {
        "name": "East deep reserve bay",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 57,
          "z0": 29,
          "x1": 68,
          "z1": 57
        },
        "target": [
          62,
          50
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north entry"
      ],
      [
        "sales-floor",
        "empty-animal-display",
        "central pair"
      ],
      [
        "empty-animal-display",
        "storage",
        "three south pairs"
      ]
    ],
    "signature": "A narrow north lodge opens into an unusually long ridge-side arcade and three markedly unequal south bays separated by open snow courts.",
    "windows": [
      [
        29,
        7
      ],
      [
        29,
        12
      ],
      [
        45,
        7
      ],
      [
        45,
        12
      ],
      [
        31,
        4
      ],
      [
        43,
        4
      ],
      [
        5,
        20
      ],
      [
        5,
        25
      ],
      [
        9,
        17
      ],
      [
        15,
        17
      ],
      [
        21,
        17
      ],
      [
        26,
        17
      ],
      [
        48,
        17
      ],
      [
        54,
        17
      ],
      [
        60,
        17
      ],
      [
        66,
        17
      ],
      [
        21,
        28
      ],
      [
        25,
        28
      ],
      [
        48,
        28
      ],
      [
        52,
        28
      ],
      [
        69,
        20
      ],
      [
        69,
        25
      ],
      [
        5,
        32
      ],
      [
        5,
        38
      ],
      [
        5,
        44
      ],
      [
        5,
        49
      ],
      [
        17,
        32
      ],
      [
        17,
        38
      ],
      [
        17,
        44
      ],
      [
        17,
        49
      ],
      [
        8,
        52
      ],
      [
        14,
        52
      ],
      [
        28,
        32
      ],
      [
        28,
        38
      ],
      [
        45,
        32
      ],
      [
        45,
        38
      ],
      [
        32,
        43
      ],
      [
        41,
        43
      ],
      [
        56,
        32
      ],
      [
        56,
        38
      ],
      [
        56,
        44
      ],
      [
        56,
        50
      ],
      [
        56,
        55
      ],
      [
        69,
        32
      ],
      [
        69,
        38
      ],
      [
        69,
        44
      ],
      [
        69,
        50
      ],
      [
        69,
        55
      ],
      [
        59,
        58
      ],
      [
        66,
        58
      ]
    ]
  }
];
const SCHEMA='mythwrought.building-pool.roadmap-2.v1';
const M={foundation:'pack1:002',floor:'pack2:013',wall:'pack2:013',window:'pack4:030',decor:'pack4:035',door:'pack2:020'};
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const key=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>[x,z].join(',');
function build(s){
 const mask=new Set(),cells=new Map(),openings=[];
 const put=(x,y,z,kind,material,role)=>{const k=key(x,y,z);if(cells.has(k)||![x,y,z].every(Number.isInteger)||x<0||y<0||z<0||x>=s.extents.x||y>=s.extents.y||z>=s.extents.z)throw Error('invalid source cell '+k);cells.set(k,{x,y,z,kind,material,...(role?{role}:{})});};
 for(const [a,b,c,d] of s.parts)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)mask.add(xz(x,z));
 const inside=(x,z)=>mask.has(xz(x,z));
 const roof=['snow','mountain'].includes(s.biome)?'pack3:025':'pack3:023';
 for(const k of mask){const [x,z]=k.split(',').map(Number);put(x,0,z,'foundation',M.foundation);put(x,1,z,'floor',M.floor);if(dirs.some(([dx,dz])=>!inside(x+dx,z+dz)))for(let y=2;y<=5;y++)put(x,y,z,'wall',M.wall,'exterior');put(x,6,z,'roof',M.floor,'full oak deck');put(x,7,z,'roof',roof,'deck-backed roof covering');}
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
 return {schema:SCHEMA,id:['r2',s.category,s.biome,s.size,String(s.variation).padStart(2,'0')].join(':'),category:s.category,biome:s.biome,size:s.size,variation:s.variation,title:s.title,extents:s.extents,status:'authored-candidate',isolated:true,worldPlaced:false,numericIdsAssigned:false,creatorApproval:false,worldRegistration:false,architecturalSignature:s.signature,roof:{form:'full oak deck with one layer of physical roof covering; interior span unqualified',biomeSpecific:true},rooms:s.rooms.map(({target,...room})=>room),routeTargets:s.rooms.map(({name,target:[x,z]})=>({name,x,z})),circulation:s.links.map(([from,to,via])=>({from,to,via})),features:s.rooms.flatMap(r=>r.uses),openings,voxels,sourceSupportAudits:s.posts.map(([x,z])=>({x,z,roofElevation:6})),unresolvedDependencies:refs.map(ref=>({ref,issue:'Original physical family variant, orientation, occupied offsets, collision, support, structural span, mounting, WebGL2 and integration are unqualified'}))};
}
export function getEn37Buildings(){return SPECS.map(build);}
